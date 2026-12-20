export type Banner = {
	id: string;
	src: string;
	thumb: string;
};

const THUMB_MODIFIERS = 's_640x320,f_webp,q_80';

const files = import.meta.glob('~/assets/images/banners/*.{webp,jpg,jpeg,png}', {
	eager: true,
	import: 'default',
}) as Record<string, string>;

export const DEFAULT_BANNER_ID = 'banner-001';

function fileName(key: string): string {
	return key.split('/').pop() ?? key;
}

export const BANNERS: Banner[] = Object.entries(files)
	.map(([key, src]) => {
		const name = fileName(key);
		return {
			id: name.replace(/\.(webp|jpg|jpeg|png)$/i, ''),
			src,
			thumb: `/_ipx/${THUMB_MODIFIERS}/${name}`,
		};
	})
	.sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));

export function getBannerById(id?: string | null): Banner {
	return (
		BANNERS.find((banner) => banner.id === id) ??
		BANNERS.find((banner) => banner.id === DEFAULT_BANNER_ID) ?? {
			id: DEFAULT_BANNER_ID,
			src: '',
			thumb: '',
		}
	);
}
