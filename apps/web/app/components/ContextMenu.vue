<script lang="ts">
	export interface ContextMenuItem {
		label: string;
		icon?: string;
		danger?: boolean;
		disabled?: boolean;
		action: () => void | Promise<void>;
	}
</script>

<script setup lang="ts">
	import { Icon } from '@iconify/vue';
	import { onClickOutside, onKeyStroke, useEventListener } from '@vueuse/core';
	import { nextTick, ref } from 'vue';

	const items = ref<ContextMenuItem[]>([]);
	const visible = ref(false);
	const x = ref(0);
	const y = ref(0);
	const menuRef = ref<HTMLElement | null>(null);

	function close() {
		visible.value = false;
	}

	async function open(event: MouseEvent, menuItems: ContextMenuItem[]) {
		event.preventDefault();
		items.value = menuItems;
		x.value = event.clientX;
		y.value = event.clientY;
		visible.value = true;

		// Keep the menu inside the viewport
		await nextTick();
		const rect = menuRef.value?.getBoundingClientRect();
		if (!rect) return;
		const margin = 8;
		x.value = Math.max(
			margin,
			Math.min(event.clientX, window.innerWidth - rect.width - margin),
		);
		y.value = Math.max(
			margin,
			Math.min(event.clientY, window.innerHeight - rect.height - margin),
		);
	}

	async function handleSelect(item: ContextMenuItem) {
		if (item.disabled) return;
		close();
		await item.action();
	}

	onClickOutside(menuRef, close);
	onKeyStroke('Escape', close);
	if (import.meta.client) {
		useEventListener(window, 'scroll', close, { capture: true });
		useEventListener(window, 'resize', close);
	}

	defineExpose({ open, close });
</script>

<template>
	<Teleport to="body">
		<Transition
			enter-active-class="transition-all duration-100 ease-out"
			enter-from-class="scale-95 opacity-0"
			leave-active-class="transition-all duration-75 ease-in"
			leave-to-class="scale-95 opacity-0"
		>
			<div
				v-if="visible"
				ref="menuRef"
				class="context-menu"
				:style="{ top: `${y}px`, left: `${x}px` }"
				role="menu"
			>
				<button
					v-for="(item, index) in items"
					:key="index"
					type="button"
					class="context-menu__item"
					:class="{
						'context-menu__item--danger': item.danger,
						'context-menu__item--disabled': item.disabled,
					}"
					role="menuitem"
					:disabled="item.disabled"
					@click="handleSelect(item)"
				>
					<Icon v-if="item.icon" :icon="item.icon" :width="18" :height="18" />
					<span>{{ item.label }}</span>
				</button>
			</div>
		</Transition>
	</Teleport>
</template>

<style scoped>
	@reference "@/assets/css/main.css";

	.context-menu {
		@apply fixed z-[9999] flex w-max min-w-52 origin-top-left flex-col overflow-hidden rounded-xl bg-surface-container-high py-1;
		box-shadow: var(--shadow-elevation-low);
	}
	.context-menu__item {
		@apply flex cursor-pointer items-center gap-2 px-3 py-2 text-left text-sm font-medium whitespace-nowrap text-on-surface transition-colors duration-100 hover:bg-sc-hover;
	}
	.context-menu__item--danger {
		@apply text-danger;
	}
	.context-menu__item--disabled {
		@apply cursor-default opacity-50 hover:bg-transparent;
	}
</style>
