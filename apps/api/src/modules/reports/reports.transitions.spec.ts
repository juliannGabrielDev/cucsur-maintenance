import { Test, TestingModule } from '@nestjs/testing';
import { ReportsService } from './reports.service';
import { PrismaService } from '@/prisma/prisma.service';
import { Priority, ReportStatus, Role } from '@prisma/client';
import {
	NotFoundException,
	BadRequestException,
	ForbiddenException,
	ConflictException,
} from '@nestjs/common';
import { ActiveUser } from '@/interface/active-user.interface';

import { NotificationsService } from '../notifications/notifications.service';

jest.mock('jose', () => ({
	jwtVerify: jest.fn(),
}));

describe('ReportsService Transitions', () => {
	let service: ReportsService;
	let prisma: any;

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
			findUnique: jest.fn(),
			update: jest.fn(),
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
				{
					provide: PrismaService,
					useValue: mockPrisma,
				},
				{
					provide: NotificationsService,
					useValue: mockNotificationsService,
				},
			],
		}).compile();

		service = module.get<ReportsService>(ReportsService);
		prisma = module.get<PrismaService>(PrismaService);

		jest.clearAllMocks();
	});

	const dummyReport = {
		id: 'report-id-1',
		status: ReportStatus.PENDING_APPROVAL,
		departmentId: 'dept-id-1',
		createdById: 'user-id-1',
		sede: 'CUCSUR_AUTLAN',
		location: 'Aula 101',
		description: 'Falla',
	};

	describe('approve', () => {
		it('should throw NotFoundException if report does not exist', async () => {
			prisma.report.findUnique.mockResolvedValue(null);

			await expect(
				service.approve('non-existent', { comment: 'ok' }, {
					id: 'user-1',
					role: Role.DEPARTMENT_HEAD,
					departmentId: 'dept-id-1',
				} as ActiveUser),
			).rejects.toThrow(NotFoundException);
		});

		it('should throw BadRequestException if report status is not PENDING_APPROVAL', async () => {
			prisma.report.findUnique.mockResolvedValue({
				...dummyReport,
				status: ReportStatus.APPROVED,
			});

			await expect(
				service.approve('report-id-1', { comment: 'ok' }, {
					id: 'user-1',
					role: Role.DEPARTMENT_HEAD,
					departmentId: 'dept-id-1',
				} as ActiveUser),
			).rejects.toThrow(BadRequestException);
		});

		it('should throw ForbiddenException if user role is not authorized to approve', async () => {
			prisma.report.findUnique.mockResolvedValue(dummyReport);

			await expect(
				service.approve('report-id-1', { comment: 'ok' }, {
					id: 'user-1',
					role: Role.MEMBER,
					departmentId: 'dept-id-1',
				} as ActiveUser),
			).rejects.toThrow(ForbiddenException);
		});

		it('should throw ForbiddenException if user does not head the report department', async () => {
			prisma.report.findUnique.mockResolvedValue(dummyReport);
			prisma.department.findMany.mockResolvedValue([
				{ id: 'different-dept' },
			]);

			await expect(
				service.approve('report-id-1', { comment: 'ok' }, {
					id: 'user-1',
					role: Role.DEPARTMENT_HEAD,
					departmentId: 'different-dept',
				} as ActiveUser),
			).rejects.toThrow(ForbiddenException);
		});

		it('should update status and create status history on successful approval across any headed department', async () => {
			prisma.report.findUnique.mockResolvedValue(dummyReport);
			prisma.department.findMany.mockResolvedValue([
				{ id: 'other-dept' },
				{ id: 'dept-id-1' },
			]);
			prisma.report.updateMany.mockResolvedValue({ count: 1 });

			const result = await service.approve(
				'report-id-1',
				{ comment: 'Aprobado correctamente' },
				{
					id: 'user-1',
					role: Role.DEPARTMENT_HEAD,
					departmentId: 'other-dept',
				} as ActiveUser,
			);

			expect(prisma.report.updateMany).toHaveBeenCalledWith({
				where: {
					id: 'report-id-1',
					status: ReportStatus.PENDING_APPROVAL,
				},
				data: { status: ReportStatus.APPROVED },
			});
			expect(prisma.reportStatusHistory.create).toHaveBeenCalledWith({
				data: {
					status: ReportStatus.APPROVED,
					comment: 'Aprobado correctamente',
					reportId: 'report-id-1',
					changedById: 'user-1',
				},
			});
			expect(result).toEqual({ success: true });
		});

		it('should throw ConflictException and skip history when concurrent approval already changed status', async () => {
			prisma.report.findUnique.mockResolvedValue(dummyReport);
			prisma.department.findMany.mockResolvedValue([{ id: 'dept-id-1' }]);
			prisma.report.updateMany.mockResolvedValue({ count: 0 });

			await expect(
				service.approve(
					'report-id-1',
					{ comment: 'ok' },
					{
						id: 'user-1',
						role: Role.DEPARTMENT_HEAD,
						departmentId: 'dept-id-1',
					} as ActiveUser,
				),
			).rejects.toThrow(ConflictException);

			expect(prisma.reportStatusHistory.create).not.toHaveBeenCalled();
		});
	});

	describe('reject', () => {
		it('should throw NotFoundException if report does not exist', async () => {
			prisma.report.findUnique.mockResolvedValue(null);

			await expect(
				service.reject('non-existent', { comment: 'motivo' }, {
					id: 'user-1',
					role: Role.DEPARTMENT_HEAD,
					departmentId: 'dept-id-1',
				} as ActiveUser),
			).rejects.toThrow(NotFoundException);
		});

		it('should reject pending approval report if user is department head of the report department', async () => {
			prisma.report.findUnique.mockResolvedValue(dummyReport);
			prisma.department.findMany.mockResolvedValue([
				{ id: 'dept-id-1' },
			]);
			prisma.report.updateMany.mockResolvedValue({ count: 1 });

			const result = await service.reject(
				'report-id-1',
				{ comment: 'Rechazado por jefe' },
				{
					id: 'user-1',
					role: Role.DEPARTMENT_HEAD,
					departmentId: 'dept-id-1',
				} as ActiveUser,
			);

			expect(prisma.report.updateMany).toHaveBeenCalledWith({
				where: {
					id: 'report-id-1',
					status: ReportStatus.PENDING_APPROVAL,
				},
				data: { status: ReportStatus.REJECTED },
			});
			expect(prisma.reportStatusHistory.create).toHaveBeenCalledWith({
				data: {
					status: ReportStatus.REJECTED,
					comment: 'Rechazado por jefe',
					reportId: 'report-id-1',
					changedById: 'user-1',
				},
			});
			expect(result).toEqual({ success: true });
		});

		it('should throw ForbiddenException if rejecting pending report as unauthorized role', async () => {
			prisma.report.findUnique.mockResolvedValue(dummyReport);

			await expect(
				service.reject(
					'report-id-1',
					{ comment: 'Rechazado por jefe' },
					{
						id: 'user-1',
						role: Role.MEMBER,
						departmentId: 'dept-id-1',
					} as ActiveUser,
				),
			).rejects.toThrow(ForbiddenException);
		});

		it('should reject approved report if user is manager', async () => {
			const approvedReport = {
				...dummyReport,
				status: ReportStatus.APPROVED,
			};
			prisma.report.findUnique.mockResolvedValue(approvedReport);
			prisma.report.updateMany.mockResolvedValue({ count: 1 });

			const result = await service.reject(
				'report-id-1',
				{ comment: 'Rechazado por manager' },
				{
					id: 'user-manager',
					role: Role.MANAGER,
				} as ActiveUser,
			);

			expect(prisma.report.updateMany).toHaveBeenCalledWith({
				where: {
					id: 'report-id-1',
					status: ReportStatus.APPROVED,
				},
				data: { status: ReportStatus.REJECTED },
			});
			expect(prisma.reportStatusHistory.create).toHaveBeenCalledWith({
				data: {
					status: ReportStatus.REJECTED,
					comment: 'Rechazado por manager',
					reportId: 'report-id-1',
					changedById: 'user-manager',
				},
			});
			expect(result).toEqual({ success: true });
		});

		it('should throw ForbiddenException if rejecting approved report as department head (even of same department)', async () => {
			prisma.report.findUnique.mockResolvedValue({
				...dummyReport,
				status: ReportStatus.APPROVED,
			});
			prisma.department.findMany.mockResolvedValue([
				{ id: 'dept-id-1' },
			]);

			await expect(
				service.reject(
					'report-id-1',
					{ comment: 'Rechazado por jefe' },
					{
						id: 'user-1',
						role: Role.DEPARTMENT_HEAD,
						departmentId: 'dept-id-1',
					} as ActiveUser,
				),
			).rejects.toThrow(ForbiddenException);

			expect(prisma.report.updateMany).not.toHaveBeenCalled();
			expect(prisma.reportStatusHistory.create).not.toHaveBeenCalled();
		});

		it('should throw ForbiddenException if rejecting approved report as department head of different department', async () => {
			prisma.report.findUnique.mockResolvedValue({
				...dummyReport,
				status: ReportStatus.APPROVED,
			});
			prisma.department.findMany.mockResolvedValue([
				{ id: 'different-dept' },
			]);

			await expect(
				service.reject(
					'report-id-1',
					{ comment: 'Rechazado por jefe' },
					{
						id: 'user-1',
						role: Role.DEPARTMENT_HEAD,
						departmentId: 'different-dept',
					} as ActiveUser,
				),
			).rejects.toThrow(ForbiddenException);
		});

		it('should throw BadRequestException if report is in a status that cannot be rejected', async () => {
			prisma.report.findUnique.mockResolvedValue({
				...dummyReport,
				status: ReportStatus.IN_PROGRESS,
			});

			await expect(
				service.reject(
					'report-id-1',
					{ comment: 'Rechazado por jefe' },
					{
						id: 'user-1',
						role: Role.MANAGER,
					} as ActiveUser,
				),
			).rejects.toThrow(BadRequestException);
		});
	});

	it('keeps historical reports out of destructive operations', () => {
		expect(service).not.toHaveProperty('remove');
	});

	describe('reopen', () => {
		const resolvedReport = {
			...dummyReport,
			status: ReportStatus.RESOLVED,
			assignedToId: 'tech-id-1',
		};

		it('should throw NotFoundException if report does not exist', async () => {
			prisma.report.findUnique.mockResolvedValue(null);

			await expect(
				service.reopen(
					'non-existent',
					{ comment: 'El problema persiste en el equipo.' },
					{ id: 'manager-1', role: Role.MANAGER } as ActiveUser,
				),
			).rejects.toThrow(NotFoundException);
		});

		it('should throw BadRequestException if report status is not RESOLVED', async () => {
			prisma.report.findUnique.mockResolvedValue({
				...dummyReport,
				status: ReportStatus.IN_PROGRESS,
			});

			await expect(
				service.reopen(
					'report-id-1',
					{ comment: 'El problema persiste en el equipo.' },
					{ id: 'manager-1', role: Role.MANAGER } as ActiveUser,
				),
			).rejects.toThrow(BadRequestException);
		});

		it('should throw ForbiddenException if user is not MANAGER', async () => {
			prisma.report.findUnique.mockResolvedValue(resolvedReport);

			await expect(
				service.reopen(
					'report-id-1',
					{ comment: 'El problema persiste en el equipo.' },
					{ id: 'tech-id-1', role: Role.TECHNICIAN } as ActiveUser,
				),
			).rejects.toThrow(ForbiddenException);
		});

		it('should throw BadRequestException if comment is missing or too short', async () => {
			prisma.report.findUnique.mockResolvedValue(resolvedReport);

			await expect(
				service.reopen(
					'report-id-1',
					{ comment: '   ' },
					{ id: 'manager-1', role: Role.MANAGER } as ActiveUser,
				),
			).rejects.toThrow(BadRequestException);
		});

		it('should transition RESOLVED to IN_PROGRESS, record history, and notify technician', async () => {
			prisma.report.findUnique.mockResolvedValue(resolvedReport);
			prisma.report.updateMany.mockResolvedValue({ count: 1 });

			const result = await service.reopen(
				'report-id-1',
				{ comment: '  La evidencia no corresponde al equipo reparado.  ' },
				{ id: 'manager-1', role: Role.MANAGER } as ActiveUser,
			);

			expect(prisma.report.updateMany).toHaveBeenCalledWith({
				where: {
					id: 'report-id-1',
					status: ReportStatus.RESOLVED,
				},
				data: { status: ReportStatus.IN_PROGRESS },
			});
			expect(prisma.reportStatusHistory.create).toHaveBeenCalledWith({
				data: {
					status: ReportStatus.IN_PROGRESS,
					comment: 'La evidencia no corresponde al equipo reparado.',
					reportId: 'report-id-1',
					changedById: 'manager-1',
				},
			});
			expect(mockNotificationsService.createAndSend).toHaveBeenCalledWith(
				'tech-id-1',
				expect.stringContaining('La evidencia no corresponde al equipo reparado.'),
				'report-id-1',
			);
			expect(result).toEqual({ success: true });
		});

		it('should throw ConflictException and skip history when report was already closed concurrently', async () => {
			prisma.report.findUnique.mockResolvedValue(resolvedReport);
			prisma.report.updateMany.mockResolvedValue({ count: 0 });

			await expect(
				service.reopen(
					'report-id-1',
					{ comment: 'El problema persiste en el equipo.' },
					{ id: 'manager-1', role: Role.MANAGER } as ActiveUser,
				),
			).rejects.toThrow(ConflictException);

			expect(prisma.reportStatusHistory.create).not.toHaveBeenCalled();
			expect(mockNotificationsService.createAndSend).not.toHaveBeenCalled();
		});
	});

	describe('assign & reassign (A06 / A07)', () => {
		const approvedReport = {
			...dummyReport,
			status: ReportStatus.APPROVED,
			assignedToId: null,
		};

		const assignedReport = {
			...dummyReport,
			status: ReportStatus.ASSIGNED,
			assignedToId: 'tech-old',
			assignedTo: { name: 'Ana Técnico' },
		};

		const managerUser = {
			id: 'manager-1',
			role: Role.MANAGER,
		} as ActiveUser;

		it('assign rejects inactive technician without changing status or history', async () => {
			prisma.report.findUnique.mockResolvedValue(approvedReport);
			prisma.user.findUnique.mockResolvedValue({
				id: 'tech-inactive',
				role: Role.TECHNICIAN,
				isActive: false,
			});

			await expect(
				service.assign(
					'report-id-1',
					{ assignedToId: 'tech-inactive' },
					managerUser,
				),
			).rejects.toThrow(BadRequestException);

			expect(prisma.report.updateMany).not.toHaveBeenCalled();
			expect(prisma.reportStatusHistory.create).not.toHaveBeenCalled();
		});

		it('reassign rejects inactive technician without changing status or history', async () => {
			prisma.report.findUnique.mockResolvedValue(assignedReport);
			prisma.user.findUnique.mockResolvedValue({
				id: 'tech-inactive',
				role: Role.TECHNICIAN,
				isActive: false,
			});

			await expect(
				service.reassign(
					'report-id-1',
					{ assignedToId: 'tech-inactive' },
					managerUser,
				),
			).rejects.toThrow(BadRequestException);

			expect(prisma.report.updateMany).not.toHaveBeenCalled();
			expect(prisma.reportStatusHistory.create).not.toHaveBeenCalled();
			expect(mockNotificationsService.createAndSend).not.toHaveBeenCalled();
		});

		it('reassign updates conditionally, records previous and next owner, and notifies new assignee', async () => {
			prisma.report.findUnique.mockResolvedValue(assignedReport);
			prisma.user.findUnique.mockResolvedValue({
				id: 'tech-new',
				name: 'Luis Técnico',
				role: Role.TECHNICIAN,
				isActive: true,
			});
			prisma.report.updateMany.mockResolvedValue({ count: 1 });
			mockNotificationsService.createAndSend.mockResolvedValue(undefined);

			const result = await service.reassign(
				'report-id-1',
				{ assignedToId: 'tech-new', comment: 'Cambio de turno' },
				managerUser,
			);

			expect(prisma.report.updateMany).toHaveBeenCalledWith({
				where: {
					id: 'report-id-1',
					status: ReportStatus.ASSIGNED,
					assignedToId: 'tech-old',
				},
				data: {
					status: ReportStatus.ASSIGNED,
					assignedToId: 'tech-new',
				},
			});
			expect(prisma.reportStatusHistory.create).toHaveBeenCalledWith({
				data: {
					status: ReportStatus.ASSIGNED,
					comment:
						'Cambio de turno (Reasignado de Ana Técnico a Luis Técnico.)',
					reportId: 'report-id-1',
					changedById: 'manager-1',
				},
			});
			expect(mockNotificationsService.createAndSend).toHaveBeenCalledWith(
				'tech-new',
				'Se te ha reasignado un reporte.',
				'report-id-1',
			);
			expect(result).toEqual({ success: true });
		});

		it('reassign preserves workflow outcome when notification delivery fails', async () => {
			prisma.report.findUnique.mockResolvedValue(assignedReport);
			prisma.user.findUnique.mockResolvedValue({
				id: 'tech-new',
				role: Role.TECHNICIAN,
				isActive: true,
			});
			prisma.report.updateMany.mockResolvedValue({ count: 1 });
			mockNotificationsService.createAndSend.mockRejectedValue(
				new Error('Push gateway unavailable'),
			);

			const result = await service.reassign(
				'report-id-1',
				{ assignedToId: 'tech-new' },
				managerUser,
			);

			expect(result).toEqual({ success: true });
		});

		it('reassign throws ConflictException when report changed concurrently', async () => {
			prisma.report.findUnique.mockResolvedValue(assignedReport);
			prisma.user.findUnique.mockResolvedValue({
				id: 'tech-new',
				role: Role.TECHNICIAN,
				isActive: true,
			});
			prisma.report.updateMany.mockResolvedValue({ count: 0 });

			await expect(
				service.reassign(
					'report-id-1',
					{ assignedToId: 'tech-new' },
					managerUser,
				),
			).rejects.toThrow(ConflictException);

			expect(prisma.reportStatusHistory.create).not.toHaveBeenCalled();
			expect(mockNotificationsService.createAndSend).not.toHaveBeenCalled();
		});
	});

	describe('addWorkLog & close / start (A07)', () => {
		it('addWorkLog checks authorization inside $transaction and rejects non-assignee', async () => {
			prisma.report.findUnique.mockResolvedValue({
				...dummyReport,
				status: ReportStatus.IN_PROGRESS,
				assignedToId: 'tech-new',
			});

			await expect(
				service.addWorkLog(
					'report-id-1',
					{ comment: 'Intento tras reasignación' },
					{ id: 'tech-old', role: Role.TECHNICIAN } as ActiveUser,
				),
			).rejects.toThrow(ForbiddenException);

			expect(prisma.$transaction).toHaveBeenCalled();
			expect(prisma.workLog.create).not.toHaveBeenCalled();
		});

		it('addWorkLog persists requiresManagerAttention flag (true and default false)', async () => {
			prisma.report.findUnique.mockResolvedValue({
				...dummyReport,
				status: ReportStatus.IN_PROGRESS,
				assignedToId: 'tech-assigned',
			});

			await service.addWorkLog(
				'report-id-1',
				{ comment: 'Se requiere refacción.', requiresManagerAttention: true },
				{ id: 'tech-assigned', role: Role.TECHNICIAN } as ActiveUser,
			);
			expect(prisma.workLog.create).toHaveBeenLastCalledWith({
				data: {
					comment: 'Se requiere refacción.',
					requiresManagerAttention: true,
					reportId: 'report-id-1',
					technicianId: 'tech-assigned',
				},
			});

			await service.addWorkLog(
				'report-id-1',
				{ comment: 'Avance normal.' },
				{ id: 'tech-assigned', role: Role.TECHNICIAN } as ActiveUser,
			);
			expect(prisma.workLog.create).toHaveBeenLastCalledWith({
				data: {
					comment: 'Avance normal.',
					requiresManagerAttention: false,
					reportId: 'report-id-1',
					technicianId: 'tech-assigned',
				},
			});
		});

		it('close throws ConflictException when concurrent reopen changed status', async () => {
			prisma.report.findUnique.mockResolvedValue({
				...dummyReport,
				status: ReportStatus.RESOLVED,
			});
			prisma.report.updateMany.mockResolvedValue({ count: 0 });

			await expect(
				service.close(
					'report-id-1',
					{ comment: 'Cerrando' },
					{ id: 'manager-1', role: Role.MANAGER } as ActiveUser,
				),
			).rejects.toThrow(ConflictException);

			expect(prisma.reportStatusHistory.create).not.toHaveBeenCalled();
		});

		it('start scopes conditional updateMany to assignedToId for technicians', async () => {
			prisma.report.findUnique.mockResolvedValue({
				...dummyReport,
				status: ReportStatus.ASSIGNED,
				assignedToId: 'tech-1',
			});
			prisma.report.updateMany.mockResolvedValue({ count: 0 });

			await expect(
				service.start(
					'report-id-1',
					{ comment: 'Iniciando' },
					{ id: 'tech-1', role: Role.TECHNICIAN } as ActiveUser,
				),
			).rejects.toThrow(ConflictException);

			expect(prisma.report.updateMany).toHaveBeenCalledWith({
				where: {
					id: 'report-id-1',
					status: ReportStatus.ASSIGNED,
					assignedToId: 'tech-1',
				},
				data: { status: ReportStatus.IN_PROGRESS },
			});
			expect(prisma.reportStatusHistory.create).not.toHaveBeenCalled();
		});

		it('reject throws ConflictException and skips history when report changed concurrently', async () => {
			prisma.report.findUnique.mockResolvedValue({
				...dummyReport,
				status: ReportStatus.PENDING_APPROVAL,
			});
			prisma.department.findMany.mockResolvedValue([{ id: 'dept-id-1' }]);
			prisma.report.updateMany.mockResolvedValue({ count: 0 });

			await expect(
				service.reject(
					'report-id-1',
					{ comment: 'Rechazado' },
					{
						id: 'head-1',
						role: Role.DEPARTMENT_HEAD,
						departmentId: 'dept-id-1',
					} as ActiveUser,
				),
			).rejects.toThrow(ConflictException);

			expect(prisma.reportStatusHistory.create).not.toHaveBeenCalled();
		});

		it('assign throws ConflictException and skips history/notification when report changed concurrently', async () => {
			prisma.report.findUnique.mockResolvedValue({
				...dummyReport,
				status: ReportStatus.APPROVED,
				assignedToId: null,
			});
			prisma.user.findUnique.mockResolvedValue({
				id: 'tech-1',
				role: Role.TECHNICIAN,
				isActive: true,
			});
			prisma.report.updateMany.mockResolvedValue({ count: 0 });

			await expect(
				service.assign(
					'report-id-1',
					{ assignedToId: 'tech-1' },
					{ id: 'manager-1', role: Role.MANAGER } as ActiveUser,
				),
			).rejects.toThrow(ConflictException);

			expect(prisma.reportStatusHistory.create).not.toHaveBeenCalled();
			expect(mockNotificationsService.createAndSend).not.toHaveBeenCalled();
		});

		it('resolve throws ConflictException and skips history when report changed concurrently', async () => {
			prisma.report.findUnique.mockResolvedValue({
				...dummyReport,
				status: ReportStatus.IN_PROGRESS,
				assignedToId: 'tech-1',
			});
			prisma.report.updateMany.mockResolvedValue({ count: 0 });

			await expect(
				service.resolve(
					'report-id-1',
					{ comment: 'Resuelto' },
					{ id: 'tech-1', role: Role.TECHNICIAN } as ActiveUser,
				),
			).rejects.toThrow(ConflictException);

			expect(prisma.report.updateMany).toHaveBeenCalledWith({
				where: {
					id: 'report-id-1',
					status: ReportStatus.IN_PROGRESS,
					assignedToId: 'tech-1',
				},
				data: { status: ReportStatus.RESOLVED },
			});
			expect(prisma.reportStatusHistory.create).not.toHaveBeenCalled();
		});

		it('cancel throws ConflictException and skips history when report changed concurrently', async () => {
			prisma.report.findUnique.mockResolvedValue({
				...dummyReport,
				status: ReportStatus.PENDING_APPROVAL,
				createdById: 'user-id-1',
			});
			prisma.report.updateMany.mockResolvedValue({ count: 0 });

			await expect(
				service.cancel(
					'report-id-1',
					{ comment: 'Cancelado' },
					{ id: 'user-id-1', role: Role.MEMBER } as ActiveUser,
				),
			).rejects.toThrow(ConflictException);

			expect(prisma.report.updateMany).toHaveBeenCalledWith({
				where: {
					id: 'report-id-1',
					status: ReportStatus.PENDING_APPROVAL,
					createdById: 'user-id-1',
				},
				data: { status: ReportStatus.CANCELLED },
			});
			expect(prisma.reportStatusHistory.create).not.toHaveBeenCalled();
		});
	});

	describe('updatePriority (A10)', () => {
		const managerUser = {
			id: 'manager-1',
			role: Role.MANAGER,
		} as ActiveUser;

		it('should update priority atomically and record ReportStatusHistory audit entry', async () => {
			const existing = {
				...dummyReport,
				status: ReportStatus.APPROVED,
				priority: Priority.NORMAL,
			};
			const updated = { ...existing, priority: Priority.URGENT };
			prisma.report.findUnique
				.mockResolvedValueOnce(existing)
				.mockResolvedValueOnce(updated);
			prisma.report.updateMany.mockResolvedValue({ count: 1 });

			const result = await service.updatePriority(
				'report-id-1',
				{ priority: Priority.URGENT },
				managerUser,
			);

			expect(prisma.$transaction).toHaveBeenCalled();
			expect(prisma.report.updateMany).toHaveBeenCalledWith({
				where: {
					id: 'report-id-1',
					priority: Priority.NORMAL,
					status: ReportStatus.APPROVED,
				},
				data: { priority: Priority.URGENT },
			});
			expect(prisma.reportStatusHistory.create).toHaveBeenCalledWith({
				data: {
					status: ReportStatus.APPROVED,
					comment: `Prioridad cambiada de ${Priority.NORMAL} a ${Priority.URGENT}.`,
					reportId: 'report-id-1',
					changedById: 'manager-1',
				},
			});
			expect(result).toEqual(updated);
		});

		it('should throw ConflictException and skip history when report changed concurrently', async () => {
			prisma.report.findUnique.mockResolvedValue({
				...dummyReport,
				status: ReportStatus.APPROVED,
				priority: Priority.NORMAL,
			});
			prisma.report.updateMany.mockResolvedValue({ count: 0 });

			await expect(
				service.updatePriority(
					'report-id-1',
					{ priority: Priority.HIGH },
					managerUser,
				),
			).rejects.toThrow(ConflictException);

			expect(prisma.reportStatusHistory.create).not.toHaveBeenCalled();
		});
	});
});
