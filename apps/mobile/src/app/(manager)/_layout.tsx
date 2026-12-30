import { Stack } from 'expo-router';
import { View } from 'react-native';

export default function ManagerLayout() {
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
				<Stack.Screen name="users/[id]" />
				<Stack.Screen name="departments/[id]" />
				<Stack.Screen name="reports/faults/history" />
				<Stack.Screen name="reports/services/history" />
			</Stack>
		</View>
	);
}
