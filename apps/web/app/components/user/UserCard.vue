<script setup lang="ts">
	import { Icon } from '@iconify/vue';
	import UserAvatar from '~/components/UserAvatar.vue';
	import { useAuthStore } from '~/stores/auth';
	import { Role, TechnicianSpecialty } from '~/types/domain.types';
	import { ROLE_CONFIG, TECHNICIAN_SPECIALTY_CONFIG } from '~/utils/labels';

	const props = defineProps<{
		user: any;
	}>();

	const emit = defineEmits<{
		(e: 'deactivate', userId: string): void;
		(e: 'activate', userId: string): void;
	}>();

	const { userRole } = useAuthStore();

	const userUrl = computed(() => {
		let basePath = 'manager';
		if (userRole === Role.DEPARTMENT_HEAD) basePath = 'head';
		return `/${basePath}/users/${props.user.id}`;
	});

	const departmentUrl = computed(() => {
		if (!props.user.department?.id) return null;
		const basePath = userRole === Role.DEPARTMENT_HEAD ? 'head' : 'manager';
		return `/${basePath}/departments/${props.user.department.id}`;
	});

	const canManageUser = computed(() => {
		if (userRole === Role.DEPARTMENT_HEAD) {
			return props.user.role !== Role.DEPARTMENT_HEAD;
		}
		if (userRole === Role.MANAGER) {
			return props.user.role !== Role.MANAGER;
		}
		return true;
	});

	const specialtyConfigs = computed(() =>
		(props.user?.specialties ?? [])
			.map((specialty: TechnicianSpecialty) => TECHNICIAN_SPECIALTY_CONFIG[specialty])
			.filter(Boolean),
	);
</script>

<template>
	<article
		class="box box--clickable user-card"
		role="button"
		tabindex="0"
		@click="navigateTo(userUrl)"
		@keydown.enter="navigateTo(userUrl)"
	>
		<div class="user-card__body">
			<header class="user-card__header">
				<div class="user-card__identity">
					<UserAvatar :avatar="user.avatar" :photo-url="user.avatarPhotoUrl" class="user-card__avatar" />
					<div class="user-card__identity-info">
						<h3 class="user-card__name">{{ user.name }}</h3>
						<p class="user-card__email">{{ user.email }}</p>
					</div>
				</div>
				<span
					class="user-status-badge user-card__status"
					:class="
						user.isActive ? 'user-status-badge--active' : 'user-status-badge--inactive'
					"
				>
					{{ user.isActive ? 'Activo' : 'Inactivo' }}
				</span>
			</header>

			<div class="user-card__badges">
				<span
					v-if="ROLE_CONFIG[user.role as Role]"
					class="tag user-card__badge"
					:style="{
						backgroundColor: ROLE_CONFIG[user.role as Role].color,
						color: ROLE_CONFIG[user.role as Role].textColor,
					}"
				>
					<Icon :icon="ROLE_CONFIG[user.role as Role].icon" class="shrink-0 text-xs" />
					{{ ROLE_CONFIG[user.role as Role].label }}
				</span>
				<Chip
					v-for="specialtyConfig in specialtyConfigs"
					:key="specialtyConfig.icon"
					:icon="specialtyConfig.icon"
					:label="specialtyConfig.label"
					:bg-color="specialtyConfig.color"
					:text-color="specialtyConfig.textColor"
					icon-only
				/>
			</div>

			<div class="user-card__department">
				<span class="user-card__department-label">Área: </span>
				<NuxtLink
					v-if="departmentUrl"
					:to="departmentUrl"
					@click.stop
					class="user-card__department-link"
				>
					{{ user.department?.name }}
				</NuxtLink>
				<span v-else class="user-card__department-empty">Sin área</span>
			</div>
		</div>

		<footer class="user-card__footer">
			<span class="user-card__footer-label">Acciones</span>
			<div class="user-card__actions" @click.stop>
				<button
					class="btn btn--square user-card__action"
					@click="navigateTo(userUrl)"
					title="Ver información del usuario"
				>
					<Icon icon="ion:eye" />
				</button>
				<button
					v-if="user.isActive && canManageUser"
					class="btn btn--square user-card__action bg-danger"
					@click="emit('deactivate', user.id)"
					title="Desactivar usuario"
				>
					<Icon icon="ion:close-circle" />
				</button>
				<button
					v-else-if="!user.isActive && canManageUser"
					class="btn btn--square user-card__action bg-brutalist-green"
					@click="emit('activate', user.id)"
					title="Activar usuario"
				>
					<Icon icon="ion:checkmark-circle" />
				</button>
			</div>
		</footer>
	</article>
</template>

<style scoped>
	@reference "@/assets/css/main.css";

	.user-card {
		@apply flex cursor-pointer flex-col justify-between rounded-xl bg-surface-container-high p-4 transition-colors hover:bg-sch-hover;
	}
	.user-card__body {
		@apply space-y-3;
	}
	.user-card__header {
		@apply flex items-start justify-between gap-2;
	}
	.user-card__identity {
		@apply flex min-w-0 items-center gap-3;
	}
	.user-card__avatar {
		@apply shrink-0 shadow-none;
	}
	.user-card__identity-info {
		@apply min-w-0;
	}
	.user-card__name {
		@apply truncate text-base font-bold text-on-surface;
	}
	.user-card__email {
		@apply truncate text-xs text-on-surface-variant;
	}
	.user-card__status {
		@apply shrink-0 text-xs font-medium text-on-surface-variant;
	}
	.user-card__badges {
		@apply flex flex-wrap justify-between gap-2 border-t border-zinc-200 pt-3 dark:border-zinc-800;
	}
	.user-card__badge {
		@apply text-xs;
	}
	.user-card__department {
		@apply border-t border-zinc-200 pt-2 text-xs text-on-surface-variant dark:border-zinc-800;
	}
	.user-card__department-label {
		@apply text-[10px] font-bold tracking-wider uppercase;
	}
	.user-card__department-link {
		@apply font-semibold text-on-surface underline;
	}
	.user-card__department-empty {
		@apply italic;
	}
	.user-card__footer {
		@apply mt-4 flex items-center justify-between border-t border-zinc-200 pt-3 dark:border-zinc-800;
	}
	.user-card__footer-label {
		@apply text-xs font-semibold text-on-surface-variant;
	}
	.user-card__actions {
		@apply flex gap-2;
	}
	.user-card__action {
		@apply h-8 w-8 p-1.5 text-xs;
	}
</style>
