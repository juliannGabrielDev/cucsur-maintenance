import { Canvas, Rect, Shader, Skia } from '@shopify/react-native-skia';
import { memo, useMemo } from 'react';
import {
	useColorScheme,
	useWindowDimensions,
	View,
	ViewProps,
} from 'react-native';

const source = Skia.RuntimeEffect.Make(`
  uniform float2 iResolution;
  uniform vec4 iColor;
  uniform float spacing;

  half4 main(float2 fragCoord) {
    float2 grid = mod(fragCoord, spacing);
    float dist = distance(grid, float2(spacing / 2.0));
    float radius = 0.8; // Ligeramente más pequeño para sutileza
    float alpha = smoothstep(radius + 0.5, radius - 0.5, dist);
    float finalAlpha = iColor.a * alpha;
    return half4(iColor.rgb * finalAlpha, finalAlpha);
  }
`)!;

export const DotBackground = memo(({ style, ...props }: ViewProps) => {
	const { width, height } = useWindowDimensions();
	const colorScheme = useColorScheme();
	const isDark = colorScheme === 'dark';

	const uniforms = useMemo(() => {
		return {
			iResolution: [width, height],
			iColor: isDark ? [1, 1, 1, 0.4] : [0, 0, 0, 0.4],
			spacing: 24.0,
		};
	}, [isDark, width, height]);

	return (
		<View
			className="absolute inset-0"
			style={style}
			pointerEvents="none"
			{...props}
		>
			<Canvas style={{ flex: 1 }}>
				<Rect x={0} y={0} width={width} height={height}>
					<Shader source={source} uniforms={uniforms} />
				</Rect>
			</Canvas>
		</View>
	);
});
