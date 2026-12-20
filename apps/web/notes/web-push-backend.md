# Web Push en el backend (NestJS)

Guía para implementar notificaciones push reales (Web Push Protocol + VAPID) en la API de NestJS, de forma que al usuario le llegue una notificación del sistema operativo aunque la app web esté cerrada.

> Esta guía cubre **solo el backend**. El frontend (Nuxt + PWA) registra el Service Worker, pide permiso, se suscribe y muestra la notificación. Aquí se explica qué debe exponer y enviar el API.

---

## 1. Arquitectura: socket vs. push

No son alternativas, son complementarios. Ambos canales conviven:

|             | WebSocket (ya implementado)                 | Web Push (esta guía)               |
| ----------- | ------------------------------------------- | ---------------------------------- |
| App abierta | Sí                                          | Sí                                 |
| App cerrada | No                                          | Sí                                 |
| Dirección   | Bidireccional                               | Solo servidor → cliente            |
| Uso         | Actualizar UI en vivo (lista, badge, toast) | Notificación del sistema operativo |
| Garantía    | Inmediato si hay conexión                   | Best-effort, no garantizado        |
| Permisos    | Ninguno                                     | Requiere permiso + HTTPS + SW      |

Flujo recomendado:

1. El backend crea la notificación y la emite por **socket** (comportamiento actual).
2. Además, envía un **web push** a las suscripciones del usuario.
3. Si el usuario tiene un socket activo, se **omite** el push para evitar duplicados (ver sección 10).
4. Al hacer clic en la notificación, el Service Worker abre la app y el socket reconecta/sincroniza el estado.

```
[Nest] --web-push--> [Push Service (FCM / Mozilla / APNs)] --> [Service Worker] --> Notificación SO
```

---

## 2. Requisitos previos

- HTTPS en producción (en `localhost` funciona sin HTTPS).
- El frontend debe ser una PWA con Service Worker propio (`injectManifest`), no el `generateSW` por defecto.
- iOS 16.4+ y la PWA **instalada** en la pantalla de inicio para recibir push.
- Node 18+ (recomendado 20+).

---

## 3. Generar las claves VAPID

Se generan **una sola vez** por proyecto y se guardan como secretos:

```bash
npx web-push generate-vapid-keys
```

Salida de ejemplo:

```
Public Key:  BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U
Private Key: UUxI4O8-FbRouAevSmBQ6o18hgokvkYXhIWtUMt0zM
```

- La **pública** también la necesita el frontend (`applicationServerKey`).
- La **privada** nunca sale del backend ni se commitea.

### Variables de entorno

```env
VAPID_SUBJECT=mailto:soporte@tudominio.com
VAPID_PUBLIC_KEY=BEl62iUYgUivxIkv69yViEuiBIa-...
VAPID_PRIVATE_KEY=UUxI4O8-FbRouAevSmBQ6o18hgok...
```

`VAPID_SUBJECT` debe ser una URL o un `mailto:` de contacto.

---

## 4. Instalar dependencias

```bash
pnpm add web-push
pnpm add -D @types/web-push
```

`web-push` implementa el protocolo VAPID y el cifrado del payload; no hace falta implementarlo a mano.

---

## 5. Modelo de suscripciones

Cada navegador/dispositivo genera una suscripción distinta. Un usuario puede tener **varias** (móvil, escritorio, etc.). Se guardan una fila por suscripción.

### TypeORM

```ts
// src/notifications/entities/push-subscription.entity.ts
import {
	Column,
	CreateDateColumn,
	Entity,
	Index,
	JoinColumn,
	ManyToOne,
	PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';

@Entity('push_subscriptions')
export class PushSubscription {
	@PrimaryGeneratedColumn('uuid')
	id: string;

	@Index()
	@Column()
	userId: string;

	@ManyToOne(() => User, { onDelete: 'CASCADE' })
	@JoinColumn({ name: 'userId' })
	user: User;

	// El endpoint es único por navegador; sirve como clave natural.
	@Index({ unique: true })
	@Column({ type: 'text' })
	endpoint: string;

	@Column()
	p256dh: string;

	@Column()
	auth: string;

	@CreateDateColumn()
	createdAt: Date;

	@Column({ type: 'timestamptz', nullable: true })
	lastUsedAt: Date | null;
}
```

> Si usas **Prisma**, el equivalente es un modelo `PushSubscription` con `endpoint String @unique`, `p256dh`, `auth`, `userId` y `@@index([userId])`.

Migración (TypeORM):

