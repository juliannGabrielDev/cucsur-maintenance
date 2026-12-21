import {
	Controller,
	Get,
	Header,
	Param,
	Post,
	StreamableFile,
	UseGuards,
	UseInterceptors,
	UploadedFiles,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import {
	ApiBearerAuth,
	ApiConsumes,
	ApiOperation,
	ApiTags,
} from '@nestjs/swagger';
import { memoryStorage } from 'multer';
import { AuthGuard } from '@/common/guards/auth.guard';
import { GetUser } from '@/common/decorators/get-user.decorator';
import type { ActiveUser } from '@/interface/active-user.interface';
import { MAX_EVIDENCE_BYTES, MAX_EVIDENCE_FILES } from './evidence-limits';
import { UploadService } from './upload.service';

@ApiTags('Upload')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('upload')
export class UploadController {
	constructor(private readonly uploads: UploadService) {}

	@Post()
	@ApiConsumes('multipart/form-data')
	@ApiOperation({
		summary: 'Subir hasta 2 imágenes de evidencia para un reporte',
	})
	@UseInterceptors(
		FilesInterceptor('files', MAX_EVIDENCE_FILES, {
			storage: memoryStorage(),
			limits: {
				fileSize: MAX_EVIDENCE_BYTES,
				files: MAX_EVIDENCE_FILES,
				fields: 0,
			},
		}),
	)
	stage(
		@UploadedFiles() files: Express.Multer.File[],
		@GetUser() user: ActiveUser,
	) {
		return this.uploads.stage(files, user);
	}

	@Get('evidence/:reportId/:evidenceId')
	@Header('Cache-Control', 'private, no-store')
	@Header('X-Content-Type-Options', 'nosniff')
	async getEvidence(
		@Param('reportId') reportId: string,
		@Param('evidenceId') evidenceId: string,
		@GetUser() user: ActiveUser,
	) {
		const bytes = await this.uploads.getEvidence(
			reportId,
			evidenceId,
			user,
		);
		return new StreamableFile(bytes, { type: 'image/webp' });
	}
}
