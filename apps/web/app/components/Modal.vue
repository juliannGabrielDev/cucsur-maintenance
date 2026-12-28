<script setup lang="ts">
	import { Icon } from '@iconify/vue';
	import { useEventListener, useScroll } from '@vueuse/core';
	import { computed, nextTick, onUnmounted, ref, watch } from 'vue';

	const isOpen = defineModel<boolean>({ default: false });
	const titleId = useId();

	const overlayRef = ref<HTMLElement | null>(null);
	const dialogRef = ref<HTMLElement | null>(null);
	const bodyRef = ref<HTMLElement | null>(null);
	const previousFocus = ref<HTMLElement | null>(null);
	const { y: scrollY, arrivedState } = useScroll(bodyRef);

	const canScroll = ref(false);

	function checkCanScroll() {
		if (bodyRef.value) {
			canScroll.value = bodyRef.value.scrollHeight > bodyRef.value.clientHeight;
		}
	}

	watch(isOpen, (value) => {
		if (value) {
			setTimeout(checkCanScroll, 50);
		}
	});

	const hasTopShadow = computed(() => canScroll.value && scrollY.value > 2);
	const hasBottomShadow = computed(() => canScroll.value && !arrivedState.bottom);

	const props = withDefaults(
		defineProps<{
			title?: string;
			size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl' | '5xl';
			closeOnBackdrop?: boolean;
		}>(),
		{
			size: 'sm',
			closeOnBackdrop: true,
		},
	);

	const emit = defineEmits<{
		close: [];
	}>();

	function close() {
		isOpen.value = false;
		emit('close');
	}

	function getFocusableElements(): HTMLElement[] {
		if (!overlayRef.value) return [];
		const nodes = overlayRef.value.querySelectorAll<HTMLElement>(
			'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
		);
		return Array.from(nodes).filter(
			(el) => el !== dialogRef.value && el.getClientRects().length > 0,
		);
	}

	// Close on Escape and trap Tab focus within the open dialog
	if (import.meta.client) {
		useEventListener('keydown', (e: KeyboardEvent) => {
			if (!isOpen.value) return;
			if (e.key === 'Escape') {
				e.preventDefault();
				close();
				return;
			}
			if (e.key === 'Tab') {
				const focusable = getFocusableElements();
				if (focusable.length === 0) {
					e.preventDefault();
					dialogRef.value?.focus();
					return;
				}
				const first = focusable[0]!;
				const last = focusable[focusable.length - 1]!;
				const active = document.activeElement as HTMLElement | null;

				if (!active || active === dialogRef.value || !overlayRef.value?.contains(active)) {
					e.preventDefault();
					(e.shiftKey ? last : first).focus();
				} else if (e.shiftKey && active === first) {
					e.preventDefault();
					last.focus();
				} else if (!e.shiftKey && active === last) {
					e.preventDefault();
					first.focus();
				}
			}
		});
	}

	// Prevent background scroll and manage focus when modal opens/closes
	watch(
		isOpen,
		(value, oldValue) => {
			if (import.meta.client) {
				if (value) {
					if (!oldValue) {
						const active = document.activeElement;
						previousFocus.value = active instanceof HTMLElement ? active : null;
					}
					document.body.style.overflow = 'hidden';
					nextTick(() => {
						if (!overlayRef.value?.contains(document.activeElement)) {
							dialogRef.value?.focus();
						}
					});
				} else {
					document.body.style.overflow = '';
					if (oldValue) {
						const trigger = previousFocus.value;
						previousFocus.value = null;
						nextTick(() => {
							if (trigger?.isConnected) {
								trigger.focus();
							}
						});
					}
				}
			}
		},
		{ immediate: true },
	);

	onUnmounted(() => {
		if (import.meta.client) {
			document.body.style.overflow = '';
		}
	});

	const sizeClasses = computed(() => {
		switch (props.size) {
			case 'md':
				return 'max-w-md';
			case 'lg':
				return 'max-w-lg';
			case 'xl':
				return 'max-w-xl';
			case '2xl':
				return 'max-w-2xl';
			case '3xl':
				return 'max-w-3xl';
			case '4xl':
				return 'max-w-4xl';
			case '5xl':
				return 'max-w-5xl';
			case 'sm':
			default:
				return 'max-w-sm';
		}
	});
