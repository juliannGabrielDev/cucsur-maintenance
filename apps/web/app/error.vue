<script setup lang="ts">
	import { Icon } from '@iconify/vue';
	import { useAuthStore } from '~/stores/auth';

	useHead({
		title: '¡Chispas, algo salió mal!',
	});

	const props = defineProps<{
		error: {
			statusCode: number;
			message: string;
		};
	}>();

	const authStore = useAuthStore();

	const goHome = () => clearError({ redirect: '/' });
	const navigateShortcut = (path: string) => clearError({ redirect: path });
</script>

<template>
	<DotBackground class="flex min-h-screen w-full flex-col items-center justify-center gap-4 p-6">
		<main id="main-content" tabindex="-1" class="flex w-full flex-col items-center gap-4 focus:outline-none">
		<div class="error-overview">
			<img
				src="~/assets/images/emojis/alien_3d.webp"
				alt=""
				aria-hidden="true"
				class="h-24 w-24"
			/>
			<span class="status-code">{{ props.error.statusCode }}</span>
			<h1 class="text-h2" v-if="props.error.statusCode === 404">
				Esta página no existe o ya no está disponible.
			</h1>
			<h1 class="text-h2" v-else>Algo salió mal.</h1>
			<p class="error-description">
				{{
					props.error.statusCode === 404
						? 'Es posible que el enlace haya caducado, o que la dirección esté mal escrita.'
						: props.error.message
				}}
			</p>
			<button class="btn uppercase" @click="goHome">
				<Icon icon="ion:home" />
				Volver al Inicio
			</button>
		</div>

		<!-- MANAGER shortcuts -->
		<div class="shortcuts" v-if="authStore.userRole === 'MANAGER'">
			<nuxt-link
				v-if="authStore.isAuthenticated"
				to="/manager/reports/faults"
				class="pill uppercase hover:bg-brutalist-yellow hover:text-zinc-950"
				@click.prevent="navigateShortcut('/manager/reports/faults')"
			>
				Fallas
			</nuxt-link>
			<nuxt-link
				to="/manager/reports/services"
				class="pill uppercase hover:bg-brutalist-green hover:text-zinc-950"
				@click.prevent="navigateShortcut('/manager/reports/services')"
			>
				Servicios
			</nuxt-link>
			<nuxt-link
				to="/manager/users"
				class="pill uppercase hover:bg-brutalist-orange hover:text-zinc-950"
				@click.prevent="navigateShortcut('/manager/users')"
			>
				Usuarios
			</nuxt-link>
			<nuxt-link
				to="/manager/profile"
				class="pill uppercase hover:bg-brutalist-pink hover:text-zinc-950"
				@click.prevent="navigateShortcut('/manager/profile')"
			>
				Mi Perfil
			</nuxt-link>
			<nuxt-link
				to="/manager/notifications"
				class="pill uppercase hover:bg-brutalist-purple hover:text-white"
				@click.prevent="navigateShortcut('/manager/notifications')"
			>
				Notificaciones
			</nuxt-link>
		</div>

		<!-- MEMBER shortcuts -->
		<div class="shortcuts" v-if="authStore.userRole === 'MEMBER'">
			<nuxt-link
				to="/member/reports/new-fault"
				class="pill uppercase hover:bg-brutalist-yellow hover:text-zinc-950"
				@click.prevent="navigateShortcut('/member/reports/new-fault')"
			>
				Reportar una falla
			</nuxt-link>
			<nuxt-link
				to="/member/reports/new-service"
				class="pill uppercase hover:bg-brutalist-green hover:text-zinc-950"
				@click.prevent="navigateShortcut('/member/reports/new-service')"
			>
				Solicitar un servicio
			</nuxt-link>
			<nuxt-link
				to="/member/profile"
				class="pill uppercase hover:bg-brutalist-pink hover:text-zinc-950"
				@click.prevent="navigateShortcut('/member/profile')"
			>
				Mi Perfil
			</nuxt-link>
			<nuxt-link
				to="/member/notifications"
				class="pill uppercase hover:bg-brutalist-purple hover:text-white"
				@click.prevent="navigateShortcut('/member/notifications')"
			>
				Notificaciones
			</nuxt-link>
		</div>

		<!-- DEPARTMENT_HEAD shortcuts -->
		<div class="shortcuts" v-if="authStore.userRole === 'DEPARTMENT_HEAD'">
			<nuxt-link
				v-if="authStore.isAuthenticated"
				to="/head/users"
				class="pill uppercase hover:bg-brutalist-yellow hover:text-zinc-950"
				@click.prevent="navigateShortcut('/head/users')"
			>
				Usuarios
			</nuxt-link>
			<nuxt-link
				to="/head/my-department"
				class="pill uppercase hover:bg-brutalist-green hover:text-zinc-950"
				@click.prevent="navigateShortcut('/head/my-department')"
			>
				Mi Área
			</nuxt-link>
			<nuxt-link
				to="/head/profile"
				class="pill uppercase hover:bg-brutalist-pink hover:text-zinc-950"
				@click.prevent="navigateShortcut('/head/profile')"
			>
				Mi Perfil
			</nuxt-link>
			<nuxt-link
				to="/head/notifications"
				class="pill uppercase hover:bg-brutalist-purple hover:text-white"
				@click.prevent="navigateShortcut('/head/notifications')"
			>
				Notificaciones
			</nuxt-link>
		</div>

		<!-- TECHNICIAN shortcuts -->
		<div class="shortcuts" v-if="authStore.userRole === 'TECHNICIAN'">
			<nuxt-link
				v-if="authStore.isAuthenticated"
				to="/technician/history"
				class="pill uppercase hover:bg-brutalist-yellow hover:text-zinc-950"
				@click.prevent="navigateShortcut('/technician/history')"
			>
				Historial
			</nuxt-link>
			<nuxt-link
				to="/technician/reports/new-fault"
				class="pill uppercase hover:bg-brutalist-green hover:text-zinc-950"
				@click.prevent="navigateShortcut('/technician/reports/new-fault')"
			>
				Reportar una falla
			</nuxt-link>
			<nuxt-link
				to="/technician/reports/new-service"
				class="pill uppercase hover:bg-brutalist-orange hover:text-zinc-950"
				@click.prevent="navigateShortcut('/technician/reports/new-service')"
			>
				Solicitar un servicio
			</nuxt-link>
			<nuxt-link
				to="/technician/profile"
				class="pill uppercase hover:bg-brutalist-pink hover:text-zinc-950"
				@click.prevent="navigateShortcut('/technician/profile')"
			>
				Mi Perfil
			</nuxt-link>
			<nuxt-link
				to="/technician/notifications"
				class="pill uppercase hover:bg-brutalist-purple hover:text-white"
				@click.prevent="navigateShortcut('/technician/notifications')"
			>
				Notificaciones
			</nuxt-link>
		</div>
		</main>
	</DotBackground>
	<Footer />
</template>

<style scoped>
	@reference "@/assets/css/main.css";

	.error-overview {
		@apply my-auto flex flex-col items-center gap-4 text-center;
	}
	.status-code {
		@apply font-super text-9xl font-black text-on-surface-variant;
	}
	.error-description {
		@apply max-w-xs font-medium text-on-surface-variant;
	}
	.shortcuts {
		@apply flex flex-wrap justify-center gap-3;
	}
</style>
