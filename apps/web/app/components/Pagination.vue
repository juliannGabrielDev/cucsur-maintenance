<script setup lang="ts">
	import { Icon } from '@iconify/vue';
	import { computed } from 'vue';

	const currentPage = defineModel<number>({ default: 1 });

	const props = withDefaults(
		defineProps<{
			hasNextPage?: boolean;
			hasPreviousPage?: boolean;
			lastPage?: number;
			pending?: boolean;
		}>(),
		{
			hasNextPage: false,
			hasPreviousPage: false,
			lastPage: 1,
			pending: false,
		},
	);

	const visiblePages = computed(() => {
		const current = currentPage.value;
		const last = props.lastPage;
		const delta = 1;
		const range: (number | string)[] = [];
		for (let i = Math.max(2, current - delta); i <= Math.min(last - 1, current + delta); i++) {
			range.push(i);
		}
		if (current - delta > 2) {
			range.unshift('...');
		}
		if (current + delta < last - 1) {
			range.push('...');
		}
		range.unshift(1);
		if (last > 1) {
			range.push(last);
		}
		return range;
	});
</script>

<template>
	<nav
		aria-label="Paginación"
		class="my-6 flex flex-wrap items-center justify-end gap-2"
	>
		<button
			type="button"
			aria-label="Página anterior"
			class="btn btn--square"
			:class="{ 'btn--disabled': !hasPreviousPage }"
			:disabled="!hasPreviousPage || pending"
			@click="currentPage--"
		>
			<Icon icon="ion:chevron-back" aria-hidden="true" />
		</button>

		<template v-for="(p, index) in visiblePages" :key="index">
			<span
				v-if="p === '...'"
				aria-hidden="true"
				class="px-2 font-bold text-on-surface-variant"
				>...</span
			>
			<button
				v-else
				type="button"
				:aria-label="`Página ${p}`"
				:aria-current="p === currentPage ? 'page' : undefined"
				class="btn btn--square h-10 w-10 p-0 text-base"
				:class="
					p === currentPage
						? 'translate-x-0.5 translate-y-0.5 bg-on-surface-variant! text-inverse-on-surface! shadow-none!'
						: 'bg-surface-container-high! text-on-surface! hover:bg-sch-hover!'
				"
				:disabled="pending"
				@click="currentPage = p as number"
			>
				{{ p }}
			</button>
		</template>

		<button
			type="button"
			aria-label="Página siguiente"
			class="btn btn--square"
			:class="{ 'btn--disabled': !hasNextPage }"
			:disabled="!hasNextPage || pending"
			@click="currentPage++"
		>
			<Icon icon="ion:chevron-forward" aria-hidden="true" />
		</button>
	</nav>
</template>
