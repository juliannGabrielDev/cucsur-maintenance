import {
	Injectable,
	NotFoundException,
	ForbiddenException,
	BadRequestException,
	ConflictException,
	Logger,
} from '@nestjs/common';
import { CreateReportDto } from './dto/create-report.dto';
import { UpdatePriorityDto } from './dto/update-priority.dto';
import { ApproveReportDto } from './dto/approve-report.dto';
import { RejectReportDto } from './dto/reject-report.dto';
import { PrismaService } from '@/prisma/prisma.service';
import {
	ReportStatus,
	ReportType,
	Role,
	Priority,
	ImpactLevel,
	Prisma,
} from '@prisma/client';
import { getMatchingCategories } from '@/common/constants/domain.constants';
import { ReportFiltersDto } from './dto/report-filters.dto';
import { ReportStatsFiltersDto } from './dto/report-stats-filters.dto';
import { ActiveUser } from '@/interface/active-user.interface';
import { withAvatarPhotoUrl } from '@/modules/users/avatar-photo-limits';
import { CreateWorkLogDto } from './dto/create-work-log.dto';
import { AssignReportDto } from './dto/assign-report.dto';
import { StatusCommentDto } from './dto/status-comment.dto';
import { ReopenReportDto } from './dto/reopen-report.dto';
import * as ExcelJS from 'exceljs';
import { NotificationsService } from '../notifications/notifications.service';
import { evidencePendingCutoff } from '../upload/evidence-limits';
import {
	fullReportScope,
	isSpecialtyQueuePreview,
	specialtyQueuePreview,
} from './report-visibility';
import {
	getHeadedDepartmentIds,
	resolveHeadScopedDepartmentIds,
} from '@/common/utils/department-scope.util';

@Injectable()
export class ReportsService {
	private readonly logger = new Logger(ReportsService.name);

	constructor(
		private prisma: PrismaService,
		private readonly notificationsService: NotificationsService,
	) {}

	async create(dto: CreateReportDto, creator: ActiveUser) {
		if (!creator) {
			throw new NotFoundException('Usuario creador no encontrado.');
		}

		let targetDepartmentId: string | null = creator.departmentId ?? null;

		if (dto.departmentId !== undefined) {
			if (creator.role === Role.DEPARTMENT_HEAD) {
				const headedIds = await getHeadedDepartmentIds(
					this.prisma,
					creator.id,
				);
				if (!headedIds.includes(dto.departmentId)) {
					throw new ForbiddenException(
						'No tienes permisos para crear reportes en este departamento.',
					);
				}
				targetDepartmentId = dto.departmentId;
			} else if (creator.role === Role.MANAGER) {
				const deptExists = await this.prisma.department.findUnique({
					where: { id: dto.departmentId },
					select: { id: true },
				});
				if (!deptExists) {
					throw new NotFoundException(
						'El departamento especificado no existe.',
					);
				}
				targetDepartmentId = dto.departmentId;
			} else if (dto.departmentId !== creator.departmentId) {
				throw new ForbiddenException(
					'No tienes permisos para seleccionar el departamento del reporte.',
				);
			}
		}

		let initialStatus: ReportStatus = ReportStatus.PENDING_APPROVAL;
		let slaDeadline: Date | null = null;
		let finalPriority: Priority = dto.priority || Priority.NORMAL;
		let assignedToId: string | null = null;
		let logComment = 'Reporte registrado.';

		// Case A: The creator is a TECHNICIAN
		if (creator.role === Role.TECHNICIAN) {
			initialStatus = ReportStatus.APPROVED;
			logComment =
				'Reporte levantado por personal técnico (Omite aprobación de jefatura).';

			if (dto.autoAssign) {
				initialStatus = ReportStatus.ASSIGNED;
				assignedToId = creator.id;
				logComment =
					'Reporte levantado y auto-asignado por el técnico creador.';
			}
		}
		// Case B: The user does not have a department
		else if (!targetDepartmentId) {
			initialStatus = ReportStatus.APPROVED;
			finalPriority = Priority.LOW;
			logComment =
				'Falla registrada por usuario sin departamento activo. Enviado a cola de asignación con prioridad administrativa BAJA.';
		}
		// Case C: The report type is a service request
		else if (dto.type === ReportType.SERVICE_REQUEST) {
			initialStatus = ReportStatus.APPROVED;
			logComment =
				'Solicitud de servicio registrada (va directo al Encargado).';
		}
		// Case D: The report type is a fault
		else if (dto.type === ReportType.FAULT) {
			// ponytail: Querying department requiresApproval dynamically here saves a user database lookup entirely.
			const dept = await this.prisma.department.findUnique({
				where: { id: targetDepartmentId },
				select: { requiresApproval: true },
			});
			const bypassApproval = dept?.requiresApproval === false;

			if (bypassApproval) {
				initialStatus = ReportStatus.APPROVED;
				logComment =
					'Falla registrada. Flujo rápido activado para este departamento (Sin aprobación de Jefe).';
			} else {
				initialStatus = ReportStatus.PENDING_APPROVAL;
				slaDeadline = new Date(Date.now() + 24 * 60 * 60 * 1000);
				logComment =
					'Falla registrada. En espera de revisión y aprobación del Jefe de Departamento.';
			}
		}

		const result = await this.prisma.$transaction(async (tx) => {
			const report = await tx.report.create({
				data: {
					type: dto.type,
					category: dto.category,
					subject: dto.subject,
					sede: dto.sede,
					location: dto.location,
					description: dto.description,
					evidenceUrls: [],
					impact: dto.impact || ImpactLevel.LOW,
					priority: finalPriority,
					status: initialStatus,
					slaDeadline,
					createdById: creator.id,
					departmentId: targetDepartmentId,
					assignedToId: assignedToId,
				},
			});

			const evidenceIds = dto.evidenceIds ?? [];
			if (evidenceIds.length) {
				const account = await tx.user.findUnique({
					where: { id: creator.id },
					select: { isActive: true, role: true },
				});
				if (!account?.isActive || account.role !== creator.role) {
					throw new ForbiddenException(
						'La sesión ya no tiene acceso a la evidencia.',
					);
				}

				const cutoff = evidencePendingCutoff();
				for (const id of [...evidenceIds].sort()) {
					const { count } = await tx.reportEvidence.updateMany({
						where: {
							id,
							uploadedById: creator.id,
							reportId: null,
							createdAt: { gt: cutoff },
						},
						data: {
							reportId: report.id,
							position: evidenceIds.indexOf(id),
						},
					});
					if (count !== 1) {
						throw new BadRequestException(
							'Una imagen de evidencia ya no está disponible.',
						);
					}
				}
			}

			await tx.reportStatusHistory.create({
				data: {
					status: initialStatus,
					comment: logComment,
					reportId: report.id,
					changedById: creator.id,
				},
			});

			return { success: true, id: report.id };
		});

		const shortId = result.id.slice(0, 8).toUpperCase();
		if (
			initialStatus === ReportStatus.PENDING_APPROVAL &&
			targetDepartmentId
		) {
			await this.notifySafely(
				`department head of ${targetDepartmentId} for new pending report ${result.id}`,
				() =>
					this.notificationsService.createAndSendToDepartmentHead(
						targetDepartmentId,
						`Nueva falla pendiente de aprobación #${shortId}: ${dto.subject}`,
						result.id,
						[creator.id],
					),
			);
		} else if (initialStatus === ReportStatus.APPROVED) {
			await this.notifySafely(
				`managers for new approved report ${result.id}`,
				() =>
					this.notificationsService.createAndSendToRole(
						Role.MANAGER,
						`Nuevo reporte aprobado pendiente de asignación #${shortId}: ${dto.subject}`,
						result.id,
						[creator.id],
					),
			);
		}

		return result;
	}

