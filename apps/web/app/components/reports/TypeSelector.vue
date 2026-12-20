<script setup lang="ts">
	interface Props {
		basePath: string;
	}

	defineProps<Props>();
</script>

<template>
	<h1 class="text-center">¿Qué tipo de atención necesitas?</h1>
	<p class="mt-2 text-center font-medium text-on-surface-variant">
		Selecciona la opción que mejor describa tu situación.
	</p>
	<div class="options">
		<NuxtLink :to="`${basePath}/new-fault`" class="card card--fault shadow-low">
			<div class="box card__icon">
				<img
					src="~/assets/images/emojis/construction_3d.webp"
					alt="Falla"
					width="36"
					height="36"
				/>
			</div>
			<h2>Reportar una falla</h2>
			<p class="card__description">
				Algo está roto, dañado o representa un riesgo para la comunidad.
			</p>
			<ul class="card__list">
				<li>Fugas de agua o problemas eléctricos</li>
				<li>Aires acondicionados averiados</li>
				<li>Mobiliario o infraestructura rota</li>
			</ul>
		</NuxtLink>
		<NuxtLink :to="`${basePath}/new-service`" class="card card--service shadow-low">
			<div class="box card__icon">
				<img
					src="~/assets/images/emojis/bucket_3d.webp"
					alt="Solicitud de servicio"
					width="36"
					height="36"
				/>
			</div>
			<h2>Solicitar un servicio</h2>
			<p class="card__description">
				Necesitas insumos, limpieza o apoyo logístico para continuar tus actividades.
			</p>
			<ul class="card__list">
				<li>Reposición de garrafones de agua</li>
				<li>Limpieza de aulas o laboratorios</li>
				<li>Insumos de baño o papelería</li>
			</ul>
		</NuxtLink>
	</div>
</template>

<style scoped>
	@reference "@/assets/css/main.css";

	.options {
		@apply mt-8 flex flex-wrap justify-center gap-6;
	}
	.card {
		@apply w-100 space-y-3 rounded-xl bg-surface-container p-6 transition-transform;
	}

	@media (min-width: 768px) {
		.card:hover {
			@apply -translate-y-2;
		}
	}
	.card:active {
		@apply translate-y-2;
	}
	.card__icon {
		@apply w-fit p-2;
	}
	.card--fault .card__icon {
		background-color: color-mix(in srgb, var(--color-brutalist-orange) 20%, transparent);
	}
	.card--service .card__icon {
		background-color: color-mix(in srgb, var(--color-brutalist-cyan) 20%, transparent);
	}

	.card__description {
		@apply -mt-2 text-sm text-on-surface-variant;
	}

	.card__list {
		@apply flex flex-col gap-2;

		li {
			@apply flex items-center gap-2 text-sm text-on-surface;

			&::before {
				content: '✓';
				@apply shrink-0 font-bold text-brutalist-green;
			}
		}
	}
</style>
