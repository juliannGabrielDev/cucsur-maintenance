<script setup lang="ts">
	import DepartmentDetail from '~/components/department/DepartmentDetail.vue';

	definePageMeta({ layout: 'manager' });
	useHead({ title: 'Detalles del Departamento' });

	const route = useRoute();
	const id = route.params.id as string;
</script>

<template>
	<DepartmentDetail :department-id="id" />
</template>