	async getFaultsStats(
		user: ActiveUser,
		filters: ReportStatsFiltersDto = {},
	) {
		return this.getReportStats(ReportType.FAULT, user, filters);
	}

	async getServicesStats(
		user: ActiveUser,
		filters: ReportStatsFiltersDto = {},
	) {
		return this.getReportStats(ReportType.SERVICE_REQUEST, user, filters);
	}

	private async reportReadScope(user: ActiveUser, departmentId?: string) {
		const full = fullReportScope(user);
		const conditions: Prisma.ReportWhereInput[] = [];
		if (departmentId) {
			if (user.role === Role.DEPARTMENT_HEAD) {
				await resolveHeadScopedDepartmentIds(
					this.prisma,
					user.id,
					departmentId,
				);
			}
			conditions.push({ departmentId });
		}

		let queue: Prisma.ReportWhereInput | undefined;
		if (user.role === Role.TECHNICIAN) {
			const account = await this.prisma.user.findUnique({
				where: { id: user.id },
				select: { specialties: true },
			});
			queue = {
				type: ReportType.FAULT,
				status: ReportStatus.APPROVED,
				assignedToId: null,
				category: {
					in: getMatchingCategories(account?.specialties ?? []),
				},
			};
		}
		conditions.push(queue ? { OR: [full, queue] } : full);

		return { full, queue, where: { AND: conditions } };
	}

	private async getReportStats(
		type: ReportType,
		user: ActiveUser,
		filters: ReportStatsFiltersDto = {},
	) {
		const now = new Date();
		const listFilters: ReportFiltersDto = {
			type,
			departmentId: filters.departmentId,
			sede: filters.sede,
			period: filters.period,
		};
		this.resolvePeriod(listFilters, now);
		const { where: scopeWhere, queue } =
			await this.buildReportScopeAndWhere(listFilters, user);

		if (user.role === Role.MEMBER || user.role === Role.DEPARTMENT_HEAD) {
			const [total, inProgress, pending, resolved] = await Promise.all([
				this.prisma.report.count({ where: scopeWhere }),
				this.prisma.report.count({
					where: {
						...scopeWhere,
						status: {
							in: [
								ReportStatus.ASSIGNED,
								ReportStatus.IN_PROGRESS,
							],
						},
					},
				}),
				this.prisma.report.count({
					where: {
						...scopeWhere,
						status: ReportStatus.PENDING_APPROVAL,
					},
				}),
				this.prisma.report.count({
					where: { ...scopeWhere, status: ReportStatus.RESOLVED },
				}),
			]);
			return { total, inProgress, pending, resolved };
		}

		if (queue) {
			const assignedToId = user.id;
			const [total, assigned, inProgress, resolved] = await Promise.all([
				this.prisma.report.count({ where: scopeWhere }),
				this.prisma.report.count({
					where: {
						...scopeWhere,
						OR: [
							{ assignedToId, status: ReportStatus.ASSIGNED },
							queue,
						],
					},
				}),
				this.prisma.report.count({
					where: {
						...scopeWhere,
						assignedToId,
						status: ReportStatus.IN_PROGRESS,
					},
				}),
				this.prisma.report.count({
					where: {
						...scopeWhere,
						assignedToId,
						status: ReportStatus.RESOLVED,
					},
				}),
			]);
			return { total, assigned, inProgress, resolved };
		}

		// Manager statistics within the requested filters, when supplied.
		const thirtyDaysAgo = new Date(
			now.getTime() - 30 * 24 * 60 * 60 * 1000,
		);
		const resolvedReportsWhere: Prisma.ReportWhereInput = {
			...scopeWhere,
			status: {
				in: [ReportStatus.RESOLVED, ReportStatus.CLOSED],
			},
			...(filters.period ? {} : { updatedAt: { gte: thirtyDaysAgo } }),
		};

		// ponytail: Perform db-level aggregations and groupBy to avoid loading all reports into memory.
		const [
			total,
			pendingApproval,
			inAttention,
			resolved,
			escalated,
			statusGroups,
			priorityGroups,
			sedeGroups,
			recentResolvedReports,
		] = await Promise.all([
			this.prisma.report.count({ where: scopeWhere }),
			this.prisma.report.count({
				where: {
					...scopeWhere,
					status: ReportStatus.PENDING_APPROVAL,
				},
			}),
			this.prisma.report.count({
				where: {
					...scopeWhere,
					status: {
						in: [ReportStatus.ASSIGNED, ReportStatus.IN_PROGRESS],
					},
				},
			}),
			this.prisma.report.count({
				where: {
					...scopeWhere,
					status: {
						in: [ReportStatus.RESOLVED, ReportStatus.CLOSED],
					},
				},
			}),
			this.prisma.report.count({
				where: {
					...scopeWhere,
					status: {
						notIn: [
							ReportStatus.RESOLVED,
							ReportStatus.CLOSED,
							ReportStatus.CANCELLED,
							ReportStatus.REJECTED,
						],
					},
					slaDeadline: { lt: now },
				},
			}),
			this.prisma.report.groupBy({
				by: ['status'],
				where: scopeWhere,
				_count: { id: true },
			}),
			this.prisma.report.groupBy({
				by: ['priority'],
				where: scopeWhere,
				_count: { id: true },
			}),
			this.prisma.report.groupBy({
				by: ['sede'],
				where: scopeWhere,
				_count: { id: true },
			}),
			// Fetch resolved/closed reports scoped to the active period, or last 30 days when omitted
			this.prisma.report.findMany({
				where: resolvedReportsWhere,
				select: {
					createdAt: true,
					updatedAt: true,
				},
			}),
		]);

		// Map grouped counts from Prisma arrays to standard records/objects
		const byStatus = statusGroups.reduce(
			(acc, curr) => ({ ...acc, [curr.status]: curr._count.id }),
			{},
		);
		const byPriority = priorityGroups.reduce(
			(acc, curr) => ({ ...acc, [curr.priority]: curr._count.id }),
			{},
		);
		const bySede = sedeGroups.reduce(
			(acc, curr) => ({ ...acc, [curr.sede]: curr._count.id }),
			{},
		);

		// Calculate average resolution time for the last 30 days
		let totalResolutionTime = 0;
		for (const r of recentResolvedReports) {
			totalResolutionTime +=
				r.updatedAt.getTime() - r.createdAt.getTime();
		}
		const avgResolutionTime =
			recentResolvedReports.length > 0
				? totalResolutionTime / recentResolvedReports.length
				: 0;

		return {
			total,
			pendingApproval,
			inAttention,
			escalated,
			resolved,
			byStatus,
			byPriority,
			bySede,
			avgResolutionTime, // in milliseconds (last 30 days only)
		};
	}

