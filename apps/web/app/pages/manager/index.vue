<script setup lang="ts">
	import { CAMPUS_LABELS } from '#imports';
	import { useAuthStore } from '~/stores/auth';

	definePageMeta({ layout: 'manager' });
	useHead({ title: 'Inicio' });

	const authStore = useAuthStore();
</script>

<template>
	<div>
		<UserAvatar :avatar="authStore.user?.avatar" size="lg" class="mx-auto" />
		<h1 class="my-4 text-center text-4xl sm:text-7xl sm:font-black">
			Hola, {{ authStore.user?.name.split(' ')[0] || 'Usuario' }}
		</h1>

		<!-- stats -->
		<section class="stats">
			<h2 class="stats__title">Estadísticas</h2>
			<div class="stats__grid">
				<StatCard
					label="En Atención"
					value="0"
					icon="ion:play-circle"
					icon-class="bg-primary"
				/>
				<StatCard
					label="Pendientes de Jefe"
					value="0"
					icon="ion:time"
					icon-class="bg-brutalist-orange"
				/>
				<StatCard
					label="Escalados por SLA (24h)"
					value="0"
					icon="ion:warning"
					icon-class="bg-danger"
				/>
				<StatCard
					label="Tiempo de Resolución"
					value="0"
					icon="ion:timer"
					icon-class="bg-brutalist-green"
				/>
			</div>
		</section>

		<div class="controls">
			<select class="select py-1">
				<option :value="undefined" disabled selected>Sedes</option>
				<option v-for="(label, key) in CAMPUS_LABELS" :key="key" :value="key">
					{{ label }}
				</option>
			</select>
			<select class="select py-1">
				<option disabled selected>Periodo</option>
				<option>Este mes</option>
				<option>Últimos 7 días</option>
				<option>Este año</option>
			</select>
		</div>
	</div>
</template>

<style scoped>
	@reference "@/assets/css/main.css";

	.controls {
		@apply fixed bottom-4 left-1/2 z-10 flex -translate-x-1/2 gap-2 rounded-3xl bg-white p-3 shadow-md dark:bg-zinc-800;
	}

	/* --- Stats Block --- */
	.stats {
		@apply flex flex-col gap-4 px-2;
	}
	.stats__grid {
		@apply grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4;
	}
</style>
