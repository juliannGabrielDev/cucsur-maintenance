<script setup lang="ts">
	interface Props {
		type?: 'fault' | 'service';
	}

	const props = withDefaults(defineProps<Props>(), {
		type: 'fault',
	});
</script>

<template>
	<div
		class="relative"
		role="status"
		aria-busy="true"
		aria-label="Cargando estadísticas visuales"
	>
		<span class="sr-only">Cargando estadísticas visuales...</span>
		<div class="max-h-30 overflow-hidden">
			<section
				:class="[
					'grid grid-cols-1 pb-4',
					props.type === 'service'
						? 'gap-6 md:grid-cols-3'
						: 'gap-4 md:grid-cols-2 lg:grid-cols-4',
				]"
			>
				<!-- Bar chart skeletons -->
				<div v-for="i in props.type === 'service' ? 2 : 3" :key="i" class="chart">
					<Skeleton rounded="rounded-md" class="h-4 w-28" />
					<div class="space-y-3">
						<div v-for="j in 3" :key="j" class="space-y-1">
							<div class="flex justify-between">
								<Skeleton rounded="rounded" class="h-3 w-20" />
								<Skeleton rounded="rounded" class="h-3 w-12" />
							</div>
							<Skeleton
								rounded="rounded-md"
								class="h-4 w-full border-2 border-outline/10"
							/>
						</div>
					</div>
				</div>

				<!-- Performance / Metric chart skeleton -->
				<div class="chart">
					<div>
						<Skeleton rounded="rounded-md" class="h-4 w-28" />
						<Skeleton rounded="rounded" class="mt-1 h-3 w-44" />
					</div>
					<div class="my-auto flex flex-col items-center justify-center py-4">
						<div class="flex items-center gap-3">
							<Skeleton rounded="rounded-full" class="size-10 shrink-0" />
							<Skeleton rounded="rounded-lg" class="h-9 w-24" />
						</div>
						<Skeleton rounded="rounded" class="mt-2 h-3 w-28" />
					</div>
				</div>
			</section>
		</div>

		<!-- Fading gradient overlay matching real collapsed state -->
		<div
			class="charts-fade-gradient pointer-events-none absolute right-0 bottom-0 left-0 flex h-32 items-end justify-center pb-2"
		>
			<Skeleton rounded="rounded-xl" class="h-8 w-36 shadow-sm" />
		</div>
	</div>
</template>

<style scoped>
	@reference "@/assets/css/main.css";

	.chart {
		@apply flex flex-col gap-4 rounded-3xl bg-surface-container p-4 shadow-sm;
	}

	.charts-fade-gradient {
		background: linear-gradient(
			to top,
			var(--color-surface-container-high) 30%,
			transparent 100%
		);
	}
</style>