	async findAll(filters: ReportFiltersDto, user: ActiveUser) {
		const { page = 1, limit = 10 } = filters;
		const skip = (page - 1) * limit;

		this.resolvePeriod(filters);
		const where = await this.buildReportWhere(filters, user);

		const [data, total] = await this.prisma.$transaction([
			this.prisma.report.findMany({
				where,
				skip,
				take: limit,
				omit: { evidenceUrls: true },
				include: {
					createdBy: {
						select: {
							id: true,
							name: true,
							email: true,
							role: true,
						},
					},
					department: {
						select: { id: true, name: true },
					},
					assignedTo: {
						select: {
							id: true,
							name: true,
							email: true,
							role: true,
						},
					},
				},
				orderBy: { createdAt: 'desc' },
			}),
			this.prisma.report.count({ where }),
		]);

		return {
			data: data.map((report) =>
				isSpecialtyQueuePreview(user, report)
					? specialtyQueuePreview(report)
					: report,
			),
			meta: {
				total,
				page,
				lastPage: Math.ceil(total / limit),
				hasNextPage: page < Math.ceil(total / limit),
				hasPreviousPage: page > 1,
			},
		};
	}

	async exportToExcel(filters: ReportFiltersDto, user: ActiveUser) {
		if (!filters.period && !filters.startDate && !filters.endDate) {
			throw new BadRequestException(
				'Debes especificar un periodo (period) o un rango de fechas (startDate/endDate) para exportar',
			);
		}

		this.resolvePeriod(filters);
		const where = await this.buildReportWhere(filters, user);

		const MAX_EXPORT_ROWS = 5000;
		const reports = await this.prisma.report.findMany({
			where,
			take: MAX_EXPORT_ROWS + 1,
			include: {
				createdBy: { select: { id: true, name: true } },
				department: { select: { id: true, name: true } },
				assignedTo: { select: { id: true, name: true } },
			},
			orderBy: { createdAt: 'desc' },
		});

		if (reports.length > MAX_EXPORT_ROWS) {
			throw new BadRequestException(
				`La exportación supera el límite de ${MAX_EXPORT_ROWS} reportes. Reduce el rango de fechas o aplica filtros.`,
			);
		}

		const workbook = new ExcelJS.Workbook();
		const worksheet = workbook.addWorksheet('Reportes');

		worksheet.columns = [
			{ header: 'ID', key: 'id', width: 12 },
			{ header: 'Tipo', key: 'type', width: 20 },
			{ header: 'Categoría', key: 'category', width: 20 },
			{ header: 'Asunto', key: 'subject', width: 25 },
			{ header: 'Sede', key: 'sede', width: 22 },
			{ header: 'Ubicación', key: 'location', width: 30 },
			{ header: 'Descripción', key: 'description', width: 40 },
			{ header: 'Estado', key: 'status', width: 18 },
			{ header: 'Prioridad', key: 'priority', width: 12 },
			{ header: 'Impacto', key: 'impact', width: 10 },
			{ header: 'Creador', key: 'creator', width: 25 },
			{ header: 'Departamento', key: 'department', width: 25 },
			{
				header: 'Técnico Asignado',
				key: 'technician',
				width: 25,
			},
			{ header: 'Fecha Creación', key: 'createdAt', width: 18 },
			{ header: 'Fecha Límite SLA', key: 'sla', width: 18 },
		];

		worksheet.getRow(1).font = { bold: true };

		worksheet.addRows(
			reports.map((r) => ({
				id: r.id.slice(0, 8),
				type: r.type,
				category: r.category,
				subject: this.sanitizeSpreadsheetCell(r.subject),
				sede: this.sanitizeSpreadsheetCell(r.sede),
				location: this.sanitizeSpreadsheetCell(r.location),
				description: this.sanitizeSpreadsheetCell(r.description),
				status: r.status,
				priority: r.priority,
				impact: r.impact,
				creator: this.sanitizeSpreadsheetCell(r.createdBy?.name),
				department: this.sanitizeSpreadsheetCell(r.department?.name),
				technician: this.sanitizeSpreadsheetCell(r.assignedTo?.name),
				createdAt: this.formatDate(r.createdAt),
				sla: r.slaDeadline ? this.formatDate(r.slaDeadline) : '',
			})),
		);

		const buffer = await workbook.xlsx.writeBuffer();
		return Buffer.from(buffer);
	}

