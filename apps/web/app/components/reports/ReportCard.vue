<script setup lang="ts">
	import { useAuthStore } from '#imports';
	import { Icon } from '@iconify/vue';
	import { formatDateShort } from '~/lib/utils';
	import {
		Campus,
		ImpactLevel,
		ReportStatus,
		Role,
	} from '~/types/domain.types';
	import {
		CAMPUS_LABELS,
		getCategoryConfig,
		IMPACT_LABELS,
		STATUS_CONFIG,
	} from '~/utils/labels';
	import { isReopenedReport } from '~/utils/reopen';

	const authStore = useAuthStore();

	const props = defineProps<{
		reporte: any;
		showDepartment?: boolean;
	}>();

	const categoryConfig = computed(() => getCategoryConfig(props.reporte?.category));

	const isTechnicianPreview = computed(
		() =>
			authStore.userRole === Role.TECHNICIAN &&
			(Boolean(props.reporte?.queuePreview) ||
				(props.reporte?.status === ReportStatus.APPROVED &&
					!props.reporte?.assignedToId &&
					props.reporte?.createdById !== authStore.user?.id)),
	);

	const isReopened = computed(
		() => authStore.userRole === Role.TECHNICIAN && isReopenedReport(props.reporte),
	);

	const reportUrl = computed(() => {
		let basePath = 'member';
		if (authStore.userRole === Role.TECHNICIAN) basePath = 'technician';
		if (authStore.userRole === Role.MANAGER) basePath = 'manager';
		if (authStore.userRole === Role.DEPARTMENT_HEAD) basePath = 'head';
		return `/${basePath}/reports/${props.reporte.id}`;
	});
</script>

<template>
	<article class="box report-card">
		<div class="report-card__body">
			<header class="report-card__header">
				<div class="report-card__heading">
					<h3 class="report-card__title">
						<NuxtLink
							:to="reportUrl"
							class="block truncate rounded hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
						>
							{{ reporte.subject }}
						</NuxtLink>
					</h3>
					<p class="report-card__meta">
						<template v-if="showDepartment && reporte.department?.name">
							{{ reporte.department.name }} •
						</template>
						{{ CAMPUS_LABELS[reporte.sede as Campus] || reporte.sede }} •
						{{ reporte.location }}
					</p>
				</div>
				<span
					class="report-status-badge report-card__status"
					:class="STATUS_CONFIG[reporte.status as ReportStatus]?.class"
				>
					{{ STATUS_CONFIG[reporte.status as ReportStatus]?.label || reporte.status }}
				</span>
			</header>

			<div v-if="isTechnicianPreview || isReopened" class="report-card__preview">
				<span v-if="isTechnicianPreview" class="tag report-card__preview-badge">
					<Icon icon="ion:eye-outline" class="shrink-0 text-xs" aria-hidden="true" />
					Vista previa · Sin asignar
				</span>
				<span v-if="isReopened" class="tag report-card__reopened-badge">
					<Icon icon="ion:refresh-outline" class="shrink-0 text-xs" aria-hidden="true" />
					Reabierto
				</span>
			</div>

			<div class="report-card__badges">
				<span
					v-if="categoryConfig"
					class="tag report-card__badge"
					:style="{
						backgroundColor: categoryConfig.color,
						color: categoryConfig.textColor,
					}"
				>
					<Icon :icon="categoryConfig.icon" class="shrink-0 text-xs" />
					{{ categoryConfig.label }}
				</span>

				<span v-else class="report-card__no-type">—</span>

				<span
					v-if="reporte.impact"
					class="report-card__impact"
					:class="{
						'report-card__impact--low': reporte.impact === ImpactLevel.LOW,
						'report-card__impact--medium': reporte.impact === ImpactLevel.MEDIUM,
						'report-card__impact--high': reporte.impact === ImpactLevel.HIGH,
					}"
				>
					{{ IMPACT_LABELS[reporte.impact as ImpactLevel] || reporte.impact }}
				</span>
			</div>

			<div class="report-card__date">
				<span class="report-card__date-label">Fecha: </span>
				<span class="report-card__date-value">{{
					formatDateShort(reporte.createdAt)
				}}</span>
			</div>
		</div>

		<footer class="report-card__footer">
			<span class="report-card__footer-label">Acciones</span>
			<NuxtLink
				:to="reportUrl"
				class="btn btn--square report-card__action"
				:aria-label="`Ver reporte: ${reporte.subject}`"
				title="Ver información del reporte"
			>
				<Icon icon="ion:eye" aria-hidden="true" />
			</NuxtLink>
		</footer>
	</article>
</template>

<style scoped>
	@reference "@/assets/css/main.css";

	.report-card {
		@apply flex flex-col justify-between rounded-xl bg-surface-container-high p-4 transition-colors hover:bg-sch-hover;
	}
	.report-card__body {
		@apply space-y-3;
	}
	.report-card__header {
		@apply flex items-start justify-between gap-2;
	}
	.report-card__heading {
		@apply min-w-0;
	}
	.report-card__title {
		@apply truncate text-base font-bold text-on-surface;
	}
	.report-card__meta {
		@apply truncate text-xs text-on-surface-variant;
	}
	.report-card__status {
		@apply shrink-0 text-xs font-medium text-on-surface-variant;
	}
	.report-card__preview {
		@apply flex flex-wrap items-center gap-2;
	}
	.report-card__preview-badge {
		@apply bg-brutalist-yellow text-xs font-bold text-zinc-900;
	}
	.report-card__reopened-badge {
		@apply bg-secondary text-xs font-bold text-zinc-950;
	}
	.report-card__badges {
		@apply flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200 pt-3 dark:border-zinc-800;
	}
	.report-card__badge {
		@apply text-xs;
	}
	.report-card__no-type {
		@apply text-xs text-on-surface-variant;
	}
	.report-card__impact {
		@apply inline-block rounded-lg border-2 border-outline px-2.5 py-0.5 text-xs font-bold shadow-[1px_1px_0px_0px_var(--color-shadow)];
	}
	.report-card__impact--low {
		@apply bg-brutalist-green text-zinc-900;
	}
	.report-card__impact--medium {
		@apply bg-brutalist-yellow text-zinc-900;
	}
	.report-card__impact--high {
		@apply bg-danger text-white;
	}
	.report-card__date {
		@apply border-t border-zinc-200 pt-2 text-xs text-on-surface-variant dark:border-zinc-800;
	}
	.report-card__date-label {
		@apply text-[10px] font-bold tracking-wider uppercase;
	}
	.report-card__date-value {
		@apply font-medium text-on-surface;
	}
	.report-card__footer {
		@apply mt-4 flex items-center justify-between border-t border-zinc-200 pt-3 dark:border-zinc-800;
	}
	.report-card__footer-label {
		@apply text-xs font-semibold text-on-surface-variant;
	}
	.report-card__action {
		@apply h-8 w-8 p-1.5 text-xs;
	}
</style>
