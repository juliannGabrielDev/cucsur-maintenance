import { Test, TestingModule } from '@nestjs/testing';
import { ReportStatus, ReportType, Role } from '@prisma/client';
import { ActiveUser } from '@/interface/active-user.interface';
import { PrismaService } from '@/prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { ReportsService } from './reports.service';

jest.mock('jose', () => ({
	jwtVerify: jest.fn(),
}));

describe('ReportsService handoff notifications (CUCSUR-API-030)', () => {
	let service: ReportsService;

	const mockNotificationsService = {
		create: jest.fn(),
		createAndSend: jest.fn(),
		createAndSendToRole: jest.fn(),
		createAndSendToDepartmentHead: jest.fn(),
		notifyRole: jest.fn(),
		notifyDepartment: jest.fn(),
	};

	const mockPrisma = {
		report: {
			create: jest.fn(),
			findUnique: jest.fn(),
			updateMany: jest.fn(),
		},
		user: {
			findUnique: jest.fn(),
		},
		workLog: {
			create: jest.fn(),
		},
		department: {
			findMany: jest.fn(),
			findUnique: jest.fn(),
		},
		reportEvidence: {
			updateMany: jest.fn(),
		},
		reportStatusHistory: {
			create: jest.fn(),
		},
		$transaction: jest.fn((cb: any) => {
			if (typeof cb === 'function') return cb(mockPrisma);
			return Promise.resolve(cb);
		}),
	};

	beforeEach(async () => {
		const module: TestingModule = await Test.createTestingModule({
			providers: [
				ReportsService,
				{ provide: PrismaService, useValue: mockPrisma },
				{
					provide: NotificationsService,
					useValue: mockNotificationsService,
				},
			],
		}).compile();

		service = module.get<ReportsService>(ReportsService);
		jest.clearAllMocks();
	});

	const baseReport = {
		id: 'report-12345678',
		status: ReportStatus.PENDING_APPROVAL,
		type: ReportType.FAULT,
		departmentId: 'dept-1',
		createdById: 'member-1',
		assignedToId: null,
		sede: 'CUCSUR_AUTLAN',
		location: 'Aula 101',
		description: 'Fuga de agua',
	};

	it('create PENDING_APPROVAL fault notifies owning department head excluding creator', async () => {
		mockPrisma.department.findUnique.mockResolvedValue({
			requiresApproval: true,
		});
		mockPrisma.report.create.mockResolvedValue({ id: 'report-12345678' });

		const result = await service.create(
			{
				type: ReportType.FAULT,
				category: 'Plomería',
				subject: 'Fuga en baño',
				sede: 'CUCSUR_AUTLAN',
				location: 'Edificio A',
				description: 'Fuga constante',
			},
			{
				id: 'member-1',
				role: Role.MEMBER,
				departmentId: 'dept-1',
			} as ActiveUser,
		);

		expect(result).toEqual({ success: true, id: 'report-12345678' });
		expect(
			mockNotificationsService.createAndSendToDepartmentHead,
		).toHaveBeenCalledWith(
			'dept-1',
			expect.stringContaining('Fuga en baño'),
			'report-12345678',
			['member-1'],
		);
		expect(
			mockNotificationsService.createAndSendToRole,
		).not.toHaveBeenCalled();
	});

	it('create APPROVED service notifies active managers excluding creator', async () => {
		mockPrisma.report.create.mockResolvedValue({ id: 'report-svc-0001' });

		await service.create(
			{
				type: ReportType.SERVICE_REQUEST,
				category: 'Limpieza',
				subject: 'Agua potable',
				sede: 'CUCSUR_AUTLAN',
				location: 'Edificio B',
				description: 'Garrafón vacío',
			},
			{
				id: 'member-1',
				role: Role.MEMBER,
				departmentId: 'dept-1',
			} as ActiveUser,
		);

		expect(
			mockNotificationsService.createAndSendToRole,
		).toHaveBeenCalledWith(
			Role.MANAGER,
			expect.stringContaining('Agua potable'),
			'report-svc-0001',
			['member-1'],
		);
		expect(
			mockNotificationsService.createAndSendToDepartmentHead,
		).not.toHaveBeenCalled();
	});

	it('create by technician with autoAssign emits no notifications', async () => {
		mockPrisma.report.create.mockResolvedValue({ id: 'report-tech-001' });

		await service.create(
			{
				type: ReportType.FAULT,
				category: 'Eléctrico',
				subject: 'Contacto dañado',
				sede: 'CUCSUR_AUTLAN',
				location: 'Taller',
				description: 'Sin corriente',
				autoAssign: true,
			},
			{
				id: 'tech-1',
				role: Role.TECHNICIAN,
				departmentId: 'dept-1',
			} as ActiveUser,
		);

		expect(
			mockNotificationsService.createAndSendToDepartmentHead,
		).not.toHaveBeenCalled();
		expect(
			mockNotificationsService.createAndSendToRole,
		).not.toHaveBeenCalled();
		expect(mockNotificationsService.createAndSend).not.toHaveBeenCalled();
	});

	it('approve notifies creator and active managers deduplicating actor and creator', async () => {
		mockPrisma.report.findUnique.mockResolvedValue(baseReport);
		mockPrisma.department.findMany.mockResolvedValue([{ id: 'dept-1' }]);
		mockPrisma.report.updateMany.mockResolvedValue({ count: 1 });

		await service.approve(
			baseReport.id,
			{ comment: 'Procede' },
			{ id: 'head-1', role: Role.DEPARTMENT_HEAD } as ActiveUser,
		);

		expect(mockNotificationsService.createAndSend).toHaveBeenCalledWith(
			'member-1',
			expect.stringContaining('aprobado'),
			baseReport.id,
		);
		expect(
			mockNotificationsService.createAndSendToRole,
		).toHaveBeenCalledWith(
			Role.MANAGER,
			expect.stringContaining('aprobado'),
			baseReport.id,
			['head-1', 'member-1'],
		);
	});

	it('reject notifies creator with rejection reason', async () => {
		mockPrisma.report.findUnique.mockResolvedValue(baseReport);
		mockPrisma.department.findMany.mockResolvedValue([{ id: 'dept-1' }]);
		mockPrisma.report.updateMany.mockResolvedValue({ count: 1 });

		await service.reject(
			baseReport.id,
			{ comment: 'Falta ubicación exacta' },
			{ id: 'head-1', role: Role.DEPARTMENT_HEAD } as ActiveUser,
		);

		expect(mockNotificationsService.createAndSend).toHaveBeenCalledWith(
			'member-1',
			expect.stringContaining('Falta ubicación exacta'),
			baseReport.id,
		);
	});

	it('assign notifies both new technician and creator excluding actor', async () => {
		mockPrisma.report.findUnique.mockResolvedValue({
			...baseReport,
			status: ReportStatus.APPROVED,
		});
		mockPrisma.user.findUnique.mockResolvedValue({
			id: 'tech-1',
			role: Role.TECHNICIAN,
			isActive: true,
		});
		mockPrisma.report.updateMany.mockResolvedValue({ count: 1 });

		await service.assign(
			baseReport.id,
			{ assignedToId: 'tech-1' },
			{ id: 'manager-1', role: Role.MANAGER } as ActiveUser,
		);

		expect(mockNotificationsService.createAndSend).toHaveBeenCalledTimes(2);
		expect(mockNotificationsService.createAndSend).toHaveBeenCalledWith(
			'tech-1',
			'¡Se te ha asignado un nuevo reporte!',
			baseReport.id,
		);
		expect(mockNotificationsService.createAndSend).toHaveBeenCalledWith(
			'member-1',
			expect.stringContaining('asignado'),
			baseReport.id,
		);
	});

	it('reassign notifies Tech B with reportId and displaced Tech A without reportId', async () => {
		mockPrisma.report.findUnique.mockResolvedValue({
			...baseReport,
			status: ReportStatus.ASSIGNED,
			assignedToId: 'tech-a',
			assignedTo: { name: 'Ana' },
		});
		mockPrisma.user.findUnique.mockResolvedValue({
			id: 'tech-b',
			name: 'Beto',
			role: Role.TECHNICIAN,
			isActive: true,
		});
		mockPrisma.report.updateMany.mockResolvedValue({ count: 1 });

		await service.reassign(
			baseReport.id,
			{ assignedToId: 'tech-b' },
			{ id: 'manager-1', role: Role.MANAGER } as ActiveUser,
		);

		expect(mockNotificationsService.createAndSend).toHaveBeenCalledTimes(2);
		expect(mockNotificationsService.createAndSend).toHaveBeenCalledWith(
			'tech-b',
			'Se te ha reasignado un reporte.',
			baseReport.id,
		);
		expect(mockNotificationsService.createAndSend).toHaveBeenCalledWith(
			'tech-a',
			expect.stringContaining('Reporte reasignado a otro técnico'),
		);
		// Ensure displaced technician call omits reportId (3rd arg undefined)
		const techACall = mockNotificationsService.createAndSend.mock.calls.find(
			(call) => call[0] === 'tech-a',
		);
		expect(techACall).toHaveLength(2);
	});

	it('resolve notifies creator and active managers deduplicating actor', async () => {
		mockPrisma.report.findUnique.mockResolvedValue({
			...baseReport,
			status: ReportStatus.IN_PROGRESS,
			assignedToId: 'tech-1',
		});
		mockPrisma.report.updateMany.mockResolvedValue({ count: 1 });

		await service.resolve(
			baseReport.id,
			{ comment: 'Listo' },
			{ id: 'tech-1', role: Role.TECHNICIAN } as ActiveUser,
		);

		expect(mockNotificationsService.createAndSend).toHaveBeenCalledWith(
			'member-1',
			expect.stringContaining('resuelto'),
			baseReport.id,
		);
		expect(
			mockNotificationsService.createAndSendToRole,
		).toHaveBeenCalledWith(
			Role.MANAGER,
			expect.stringContaining('resuelto'),
			baseReport.id,
			['tech-1', 'member-1'],
		);
	});

	it('close notifies creator only', async () => {
		mockPrisma.report.findUnique.mockResolvedValue({
			...baseReport,
			status: ReportStatus.RESOLVED,
		});
		mockPrisma.report.updateMany.mockResolvedValue({ count: 1 });

		await service.close(
			baseReport.id,
			{ comment: 'Verificado' },
			{ id: 'manager-1', role: Role.MANAGER } as ActiveUser,
		);

		expect(mockNotificationsService.createAndSend).toHaveBeenCalledTimes(1);
		expect(mockNotificationsService.createAndSend).toHaveBeenCalledWith(
			'member-1',
			expect.stringContaining('cerrado'),
			baseReport.id,
		);
		expect(
			mockNotificationsService.createAndSendToRole,
		).not.toHaveBeenCalled();
	});

	it('cancel by creator on PENDING_APPROVAL notifies department head only (no self, no manager)', async () => {
		mockPrisma.report.findUnique.mockResolvedValue(baseReport);
		mockPrisma.report.updateMany.mockResolvedValue({ count: 1 });

		await service.cancel(
			baseReport.id,
			{ comment: 'Ya no aplica' },
			{ id: 'member-1', role: Role.MEMBER } as ActiveUser,
		);

		expect(mockNotificationsService.createAndSend).not.toHaveBeenCalled();
		expect(
			mockNotificationsService.createAndSendToDepartmentHead,
		).toHaveBeenCalledWith(
			'dept-1',
			expect.stringContaining('cancelado'),
			baseReport.id,
			['member-1'],
		);
		expect(
			mockNotificationsService.createAndSendToRole,
		).not.toHaveBeenCalled();
	});

	it('cancel by manager on PENDING_APPROVAL notifies creator and department head (not manager)', async () => {
		mockPrisma.report.findUnique.mockResolvedValue(baseReport);
		mockPrisma.report.updateMany.mockResolvedValue({ count: 1 });

		await service.cancel(
			baseReport.id,
			{ comment: 'Duplicado' },
			{ id: 'manager-1', role: Role.MANAGER } as ActiveUser,
		);

		expect(mockNotificationsService.createAndSend).toHaveBeenCalledWith(
			'member-1',
			expect.stringContaining('cancelado'),
			baseReport.id,
		);
		expect(
			mockNotificationsService.createAndSendToDepartmentHead,
		).toHaveBeenCalledWith(
			'dept-1',
			expect.stringContaining('cancelado'),
			baseReport.id,
			['manager-1', 'member-1'],
		);
		expect(
			mockNotificationsService.createAndSendToRole,
		).not.toHaveBeenCalled();
	});

	it('cancel by manager on APPROVED notifies creator only (not department head, not manager)', async () => {
		mockPrisma.report.findUnique.mockResolvedValue({
			...baseReport,
			status: ReportStatus.APPROVED,
		});
		mockPrisma.report.updateMany.mockResolvedValue({ count: 1 });

		await service.cancel(
			baseReport.id,
			{ comment: 'Cancelado por encargado' },
			{ id: 'manager-1', role: Role.MANAGER } as ActiveUser,
		);

		expect(mockNotificationsService.createAndSend).toHaveBeenCalledTimes(1);
		expect(mockNotificationsService.createAndSend).toHaveBeenCalledWith(
			'member-1',
			expect.stringContaining('cancelado'),
			baseReport.id,
		);
		expect(
			mockNotificationsService.createAndSendToDepartmentHead,
		).not.toHaveBeenCalled();
		expect(
			mockNotificationsService.createAndSendToRole,
		).not.toHaveBeenCalled();
	});

	it('start emits no notifications', async () => {
		mockPrisma.report.findUnique.mockResolvedValue({
			...baseReport,
			status: ReportStatus.ASSIGNED,
			assignedToId: 'tech-1',
		});
		mockPrisma.report.updateMany.mockResolvedValue({ count: 1 });

		await service.start(
			baseReport.id,
			{ comment: 'Iniciando' },
			{ id: 'tech-1', role: Role.TECHNICIAN } as ActiveUser,
		);

		expect(mockNotificationsService.createAndSend).not.toHaveBeenCalled();
		expect(
			mockNotificationsService.createAndSendToRole,
		).not.toHaveBeenCalled();
		expect(
			mockNotificationsService.createAndSendToDepartmentHead,
		).not.toHaveBeenCalled();
	});

	it('preserves committed transition when notification delivery throws', async () => {
		mockPrisma.report.findUnique.mockResolvedValue(baseReport);
		mockPrisma.department.findMany.mockResolvedValue([{ id: 'dept-1' }]);
		mockPrisma.report.updateMany.mockResolvedValue({ count: 1 });
		mockNotificationsService.createAndSend.mockRejectedValue(
			new Error('Notification DB down'),
		);
		mockNotificationsService.createAndSendToRole.mockRejectedValue(
			new Error('Socket gateway down'),
		);

		const result = await service.approve(
			baseReport.id,
			{ comment: 'Aprobado igual' },
			{ id: 'head-1', role: Role.DEPARTMENT_HEAD } as ActiveUser,
		);

		expect(result).toEqual({ success: true });
	});
});