	private sanitizeSpreadsheetCell(value: string | null | undefined): string {
		if (!value) return '';
		return /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
	}

	private async buildReportWhere(
		filters: ReportFiltersDto,
		user: ActiveUser,
	) {
		const { where } = await this.buildReportScopeAndWhere(filters, user);
		return where;
	}

	private async buildReportScopeAndWhere(
		filters: ReportFiltersDto,
		user: ActiveUser,
	) {
		const {
			search,
			type,
			status,
			priority,
			impact,
			category,
			sede,
			departmentId,
			assignedToId,
			createdById,
			startDate,
			endDate,
		} = filters;

		const { full, queue, where } = await this.reportReadScope(
			user,
			departmentId,
		);
		const conditions: Prisma.ReportWhereInput[] = [where];

		if (search) {
			conditions.push({
				OR: [
					{ subject: { contains: search, mode: 'insensitive' } },
					{ location: { contains: search, mode: 'insensitive' } },
					{
						AND: [
							full,
							{
								createdBy: {
									name: {
										contains: search,
										mode: 'insensitive',
									},
								},
							},
						],
					},
					{
						assignedTo: {
							name: { contains: search, mode: 'insensitive' },
						},
					},
					{
						department: {
							name: { contains: search, mode: 'insensitive' },
						},
					},
				],
			});
		}

		if (type) conditions.push({ type });
		if (status) {
			conditions.push({
				status: Array.isArray(status) ? { in: status } : status,
			});
		}
		if (priority) conditions.push({ priority });
		if (impact) conditions.push({ impact });
		if (category) conditions.push({ category });
		if (sede) conditions.push({ sede });
		if (assignedToId) conditions.push({ assignedToId });
		if (createdById) conditions.push(full, { createdById });

		if (startDate || endDate) {
			const dateFilter: any = {};
			if (startDate) {
				dateFilter.gte = new Date(startDate);
			}
			if (endDate) {
				const date = new Date(endDate);
				if (endDate.length === 10 && !isNaN(date.getTime())) {
					date.setUTCHours(23, 59, 59, 999);
				}
				dateFilter.lte = date;
			}
			conditions.push({ createdAt: dateFilter });
		}

		return { where: { AND: conditions }, queue };
	}

	private resolvePeriod(filters: ReportFiltersDto, now = new Date()): void {
		if (!filters.period) return;

		let start: Date;

		switch (filters.period) {
			case '7d':
				start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
				break;
			case '1m':
				start = new Date(now);
				start.setMonth(start.getMonth() - 1);
				break;
			case '6m':
				start = new Date(now);
				start.setMonth(start.getMonth() - 6);
				break;
			case '1y':
				start = new Date(now);
				start.setFullYear(start.getFullYear() - 1);
				break;
		}

		filters.startDate = start!.toISOString();
		filters.endDate = now.toISOString();
	}

	private formatDate(date: Date): string {
		const d = new Date(date);
		const dd = String(d.getDate()).padStart(2, '0');
		const mm = String(d.getMonth() + 1).padStart(2, '0');
		const yyyy = d.getFullYear();
		const hh = String(d.getHours()).padStart(2, '0');
		const min = String(d.getMinutes()).padStart(2, '0');
		return `${dd}/${mm}/${yyyy} ${hh}:${min}`;
	}

