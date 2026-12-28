import { useThemeColors } from '@/hooks/use-theme';
import { getScalableLineHeight } from '@/utils/a11y';
import { useState, type ReactNode } from 'react';
import { Platform, useWindowDimensions, View, type TextLayoutEvent } from 'react-native';
import StyledText from './styled-text';

type Lines = TextLayoutEvent['nativeEvent']['lines'];

export function ActionText({ children, bold = false }: { children: ReactNode; bold?: boolean }) {
	const { colors } = useThemeColors();
	const { fontScale } = useWindowDimensions();
	const [lines, setLines] = useState<Lines>([]);
	const lineHeight = getScalableLineHeight(14, fontScale);
	return (
		<View style={{ alignSelf: 'center', maxWidth: '100%', paddingBottom: 3 }}>
			<StyledText
				variant={bold ? 'labelBold' : 'label'}
				onTextLayout={({ nativeEvent }) => setLines(nativeEvent.lines)}
				style={{
					color: colors.onSurface,
					textAlign: 'center',
					lineHeight,
					textDecorationLine: Platform.OS === 'web' ? 'underline' : 'none',
				}}
			>
				{children}
			</StyledText>
			{/* Native underline thickness and offset depend on the font. Follow each wrapped line. */}
			{Platform.OS !== 'web' &&
				lines.map(({ width, y, height }, index) => (
					<View
						key={index}
						pointerEvents="none"
						style={{
							position: 'absolute',
							alignSelf: 'center',
							top: y + height - 1,
							height: 1.5,
							width,
							backgroundColor: colors.onSurface,
							borderRadius: 1,
						}}
					/>
				))}
		</View>
	);
}
