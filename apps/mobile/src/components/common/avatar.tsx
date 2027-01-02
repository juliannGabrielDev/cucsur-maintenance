import { AvatarConfig, DEFAULT_AVATAR } from '@/constants/avatar-config';
import { AVATAR_SVGS } from '@/constants/avatar-svgs';
import { useStyles, type ThemeColors } from '@/hooks/use-theme';
import { avatarPhotoSource } from '@/services/api';
import { useAuthStore } from '@/stores/use-auth-store';
import { useEffect, useMemo, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

export type AvatarShape = 'circle' | 'square' | 'rounded';
export type AvatarSize = 'sm' | 'md' | 'lg' | 'xl' | '2xl';

const SIZE_PIXELS: Record<AvatarSize, number> = {
	sm: 32,
	md: 48,
	lg: 80,
	xl: 128,
	'2xl': 152,
};

type ShadowDepth = 0 | 0.5 | 1 | 2 | 3;

const SHADOW_OFFSET_MAP: Record<ShadowDepth, number> = {
	0: 0,
	0.5: 2,
	1: 4,
	2: 8,
	3: 12,
};

const SHAPE_RADIUS: Record<AvatarShape, number> = {
	circle: 9999,
	square: 0,
	rounded: 16,
};

const createStyles = (colors: ThemeColors) =>
	StyleSheet.create({
		shadowLayer: {
			backgroundColor: colors.shadow,
			borderColor: colors.outline,
		},
		surface: {
			position: 'absolute',
			top: 0,
			right: 0,
			bottom: 0,
			left: 0,
			borderColor: colors.outline,
			overflow: 'hidden',
		},
		surfaceBare: {
			position: 'relative',
			flexShrink: 0,
			borderColor: colors.outline,
			overflow: 'hidden',
		},
		avatarLayer: {
			position: 'absolute',
			inset: 0,
		},
	});

export interface AvatarProps {
	config?: Partial<AvatarConfig> | null;
	photoUrl?: string | null;
	size?: AvatarSize | number;
	className?: string;
	showShadow?: boolean;
	shape?: AvatarShape;
	/** Desplazamiento en px de la sombra offset (0 = sin sombra). Por defecto 1. */
	shadowOffset?: ShadowDepth;
	/**
	 * Grosor del borde brutalista en px.
	 * Por defecto 4 (con sombra) / 2 (sin sombra). Pasa 0 para no usar borde.
	 */
	borderWidth?: number;
}

const svgCache = new Map<string, string>();

function getProcessedSvg(
	slot: string,
	id: string,
	skin: string,
	clothes: string,
	hair: string,
): string | null {
	const rawXml = AVATAR_SVGS[slot]?.[id];
	if (!rawXml) return null;

	const cacheKey = `${slot}_${id}_${skin}_${clothes}_${hair}`;
	const cached = svgCache.get(cacheKey);
	if (cached) return cached;

	let processed = rawXml
		.replace(/var\(--hm-skin,\s*[^)]+\)/g, skin)
		.replace(/var\(--hm-clothes,\s*[^)]+\)/g, clothes)
		.replace(/var\(--hm-hair,\s*[^)]+\)/g, hair)
		.replace(/var\(--hm-stroke,\s*[^)]+\)/g, '#000000');

	// Extract <style> block and parse CSS rules into map of className -> attributes string
	const styleBlockMatch = processed.match(/<style>([\s\S]*?)<\/style>/i);
	if (styleBlockMatch) {
		const styleContent = styleBlockMatch[1];

		// Map class names to dictionary of presentation attributes
		const classStylesMap = new Map<string, Record<string, string>>();

		// Regex to capture selector and CSS declaration block e.g. .st0, .st1 { fill: none; ... }
		const ruleRegex = /([^{]+)\{([^}]+)\}/g;
		let ruleMatch: RegExpExecArray | null;

		while ((ruleMatch = ruleRegex.exec(styleContent)) !== null) {
			const rawSelectors = ruleMatch[1];
			const declarations = ruleMatch[2];

			// Parse CSS properties into key/value pairs
			const props: Record<string, string> = {};
			const declRegex = /([a-zA-Z0-9_-]+)\s*:\s*([^;]+);?/g;
			let declMatch: RegExpExecArray | null;

			while ((declMatch = declRegex.exec(declarations)) !== null) {
				const propName = declMatch[1].trim();
				let propVal = declMatch[2].trim();
				propVal = propVal.replace(
					/var\(--hm-stroke,\s*[^)]+\)/g,
					'#000000',
				);
				props[propName] = propVal;
			}

			// Assign props to each class in selector list (e.g. .st0, .st1)
			const selectors = rawSelectors.split(',');
			for (const sel of selectors) {
				const trimmedSel = sel.trim();
				if (trimmedSel.startsWith('.')) {
					const className = trimmedSel.slice(1);
					const existing = classStylesMap.get(className) || {};
					classStylesMap.set(className, { ...existing, ...props });
				}
			}
		}

		// Replace class="..." in SVG elements with inline attributes
		processed = processed.replace(
			/class="([^"]+)"/g,
			(match, classNamesStr) => {
				const classNames = classNamesStr.split(/\s+/);
				const mergedProps: Record<string, string> = {};

				for (const cn of classNames) {
					const styles = classStylesMap.get(cn);
					if (styles) {
						Object.assign(mergedProps, styles);
					}
				}

				const attrs = Object.entries(mergedProps)
					.map(([key, val]) => `${key}="${val}"`)
					.join(' ');

				return attrs ? attrs : '';
			},
		);

		// Remove <defs> containing <style> so react-native-svg renders inline attributes properly
		processed = processed.replace(/<defs>[\s\S]*?<\/defs>/gi, '');
	}

	svgCache.set(cacheKey, processed);
	return processed;
}

