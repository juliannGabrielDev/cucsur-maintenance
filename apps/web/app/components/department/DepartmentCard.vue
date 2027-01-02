<script setup lang="ts">
	import { Icon } from '@iconify/vue';
	import { useAuthStore } from '~/stores/auth';
	import type { ApiDepartment } from '~/types/departments.types';
	import { Role } from '~/types/domain.types';
	import { DEPARTMENT_VISIBILITY_CONFIG } from '~/utils/labels';

	const props = defineProps<{
		department: ApiDepartment;
		to?: string;
	}>();

	const authStore = useAuthStore();
	const isManager = computed(() => authStore.userRole === Role.MANAGER);
	const targetUrl = computed(() => props.to || `/manager/departments/${props.department.id}`);
</script>

<template>
	<article
		class="box box--clickable dept-card"
		role="button"
		tabindex="0"
		@click="navigateTo(targetUrl)"
		@keydown.enter="navigateTo(targetUrl)"
	>
		<div class="dept-card__body">
			<header class="dept-card__header">
				<h3 class="dept-card__title">{{ department.name }}</h3>
				<Chip
					:icon="
						DEPARTMENT_VISIBILITY_CONFIG[
							String(department.isPublic) as 'true' | 'false'
						].icon
					"
					:label="
						DEPARTMENT_VISIBILITY_CONFIG[
							String(department.isPublic) as 'true' | 'false'
						].label
					"
					:bg-color="
						DEPARTMENT_VISIBILITY_CONFIG[
							String(department.isPublic) as 'true' | 'false'
						].color
					"
					:text-color="
						DEPARTMENT_VISIBILITY_CONFIG[
							String(department.isPublic) as 'true' | 'false'
						].textColor
					"
					class="dept-card__chip"
				/>
			</header>

			<div class="dept-card__section">
				<p class="dept-card__label">Jefe asignado</p>
				<div v-if="department.head" class="dept-card__head">
					<UserAvatar
						:avatar="department.head.avatar"
						:photo-url="department.head.avatarPhotoUrl"
						size="md"
						class="dept-card__avatar"
					/>
					<div class="dept-card__head-info">
						<NuxtLink
							v-if="isManager"
							:to="`/manager/users/${department.head.id}`"
							class="dept-card__head-name"
							@click.stop
						>
							{{ department.head.name }}
						</NuxtLink>
						<p v-else class="dept-card__head-name-static">
							{{ department.head.name }}
						</p>
						<p class="dept-card__head-email">{{ department.head.email }}</p>
					</div>
				</div>
				<span v-else class="dept-card__empty">Sin jefe asignado</span>
			</div>
		</div>

		<footer class="dept-card__footer">
			<div class="dept-card__stats">
				<div class="dept-card__stat">
					<Icon icon="ion:people-outline" />
					<span class="dept-card__stat-value">{{ department._count?.members || 0 }}</span>
					Miembros
				</div>
				<div class="dept-card__stat">
					<Icon icon="ion:document-text-outline" />
					<span class="dept-card__stat-value">{{ department._count?.reports || 0 }}</span>
					Reportes
				</div>
				<span
					v-if="(department._count?.pendingReports ?? 0) > 0"
					class="tag bg-brutalist-yellow text-zinc-900"
				>
					<Icon icon="ion:hourglass-outline" class="shrink-0 text-xs" />
					{{ department._count?.pendingReports }} pendientes
				</span>
			</div>

			<button
				class="btn btn--square dept-card__action"
				@click.stop="navigateTo(targetUrl)"
				title="Ver área"
			>
				<Icon icon="ion:eye" />
			</button>
		</footer>
	</article>
</template>

<style scoped>
	@reference "@/assets/css/main.css";

	.dept-card {
		@apply flex flex-col justify-between rounded-xl bg-surface-container-high p-4 transition-colors hover:bg-sch-hover;
	}
	.dept-card__body {
		@apply space-y-3;
	}
	.dept-card__header {
		@apply flex items-start justify-between gap-2;
	}
	.dept-card__title {
		@apply text-lg font-bold text-on-surface;
	}
	.dept-card__chip {
		@apply shrink-0;
	}
	.dept-card__section {
		@apply border-t border-zinc-200 pt-3 dark:border-zinc-800;
	}
	.dept-card__label {
		@apply mb-2 text-[10px] font-bold tracking-wider text-on-surface-variant uppercase;
	}
	.dept-card__head {
		@apply flex items-center gap-3;
	}
	.dept-card__avatar {
		@apply shadow-none;
	}
	.dept-card__head-info {
		@apply min-w-0;
	}
	.dept-card__head-name {
		@apply truncate font-sans text-sm font-bold text-on-surface underline;
	}
	.dept-card__head-name-static {
		@apply truncate font-sans text-sm font-bold text-on-surface;
	}
	.dept-card__head-email {
		@apply truncate text-xs text-on-surface-variant;
	}
	.dept-card__empty {
		@apply text-xs text-on-surface-variant italic;
	}
	.dept-card__footer {
		@apply mt-4 flex items-center justify-between border-t border-zinc-200 pt-3 dark:border-zinc-800;
	}
	.dept-card__stats {
		@apply flex gap-4;
	}
	.dept-card__stat {
		@apply flex items-center gap-1 text-xs text-on-surface-variant;
	}
	.dept-card__stat-value {
		@apply text-xs font-semibold text-on-surface;
	}
	.dept-card__action {
		@apply h-8 w-8 p-1.5 text-xs;
	}
</style>