	async findOne(id: string, user: ActiveUser) {
		const { full, where } = await this.reportReadScope(user);
		const baseReport = await this.prisma.report.findUnique({
			where: { id, ...where },
			select: {
				id: true,
				type: true,
				category: true,
				subject: true,
				sede: true,
				location: true,
				status: true,
				priority: true,
				impact: true,
				createdAt: true,
				updatedAt: true,
				slaDeadline: true,
				departmentId: true,
				createdById: true,
				assignedToId: true,
				department: {
					select: { id: true, name: true },
				},
			},
		});

		if (!baseReport) {
			if (await this.prisma.report.count({ where: { id } })) {
				throw new ForbiddenException(
					'No tiene permisos para ver este reporte.',
				);
			}
			throw new NotFoundException('Reporte no encontrado');
		}
		if (isSpecialtyQueuePreview(user, baseReport)) {
			return specialtyQueuePreview(baseReport);
		}

		const report = await this.prisma.report.findUnique({
			where: { id, AND: [full] },
			omit: { evidenceUrls: true },
			include: {
				evidence: {
					select: { id: true },
					orderBy: { position: 'asc' },
				},
				createdBy: {
					select: {
						id: true,
						name: true,
						email: true,
						role: true,
						avatar: true,
						avatarPhoto: { select: { version: true } },
					},
				},
				department: {
					select: { id: true, name: true },
				},
				assignedTo: {
					select: {
						id: true,
						name: true,
						email: true,
						avatar: true,
						avatarPhoto: { select: { version: true } },
					},
				},
				statusHistory: {
					include: {
						changedBy: {
							select: {
								id: true,
								name: true,
								email: true,
								role: true,
								avatar: true,
								avatarPhoto: { select: { version: true } },
							},
						},
					},
					orderBy: { createdAt: 'asc' },
				},
				workLogs:
					user.role === Role.MANAGER || user.role === Role.TECHNICIAN
						? {
								select: {
									id: true,
									comment: true,
									requiresManagerAttention: true,
									createdAt: true,
									technician: {
										select: {
											id: true,
											name: true,
											avatar: true,
											avatarPhoto: {
												select: { version: true },
											},
										},
									},
								},
								orderBy: { createdAt: 'desc' },
							}
						: undefined,
			},
		});

		if (!report) {
			throw new ForbiddenException(
				'No tiene permisos para ver este reporte.',
			);
		}

		const { evidence, ...detail } = report;
		return {
			...detail,
			createdBy: detail.createdBy
				? withAvatarPhotoUrl(detail.createdBy)
				: detail.createdBy,
			assignedTo: detail.assignedTo
				? withAvatarPhotoUrl(detail.assignedTo)
				: detail.assignedTo,
			statusHistory: detail.statusHistory.map((entry) => ({
				...entry,
				changedBy: entry.changedBy
					? withAvatarPhotoUrl(entry.changedBy)
					: entry.changedBy,
			})),
			workLogs: detail.workLogs?.map((entry) => {
				const withTech = entry as typeof entry & {
					technician?: {
						id: string;
						name: string;
						avatar: Prisma.JsonValue | null;
						avatarPhoto?: { version: string } | null;
					} | null;
				};
				return {
					...withTech,
					technician: withTech.technician
						? withAvatarPhotoUrl(withTech.technician)
						: withTech.technician,
				};
			}),
			evidenceUrls: evidence.map(
				({ id: evidenceId }) => `/upload/evidence/${id}/${evidenceId}`,
			),
		};
	}

	async approve(id: string, dto: ApproveReportDto, user: ActiveUser) {
		const report = await this.prisma.report.findUnique({
			where: { id },
		});

		if (!report) {
			throw new NotFoundException('Reporte no encontrado');
		}

		if (report.status !== ReportStatus.PENDING_APPROVAL) {
			throw new BadRequestException(
				'El reporte no está en estado pendiente de aprobación.',
			);
		}

		if (user.role !== Role.DEPARTMENT_HEAD && user.role !== Role.MANAGER) {
			throw new ForbiddenException(
				'No tienes permisos para aprobar este reporte.',
			);
		}

		if (user.role === Role.DEPARTMENT_HEAD) {
			await this.ensureHeadOwnsReportDepartment(
				user.id,
				report.departmentId,
			);
		}

		// ponytail: Perform conditional update inside transaction to guarantee atomicity with ReportStatusHistory.
		await this.prisma.$transaction(async (tx) => {
			const { count } = await tx.report.updateMany({
				where: { id, status: ReportStatus.PENDING_APPROVAL },
				data: { status: ReportStatus.APPROVED },
			});

			if (count !== 1) {
				throw new ConflictException(
					'El reporte ya no está en estado pendiente de aprobación.',
				);
			}

			await tx.reportStatusHistory.create({
				data: {
					status: ReportStatus.APPROVED,
					comment: dto.comment || 'Reporte aprobado.',
					reportId: id,
					changedById: user.id,
				},
			});
		});

		const shortId = report.id.slice(0, 8).toUpperCase();
		const notifiedIds = new Set<string>([user.id]);
		if (report.createdById && !notifiedIds.has(report.createdById)) {
			notifiedIds.add(report.createdById);
			await this.notifySafely(
				`creator ${report.createdById} for approval of report ${report.id}`,
				() =>
					this.notificationsService.createAndSend(
						report.createdById,
						`Tu reporte #${shortId} fue aprobado.`,
						report.id,
					),
			);
		}
		await this.notifySafely(
			`managers for approval of report ${report.id}`,
			() =>
				this.notificationsService.createAndSendToRole(
					Role.MANAGER,
					`Reporte aprobado listo para asignación #${shortId}.`,
					report.id,
					[...notifiedIds],
				),
		);

		return { success: true };
	}

	async reject(id: string, dto: RejectReportDto, user: ActiveUser) {
		const report = await this.prisma.report.findUnique({
			where: { id },
		});

		if (!report) {
			throw new NotFoundException('Reporte no encontrado');
		}

		if (
			report.status === ReportStatus.PENDING_APPROVAL ||
			report.status === ReportStatus.APPROVED
		) {
			if (
				user.role !== Role.DEPARTMENT_HEAD &&
				user.role !== Role.MANAGER
			) {
				throw new ForbiddenException(
					'No tienes permisos para rechazar este reporte.',
				);
			}
			if (user.role === Role.DEPARTMENT_HEAD) {
				if (report.status !== ReportStatus.PENDING_APPROVAL) {
					throw new ForbiddenException(
						'No tienes permisos para rechazar un reporte ya aprobado.',
					);
				}
				await this.ensureHeadOwnsReportDepartment(
					user.id,
					report.departmentId,
				);
			}
		} else {
			throw new BadRequestException(
				'El reporte no se puede rechazar en su estado actual.',
			);
		}

		// ponytail: Perform conditional update inside transaction to guarantee atomicity with ReportStatusHistory.
		await this.prisma.$transaction(async (tx) => {
			const { count } = await tx.report.updateMany({
				where: { id, status: report.status },
				data: { status: ReportStatus.REJECTED },
			});

			if (count !== 1) {
				throw new ConflictException(
					'El reporte ya no se puede rechazar en su estado actual.',
				);
			}

			await tx.reportStatusHistory.create({
				data: {
					status: ReportStatus.REJECTED,
					comment: dto.comment,
					reportId: id,
					changedById: user.id,
				},
			});
		});

		if (report.createdById && report.createdById !== user.id) {
			const shortId = report.id.slice(0, 8).toUpperCase();
			await this.notifySafely(
				`creator ${report.createdById} for rejection of report ${report.id}`,
				() =>
					this.notificationsService.createAndSend(
						report.createdById,
						`Tu reporte #${shortId} fue rechazado: ${dto.comment}`,
						report.id,
					),
			);
		}

		return { success: true };
	}

