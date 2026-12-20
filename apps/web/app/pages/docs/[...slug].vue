<script setup lang="ts">
	const route = useRoute();

	const { data: page } = await useAsyncData(route.path, () => {
		return queryCollection('docs').path(route.path).first();
	});
</script>

<template>
	<main class="mx-auto max-w-4xl px-4 py-8">
		<NuxtLink to="/" class="mb-4 inline-block text-sm text-blue-600 hover:underline">
			← Volver al inicio
		</NuxtLink>

		<article class="docs-content max-w-none">
			<ContentRenderer v-if="page" :value="page" />
			<div v-else class="py-12 text-center">
				<h1 class="text-2xl font-bold">Documentación no encontrada</h1>
				<p class="mt-2 text-gray-600">El archivo que buscas no existe o fue movido.</p>
			</div>
		</article>
	</main>
</template>

<style scoped>
	.docs-content :deep(h1) {
		margin-bottom: 1.5rem;
	}

	.docs-content :deep(h2) {
		margin-top: 2rem;
		margin-bottom: 1rem;
	}

	.docs-content :deep(h3) {
		margin-top: 1.5rem;
		margin-bottom: 0.75rem;
	}

	.docs-content :deep(p) {
		margin-bottom: 1.25rem;
		line-height: 1.7;
	}

	.docs-content :deep(ul),
	.docs-content :deep(ol) {
		margin-top: 0.5rem;
		margin-bottom: 1.25rem;
		padding-left: 1.5rem;
	}

	.docs-content :deep(li) {
		margin-bottom: 0.5rem;
	}
</style>
