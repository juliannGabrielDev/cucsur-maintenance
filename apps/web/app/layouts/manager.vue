<script setup lang="ts">
	const route = useRoute();

	const links = [
		{ label: 'Inicio', href: '/manager' },
		{ label: 'Fallas', href: '/manager/reports/faults' },
		{ label: 'Servicios', href: '/manager/reports/services' },
		{ label: 'Áreas', href: '/manager/departments' },
		{ label: 'Usuarios', href: '/manager/users' },
		{ label: 'Claves', href: '/manager/access-codes' },
	];

	const activeNavbarHrefOverride = useState<string | null>(
		'active-navbar-href-override',
		() => null,
	);

	// ponytail: O(N) scan of links array is safe as links count is small (<10). If links grow, map exact paths.
	const isLinkActive = (href: string) => {
		if (activeNavbarHrefOverride.value) {
			return activeNavbarHrefOverride.value === href;
		}
		if (href === '/manager') {
			if (route.path === '/manager') return true;
			const otherLinksMatch = links
				.filter((l) => l.href !== '/manager')
				.some((l) => route.path === l.href || route.path.startsWith(l.href + '/'));
			return route.path.startsWith('/manager/') && !otherLinksMatch;
		}
		return route.path === href || route.path.startsWith(href + '/');
	};
</script>

<template>
	<DotBackground class="min-h-dvh w-full">
		<a href="#main-content" class="skip-link">Saltar al contenido principal</a>
		<AppNavbar
			home-href="/manager"
			notifications-href="/manager/notifications"
			profile-href="/manager/profile"
		>
			<li v-for="link in links" :key="link.href">
				<NuxtLink
					:to="link.href"
					class="navbar__link"
					:class="
						isLinkActive(link.href) ? 'navbar__link--active' : 'navbar__link--inactive'
					"
				>
					<div class="flex items-center gap-1">
						<span>{{ link.label }}</span>
						<span
							v-if="isLinkActive(link.href) && route.path !== link.href"
							class="navbar__position-indicator"
						></span>
					</div>
				</NuxtLink>
			</li>
		</AppNavbar>
		<main id="main-content" tabindex="-1" class="mx-auto max-w-400 p-2 pt-4 focus:outline-none sm:p-4 lg:p-6">
			<slot />
		</main>
		<Footer />
	</DotBackground>
</template>

<style scoped>
	@reference "@/assets/css/main.css";

	.navbar__link {
		@apply cursor-pointer text-nowrap;
	}
	.navbar__link > div {
		@apply rounded-2xl border-zinc-200 px-3 py-1 text-nowrap lg:border lg:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900;
	}
	.navbar__link--active {
		@apply font-bold;
	}
	.navbar__link--inactive {
		@apply font-medium text-on-surface-variant;
	}
	.navbar__position-indicator {
		@apply h-1 w-1 rounded-full bg-zinc-700 dark:bg-zinc-200;
	}
</style>