	async addWorkLog(
		reportId: string,
		dto: CreateWorkLogDto,
		user: ActiveUser,
	) {
		const report = await this.prisma.$transaction(async (tx) => {
			const current = await tx.report.findUnique({
				where: { id: reportId },
			});

			if (!current) {
				throw new NotFoundException('Reporte no encontrado');
			}

			if (
				current.status !== ReportStatus.ASSIGNED &&
				current.status !== ReportStatus.IN_PROGRESS
			) {
				throw new BadRequestException(
					'El reporte no se puede modificar en su estado actual.',
				);
			}

			if (current.assignedToId !== user.id) {
				throw new ForbiddenException(
					'No tienes permisos para agregar un registro de trabajo a este reporte.',
				);
			}

			await tx.workLog.create({
				data: {
					comment: dto.comment,
					requiresManagerAttention: Boolean(
						dto.requiresManagerAttention,
					),
					reportId,
					technicianId: user.id,
				},
			});

			return current;
		});

		if (dto.requiresManagerAttention) {
			const shortId = report.id.slice(0, 8).toUpperCase();
			await this.notifySafely(
				`managers for work log on report ${report.id}`,
				() =>
					this.notificationsService.createAndSendToRole(
						Role.MANAGER,
						`Nuevo comentario en el reporte #${shortId}: ${dto.comment}`,
						report.id,
						[user.id],
					),
			);
		}

		return { success: true };
	}

	async assign(id: string, dto: AssignReportDto, user: ActiveUser) {
		const report = await this.prisma.report.findUnique({
			where: { id },
		});

		if (!report) {
			throw new NotFoundException('Reporte no encontrado');
		}

		if (report.status !== ReportStatus.APPROVED) {
			throw new BadRequestException(
				'El reporte debe estar aprobado para poder asignarse.',
			);
		}

		const technician = await this.prisma.user.findUnique({
			where: { id: dto.assignedToId },
		});

		if (
			!technician ||
			technician.role !== Role.TECHNICIAN ||
			!technician.isActive
		) {
			throw new BadRequestException(
				'El usuario asignado debe ser un técnico activo válido.',
			);
		}

		await this.prisma.$transaction(async (tx) => {
			const { count } = await tx.report.updateMany({
				where: { id, status: ReportStatus.APPROVED },
				data: {
					status: ReportStatus.ASSIGNED,
					assignedToId: dto.assignedToId,
				},
			});

			if (count !== 1) {
				throw new ConflictException(
					'El reporte ya no está aprobado para poder asignarse.',
				);
			}

			await tx.reportStatusHistory.create({
				data: {
					status: ReportStatus.ASSIGNED,
					comment: dto.comment || 'Reporte asignado a un técnico.',
					reportId: id,
					changedById: user.id,
				},
			});
		});

		const shortId = report.id.slice(0, 8).toUpperCase();
		const notifiedIds = new Set<string>([user.id]);
		if (!notifiedIds.has(dto.assignedToId)) {
			notifiedIds.add(dto.assignedToId);
			await this.notifySafely(
				`technician ${dto.assignedToId} for assignment on report ${report.id}`,
				() =>
					this.notificationsService.createAndSend(
						dto.assignedToId,
						'¡Se te ha asignado un nuevo reporte!',
						report.id,
					),
			);
		}
		if (report.createdById && !notifiedIds.has(report.createdById)) {
			notifiedIds.add(report.createdById);
			await this.notifySafely(
				`creator ${report.createdById} for assignment on report ${report.id}`,
				() =>
					this.notificationsService.createAndSend(
						report.createdById,
						`Tu reporte #${shortId} fue asignado a un técnico.`,
						report.id,
					),
			);
		}

		return { success: true };
	}

	async reassign(id: string, dto: AssignReportDto, user: ActiveUser) {
		const report = await this.prisma.report.findUnique({
			where: { id },
			include: {
				assignedTo: { select: { name: true } },
			},
		});

		if (!report) {
			throw new NotFoundException('Reporte no encontrado');
		}

		if (
			report.status !== ReportStatus.APPROVED &&
			report.status !== ReportStatus.ASSIGNED &&
			report.status !== ReportStatus.IN_PROGRESS
		) {
			throw new BadRequestException(
				'El reporte no se puede reasignar en su estado actual.',
			);
		}

		const technician = await this.prisma.user.findUnique({
			where: { id: dto.assignedToId },
		});

		if (
			!technician ||
			technician.role !== Role.TECHNICIAN ||
			!technician.isActive
		) {
			throw new BadRequestException(
				'El usuario asignado debe ser un técnico activo válido.',
			);
		}

		const previousOwner =
			report.assignedTo?.name ??
			(report.assignedToId ? report.assignedToId : 'sin asignar');
		const nextOwner = technician.name || dto.assignedToId;
		const ownerTrail = `Reasignado de ${previousOwner} a ${nextOwner}.`;
		const historyComment = dto.comment
			? `${dto.comment} (${ownerTrail})`
			: ownerTrail;

		await this.prisma.$transaction(async (tx) => {
			const { count } = await tx.report.updateMany({
				where: {
					id,
					status: report.status,
					assignedToId: report.assignedToId,
				},
				data: {
					status: ReportStatus.ASSIGNED,
					assignedToId: dto.assignedToId,
				},
			});

			if (count !== 1) {
				throw new ConflictException(
					'El reporte fue modificado por otra operación y no se pudo reasignar.',
				);
			}

			await tx.reportStatusHistory.create({
				data: {
					status: ReportStatus.ASSIGNED,
					comment: historyComment,
					reportId: id,
					changedById: user.id,
				},
			});
		});

		const shortId = report.id.slice(0, 8).toUpperCase();
		if (dto.assignedToId !== user.id) {
			await this.notifySafely(
				`technician ${dto.assignedToId} for reassignment on report ${report.id}`,
				() =>
					this.notificationsService.createAndSend(
						dto.assignedToId,
						'Se te ha reasignado un reporte.',
						report.id,
					),
			);
		}
		if (
			report.assignedToId &&
			report.assignedToId !== dto.assignedToId &&
			report.assignedToId !== user.id
		) {
			await this.notifySafely(
				`displaced technician ${report.assignedToId} for reassignment on report ${report.id}`,
				() =>
					this.notificationsService.createAndSend(
						report.assignedToId!,
						`Reporte reasignado a otro técnico (#${shortId}).`,
					),
			);
		}

		return { success: true };
	}