```bash
pnpm typeorm migration:generate src/notifications/migrations/CreatePushSubscriptions
pnpm typeorm migration:run
```

---

## 6. Configurar `web-push` en un provider

```ts
// src/notifications/web-push.provider.ts
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as webPush from 'web-push';

@Injectable()
export class WebPushProvider implements OnModuleInit {
	private readonly logger = new Logger(WebPushProvider.name);

	constructor(private readonly config: ConfigService) {}

	onModuleInit() {
		const subject = this.config.getOrThrow<string>('VAPID_SUBJECT');
		const publicKey = this.config.getOrThrow<string>('VAPID_PUBLIC_KEY');
		const privateKey = this.config.getOrThrow<string>('VAPID_PRIVATE_KEY');

		webPush.setVapidDetails(subject, publicKey, privateKey);
		this.logger.log('VAPID configurado');
	}

	get client() {
		return webPush;
	}
}
```

Registra el provider en el módulo de notificaciones:

```ts
@Module({
	imports: [TypeOrmModule.forFeature([PushSubscription, Notification])],
	controllers: [NotificationsController],
	providers: [NotificationsService, WebPushProvider],
})
export class NotificationsModule {}
```

---

## 7. DTOs de entrada

```ts
// src/notifications/dto/subscribe.dto.ts
import { Type } from 'class-transformer';
import { IsNotEmpty, IsString, ValidateNested } from 'class-validator';

class SubscriptionKeysDto {
	@IsString()
	@IsNotEmpty()
	p256dh: string;

	@IsString()
	@IsNotEmpty()
	auth: string;
}

export class SubscribeDto {
	@IsString()
	@IsNotEmpty()
	endpoint: string;

	@ValidateNested()
	@Type(() => SubscriptionKeysDto)
	keys: SubscriptionKeysDto;
}

export class UnsubscribeDto {
	@IsString()
	@IsNotEmpty()
	endpoint: string;
}
```

Estos campos los envía el objeto `PushSubscription.toJSON()` del navegador:

```json
{
	"endpoint": "https://fcm.googleapis.com/fcm/send/...",
	"expirationTime": null,
	"keys": {
		"p256dh": "BNcRdreALRFXTkOOUHK1...",
		"auth": "tBHItJI5svbpez7KI4CCXg=="
	}
}
```

---

## 8. Endpoints (controller)

Endpoints autenticados; la suscripción se asocia al usuario del JWT, nunca a un `userId` enviado por el cliente.

```ts
// src/notifications/notifications.controller.ts
import { Body, Controller, Delete, HttpCode, Post, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { NotificationsService } from './notifications.service';
import { SubscribeDto, UnsubscribeDto } from './dto/subscribe.dto';

@Controller('notifications')
@UseGuards(JwtAuthGuard)
export class NotificationsController {
	constructor(private readonly notifications: NotificationsService) {}

	@Post('subscribe')
	@HttpCode(201)
	async subscribe(@Req() req, @Body() dto: SubscribeDto) {
		await this.notifications.subscribe(req.user.id, dto);
		return { success: true };
	}

	@Delete('unsubscribe')
	@HttpCode(200)
	async unsubscribe(@Req() req, @Body() dto: UnsubscribeDto) {
		await this.notifications.unsubscribe(req.user.id, dto.endpoint);
		return { success: true };
	}

	// Útil para probar el flujo sin esperar un reporte real.
	@Post('push-test')
	@HttpCode(200)
	async pushTest(@Req() req) {
		await this.notifications.sendPushToUser(req.user.id, {
			title: 'Prueba de notificación',
			body: 'Si ves esto, el Web Push funciona.',
		});
		return { success: true };
	}
}
```

> `req.user.id` depende de tu estrategia JWT. Ajusta el nombre del campo a como ya lo manejes (`sub`, `userId`, etc.).

---

## 9. Service: guardar, borrar y enviar

