<script setup lang="ts">
	import { Icon } from '@iconify/vue';

	const handleClick = () => {
		alert('Button clicked!');
	};

	const email = ref('');
	const password = ref('');
	const showPassword = ref(false);
	const errors = reactive({ email: '' });

	function triggerEmailError() {
		errors.email = errors.email ? '' : 'Este campo es requerido';
	}

	const codeBtn = `<!-- Modificadores: btn--primary | btn--secondary | btn--danger -->
<button class="btn btn--primary">Primary</button>
<button class="btn btn--secondary">Secondary</button>
<button class="btn btn--danger">Danger</button>

<!-- Desactivado: agrega btn--disabled -->
<button class="btn btn--primary btn--disabled" disabled>Desactivado</button>

<!-- Con ícono (de @iconify/vue) -->
<button class="btn btn--primary">
  <Icon icon="ion:rocket" />
  Con ícono
</button>`;

	const codeBtnSquare = `<!-- btn--square hace el botón cuadrado (aspect-ratio 1:1) -->
<!-- Usa siempre <span class="sr-only"> para accesibilidad -->
<button class="btn btn--primary btn--square">
  <Icon icon="ion:notifications" />
  <span class="sr-only">Notificaciones</span>
</button>

<!-- Puedes sobreescribir el color con Tailwind -->
<button class="btn btn--square bg-pink-500">
  <Icon icon="ion:home" />
  <span class="sr-only">Inicio</span>
</button>`;

	const codeInput = `<!-- Estructura base de un input -->
<div class="input-group">
  <label class="input-label">Correo*</label>

  <!-- input-box--error agrega borde rojo cuando hay un error -->
  <div class="input-box" :class="{ 'input-box--error': !!errors.email }">

    <!-- input-icon: ícono a la izquierda (opcional) -->
    <span class="input-icon">
      <Icon icon="ion:mail-outline" :width="24" :height="24" />
    </span>

    <input v-model="email" class="input-field" type="text" placeholder="..." />
  </div>

  <!-- Mensaje de error animado (opcional) -->
  <Transition ...>
    <span v-if="errors.email" class="input-error">{{ errors.email }}</span>
  </Transition>
</div>`;

	const codeInputPassword = `<!-- input-toggle: botón a la derecha (toggle de visibilidad) -->
<div class="input-box">
  <span class="input-icon">
    <Icon icon="ion:lock-closed-outline" :width="24" :height="24" />
  </span>
  <input
    v-model="password"
    class="input-field"
    :type="showPassword ? 'text' : 'password'"
    placeholder="••••••••"
  />
  <button type="button" class="input-toggle" @click="showPassword = !showPassword">
    <Icon
      :icon="showPassword ? 'ion:eye-off-outline' : 'ion:eye-outline'"
      :width="24"
      :height="24"
    />
  </button>
</div>`;

	const codeBox = `<!-- Caja estática (por defecto usa color primary) -->
<div class="box">Contenido</div>

<!-- Sobreescribir color con Tailwind -->
<div class="box bg-secondary">Con color secundario</div>

<!-- Caja clickeable: agrega efecto de press y cursor pointer -->
<!-- Usar <button> para semántica correcta -->
<button class="box box--clickable bg-secondary" @click="handler">
  Presionable
</button>`;

	const codeTypography = `<!-- Los h1-h3 ya tienen estilos responsivos por defecto.
     Usa .text-h* cuando el elemento HTML no coincide con la variante visual deseada. -->

<span class="text-h1">Título grande en un span</span>
<p class="text-h2">Subtítulo en un párrafo</p>

<!-- Escala responsiva (mobile → tablet md: → desktop lg:) -->
<!-- .text-h1  24px → 30px → 36px  (Poppins Bold, leading-snug) -->
<!-- .text-h2  20px → 24px          (Poppins Bold, leading-snug) -->
<!-- .text-h3  18px → 20px          (Poppins Bold, leading-snug) -->

<!-- Clases de cuerpo (tamaño fijo) -->
<!-- .text-body | .text-body-semibold | .text-body-bold   -->
<!-- .text-label | .text-caption                          -->

<!-- Color atenuado para info secundaria -->
<p class="text-body text-on-surface-variant">Este es un texto atenuado</p>`;

	const codePill = `<!-- Pill básico -->
<button class="pill">Etiqueta</button>

<!-- Con borde de color personalizado -->
<button class="pill border-primary text-primary">Activo</button>
<button class="pill border-danger text-danger">Error</button>

<!-- Desactivado: quita sombra, opacidad 50%, cursor not-allowed -->
<button class="pill pill--disabled" disabled>Desactivado</button>`;

	const codeLogo = `<!-- Default -->
<Logo />

<!-- Sin sombra -->
<Logo :with-shadow="false" />

<!-- Tamaño personalizado con clases de Tailwind -->
<Logo size-class="w-20 h-20" />`;

	const codeTable = `<!-- Estructura base -->
<div class="table-wrapper">
  <table class="table">
    <thead>
      <tr>
        <th>Columna A</th>
        <th>Columna B</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>Dato 1</td>
        <td>Dato 2</td>
      </tr>
    </tbody>
    <!-- tfoot opcional para totales o resúmenes -->
    <tfoot>
      <tr>
        <td>Total</td>
        <td>—</td>
      </tr>
    </tfoot>
  </table>
</div>

<!-- Variante compacta -->
<div class="table-wrapper">
  <table class="table table--compact"> ... </table>
</div>

<!-- Variante rayada -->
<div class="table-wrapper">
  <table class="table table--striped"> ... </table>
</div>`;

	const reportes = [
		{
			id: '#001',
			tipo: 'Avería',
			descripcion: 'Fuga de agua en tubería principal',
			estado: 'En proceso',
			fecha: '01/04/2026',
		},
		{
			id: '#002',
			tipo: 'Servicio',
			descripcion: 'Solicitud de poda de árboles',
			estado: 'Pendiente',
			fecha: '02/04/2026',
		},
		{
			id: '#003',
			tipo: 'Avería',
			descripcion: 'Luminaria pública apagada',
			estado: 'Completo',
			fecha: '03/04/2026',
		},
		{
			id: '#004',
			tipo: 'Servicio',
			descripcion: 'Recolección de basura no realizada',
			estado: 'Pendiente',
			fecha: '03/04/2026',
		},
	];

	const estadoClases: Record<string, string> = {
		'En proceso': 'border-brutalist-purple text-brutalist-purple',
		Pendiente: 'border-secondary text-secondary',
		Completo: 'border-brutalist-green text-brutalist-green',
	};
