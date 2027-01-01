import { type MaybeRefOrGetter, ref, toValue, watch } from 'vue';
import { useAuthStore } from '~/stores/auth';
import { isValidAvatarPhotoUrl } from '~/utils/avatar-photo';

const blobUrlCache = new Map<string, string>();
const inFlightRequests = new Map<string, Promise<string | null>>();
const failedUrls = new Set<string>();

export function revokeAvatarPhotoUrl(url?: string | null) {
	if (!url) return;
	const cached = blobUrlCache.get(url);
	if (cached) {
		URL.revokeObjectURL(cached);
		blobUrlCache.delete(url);
	}
	failedUrls.delete(url);
	inFlightRequests.delete(url);
}

export function clearAvatarPhotoCache() {
	for (const blobUrl of blobUrlCache.values()) {
		URL.revokeObjectURL(blobUrl);
	}
	blobUrlCache.clear();
	inFlightRequests.clear();
	failedUrls.clear();
}

export function useAvatarPhoto(photoUrl: MaybeRefOrGetter<string | null | undefined>) {
	const authStore = useAuthStore();
	const { $api } = useNuxtApp();

	const src = ref<string | null>(null);
	const hasError = ref(false);

	if (import.meta.client) {
		let requestSeq = 0;

		watch(
			[() => toValue(photoUrl), () => authStore.token],
			async ([rawUrl, token]) => {
				const seq = ++requestSeq;
				hasError.value = false;

				if (!token || !isValidAvatarPhotoUrl(rawUrl)) {
					src.value = null;
					return;
				}

				const cached = blobUrlCache.get(rawUrl);
				if (cached) {
					src.value = cached;
					return;
				}

				if (failedUrls.has(rawUrl)) {
					src.value = null;
					hasError.value = true;
					return;
				}

				src.value = null;

				let pending = inFlightRequests.get(rawUrl);
				if (!pending) {
					pending = $api<Blob>(rawUrl, {
						responseType: 'blob',
						redirect: 'error',
					})
						.then((blob) => {
							if (!blob || blob.size === 0) {
								failedUrls.add(rawUrl);
								return null;
							}
							const objectUrl = URL.createObjectURL(blob);
							blobUrlCache.set(rawUrl, objectUrl);
							return objectUrl;
						})
						.catch(() => {
							failedUrls.add(rawUrl);
							return null;
						})
						.finally(() => {
							inFlightRequests.delete(rawUrl);
						});
					inFlightRequests.set(rawUrl, pending);
				}

				const resolved = await pending;
				if (seq !== requestSeq) return;

				if (resolved) {
					src.value = resolved;
				} else {
					src.value = null;
					hasError.value = true;
				}
			},
			{ immediate: true },
		);
	}

	const markError = () => {
		const rawUrl = toValue(photoUrl);
		if (rawUrl) {
			revokeAvatarPhotoUrl(rawUrl);
			failedUrls.add(rawUrl);
		}
		src.value = null;
		hasError.value = true;
	};

	return {
		src,
		hasError,
		markError,
	};
}