```ts
// src/notifications/notifications.service.ts
import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as webPush from 'web-push';
import { PushSubscription } from './entities/push-subscription.entity';
import { SubscribeDto } from './dto/subscribe.dto';

export interface PushPayload {
	title: string;
	body: string;
	reportId?: string | null;
	icon?: string;
	url?: string;
}

@Injectable()
export class NotificationsService {
	private readonly logger = new Logger(NotificationsService.name);

	constructor(
		@InjectRepository(PushSubscription)
		private readonly subs: Repository<PushSubscription>,
	) {}

	async subscribe(userId: string, dto: SubscribeDto): Promise<void> {
		// upsert por endpoint: el navegador puede reenviar la misma suscripción.
		await this.subs.upsert(
			{
				userId,
				endpoint: dto.endpoint,
				p256dh: dto.keys.p256dh,
				auth: dto.keys.auth,
				lastUsedAt: new Date(),
			},
			['endpoint'],
		);
	}

	async unsubscribe(userId: string, endpoint: string): Promise<void> {
		const result = await this.subs.delete({ userId, endpoint });
		if (!result.affected) {
			throw new NotFoundException('Suscripción no encontrada');
		}
	}

	async sendPushToUser(userId: string, payload: PushPayload): Promise<void> {
		const subscriptions = await this.subs.find({ where: { userId } });
		if (subscriptions.length === 0) return;

		await Promise.all(subscriptions.map((sub) => this.sendPush(sub, payload)));
	}

	private async sendPush(sub: PushSubscription, payload: PushPayload): Promise<void> {
		try {
			await webPush.sendNotification(
				{
					endpoint: sub.endpoint,
					keys: { p256dh: sub.p256dh, auth: sub.auth },
				},
				JSON.stringify(payload),
				{
					TTL: 60 * 60 * 24, // el push service lo descarta si no se entrega en 24 h
					urgency: 'high',
				},
			);
		} catch (error) {
			const statusCode = (error as { statusCode?: number }).statusCode;

			// 404/410 = suscripción muerta (navegador desinstalado, permiso revocado...)
			if (statusCode === 404 || statusCode === 410) {
				await this.subs.delete({ id: sub.id });
				this.logger.warn(`Suscripción expirada eliminada: ${sub.endpoint}`);
				return;
			}

			// No dejamos que un fallo de push rompa la creación de la notificación.
			this.logger.error(
				`Error enviando push (${statusCode ?? 'sin status'}): ${(error as Error).message}`,
			);
		}
	}
}
```

Puntos clave:

- Se usa `upsert` por `endpoint` para no duplicar suscripciones cuando el navegador reenvía la misma.
- Un error de push **nunca** debe hacer fallar el flujo principal de negocio.
- Se eliminan las suscripciones con 404/410; el resto de errores se loguean.

---

## 10. Integrar con el flujo actual de notificaciones

Hoy el backend, al crear una notificación, la guarda y la emite por socket (`notification`). El push se añade **justo después**, en el mismo servicio, para no duplicar lógica:

```ts
async createNotification(input: CreateNotificationInput) {
	const notification = await this.notifications.save({ ...input });

	// Socket: actualiza la UI en vivo.
	this.notificationsGateway.emitToUser(input.userId, 'notification', notification);

	// Push: solo si el usuario no tiene un socket activo.
	if (!this.presence.isOnline(input.userId)) {
		await this.sendPushToUser(input.userId, {
			title: 'Nueva notificación',
			body: notification.message,
			reportId: notification.reportId,
			icon: '/favicon/web-app-manifest-192x192.png',
			url: notification.reportId
				? `/technician/reports/${notification.reportId}`
				: '/technician/notifications',
		});
	}

	return notification;
}
```

### Evitar el push duplicado (deduplicación)

Con socket.io en el mismo proceso de Nest es sencillo. Mantén un `Map<userId, Set<socketId>>`:

```ts
// src/notifications/presence.service.ts
import { Injectable } from '@nestjs/common';

@Injectable()
export class PresenceService {
	private readonly connections = new Map<string, Set<string>>();

	add(userId: string, socketId: string) {
		const set = this.connections.get(userId) ?? new Set<string>();
		set.add(socketId);
		this.connections.set(userId, set);
	}

	remove(userId: string, socketId: string) {
		this.connections.get(userId)?.delete(socketId);
	}

	isOnline(userId: string): boolean {
		const set = this.connections.get(userId);
		return !!set && set.size > 0;
	}
}
```

En el gateway (socket.io):

```ts
handleConnection(socket: Socket) {
	const userId = socket.data.user.id;
	this.presence.add(userId, socket.id);
}

handleDisconnect(socket: Socket) {
	const userId = socket.data.user.id;
	this.presence.remove(userId, socket.id);
}
```

> Si escalas la API horizontalmente (varias instancias), este `Map` no se comparte: usa el **Redis adapter** de socket.io y un contador de presencia en Redis, o acepta un pequeño porcentaje de duplicados y deduplica por `notification.id` en el cliente.

