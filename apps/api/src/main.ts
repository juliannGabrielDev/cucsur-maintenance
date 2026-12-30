import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import {
	buildCorsOriginCallback,
	parseAllowedOrigins,
	parseTrustProxy,
	validateRuntimeConfig,
} from './common/config/runtime-config';

async function bootstrap() {
	validateRuntimeConfig();

	const app = await NestFactory.create(AppModule);
	const trustProxy = parseTrustProxy();
	if (trustProxy !== undefined) {
		app.getHttpAdapter().getInstance().set('trust proxy', trustProxy);
	}
	app.setGlobalPrefix('api');

	app.useGlobalPipes(
		new ValidationPipe({
			whitelist: true,
			forbidNonWhitelisted: true,
			transform: true,
		}),
	);

	const allowedOrigins = parseAllowedOrigins();
	app.enableCors({
		origin: buildCorsOriginCallback(allowedOrigins),
		methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
		allowedHeaders: 'Content-Type, Authorization, X-Refresh-Token',
		exposedHeaders: 'X-Total, X-Created, X-Failed, Content-Disposition',
		credentials: true,
	});

	await app.listen(process.env.PORT ?? 3000, '0.0.0.0');
}
bootstrap();
