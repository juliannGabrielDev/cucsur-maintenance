<script setup lang="ts">
	import { Icon } from '@iconify/vue';
</script>

<template>
	<section
		class="mx-auto flex min-h-[65vh] max-w-2xl flex-col items-center justify-center space-y-4 rounded-3xl bg-transparent p-6 md:bg-surface-container"
	>
		<div class="flex flex-col items-center justify-center">
			<img
				src="~/assets/images/emojis/parachute_3d.webp"
				alt="Paracaídas"
				class="h-28 w-28 object-contain"
			/>

			<h1 class="mt-3 font-extrabold">Todo bajo control.</h1>

			<p class="mt-2 text-sm leading-tight font-semibold">
				No tienes notificaciones pendientes por ahora.<br />
				Te avisaremos en cuanto ocurra algo importante.
			</p>
			<div class="mt-8 flex flex-wrap items-center justify-center gap-3">
				<NuxtLink to="/" class="btn uppercase">
					<Icon icon="ion:home" :width="20" :height="20" />
					<span>Ir al Inicio</span>
				</NuxtLink>
			</div>
		</div>
	</section>
</template>
