<script setup lang="ts"></script>

<template>
	<section
		class="space-y-8"
		role="status"
		aria-busy="true"
		aria-label="Cargando detalles del reporte"
	>
		<span class="sr-only">Cargando detalles del reporte...</span>

		<!-- Evidence Preview Stack Skeleton -->
		<div class="images">
			<div class="relative size-32">
				<Skeleton
					rounded="rounded-xl"
					class="size-32 border-2 border-dashed border-outline/20 shadow-[2px_2px_0px_0px_var(--color-shadow)]"
				/>
			</div>
		</div>

		<!-- Header Block Skeleton -->
		<div class="brutalist-section">
			<div class="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
				<div class="space-y-3">
					<div class="flex items-center gap-2">
						<Skeleton rounded="rounded" class="h-5 w-24" />
						<Skeleton rounded="rounded" class="h-5 w-32" />
					</div>
					<Skeleton rounded="rounded-lg" class="h-8 w-64 md:w-80" />
					<div class="flex justify-center md:justify-start">
						<Skeleton rounded="rounded-lg" class="h-6 w-28" />
					</div>
				</div>
				<div class="flex flex-wrap justify-center gap-2">
					<Skeleton rounded="rounded-xl" class="h-10 w-36" />
				</div>
			</div>

			<div class="flex justify-end pt-6">
				<Skeleton rounded="rounded" class="h-4 w-48" />
			</div>
		</div>

		<!-- Grid Details and History Skeleton -->
		<div class="grid grid-cols-1 items-start gap-8 lg:grid-cols-3">
			<!-- Left Column: Status overview and basic info Skeleton -->
			<div class="space-y-6 lg:col-span-1">
				<div class="space-y-4">
					<div class="flex items-center gap-2">
						<Skeleton rounded="rounded-full" class="size-6 shrink-0" />
						<Skeleton rounded="rounded-md" class="h-6 w-44" />
					</div>

					<div
						class="space-y-4 rounded-2xl border-2 border-dashed border-outline/20 bg-surface-container-high p-6 text-sm"
					>
						<div
							v-for="i in 7"
							:key="i"
							class="flex justify-between border-b border-zinc-100 py-1 dark:border-zinc-800"
						>
							<Skeleton rounded="rounded" class="h-4 w-20" />
							<Skeleton rounded="rounded" class="h-4 w-28" />
						</div>
					</div>
				</div>
			</div>

			<!-- Right/Center Column: Description, Meta & Timeline Skeleton -->
			<div class="space-y-8 lg:col-span-2">
				<!-- Description Skeleton -->
				<div class="space-y-4">
					<div class="flex items-center gap-2">
						<Skeleton rounded="rounded-full" class="size-6 shrink-0" />
						<Skeleton rounded="rounded-md" class="h-6 w-32" />
					</div>
					<div
						class="space-y-2 rounded-2xl border border-outline/10 bg-zinc-50 p-6 dark:bg-zinc-900"
					>
						<Skeleton rounded="rounded" class="h-4 w-full" />
						<Skeleton rounded="rounded" class="h-4 w-5/6" />
						<Skeleton rounded="rounded" class="h-4 w-3/4" />
					</div>

					<div class="grid grid-cols-1 gap-6 pt-2 md:grid-cols-2">
						<!-- Creado Por Skeleton -->
						<div class="flex flex-col gap-2">
							<Skeleton rounded="rounded" class="h-3 w-20" />
							<div
								class="flex items-center gap-3 overflow-hidden rounded-2xl border border-outline/10 bg-surface-container-high p-4"
							>
								<Skeleton rounded="rounded-full" class="size-12 shrink-0" />
								<div class="flex-1 space-y-2">
									<Skeleton rounded="rounded" class="h-4 w-28" />
									<Skeleton rounded="rounded" class="h-3 w-40" />
								</div>
							</div>
						</div>

						<!-- Asignado A Skeleton -->
						<div class="flex flex-col gap-2">
							<Skeleton rounded="rounded" class="h-3 w-20" />
							<div
								class="flex items-center gap-3 overflow-hidden rounded-2xl border border-outline/10 bg-surface-container-high p-4"
							>
								<Skeleton rounded="rounded-full" class="size-12 shrink-0" />
								<div class="flex-1 space-y-2">
									<Skeleton rounded="rounded" class="h-4 w-28" />
									<Skeleton rounded="rounded" class="h-3 w-36" />
								</div>
							</div>
						</div>

						<!-- Desde Skeleton -->
						<div class="flex flex-col gap-2">
							<Skeleton rounded="rounded" class="h-3 w-16" />
							<div
								class="flex items-center gap-3 rounded-2xl border border-outline/10 bg-surface-container-high p-4"
							>
								<Skeleton rounded="rounded" class="size-5 shrink-0" />
								<Skeleton rounded="rounded" class="h-4 w-36" />
							</div>
						</div>
					</div>
				</div>

				<!-- Timeline / History Skeleton -->
				<div class="space-y-6">
					<div class="flex items-center gap-2">
						<Skeleton rounded="rounded-full" class="size-6 shrink-0" />
						<Skeleton rounded="rounded-md" class="h-6 w-44" />
					</div>

					<div
						class="relative ml-4 space-y-4 border-l-2 border-dashed border-outline/20 py-2 pl-8"
					>
						<div
							v-for="i in 2"
							:key="i"
							class="box mr-0.5 space-y-3 bg-surface-container-high p-4"
						>
							<div
								class="absolute -left-3 flex h-5 w-5 items-center justify-center rounded-full border-2 border-outline bg-surface-container-high"
							>
								<div class="h-1.5 w-1.5 rounded-full bg-zinc-400"></div>
							</div>

							<div class="flex flex-wrap items-center gap-2.5">
								<Skeleton rounded="rounded-lg" class="h-5 w-24" />
								<Skeleton rounded="rounded" class="h-3 w-28" />
							</div>
							<Skeleton rounded="rounded" class="h-4 w-3/4" />
							<div class="flex items-center gap-2">
								<Skeleton rounded="rounded-full" class="size-6 shrink-0" />
								<Skeleton rounded="rounded" class="h-3 w-28" />
							</div>
						</div>
					</div>
				</div>
			</div>
		</div>
	</section>
</template>

<style scoped>
	@reference "@/assets/css/main.css";

	.images {
		@apply flex flex-col items-center gap-8;
	}
</style>
