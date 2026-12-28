<script setup lang="ts">
	import { Icon } from '@iconify/vue';

	const route = useRoute();
	const { isMultiDepartmentHead } = useHeadedDepartments();

	const links = computed(() => [
		{ label: 'Panel de aprobación', href: '/head', matchPaths: ['/head'] },
		{ label: 'Usuarios', href: '/head/users', matchPaths: ['/head/users'] },
		{
			label: isMultiDepartmentHead.value ? 'Mis áreas' : 'Mi área',
			href: '/head/my-department',
			matchPaths: ['/head/my-department', '/head/departments'],
		},
		{
			label: 'Nueva falla',
			href: '/head/reports/new-fault',
			icon: 'ion:add',
			matchPaths: ['/head/reports/new-fault'],
		},
		{
			label: 'Nueva solicitud',
			href: '/head/reports/new-service',
			icon: 'ion:add',
			matchPaths: ['/head/reports/new-service'],
		},
	]);

	const activeNavbarHrefOverride = useState<string | null>(
		'active-navbar-href-override',
		() => null,
	);

	// ponytail: O(N) scan of links array is safe as links count is small (<10). If links grow, map exact paths.
	const isLinkActive = (href: string) => {
		if (activeNavbarHrefOverride.value) {
			return activeNavbarHrefOverride.value === href;
		}
		if (href === '/head') {
			if (route.path === '/head') return true;
			const otherLinksMatch = links.value
				.filter((l) => l.href !== '/head')
				.some((l) =>
					l.matchPaths.some((p) => route.path === p || route.path.startsWith(p + '/')),
				);
			return route.path.startsWith('/head/') && !otherLinksMatch;
		}
		const target = links.value.find((l) => l.href === href);
		const prefixes = target?.matchPaths ?? [href];
		return prefixes.some((p) => route.path === p || route.path.startsWith(p + '/'));
	};
</script>

<template>
	<DotBackground class="min-h-dvh w-full">
		<a href="#main-content" class="skip-link">Saltar al contenido principal</a>
		<AppNavbar
			home-href="/head"
			notifications-href="/head/notifications"
			profile-href="/head/profile"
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
						<Icon
							v-if="link.icon"
							:icon="link.icon"
							width="12"
							class="hidden lg:block"
						/>
					</div>
				</NuxtLink>
			</li>
		</AppNavbar>
		<main id="main-content" tabindex="-1" class="mx-auto max-w-350 p-2 pt-4 focus:outline-none sm:p-4 lg:p-6">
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
