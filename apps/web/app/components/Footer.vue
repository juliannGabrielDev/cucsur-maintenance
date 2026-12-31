<script setup lang="ts">
	import { Icon } from '@iconify/vue';
</script>

<template>
	<footer class="footer">
		<div class="footer__header">
			<div class="footer__branding">
				<div class="flex gap-1">
					<img
						src="~/assets/images/logo.png"
						class="footer__logo"
						alt="CUCSur"
						width="44px"
						height="44px"
					/>
				</div>
				<div>
					<p class="text-h3">Centro Universitario de la Costa Sur</p>
					<p class="text-label font-semibold text-on-surface-variant">
						Sistema de Reportes de Fallas de Mantenimiento
					</p>
				</div>
			</div>
		</div>

		<div class="footer__nav">
			<div class="footer__nav-grid">
				<article class="footer__column">
					<h3 class="footer__column-title">Acerca de</h3>
					<ul class="footer__column-list">
						<li>
							<nuxt-link to="/credits" class="footer__link">
								<Icon icon="ion:people-outline" />
								<span>Créditos</span>
							</nuxt-link>
						</li>
						<li>
							<span
								class="footer__link footer__link--disabled"
								aria-disabled="true"
								title="Próximamente"
							>
								<Icon icon="ion:document-text-outline" class="footer__link-icon" />
								<span class="footer__link-content">
									<span>Documentación</span>
									<span class="footer__soon">Próximamente</span>
								</span>
							</span>
						</li>
						<li>
							<span
								class="footer__link footer__link--disabled"
								aria-disabled="true"
								title="Próximamente"
							>
								<Icon icon="ion:code-slash-outline" class="footer__link-icon" />
								<span class="footer__link-content">
									<span>Código Fuente</span>
									<span class="footer__soon">Próximamente</span>
								</span>
							</span>
						</li>
					</ul>
				</article>

				<article class="footer__column">
					<h3 class="footer__column-title">Descargas</h3>
					<ul class="footer__column-list">
						<li>
							<span
								class="footer__link footer__link--disabled"
								aria-disabled="true"
								title="Próximamente"
							>
								<Icon icon="ion:globe-outline" class="footer__link-icon" />
								<span class="footer__link-content">
									<span>Aplicación Web</span>
									<span class="footer__soon">Próximamente</span>
								</span>
							</span>
						</li>
						<li>
							<span
								class="footer__link footer__link--disabled"
								aria-disabled="true"
								title="Próximamente"
							>
								<Icon icon="ion:logo-android" class="footer__link-icon" />
								<span class="footer__link-content">
									<span>Android</span>
									<span class="footer__soon">Próximamente</span>
								</span>
							</span>
						</li>
						<li>
							<span
								class="footer__link footer__link--disabled"
								aria-disabled="true"
								title="Próximamente"
							>
								<Icon icon="ion:logo-apple" class="footer__link-icon" />
								<span class="footer__link-content">
									<span>iOS</span>
									<span class="footer__soon">Próximamente</span>
								</span>
							</span>
						</li>
					</ul>
				</article>

				<article class="footer__column">
					<h3 class="footer__column-title">Contacto</h3>
					<ul class="footer__column-list">
						<li>
							<a href="tel:+523173825010" class="footer__link">
								<Icon icon="ion:call-outline" class="footer__link-icon" />
								<span>Teléfono</span>
							</a>
						</li>
						<li>
							<a
								href="mailto:soporte.mantenimiento@cucsur.udg.mx"
								class="footer__link"
							>
								<Icon icon="ion:mail-outline" class="footer__link-icon" />
								<span>Correo electrónico</span>
							</a>
						</li>
						<li>
							<a
								href="https://maps.google.com"
								target="_blank"
								rel="noopener noreferrer"
								class="footer__link"
							>
								<Icon icon="ion:map-outline" class="footer__link-icon" />
								<span>Dirección</span>
							</a>
						</li>
					</ul>
				</article>

				<article class="footer__column">
					<h3 class="footer__column-title">Soporte</h3>
					<ul class="footer__column-list">
						<li>
							<span
								class="footer__link footer__link--disabled"
								aria-disabled="true"
								title="Próximamente"
							>
								<Icon icon="ion:book-outline" class="footer__link-icon" />
								<span class="footer__link-content">
									<span>Guía del Usuario</span>
									<span class="footer__soon">Próximamente</span>
								</span>
							</span>
						</li>
					</ul>
				</article>
			</div>
		</div>

		<div class="footer__bottom">
			<p class="text-label text-on-surface-variant">
				&copy; {{ new Date().getFullYear() }} Centro Universitario de la Costa Sur. Todos
				los derechos reservados.
			</p>
		</div>

		<div class="h-44">
			<span class="footer__decorative-text">Reportes</span>
		</div>
	</footer>
</template>

<style scoped>
	@reference "@/assets/css/main.css";

	.footer {
		@apply relative overflow-hidden bg-surface-container px-6 pt-12 pb-8;
	}
	.footer__header {
		@apply flex flex-wrap items-center justify-between gap-6 border-b-2 border-on-surface/10 pb-8;
	}
	.footer__branding {
		@apply flex flex-wrap items-center gap-4;
	}
	.footer__logo {
		@apply aspect-square rounded-xl;
	}
	.footer__nav {
		@apply mt-10 mb-12;
	}
	.footer__nav-grid {
		@apply grid grid-cols-2 gap-x-5 gap-y-8 md:grid-cols-4 md:gap-8;
	}
	.footer__column-title {
		@apply mb-4 font-display text-sm font-bold tracking-wider text-on-surface uppercase;
	}
	.footer__column-list {
		@apply flex flex-col gap-2.5;
	}
	.footer__link {
		@apply flex min-w-0 items-center gap-2 text-sm font-medium text-on-surface-variant decoration-2 underline-offset-2 transition-colors duration-150 hover:text-on-surface hover:underline;
	}
	.footer__link-icon {
		@apply shrink-0;
	}
	.footer__link-content {
		@apply flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 leading-tight;
	}
	.footer__link--disabled {
		@apply cursor-not-allowed items-start opacity-60 hover:text-on-surface-variant hover:no-underline;
	}
	.footer__link--disabled .footer__link-icon {
		@apply mt-0.5;
	}
	.footer__soon {
		@apply inline-flex shrink-0 items-center rounded-md border border-outline/20 bg-surface-container-high px-1.5 py-0.5 text-[10px] leading-none font-bold tracking-wide whitespace-nowrap uppercase;
	}
	.footer__bottom {
		@apply mt-8 flex items-center justify-between border-t-2 border-on-surface/10 pt-6;
	}
	.footer__decorative-text {
		@apply absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/3 font-super text-[300px] leading-none font-black text-on-surface-variant select-none;
	}
</style>