	async start(id: string, dto: StatusCommentDto, user: ActiveUser) {
		const report = await this.prisma.report.findUnique({
			where: { id },
		});

		if (!report) {
			throw new NotFoundException('Reporte no encontrado');
		}

		if (report.status !== ReportStatus.ASSIGNED) {
			throw new BadRequestException(
				'El reporte debe estar en estado ASIGNADO para iniciar el trabajo.',
			);
		}

		if (user.role !== Role.MANAGER && report.assignedToId !== user.id) {
			throw new ForbiddenException(
				'No tienes permisos para iniciar el trabajo en este reporte.',
			);
		}

		return this.prisma.$transaction(async (tx) => {
			const { count } = await tx.report.updateMany({
				where: {
					id,
					status: ReportStatus.ASSIGNED,
					...(user.role !== Role.MANAGER
						? { assignedToId: user.id }
						: {}),
				},
				data: { status: ReportStatus.IN_PROGRESS },
			});

			if (count !== 1) {
				throw new ConflictException(
					'El reporte ya no está disponible para iniciar el trabajo.',
				);
			}

			await tx.reportStatusHistory.create({
				data: {
					status: ReportStatus.IN_PROGRESS,
					comment: dto.comment || 'Mantenimiento iniciado.',
					reportId: id,
					changedById: user.id,
				},
			});

			return { success: true };
		});
	}

	async resolve(id: string, dto: StatusCommentDto, user: ActiveUser) {
		const report = await this.prisma.report.findUnique({
			where: { id },
		});

		if (!report) {
			throw new NotFoundException('Reporte no encontrado');
		}

		if (report.status !== ReportStatus.IN_PROGRESS) {
			throw new BadRequestException(
				'El reporte debe estar en estado EN PROGRESO para marcarlo como resuelto.',
			);
		}

		if (user.role !== Role.MANAGER && report.assignedToId !== user.id) {
			throw new ForbiddenException(
				'No tienes permisos para marcar este reporte como resuelto.',
			);
		}

		await this.prisma.$transaction(async (tx) => {
			const { count } = await tx.report.updateMany({
				where: {
					id,
					status: ReportStatus.IN_PROGRESS,
					...(user.role !== Role.MANAGER
						? { assignedToId: user.id }
						: {}),
				},
				data: { status: ReportStatus.RESOLVED },
			});

			if (count !== 1) {
				throw new ConflictException(
					'El reporte ya no está en progreso para marcarlo como resuelto.',
				);
			}

			await tx.reportStatusHistory.create({
				data: {
					status: ReportStatus.RESOLVED,
					comment: dto.comment || 'Reporte resuelto por el técnico.',
					reportId: id,
					changedById: user.id,
				},
			});
		});

		const shortId = report.id.slice(0, 8).toUpperCase();
		const notifiedIds = new Set<string>([user.id]);
		if (report.createdById && !notifiedIds.has(report.createdById)) {
			notifiedIds.add(report.createdById);
			await this.notifySafely(
				`creator ${report.createdById} for resolution of report ${report.id}`,
				() =>
					this.notificationsService.createAndSend(
						report.createdById,
						`Tu reporte #${shortId} fue marcado como resuelto.`,
						report.id,
					),
			);
		}
		await this.notifySafely(
			`managers for resolution of report ${report.id}`,
			() =>
				this.notificationsService.createAndSendToRole(
					Role.MANAGER,
					`El reporte #${shortId} fue marcado como resuelto y está pendiente de verificación.`,
					report.id,
					[...notifiedIds],
				),
		);

		return { success: true };
	}

	async close(id: string, dto: StatusCommentDto, user: ActiveUser) {
		const report = await this.prisma.report.findUnique({
			where: { id },
		});

		if (!report) {
			throw new NotFoundException('Reporte no encontrado');
		}

		if (report.status !== ReportStatus.RESOLVED) {
			throw new BadRequestException(
				'El reporte debe estar en estado RESUELTO para poder cerrarse.',
			);
		}

		if (user.role !== Role.MANAGER) {
			throw new ForbiddenException(
				'No tienes permisos para cerrar este reporte.',
			);
		}

		await this.prisma.$transaction(async (tx) => {
			const { count } = await tx.report.updateMany({
				where: { id, status: ReportStatus.RESOLVED },
				data: { status: ReportStatus.CLOSED },
			});

			if (count !== 1) {
				throw new ConflictException(
					'El reporte ya no está en estado resuelto para poder cerrarse.',
				);
			}

			await tx.reportStatusHistory.create({
				data: {
					status: ReportStatus.CLOSED,
					comment: dto.comment || 'Reporte verificado y cerrado.',
					reportId: id,
					changedById: user.id,
				},
			});
		});

		if (report.createdById && report.createdById !== user.id) {
			const shortId = report.id.slice(0, 8).toUpperCase();
			await this.notifySafely(
				`creator ${report.createdById} for closure of report ${report.id}`,
				() =>
					this.notificationsService.createAndSend(
						report.createdById,
						`Tu reporte #${shortId} fue verificado y cerrado.`,
						report.id,
					),
			);
		}

		return { success: true };
	}

