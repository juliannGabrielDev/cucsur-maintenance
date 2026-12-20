import { useStyles, useThemeColors } from '@/hooks/use-theme';
import { createSharedStyles } from '@/styles/common';
import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';
import StyledText from './styled-text';

type IoniconName = ComponentProps<typeof Ionicons>['name'];

export interface TagProps {
	label?: string;
	icon?: IoniconName;
	backgroundColor?: string;
	textColor?: string;
	style?: StyleProp<ViewStyle>;
}

export function Tag({
	label,
	icon,
	backgroundColor,
	textColor,
	style,
}: TagProps) {
	const sharedStyles = useStyles((c) => createSharedStyles(c));
	const { colors } = useThemeColors();

	const bg = backgroundColor ?? colors.surfaceContainer;
	const fg = textColor ?? colors.onSurface;

	return (
		<View
			className="shadow-brutalist-1"
			style={[sharedStyles.tag, { backgroundColor: bg }, style]}
		>
      {icon && <Ionicons name={icon} size={14} color={fg} />}
      {label && <StyledText variant="captionSemiBold" style={{ color: fg }}>{label}</StyledText>}
		</View>
	);
}