export default function Avatar({
	config,
	photoUrl,
	size = 'md',
	className = '',
	showShadow = true,
	shape = 'circle',
	shadowOffset = 1,
	borderWidth,
}: AvatarProps) {
	const token = useAuthStore((state) => state.token);
	const [photoLoadFailed, setPhotoLoadFailed] = useState(false);

	useEffect(() => {
		setPhotoLoadFailed(false);
	}, [photoUrl, token]);

	const photoSource = useMemo(
		() => (photoLoadFailed ? undefined : avatarPhotoSource(photoUrl, token)),
		[photoUrl, token, photoLoadFailed],
	);

	// Hydrate with default avatar if config is incomplete
	const avatar = useMemo<AvatarConfig>(
		() => ({
			...DEFAULT_AVATAR,
			...config,
		}),
		[config],
	);

	const styles = useStyles(createStyles);

	const avatarSize =
		typeof size === 'number' ? size : (SIZE_PIXELS[size] ?? SIZE_PIXELS.md);

	const shapeRadius = SHAPE_RADIUS[shape] ?? SHAPE_RADIUS.circle;

	const getPartId = (slotValue?: string) => {
		if (!slotValue || slotValue === '000') return null;
		return String(slotValue).padStart(3, '0');
	};

	const bodyId = getPartId(avatar.body);
	const headId = getPartId(avatar.head);
	const glassesId = getPartId(avatar.glasses);
	const itemId = getPartId(avatar.item);
	const catId = getPartId(avatar.cat);

	const bodyXml = useMemo(
		() =>
			bodyId
				? getProcessedSvg(
						'body',
						bodyId,
						avatar.skin,
						avatar.clothes,
						avatar.hair,
					)
				: null,
		[bodyId, avatar.skin, avatar.clothes, avatar.hair],
	);

	const headXml = useMemo(
		() =>
			headId
				? getProcessedSvg(
						'head',
						headId,
						avatar.skin,
						avatar.clothes,
						avatar.hair,
					)
				: null,
		[headId, avatar.skin, avatar.clothes, avatar.hair],
	);

	const glassesXml = useMemo(
		() =>
			glassesId
				? getProcessedSvg(
						'glasses',
						glassesId,
						avatar.skin,
						avatar.clothes,
						avatar.hair,
					)
				: null,
		[glassesId, avatar.skin, avatar.clothes, avatar.hair],
	);

	const itemXml = useMemo(
		() =>
			itemId
				? getProcessedSvg(
						'item',
						itemId,
						avatar.skin,
						avatar.clothes,
						avatar.hair,
					)
				: null,
		[itemId, avatar.skin, avatar.clothes, avatar.hair],
	);

	const catXml = useMemo(
		() =>
			catId
				? getProcessedSvg(
						'cat',
						catId,
						avatar.skin,
						avatar.clothes,
						avatar.hair,
					)
				: null,
		[catId, avatar.skin, avatar.clothes, avatar.hair],
	);

	const avatarLayers = photoSource ? (
		<Image
			source={photoSource}
			style={styles.avatarLayer}
			resizeMode="cover"
			onError={() => setPhotoLoadFailed(true)}
		/>
	) : (
		<>
			{bodyXml && (
				<View
					className="z-10"
					style={[
						{ transform: [{ translateY: '65%' }] },
						styles.avatarLayer,
					]}
				>
					<SvgXml xml={bodyXml} width="100%" height="100%" />
				</View>
			)}

			{headXml && (
				<View className="z-20" style={styles.avatarLayer}>
					<SvgXml xml={headXml} width="100%" height="100%" />
				</View>
			)}

			{glassesXml && (
				<View className="z-30" style={styles.avatarLayer}>
					<SvgXml xml={glassesXml} width="100%" height="100%" />
				</View>
			)}

			{itemXml && (
				<View className="z-40" style={styles.avatarLayer}>
					<SvgXml xml={itemXml} width="100%" height="100%" />
				</View>
			)}

			{catXml && (
				<View className="z-50" style={styles.avatarLayer}>
					<SvgXml xml={catXml} width="100%" height="100%" />
				</View>
			)}
		</>
	);

	if (showShadow) {
		const offset = SHADOW_OFFSET_MAP[shadowOffset];
		const hasShadow = shadowOffset > 0;
		const effectiveBorderWidth = borderWidth ?? 4;

		return (
			<View className={className} style={{ position: 'relative' }}>
				{hasShadow ? (
					<View
						style={[
							styles.shadowLayer,
							{
								width: avatarSize,
								height: avatarSize,
								borderRadius: shapeRadius,
								borderWidth: effectiveBorderWidth,
							},
						]}
					>
						{/* Superficie offset */}
						<View
							style={[
								styles.surface,
								{
									width: avatarSize,
									height: avatarSize,
									borderRadius: shapeRadius,
									backgroundColor: avatar.background,
									borderWidth: effectiveBorderWidth,
									transform: [
										{ translateX: -offset },
										{ translateY: -offset },
									],
								},
							]}
						>
							{avatarLayers}
						</View>
					</View>
				) : (
					<View
						style={[
							styles.surfaceBare,
							{
								width: avatarSize,
								height: avatarSize,
								borderRadius: shapeRadius,
								backgroundColor: avatar.background,
								borderWidth: effectiveBorderWidth,
							},
						]}
					>
						{avatarLayers}
					</View>
				)}
			</View>
		);
	}

	return (
		<View
			className={className}
			style={[
				styles.surfaceBare,
				{
					width: avatarSize,
					height: avatarSize,
					borderRadius: shapeRadius,
					backgroundColor: avatar.background,
					borderWidth: borderWidth ?? 2,
				},
			]}
		>
			{avatarLayers}
		</View>
	);
}