	async reopen(id: string, dto: ReopenReportDto, user: ActiveUser) {
		const report = await this.prisma.report.findUnique({
			where: { id },
		});

		if (!report) {
			throw new NotFoundException('Reporte no encontrado');
		}

		if (report.status !== ReportStatus.RESOLVED) {
			throw new BadRequestException(
				'El reporte debe estar en estado RESUELTO para poder reabrirse.',
			);
		}

		if (user.role !== Role.MANAGER) {
			throw new ForbiddenException(
				'No tienes permisos para reabrir este reporte.',
			);
		}

		const comment = dto?.comment?.trim();
		if (!comment || comment.length < 5 || comment.length > 500) {
			throw new BadRequestException(
				'El motivo de la reapertura es obligatorio y debe tener entre 5 y 500 caracteres.',
			);
		}

		await this.prisma.$transaction(async (tx) => {
			const { count } = await tx.report.updateMany({
				where: { id, status: ReportStatus.RESOLVED },
				data: { status: ReportStatus.IN_PROGRESS },
			});

			if (count !== 1) {
				throw new ConflictException(
					'El reporte ya no está en estado resuelto para poder reabrirse.',
				);
			}

			await tx.reportStatusHistory.create({
				data: {
					status: ReportStatus.IN_PROGRESS,
					comment,
					reportId: id,
					changedById: user.id,
				},
			});
		});

		if (report.assignedToId && report.assignedToId !== user.id) {
			const shortId = report.id.slice(0, 8).toUpperCase();
			await this.notifySafely(
				`technician ${report.assignedToId} for reopen on report ${report.id}`,
				() =>
					this.notificationsService.createAndSend(
						report.assignedToId!,
						`El reporte #${shortId} fue reabierto: ${comment}`,
						report.id,
					),
			);
		}

		return { success: true };
	}

	async cancel(id: string, dto: StatusCommentDto, user: ActiveUser) {
		const report = await this.prisma.report.findUnique({
			where: { id },
		});

		if (!report) {
			throw new NotFoundException('Reporte no encontrado');
		}

		if (
			report.status !== ReportStatus.PENDING_APPROVAL &&
			report.status !== ReportStatus.APPROVED
		) {
			throw new BadRequestException(
				'El reporte no se puede cancelar en su estado actual.',
			);
		}

		if (user.role !== Role.MANAGER) {
			if (report.createdById !== user.id) {
				throw new ForbiddenException(
					'No tienes permisos para cancelar este reporte.',
				);
			}

			if (report.status !== ReportStatus.PENDING_APPROVAL) {
				throw new BadRequestException(
					'El creador solo puede cancelar el reporte si está en estado pendiente de aprobación.',
				);
			}
		}

		await this.prisma.$transaction(async (tx) => {
			const { count } = await tx.report.updateMany({
				where: {
					id,
					status: report.status,
					...(user.role !== Role.MANAGER
						? { createdById: user.id }
						: {}),
				},
				data: { status: ReportStatus.CANCELLED },
			});

			if (count !== 1) {
				throw new ConflictException(
					'El reporte ya no se puede cancelar en su estado actual.',
				);
			}

			await tx.reportStatusHistory.create({
				data: {
					status: ReportStatus.CANCELLED,
					comment: dto.comment || 'Reporte cancelado.',
					reportId: id,
					changedById: user.id,
				},
			});
		});

		const shortId = report.id.slice(0, 8).toUpperCase();
		const notifiedIds = new Set<string>([user.id]);
		if (report.createdById && !notifiedIds.has(report.createdById)) {
			notifiedIds.add(report.createdById);
			await this.notifySafely(
				`creator ${report.createdById} for cancellation of report ${report.id}`,
				() =>
					this.notificationsService.createAndSend(
						report.createdById,
						`Tu reporte #${shortId} fue cancelado.`,
						report.id,
					),
			);
		}
		if (
			report.status === ReportStatus.PENDING_APPROVAL &&
			report.departmentId
		) {
			await this.notifySafely(
				`department head of ${report.departmentId} for cancellation of report ${report.id}`,
				() =>
					this.notificationsService.createAndSendToDepartmentHead(
						report.departmentId!,
						`El reporte #${shortId} pendiente de aprobación fue cancelado.`,
						report.id,
						[...notifiedIds],
					),
			);
		}

		return { success: true };
	}

	async updatePriority(id: string, dto: UpdatePriorityDto, user: ActiveUser) {
		const report = await this.prisma.report.findUnique({
			where: { id },
		});

		if (!report) {
			throw new NotFoundException('Reporte no encontrado');
		}

		if (user.role !== Role.MANAGER) {
			throw new ForbiddenException(
				'No tienes permisos para cambiar la prioridad de este reporte.',
			);
		}

		return this.prisma.$transaction(async (tx) => {
			const { count } = await tx.report.updateMany({
				where: {
					id,
					priority: report.priority,
					status: report.status,
				},
				data: { priority: dto.priority },
			});

			if (count !== 1) {
				throw new ConflictException(
					'El reporte fue modificado por otra operación y no se pudo actualizar la prioridad.',
				);
			}

			await tx.reportStatusHistory.create({
				data: {
					status: report.status,
					comment: `Prioridad cambiada de ${report.priority} a ${dto.priority}.`,
					reportId: id,
					changedById: user.id,
				},
			});

			return tx.report.findUnique({
				where: { id },
				omit: { evidenceUrls: true },
			});
		});
	}

	private async ensureHeadOwnsReportDepartment(
		headUserId: string,
		reportDepartmentId: string | null,
	) {
		const headedIds = await getHeadedDepartmentIds(this.prisma, headUserId);
		if (!reportDepartmentId || !headedIds.includes(reportDepartmentId)) {
			throw new ForbiddenException(
				'No tienes permisos sobre los reportes de otros departamentos.',
			);
		}
	}

	private async notifySafely(context: string, fn: () => Promise<unknown>) {
		try {
			await fn();
		} catch (err) {
			this.logger.warn(
				`Failed to notify ${context}: ${err instanceof Error ? err.message : String(err)}`,
			);
		}
	}
}
