<script setup lang="ts">
	import { Icon } from '@iconify/vue';

	useHead({ title: 'Créditos' });
</script>

<template>
	<div class="mx-auto max-w-4xl">
		<h1
			class="mb-6 text-center text-6xl font-black text-zinc-800 sm:text-7xl dark:text-zinc-200"
		>
			Créditos
		</h1>
		<div class="table-wrapper mb-6">
			<table class="table min-h-8">
				<thead>
					<tr>
						<th>Nombre</th>
						<th>Github</th>
					</tr>
				</thead>
				<tbody>
					<tr>
						<td>Cristo Fernando Llamas Jaimes</td>
						<td>
							<a
								href="https://github.com/cristollamas6828-tech"
								target="_blank"
								rel="noopener noreferrer"
								class="credits__link"
							>
								<Icon icon="devicon:github" :width="18" :height="18" />
								cristollamas6828-tech
							</a>
						</td>
					</tr>
					<tr>
						<td>Fernando Barajas Lechuga</td>
						<td>
							<a
								href="https://github.com/ferbarajas11930"
								target="_blank"
								rel="noopener noreferrer"
								class="credits__link"
							>
								<Icon icon="devicon:github" :width="18" :height="18" />
								ferbarajas11930
							</a>
						</td>
					</tr>
					<tr>
						<td>Julián Alejandro Gabriel Isidro</td>
						<td>
							<a
								href="https://github.com/juliannGabrielDev"
								target="_blank"
								rel="noopener noreferrer"
								class="credits__link"
							>
								<Icon icon="devicon:github" :width="18" :height="18" />
								JuliannGabrielDev
							</a>
						</td>
					</tr>
				</tbody>
			</table>
		</div>

		<h2 class="mb-2">Atribuciones</h2>
		<div class="table-wrapper">
			<table class="table min-h-8">
				<thead>
					<tr>
						<th>Github</th>
						<th></th>
					</tr>
				</thead>
				<tbody>
					<tr>
						<td>
							<a
								href="https://github.com/humation-labs/humation"
								target="_blank"
								rel="noopener noreferrer"
								class="credits__link"
							>
								<Icon icon="devicon:github" :width="18" :height="18" />
								humation-labs/humation
							</a>
						</td>
						<td>Recursos para Avatares (MIT)</td>
					</tr>
					<tr>
						<td>
							<a
								href="https://github.com/microsoft/fluentui-emoji"
								target="_blank"
								rel="noopener noreferrer"
								class="credits__link"
							>
								<Icon icon="devicon:github" :width="18" :height="18" />
								microsoft/fluentui-emoji
							</a>
						</td>
						<td>Emojis 3D (MIT)</td>
					</tr>
					<tr>
						<td>Alan Sans</td>
						<td>Tipografía principal (SIL OFL)</td>
					</tr>
				</tbody>
			</table>
		</div>
	</div>
</template>

<style scoped>
	@reference "@/assets/css/main.css";

	.credits__link {
		@apply flex items-center gap-1 hover:underline;
	}
</style>
