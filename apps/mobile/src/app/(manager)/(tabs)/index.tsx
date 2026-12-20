import StyledText from '@/components/common/styled-text';
import { ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function ManagerHome() {
	const insets = useSafeAreaInsets();

	return (
		<ScrollView
			contentContainerStyle={{
				paddingTop: insets.top + 72,
				paddingBottom: insets.bottom + 100,
				paddingHorizontal: 20,
				gap: 24,
			}}
		>
			<StyledText variant="h1">Hola</StyledText>
		</ScrollView>
	);
}
