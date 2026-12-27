import { Test, TestingModule } from '@nestjs/testing';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ReportStatus, ReportType, Role } from '@prisma/client';
import { PrismaService } from '@/prisma/prisma.service';
import { ActiveUser } from '@/interface/active-user.interface';
import { NotificationsService } from '../notifications/notifications.service';
import { ReportsController } from './reports.controller';
import { ReportsService } from './reports.service';
import { ReportStatsFiltersDto } from './dto/report-stats-filters.dto';
import { AuthGuard } from '@/common/guards/auth.guard';
import { RolesGuard } from '@/common/guards/roles.guard';

jest.mock('jose', () => ({
	jwtVerify: jest.fn(),
}));

describe('Reports stats filters (CUCSUR-WEB-017)', () => {
	describe('ReportStatsFiltersDto validation', () => {
		it('accepts empty query parameters', async () => {
			const dto = plainToInstance(ReportStatsFiltersDto, {});
			const errors = await validate(dto);
			expect(errors).toHaveLength(0);
		});

		it.each(['7d', '1m', '6m', '1y'] as const)(
			'accepts valid sede, departmentId and period=%s',
			async (period) => {
				const dto = plainToInstance(ReportStatsFiltersDto, {
					departmentId: 'dept-1',
					sede: 'CUCSUR_AUTLAN',
					period,
				});
				const errors = await validate(dto);
				expect(errors).toHaveLength(0);
			},
		);

		it('rejects an invalid sede value', async () => {
			const dto = plainToInstance(ReportStatsFiltersDto, {
				sede: 'INVALID_CAMPUS',
			});
			const errors = await validate(dto);
			expect(errors.some((e) => e.property === 'sede')).toBe(true);
		});

		it('rejects an invalid period value', async () => {
			const dto = plainToInstance(ReportStatsFiltersDto, {
				period: '30d',
			});
			const errors = await validate(dto);
			expect(errors.some((e) => e.property === 'period')).toBe(true);
		});
	});

	describe('ReportsController delegation', () => {
		let controller: ReportsController;
		const mockReportsService = {
			getFaultsStats: jest.fn(),
			getServicesStats: jest.fn(),
		};

		beforeEach(async () => {
			const module: TestingModule = await Test.createTestingModule({
				controllers: [ReportsController],
				providers: [
					{
						provide: ReportsService,
						useValue: mockReportsService,
					},
				],
			})
				.overrideGuard(AuthGuard)
				.useValue({ canActivate: () => true })
				.overrideGuard(RolesGuard)
				.useValue({ canActivate: () => true })
				.compile();

			controller = module.get<ReportsController>(ReportsController);
			jest.clearAllMocks();
		});

		it('forwards sede, period and departmentId to getFaultsStats and getServicesStats', async () => {
			const user = { id: 'mgr-1', role: Role.MANAGER } as ActiveUser;
			const filters: ReportStatsFiltersDto = {
				sede: 'CUCSUR_AUTLAN',
				period: '7d',
				departmentId: 'dept-1',
			};

			await controller.getFaultsStats(user, filters);
			await controller.getServicesStats(user, filters);

			expect(mockReportsService.getFaultsStats).toHaveBeenCalledWith(
				user,
				filters,
			);
			expect(mockReportsService.getServicesStats).toHaveBeenCalledWith(
				user,
				filters,
			);
		});
	});

	describe('ReportsService stats filtering parity with findAll', () => {
		let service: ReportsService;
		let prisma: any;

		const fixedNow = new Date('2026-12-27T18:00:00.000Z');

		const mockNotificationsService = {
			createAndSend: jest.fn(),
			createAndSendToRole: jest.fn(),
			createAndSendToDepartmentHead: jest.fn(),
		};

		const mockPrisma = {
			report: {
				count: jest.fn(),
				groupBy: jest.fn(),
				findMany: jest.fn(),
			},
			user: {
				findUnique: jest.fn(),
			},
			department: {
				findMany: jest.fn(),
			},
			$transaction: jest.fn((ops: any) => {
				if (Array.isArray(ops)) return Promise.all(ops);
				return ops(mockPrisma);
			}),
		};

		beforeEach(async () => {
			jest.useFakeTimers();
			jest.setSystemTime(fixedNow);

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
			prisma.report.count.mockResolvedValue(0);
			prisma.report.groupBy.mockResolvedValue([]);
			prisma.report.findMany.mockResolvedValue([]);
		});

		afterEach(() => {
			jest.useRealTimers();
		});

		const managerUser = {
			id: 'manager-1',
			role: Role.MANAGER,
		} as ActiveUser;

		it('builds the exact same where clause for manager faults stats and findAll when sede and period are passed', async () => {
			const filters: ReportStatsFiltersDto = {
				sede: 'CUCSUR_AUTLAN',
				period: '7d',
			};

			await service.findAll(
				{ type: ReportType.FAULT, ...filters },
				managerUser,
			);
			const listWhere = prisma.report.count.mock.calls[0][0].where;

			jest.clearAllMocks();
			prisma.report.count.mockResolvedValue(2);
			prisma.report.groupBy.mockResolvedValue([]);
			prisma.report.findMany.mockResolvedValue([
				{
					createdAt: new Date('2026-12-25T10:00:00.000Z'),
					updatedAt: new Date('2026-12-25T12:00:00.000Z'),
				},
			]);

			const stats = await service.getFaultsStats(managerUser, filters);
			const statsTotalWhere = prisma.report.count.mock.calls[0][0].where;
			const resolvedWhere = prisma.report.findMany.mock.calls[0][0].where;

			expect(statsTotalWhere).toEqual(listWhere);
			expect(prisma.report.groupBy.mock.calls[0][0].where).toEqual(
				listWhere,
			);
			expect(resolvedWhere).toEqual({
				...listWhere,
				status: { in: [ReportStatus.RESOLVED, ReportStatus.CLOSED] },
			});
			expect(resolvedWhere.updatedAt).toBeUndefined();
			expect(stats.avgResolutionTime).toBe(2 * 60 * 60 * 1000);
		});

		it('preserves the last-30-days updatedAt window for avgResolutionTime when period is omitted', async () => {
			const thirtyDaysAgo = new Date(
				fixedNow.getTime() - 30 * 24 * 60 * 60 * 1000,
			);

			await service.getServicesStats(managerUser, {
				sede: 'CUCSUR_EL_GRULLO',
			});

			const statsTotalWhere = prisma.report.count.mock.calls[0][0].where;
			const resolvedWhere = prisma.report.findMany.mock.calls[0][0].where;

			expect(statsTotalWhere.AND).toContainEqual({
				type: ReportType.SERVICE_REQUEST,
			});
			expect(statsTotalWhere.AND).toContainEqual({
				sede: 'CUCSUR_EL_GRULLO',
			});
			expect(resolvedWhere.updatedAt).toEqual({ gte: thirtyDaysAgo });
		});

		it.each([
			['7d', new Date('2026-12-20T18:00:00.000Z')],
			['1m', new Date('2026-11-27T18:00:00.000Z')],
			['6m', new Date('2026-06-27T18:00:00.000Z')],
			['1y', new Date('2025-12-27T18:00:00.000Z')],
		] as const)(
			'applies createdAt range for period=%s on services stats',
			async (period, expectedStart) => {
				await service.getServicesStats(managerUser, { period });

				const statsTotalWhere =
					prisma.report.count.mock.calls[0][0].where;
				expect(statsTotalWhere.AND).toContainEqual({
					createdAt: { gte: expectedStart, lte: fixedNow },
				});
			},
		);

		it('applies sede and period within member, head and technician visibility scopes', async () => {
			const member = {
				id: 'member-1',
				role: Role.MEMBER,
			} as ActiveUser;

			await service.getFaultsStats(member, {
				sede: 'CUCSUR_AUTLAN',
				period: '1m',
			});
			const memberWhere = prisma.report.count.mock.calls[0][0].where;
			expect(memberWhere.AND).toContainEqual({
				sede: 'CUCSUR_AUTLAN',
			});
			expect(memberWhere.AND).toContainEqual({
				type: ReportType.FAULT,
			});
			expect(memberWhere.AND).toContainEqual({
				AND: [{ createdById: 'member-1' }],
			});

			jest.clearAllMocks();
			prisma.report.count.mockResolvedValue(0);
			prisma.department.findMany.mockResolvedValue([{ id: 'dept-1' }]);

			const head = {
				id: 'head-1',
				role: Role.DEPARTMENT_HEAD,
				departmentId: 'dept-1',
			} as ActiveUser;

			await service.getFaultsStats(head, {
				departmentId: 'dept-1',
				sede: 'CUCSUR_ANONAS',
			});
			const headWhere = prisma.report.count.mock.calls[0][0].where;
			expect(headWhere.AND).toContainEqual({ sede: 'CUCSUR_ANONAS' });
			expect(headWhere.AND[0].AND).toContainEqual({
				departmentId: 'dept-1',
			});

			jest.clearAllMocks();
			prisma.report.count.mockResolvedValue(0);
			prisma.user.findUnique.mockResolvedValue({
				specialties: ['ELECTRICAL'],
			});

			const technician = {
				id: 'tech-1',
				role: Role.TECHNICIAN,
			} as ActiveUser;

			await service.getFaultsStats(technician, {
				sede: 'CUCSUR_AUTLAN',
				period: '7d',
			});
			const techAssignedWhere =
				prisma.report.count.mock.calls[1][0].where;
			expect(techAssignedWhere.AND).toContainEqual({
				sede: 'CUCSUR_AUTLAN',
			});
			expect(techAssignedWhere.OR).toBeDefined();
		});
	});
});