Alternativa si no quieres trackear presencia: enviar siempre push y **deduplicar en el Service Worker** con `tag: notificationId` (la notificación con el mismo `tag` se reemplaza en lugar de duplicarse).

---

## 11. Contrato con el frontend

El payload que envía el backend lo consume el Service Worker. El frontend ya espera esta forma (ajústala si quieres, pero cámbiala en ambos lados):

```json
{
	"title": "Nueva notificación",
	"body": "Se te asignó el reporte #123",
	"reportId": "abc-123",
	"icon": "/favicon/web-app-manifest-192x192.png",
	"url": "/technician/reports/abc-123"
}
```

El Service Worker del frontend hace `self.registration.showNotification(data.title, { body, icon, data: { reportId } })` y en `notificationclick` abre `data.url` (o construye la ruta con `reportId`).

Reglas:

- El payload debe ser **JSON serializado** (`JSON.stringify`), no un objeto.
- Tamaño máximo efectivo ~4 KB. No metas descripciones largas ni adjuntos.
- Incluye siempre `title` y `body`; el resto es opcional.

---

## 12. CORS y autenticación

- El `POST /notifications/subscribe` llega desde el origen del frontend (por ejemplo `https://reportes.tudominio.com`). Asegúrate de que CORS permita ese origen con credenciales si usas cookies; con JWT en header normalmente basta habilitar el origen.
- No confíes en un `userId` del body: usa el del token.
- Un usuario puede suscribir varios dispositivos; no reemplaces suscripciones entre sí (no borres las demás al agregar una nueva).

---

## 13. Seguridad y buenas prácticas

- Guarda `VAPID_PRIVATE_KEY` como secreto del entorno; nunca la expongas ni la commitees.
- Las suscripciones son secretos: un `endpoint` + `keys` permite enviar push a ese navegador. No las devuelvas en respuestas de la API.
- Valida y limita el tamaño del `endpoint` (por ejemplo, máx. 2048 caracteres).
- Considera **rate limiting** en `/subscribe` para evitar abuso.
- Rota/limpia suscripciones antiguas (`lastUsedAt`) periódicamente.
- Si el usuario cierra sesión, su navegador seguirá suscrito. Puedes añadir un `unsubscribe` al hacer logout o simplemente dejar de enviarle push porque ya no hay notificaciones para él.

---

## 14. Cómo probarlo

1. Levanta el frontend y el backend en `localhost` (o HTTPS en un dominio de prueba).
2. Genera las claves y configura las variables de entorno del backend.
3. En el frontend, pulsa "Activar notificaciones" (debe estar implementado) y acepta el permiso.
4. Verifica en la BD que apareció una fila en `push_subscriptions`.
5. Llama al endpoint de prueba:
    ```bash
    curl -X POST http://localhost:3000/api/notifications/push-test \
      -H "Authorization: Bearer <token>"
    ```
6. Debe aparecer la notificación del sistema operativo aunque la pestaña esté en segundo plano o cerrada.
7. En Chrome: `chrome://serviceworker-internals` o DevTools → Application → Service Workers → **Push** para simular un push.
8. Prueba en móvil instalando la PWA (especialmente iOS, que solo funciona instalada).

---

## 15. Checklist de implementación

- [ ] Claves VAPID generadas y guardadas como secretos.
- [ ] `web-push` instalado y `setVapidDetails` configurado al arrancar.
- [ ] Entidad/tabla `push_subscriptions` creada con `endpoint` único e índice por `userId`.
- [ ] `POST /notifications/subscribe` y `DELETE /notifications/unsubscribe` autenticados.
- [ ] Suscripción asociada al usuario del JWT (soporta varios dispositivos).
- [ ] `sendPushToUser` con manejo de 404/410 y errores no fatales.
- [ ] Push invocado en el mismo punto donde hoy se crea/emite la notificación.
- [ ] Deduplicación con presencia de socket (o `tag` en el cliente).
- [ ] Payload JSON con `title`, `body`, `reportId`/`url` e `icon`.
- [ ] Endpoint temporal `/push-test` para validar.
- [ ] CORS y secretos revisados.

---

## 16. Referencias

- MDN — Push API: <https://developer.mozilla.org/es/docs/Web/API/Push_API>
- MDN — Notifications API: <https://developer.mozilla.org/es/docs/Web/API/Notifications_API>
- `web-push` (npm): <https://www.npmjs.com/package/web-push>
- VAPID: <https://datatracker.ietf.org/doc/html/rfc8292>
- Web Push Protocol: <https://datatracker.ietf.org/doc/html/rfc8030>
