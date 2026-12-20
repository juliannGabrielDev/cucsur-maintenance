<script setup lang="ts"></script>

<template>
	<div class="space-y-8" role="status" aria-busy="true" aria-label="Cargando perfil de usuario">
		<span class="sr-only">Cargando perfil de usuario...</span>

		<!-- Profile Header Skeleton -->
		<header
			class="shadow-medium relative overflow-hidden rounded-3xl border border-outline/20 bg-surface-container p-6 transition-all sm:p-8"
		>
			<!-- Top Gradient Accent Line -->
			<div
				class="absolute inset-x-0 top-0 h-1.5 bg-linear-to-r from-primary/30 to-brutalist-purple/30"
			></div>

			<div class="flex flex-col gap-6 sm:flex-row sm:items-center">
				<!-- Avatar Display Skeleton -->
				<div class="relative shrink-0 self-center sm:self-start">
					<Skeleton
						rounded="rounded-full"
						class="size-[152px] border-4 border-outline/20 shadow-[4px_4px_0px_0px_var(--color-shadow)]"
					/>
				</div>

				<!-- User Info Skeleton -->
				<div class="flex flex-1 flex-col gap-3 text-center sm:text-left">
					<div class="flex flex-col items-center gap-2 sm:items-start">
						<Skeleton rounded="rounded-lg" class="h-8 w-48 md:w-64" />
						<Skeleton rounded="rounded" class="h-4 w-36 md:w-48" />
					</div>

					<div class="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
						<Skeleton rounded="rounded-lg" class="h-6 w-24" />
						<Skeleton rounded="rounded-lg" class="h-6 w-20" />
					</div>

					<div
						class="mt-1 flex flex-wrap items-center justify-center gap-3 sm:justify-start"
					>
						<div
							class="inline-flex items-center gap-2 rounded-xl border border-outline/15 bg-surface-bright px-3 py-1.5 shadow-sm"
						>
							<Skeleton rounded="rounded-full" class="size-4 shrink-0" />
							<Skeleton rounded="rounded" class="h-3.5 w-28" />
						</div>
						<div
							class="inline-flex items-center gap-2 rounded-xl border border-outline/15 bg-surface-bright px-3 py-1.5 shadow-sm"
						>
							<Skeleton rounded="rounded-full" class="size-4 shrink-0" />
							<Skeleton rounded="rounded" class="h-3.5 w-32" />
						</div>
					</div>
				</div>
			</div>
		</header>

		<!-- Section 1: Account Info Skeleton -->
		<section class="brutalist-section border-b-brutalist-cyan">
			<div class="mb-6 flex justify-end">
				<Skeleton rounded="rounded-xl" class="h-8 w-24" />
			</div>
			<div class="mb-6 flex items-center gap-2">
				<Skeleton rounded="rounded-full" class="size-5 shrink-0" />
				<Skeleton rounded="rounded-md" class="h-6 w-48" />
			</div>

			<div class="grid grid-cols-1 gap-6 text-sm md:grid-cols-2">
				<div class="flex flex-col gap-1.5">
					<Skeleton rounded="rounded" class="h-4 w-28" />
					<Skeleton rounded="rounded" class="h-5 w-44" />
				</div>
				<div class="flex flex-col gap-1.5">
					<Skeleton rounded="rounded" class="h-4 w-32" />
					<Skeleton rounded="rounded" class="h-5 w-52" />
				</div>
				<div class="flex flex-col gap-1.5">
					<Skeleton rounded="rounded" class="h-4 w-20" />
					<Skeleton rounded="rounded" class="h-5 w-24" />
				</div>
				<div class="flex flex-col gap-1.5">
					<Skeleton rounded="rounded" class="h-4 w-32" />
					<Skeleton rounded="rounded" class="h-5 w-36" />
				</div>
			</div>
		</section>
	</div>
</template>

<style scoped>
	@reference "@/assets/css/main.css";
</style>
