import { Stack } from 'expo-router';
import { View } from 'react-native';

export default function MemberLayout() {
	return (
		<View className="flex-1">
			<Stack
				screenOptions={{
					headerShown: false,
				}}
			>
				<Stack.Screen name="(tabs)" />
				<Stack.Screen name="my-profile" />
				<Stack.Screen name="notifications" />
				<Stack.Screen name="settings" />
			</Stack>
		</View>
	);
}
