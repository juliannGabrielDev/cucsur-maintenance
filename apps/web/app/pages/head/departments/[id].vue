<script setup lang="ts">
	import { Icon } from '@iconify/vue';
	import DepartmentDetail from '~/components/department/DepartmentDetail.vue';

	definePageMeta({ layout: 'head' });
	useHead({ title: 'Detalle de Área' });

	const route = useRoute();
	const departmentId = computed(() => route.params.id as string);

	const { headedDepartments, isMultiDepartmentHead, pending, error, refresh } =
		useHeadedDepartments();

	const hasAccess = computed(() =>
		headedDepartments.value.some((dept) => dept.id === departmentId.value),
	);
</script>

<template>
	<div class="space-y-6">
		<div v-if="isMultiDepartmentHead" class="px-1">
			<NuxtLink to="/head/my-department" class="btn btn--nothing btn--compact">
				<Icon icon="ion:arrow-back" :width="18" :height="18" />
				Mis áreas
			</NuxtLink>
		</div>

		<div
			v-if="pending && headedDepartments.length === 0"
			class="flex items-center justify-center gap-2 py-16 text-on-surface-variant"
		>
			<Icon icon="line-md:loading-loop" class="text-2xl" />
			<span class="font-display font-medium">Cargando área...</span>
		</div>

		<ErrorState
			v-else-if="error"
			message="Ocurrió un problema al verificar el acceso al área."
			@retry="refresh"
		/>

		<EmptyState
			v-else-if="!hasAccess"
			title="Área no accesible"
			description="No tienes permisos de coordinación sobre esta área o no existe."
			action-label="Volver a Mis áreas"
			@action="navigateTo('/head/my-department')"
		/>

		<DepartmentDetail
			v-else
			:key="departmentId"
			:department-id="departmentId"
			:hide-head-title="isMultiDepartmentHead"
		/>
	</div>
</template>