</script>

<template>
	<div class="flex flex-col gap-10">
		<div>
			<h1>Guía de Componentes</h1>
			<p class="mt-1 text-on-surface-variant">
				Referencia visual y de código para los componentes y clases CSS del proyecto.
			</p>
		</div>

		<!-- ───────────────────────────── BOTONES ───────────────────────────── -->
		<section class="flex flex-col gap-4">
			<h2>Botones — <code class="text-primary">.btn</code></h2>
			<p class="text-label text-on-surface-variant">
				Usa la clase base <code>.btn</code> junto con un modificador de color. Añade iconos
				de <code>@iconify/vue</code> libremente dentro del botón.
			</p>

			<div class="flex flex-wrap items-center gap-3">
				<button class="btn btn--primary uppercase" @click="handleClick">
					<Icon icon="ion:rocket" />
					Primary
				</button>
				<button class="btn btn--secondary uppercase">
					Secondary
					<Icon icon="ion:star" />
				</button>
				<button class="btn btn--danger uppercase">Danger</button>
				<button class="btn btn--primary btn--disabled uppercase">
					<Icon icon="ion:rocket" />
					Desactivado
				</button>
			</div>

			<CodeBlock :code="codeBtn" />

			<h3 class="mt-2">Botón cuadrado — <code class="text-primary">.btn--square</code></h3>
			<p class="text-label text-on-surface-variant">
				Para botones de solo ícono. Agrega siempre un
				<code>&lt;span class="sr-only"&gt;</code> para accesibilidad.
			</p>

			<div class="flex flex-wrap items-center gap-3">
				<button class="btn btn--primary btn--square">
					<Icon icon="ion:notifications" />
					<span class="sr-only">Notificaciones</span>
				</button>
				<button class="btn btn--square bg-pink-500">
					<Icon icon="ion:home" />
					<span class="sr-only">Inicio</span>
				</button>
				<button class="btn btn--primary btn--square btn--disabled">
					<Icon icon="ion:notifications" />
					<span class="sr-only">Notificaciones</span>
				</button>
			</div>

			<CodeBlock :code="codeBtnSquare" />
		</section>

		<!-- ───────────────────────────── INPUTS ────────────────────────────── -->
		<section class="flex flex-col gap-4">
			<h2>Campos de texto — <code class="text-primary">.input-group</code></h2>
			<p class="text-label text-on-surface-variant">
				Los inputs se componen de varias clases que trabajan juntas. La estructura siempre
				es:
				<code>.input-group</code> → <code>.input-label</code> → <code>.input-box</code> →
				<code>.input-field</code>.
			</p>

			<div class="input-group max-w-80">
				<label class="input-label">Correo*</label>
				<div class="input-box" :class="{ 'input-box--error': !!errors.email }">
					<span class="input-icon">
						<Icon icon="ion:mail-outline" :width="24" :height="24" />
					</span>
					<input
						v-model="email"
						class="input-field"
						type="text"
						placeholder="tu.correo@dominio.com"
					/>
				</div>
				<Transition
					enter-active-class="transition-all duration-200 ease-out"
					enter-from-class="opacity-0 -translate-y-1"
					leave-active-class="transition-all duration-150 ease-in"
					leave-to-class="opacity-0 -translate-y-1"
				>
					<span v-if="errors.email" class="input-error">{{ errors.email }}</span>
				</Transition>
			</div>
			<button class="btn btn--danger w-fit text-sm" @click="triggerEmailError">
				Simular error
			</button>

			<CodeBlock :code="codeInput" />

			<h3 class="mt-2">Con toggle de contraseña</h3>
			<p class="text-label text-on-surface-variant">
				Usa <code>.input-toggle</code> para el botón del ojo al lado derecho.
			</p>

			<div class="input-group max-w-80">
				<label class="input-label">Contraseña*</label>
				<div class="input-box">
					<span class="input-icon">
						<Icon icon="ion:lock-closed-outline" :width="24" :height="24" />
					</span>
					<input
						v-model="password"
						class="input-field"
						:type="showPassword ? 'text' : 'password'"
						placeholder="••••••••"
					/>
					<button
						type="button"
						class="input-toggle"
						@click="showPassword = !showPassword"
					>
						<Icon
							:icon="showPassword ? 'ion:eye-off-outline' : 'ion:eye-outline'"
							:width="24"
							:height="24"
						/>
					</button>
				</div>
			</div>

			<CodeBlock :code="codeInputPassword" />

			<h3 class="mt-2">Resumen de clases</h3>
			<div class="table-wrapper">
				<table class="table">
					<thead>
						<tr>
							<th>Clase</th>
							<th>Descripción</th>
						</tr>
					</thead>
					<tbody>
						<tr
							v-for="row in [
								['.input-group', 'Contenedor externo, agrega margen inferior'],
								['.input-label', 'Etiqueta del campo'],
								['.input-box', 'Contenedor del input con borde y sombra'],
								[
									'.input-box--error',
									'Modificador para estado de error (borde rojo)',
								],
								['.input-field', 'El <input> en sí'],
								['.input-icon', 'Ícono a la izquierda (opcional)'],
								['.input-toggle', 'Botón/ícono a la derecha (opcional)'],
								['.input-error', 'Mensaje de error debajo del campo'],
							]"
							:key="row[0]"
						>
							<td>
								<code class="text-primary">{{ row[0] }}</code>
							</td>
							<td class="text-on-surface-variant">{{ row[1] }}</td>
						</tr>
					</tbody>
				</table>
			</div>
		</section>

		<!-- ───────────────────────────── BOXES ─────────────────────────────── -->
		<section class="flex flex-col gap-4">
			<h2>Cajas — <code class="text-primary">.box</code></h2>
			<p class="text-label text-on-surface-variant">
				Contenedor con estilo brutalist. Usa <code>.box--clickable</code> para versiones
				interactivas con efecto de presión.
			</p>

			<div class="flex flex-wrap gap-3">
				<div class="box max-w-80">
					<p class="font-bold">Ejemplo de caja estática</p>
					<br />
					<p>
						Lorem ipsum dolor sit amet consectetur adipisicing elit. Quidem impedit quae
						exercitationem libero obcaecati alias totam, nesciunt aut ut molestias
						nostrum, amet saepe ipsa sunt excepturi odio fugit. Nulla, quos?
					</p>
				</div>
				<button class="box box--clickable max-w-80 bg-secondary" @click="handleClick">
					<p class="font-bold">Ejemplo de caja presionable</p>
					<br />
					<p>
						Lorem ipsum dolor sit amet consectetur adipisicing elit. Dolorum
						reprehenderit distinctio quidem delectus vitae ipsam temporibus laboriosam!
						Praesentium sunt, ut aperiam dolore a voluptas dolorum, exercitationem
						mollitia, porro natus asperiores?
					</p>
				</button>
			</div>

			<CodeBlock :code="codeBox" />
		</section>

		<!-- ───────────────────────────── PILL ─────────────────────────────── -->
		<section class="flex flex-col gap-4">
			<h2>Pill — <code class="text-primary">.pill</code></h2>
			<p class="text-label text-on-surface-variant">
				Etiqueta/chip pequeño con efecto de presión. Usa <code>&lt;button&gt;</code> para
				elementos interactivos o <code>&lt;span&gt;</code> para solo lectura.
			</p>

			<div class="flex flex-wrap items-center gap-3">
				<button class="pill">Etiqueta</button>
				<button class="pill border-primary text-primary">Activo</button>
				<button class="pill border-danger text-danger">Error</button>
				<button class="pill pill--disabled" disabled>Desactivado</button>
			</div>

			<CodeBlock :code="codePill" />
		</section>

		<!-- ───────────────────────────── TIPOGRAFÍA ─────────────────────────── -->
		<section class="flex flex-col gap-4">
			<h2>Tipografía — <code class="text-primary">.text-*</code></h2>
			<p class="text-label text-on-surface-variant">
				Úsalas cuando el elemento HTML no coincide con la variante visual deseada. Los
				headings escalan automáticamente según el viewport.
			</p>

			<div class="flex flex-col gap-2">
				<p class="text-h1">text-h1 — Poppins Bold · 24 / 30 / 36px</p>
				<p class="text-h2">text-h2 — Poppins Bold · 20 / 24px</p>
				<p class="text-h3">text-h3 — Poppins Bold · 18 / 20px</p>
				<p class="text-body">text-body — Inter Regular · 16px</p>
				<p class="text-body-semibold">text-body-semibold — Inter SemiBold · 16px</p>
				<p class="text-body-bold">text-body-bold — Inter Bold · 16px</p>
				<p class="text-label">text-label — Inter Medium · 14px</p>
				<p class="text-caption">text-caption — Inter Regular · 12px</p>
				<p class="text-body text-on-surface-variant">
					text-on-surface-variant — Color atenuado para info secundaria
				</p>
			</div>

			<div class="rounded-xl border-2 border-dashed border-outline-variant p-4">
				<p class="text-label font-bold tracking-wider text-primary uppercase">
					Tip: .text-on-surface-variant
				</p>
				<p class="mt-1 text-sm text-on-surface-variant">
					Esta clase reduce el contraste del texto para indicar que es información
					secundaria o de apoyo (como leyendas, placeholders o descripciones).
					Automáticamente cambia de gris oscuro (zinc-600) en modo claro a gris claro
					(zinc-300) en modo oscuro.
				</p>
			</div>

			<CodeBlock :code="codeTypography" />
		</section>

		<!-- ───────────────────────────── TABLE ─────────────────────────────── -->
		<section class="flex flex-col gap-4">
			<h2>Tabla — <code class="text-primary">.table</code></h2>
			<p class="text-label text-on-surface-variant">
				Envuelve siempre la tabla en <code>.table-wrapper</code> para el borde, sombra y
				scroll horizontal. Usa <code>.table--compact</code> para tablas densas y
				<code>.table--striped</code> para filas alternadas.
			</p>

			<!-- Tabla con datos realistas -->
			<div class="table-wrapper">
				<table class="table">
					<thead>
						<tr>
							<th>ID</th>
							<th>Tipo</th>
							<th>Descripción</th>
							<th>Estado</th>
							<th>Fecha</th>
							<th></th>
						</tr>
					</thead>
					<tbody>
						<tr v-for="reporte in reportes" :key="reporte.id">
							<td class="font-mono font-bold text-on-surface-variant">
								{{ reporte.id }}
							</td>
							<td>{{ reporte.tipo }}</td>
							<td class="max-w-xs text-on-surface-variant">
								{{ reporte.descripcion }}
							</td>
							<td>
								<span class="pill" :class="estadoClases[reporte.estado]">
									{{ reporte.estado }}
								</span>
							</td>
							<td class="text-on-surface-variant">{{ reporte.fecha }}</td>
							<td>
								<button
									class="btn btn--primary btn--square btn--disabled py-1 text-xs shadow-none"
									style="
										padding: 4px 8px;
										aspect-ratio: unset;
										font-size: 0.75rem;
									"
								>
									Ver
								</button>
							</td>
						</tr>
					</tbody>
					<tfoot>
						<tr>
							<td colspan="2">Total</td>
							<td colspan="4">{{ reportes.length }} reportes</td>
						</tr>
					</tfoot>
				</table>
			</div>

			<!-- Variante compacta -->
			<h3 class="mt-2">Compacta — <code class="text-primary">.table--compact</code></h3>
			<div class="table-wrapper">
				<table class="table--compact table">
					<thead>
						<tr>
							<th>Clase</th>
							<th>Descripción</th>
							<th>Aplica a</th>
						</tr>
					</thead>
					<tbody>
						<tr
							v-for="row in [
								['.table-wrapper', 'Contenedor with borde, sombra y scroll', 'div'],
								['.table', 'Clase base de la tabla', 'table'],
								['.table--compact', 'Padding reducido, texto xs', 'table'],
								['.table--striped', 'Filas pares con fondo secundario', 'table'],
							]"
							:key="row[0]"
						>
							<td>
								<code class="text-primary">{{ row[0] }}</code>
							</td>
							<td class="text-on-surface-variant">{{ row[1] }}</td>
							<td>
								<code class="text-xs text-on-surface-variant">{{ row[2] }}</code>
							</td>
						</tr>
					</tbody>
				</table>
			</div>

			<CodeBlock :code="codeTable" />
		</section>

		<!-- ───────────────────────────── LOGO ──────────────────────────────── -->
		<section class="flex flex-col gap-4">
			<h2>Logo</h2>
			<p class="text-label text-on-surface-variant">
				Componente <code>&lt;Logo&gt;</code>. Acepta props para el tamaño y la sombra.
			</p>

			<div class="flex flex-wrap items-end gap-6">
				<div class="flex flex-col items-center gap-2">
					<Logo />
					<span class="text-caption text-on-surface-variant">Default</span>
				</div>
				<div class="flex flex-col items-center gap-2">
					<Logo :with-shadow="false" />
					<span class="text-caption text-on-surface-variant">Sin sombra</span>
				</div>
				<div class="flex flex-col items-center gap-2">
					<Logo size-class="w-20 h-20" />
					<span class="text-caption text-on-surface-variant">w-20 h-20</span>
				</div>
			</div>

			<CodeBlock :code="codeLogo" />
		</section>
	</div>
</template>
