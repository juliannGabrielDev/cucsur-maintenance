import { Module } from '@nestjs/common';
import { AccessCodesService } from './access-codes.service';
import { AccessCodesController } from './access-codes.controller';
import { AccessCodeAdminGuard } from './access-code-admin.guard';

@Module({
	controllers: [AccessCodesController],
	providers: [AccessCodesService, AccessCodeAdminGuard],
})
export class AccessCodesModule {}
