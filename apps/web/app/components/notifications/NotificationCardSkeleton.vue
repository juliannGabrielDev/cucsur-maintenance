<template>
	<div class="notification-skeleton">
		<div class="notification-skeleton__content">
			<Skeleton className="mb-3 h-3 w-24" />

			<Skeleton className="mb-3 h-4 w-3/4" />
			<Skeleton className="mb-3 h-4 w-1/2" />

			<div class="mb-3 flex items-center gap-2">
				<Skeleton rounded="rounded-full" className="h-6 w-20" />
				<Skeleton className="h-3 w-16" />
			</div>

			<Skeleton className="h-3 w-24" />
		</div>
		<div class="notification-skeleton__actions">
			<Skeleton rounded="rounded-full" className="size-2" />
		</div>
	</div>
</template>

<style scoped>
	@reference "@/assets/css/main.css";

	.notification-skeleton {
		@apply flex gap-3 rounded-3xl bg-surface-container p-6 shadow-sm;
	}
	.notification-skeleton__content {
		@apply flex flex-1 flex-col items-start;
	}
	.notification-skeleton__actions {
		@apply flex items-center;
	}
</style>
