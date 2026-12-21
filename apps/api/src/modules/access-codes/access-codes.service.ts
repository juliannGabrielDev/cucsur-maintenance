import {
	BadRequestException,
	ConflictException,
	Injectable,
	NotFoundException,
} from '@nestjs/common';
import { CreateAccessCodeDto } from './dto/create-access-code.dto';
import { UpdateAccessCodeDto } from './dto/update-access-code.dto';
import { AccessCodeFiltersDto } from './dto/access-code-filters.dto';
import { PrismaService } from '@/prisma/prisma.service';
import { AccessCodeRole, Prisma } from '@prisma/client';

@Injectable()
export class AccessCodesService {
	constructor(private prisma: PrismaService) {}

	async getStats() {
		const [total, departmentHeads, technicians, expired] =
			await Promise.all([
				this.prisma.accessCode.count(),
				this.prisma.accessCode.count({
					where: { role: AccessCodeRole.DEPARTMENT_HEAD },
				}),
				this.prisma.accessCode.count({
					where: { role: AccessCodeRole.TECHNICIAN },
				}),
				this.prisma.accessCode.count({
					where: { expiresAt: { lt: new Date() } },
				}),
			]);

		return {
			total,
			forDepartmentHeads: departmentHeads,
			forTechnicians: technicians,
			expired,
		};
	}

	async create(dto: CreateAccessCodeDto) {
		const { role } = dto;

		return this.prisma.accessCode.create({
			data: {
				role,
				expiresAt: new Date(dto.expiresAt),
				maxUses:
					role === AccessCodeRole.DEPARTMENT_HEAD ? 1 : dto.maxUses,
				departmentId: this.invitationDepartment(role, dto.departmentId),
			},
		});
	}

	private invitationDepartment(
		role: AccessCodeRole,
		departmentId?: string | null,
	) {
		if (role === AccessCodeRole.TECHNICIAN) return null;
		if (!departmentId) {
			throw new BadRequestException(
				'El departamento es obligatorio para los jefes de departamento',
			);
		}
		return departmentId;
	}

	async findAll(filters: AccessCodeFiltersDto) {
		const {
			page = 1,
			limit = 10,
			search,
			role,
			startDate,
			endDate,
			expiryStartDate,
			expiryEndDate,
		} = filters;
		const skip = (page - 1) * limit;

		const conditions: any[] = [];

		if (search) {
			conditions.push({
				OR: [
					{ code: { contains: search, mode: 'insensitive' } },
					{
						department: {
							name: { contains: search, mode: 'insensitive' },
						},
					},
				],
			});
		}

		if (role) {
			conditions.push({ role });
		}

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

		if (expiryStartDate || expiryEndDate) {
			const dateFilter: any = {};
			if (expiryStartDate) {
				dateFilter.gte = new Date(expiryStartDate);
			}
			if (expiryEndDate) {
				const date = new Date(expiryEndDate);
				if (expiryEndDate.length === 10 && !isNaN(date.getTime())) {
					date.setUTCHours(23, 59, 59, 999);
				}
				dateFilter.lte = date;
			}
			conditions.push({ expiresAt: dateFilter });
		}

		const where = conditions.length > 0 ? { AND: conditions } : {};

		const [data, total] = await this.prisma.$transaction([
			this.prisma.accessCode.findMany({
				where,
				skip,
				take: limit,
				include: {
					department: {
						select: { id: true, name: true },
					},
				},
				orderBy: { createdAt: 'desc' },
			}),
			this.prisma.accessCode.count({ where }),
		]);

		return {
			data,
			meta: {
				total,
				page,
				lastPage: Math.ceil(total / limit),
				hasNextPage: page < Math.ceil(total / limit),
				hasPreviousPage: page > 1,
			},
		};
	}

	async findOne(id: string) {
		const accessCode = await this.prisma.accessCode.findUnique({
			where: { id },
		});

		if (!accessCode) {
			throw new NotFoundException(`Access code with id ${id} not found`);
		}
		return accessCode;
	}

	async update(id: string, dto: UpdateAccessCodeDto) {
		const current = await this.findOne(id);
		const role = dto.role ?? current.role;
		const departmentId = this.invitationDepartment(
			role,
			dto.departmentId ?? current.departmentId,
		);

		try {
			return await this.prisma.accessCode.update({
				where: {
					id,
					role: current.role,
					departmentId: current.departmentId,
				},
				data: {
					role,
					departmentId,
					maxUses:
						role === AccessCodeRole.DEPARTMENT_HEAD
							? 1
							: (dto.maxUses ?? undefined),
					expiresAt: dto.expiresAt
						? new Date(dto.expiresAt)
						: undefined,
				},
			});
		} catch (error) {
			if (
				error instanceof Prisma.PrismaClientKnownRequestError &&
				error.code === 'P2025'
			) {
				throw new ConflictException(
					'La clave cambió mientras se actualizaba. Vuelve a cargarla.',
				);
			}
			throw error;
		}
	}

	async remove(id: string) {
		try {
			await this.prisma.accessCode.delete({
				where: { id },
			});

			return {
				message: `Access code with id ${id} has been deleted`,
			};
		} catch {
			throw new NotFoundException(`Access code with id ${id} not found`);
		}
	}
}
