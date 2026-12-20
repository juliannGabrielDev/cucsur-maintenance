<script setup lang="ts">
	const { isVisible, message, duration, actionLabel, handleAction, handleClose } = useToast();
</script>

<template>
	<NuxtLayout>
		<VitePwaManifest />
		<NuxtPage />
	</NuxtLayout>

	<Toast
		v-model="isVisible"
		:message="message"
		:duration="duration"
		:action-label="actionLabel"
		@action="handleAction"
		@close="handleClose"
	/>
</template>