</script>

<template>
	<Teleport to="body">
		<Transition name="modal">
			<div
				v-if="isOpen"
				ref="overlayRef"
				class="fixed inset-0 z-300 flex items-center justify-center bg-surface-bright/30 px-4 py-8 backdrop-blur-sm"
				@click="closeOnBackdrop ? close() : null"
			>
				<button
					class="btn btn--nothing btn--square absolute top-4 right-4 text-on-surface"
					type="button"
					aria-label="Cerrar"
					@click="close"
				>
					<Icon icon="ion:close" width="20px" height="20px" aria-hidden="true" />
				</button>

				<div
					ref="dialogRef"
					tabindex="-1"
					class="modal-content relative flex max-h-full w-full flex-col overflow-hidden rounded-3xl bg-surface-dim shadow-2xl focus:outline-none"
					:class="sizeClasses"
					role="dialog"
					aria-modal="true"
					:aria-labelledby="title ? titleId : undefined"
					@click.stop
				>
					<!-- Header/Title (Fixed on top) -->
					<div
						v-if="title || $slots.header"
						class="relative z-10 flex shrink-0 items-start justify-between gap-4 p-6 pb-3 transition-shadow duration-200"
						:class="{ 'shadow-[0_4px_12px_-2px_rgba(0,0,0,0.15)] dark:shadow-[0_4px_12px_-2px_rgba(0,0,0,0.5)]': hasTopShadow }"
					>
						<slot name="header">
							<h3 v-if="title" :id="titleId" class="font-super text-xl font-extrabold">
								{{ title }}
							</h3>
						</slot>
					</div>

					<!-- Body Content (Scrollable) -->
					<div
						ref="bodyRef"
						class="modal-body flex-1 overflow-y-auto px-6"
						:class="{
							'pt-6': !title && !$slots.header,
							'pb-6': !$slots.footer,
							'py-2': (title || $slots.header) && $slots.footer,
						}"
					>
						<slot />
					</div>

					<!-- Footer/Actions (Fixed on bottom) -->
					<div
						v-if="$slots.footer"
						class="relative z-10 flex shrink-0 justify-end gap-3 p-6 pt-4 transition-shadow duration-200"
						:class="{ 'shadow-[0_-4px_12px_-2px_rgba(0,0,0,0.15)] dark:shadow-[0_-4px_12px_-2px_rgba(0,0,0,0.5)]': hasBottomShadow }"
					>
						<slot name="footer" />
					</div>
				</div>
			</div>
		</Transition>
	</Teleport>
</template>

<style scoped>
	/* Hide scrollbar on the modal body */
	.modal-body {
		scrollbar-width: none;
		-ms-overflow-style: none;
	}
	.modal-body::-webkit-scrollbar {
		display: none;
	}

	/* Overlay Fade transition */
	.modal-enter-active,
	.modal-leave-active {
		transition: opacity 0.25s ease;
	}

	.modal-enter-from,
	.modal-leave-to {
		opacity: 0;
	}

	/* Springy scaling transition for the dialog card */
	.modal-enter-active .modal-content,
	.modal-leave-active .modal-content {
		transition: transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
	}

	.modal-enter-from .modal-content,
	.modal-leave-to .modal-content {
		transform: scale(0.9) translateY(10px);
	}

	@media (prefers-reduced-motion: reduce) {
		.modal-enter-active,
		.modal-leave-active,
		.modal-enter-active .modal-content,
		.modal-leave-active .modal-content {
			transition: none;
		}
	}
</style>
