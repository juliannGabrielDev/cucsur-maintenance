<script setup lang="ts">
	import UserDetail from '~/components/user/UserDetail.vue';

	definePageMeta({ layout: 'manager' });
	useHead({ title: 'Editar Usuario' });

	const route = useRoute();
	const id = route.params.id as string;
</script>

<template>
	<UserDetail :user-id="id" />
</template>
