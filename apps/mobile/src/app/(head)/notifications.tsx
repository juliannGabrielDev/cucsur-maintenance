import StyledText from '@/components/common/styled-text';
import { DotBackground } from '@/components/ui/dot-background';
import TopAppBar from '@/components/ui/top-app-bar';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function NotificationsScreen() {
	const insets = useSafeAreaInsets();
	return (
		<View className="bg-surface flex-1">
			<DotBackground />
			<TopAppBar />
			<View
				className="flex-1 px-5"
				style={{ paddingTop: insets.top + 72 }}
			>
				<StyledText variant="h1">Notificaciones</StyledText>
			</View>
		</View>
	);
}
