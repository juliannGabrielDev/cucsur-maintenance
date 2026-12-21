import {
	BadRequestException,
	ForbiddenException,
	Injectable,
	NotFoundException,
} from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { Prisma } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import sharp from 'sharp';
import type { ActiveUser } from '@/interface/active-user.interface';
import { PrismaService } from '@/prisma/prisma.service';
import { fullReportScope } from '../reports/report-visibility';
import { evidencePendingCutoff, MAX_EVIDENCE_BYTES } from './evidence-limits';

@Injectable()
export class UploadService {
	constructor(private readonly prisma: PrismaService) {}

	async stage(files: Express.Multer.File[], user: ActiveUser) {
		await this.requireActiveUser(user);
		if (!files?.length) {
			throw new BadRequestException(
				'No se han enviado imágenes de evidencia.',
			);
		}

		const pending: Prisma.ReportEvidenceCreateManyInput[] = [];
		for (const [position, file] of files.entries()) {
			pending.push({
				id: randomUUID(),
				uploadedById: user.id,
				bytes: await this.normalizeImage(file.buffer),
				position,
			});
		}

		await this.prisma.reportEvidence.createMany({ data: pending });
		return { ids: pending.map(({ id }) => id) };
	}

	async getEvidence(reportId: string, evidenceId: string, user: ActiveUser) {
		const role = await this.requireActiveUser(user);
		const evidence = await this.prisma.reportEvidence.findFirst({
			where: {
				id: evidenceId,
				report: {
					id: reportId,
					...fullReportScope({ id: user.id, role }),
				},
			},
			select: { bytes: true },
		});
		if (!evidence) {
			throw new NotFoundException('Evidencia no encontrada.');
		}
		return Buffer.from(evidence.bytes);
	}

	@Cron(CronExpression.EVERY_HOUR)
	async removeExpiredUploads() {
		await this.prisma.reportEvidence.deleteMany({
			where: {
				reportId: null,
				createdAt: { lte: evidencePendingCutoff() },
			},
		});
	}

	private async requireActiveUser(user: ActiveUser) {
		const account = await this.prisma.user.findUnique({
			where: { id: user.id },
			select: { isActive: true, role: true },
		});
		if (!account?.isActive || account.role !== user.role) {
			throw new ForbiddenException(
				'La sesión ya no tiene acceso a la evidencia.',
			);
		}
		return account.role;
	}

	private async normalizeImage(input: Buffer) {
		try {
			const image = sharp(input, {
				limitInputPixels: 16_000_000,
				failOn: 'warning',
			});
			const { format, pages } = await image.metadata();
			if (
				(format !== 'jpeg' && format !== 'png' && format !== 'webp') ||
				(pages ?? 1) > 1
			) {
				throw new Error('Unsupported evidence image');
			}

			const bytes = await image
				.rotate()
				.resize({
					width: 1920,
					height: 1920,
					fit: 'inside',
					withoutEnlargement: true,
				})
				.webp({ quality: 85 })
				.toBuffer();
			if (bytes.length > MAX_EVIDENCE_BYTES) {
				throw new Error(
					'Normalized image exceeds the evidence byte limit',
				);
			}
			return Uint8Array.from(bytes);
		} catch {
			throw new BadRequestException(
				'La evidencia debe ser una imagen JPG, PNG o WEBP válida.',
			);
		}
	}
}
