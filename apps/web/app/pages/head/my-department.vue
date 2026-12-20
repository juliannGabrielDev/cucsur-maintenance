<script setup lang="ts">
	import { Icon } from '@iconify/vue';
	import DepartmentCard from '~/components/department/DepartmentCard.vue';
	import DepartmentDetail from '~/components/department/DepartmentDetail.vue';

	definePageMeta({ layout: 'head' });

	const { headedDepartments, isMultiDepartmentHead, pending, error, refresh } =
		useHeadedDepartments();

	useHead({
		title: computed(() => (isMultiDepartmentHead.value ? 'Mis Áreas' : 'Mi Área')),
	});
</script>

<template>
	<div
		v-if="pending && headedDepartments.length === 0"
		class="flex items-center justify-center gap-2 py-16 text-on-surface-variant"
	>
		<Icon icon="line-md:loading-loop" class="text-2xl" />
		<span class="font-display font-medium">Cargando áreas...</span>
	</div>

	<ErrorState
		v-else-if="error"
		message="Ocurrió un problema al cargar tus áreas asignadas."
		@retry="refresh"
	/>

	<EmptyState
		v-else-if="headedDepartments.length === 0"
		title="Sin áreas asignadas"
		description="Aún no tienes departamentos o laboratorios asignados bajo tu coordinación."
	/>

	<DepartmentDetail
		v-else-if="headedDepartments.length === 1 && headedDepartments[0]"
		:department-id="headedDepartments[0].id"
	/>

	<div v-else class="space-y-8 pb-12">
		<header class="px-2">
			<h1 class="text-h1--super">Mis Áreas</h1>
			<p class="text-label text-center font-bold text-on-surface-variant">
				Selecciona una de tus {{ headedDepartments.length }} áreas para administrarla.
			</p>
		</header>

		<div class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
			<DepartmentCard
				v-for="dept in headedDepartments"
				:key="dept.id"
				:department="dept"
				:to="`/head/departments/${dept.id}`"
			/>
		</div>
	</div>
</template>
