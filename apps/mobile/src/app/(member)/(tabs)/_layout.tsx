import { DotBackground } from '@/components/ui/dot-background';
import { CustomTabBar } from '@/components/ui/tabs/custom-tab-bar';
import TopAppBar from '@/components/ui/top-app-bar';
import { Tabs } from 'expo-router';
import { View } from 'react-native';

export default function MemberTabsLayout() {
	return (
		<View className="bg-surface flex-1">
			<DotBackground />
			<TopAppBar />
			<Tabs
				tabBar={(props) => <CustomTabBar {...props} />}
				screenOptions={{
					headerShown: false,
					sceneStyle: { backgroundColor: 'transparent' },
				}}
			>
				<Tabs.Screen
					name="index"
					options={{
						title: 'Inicio',
						tabBarIcon: 'home' as any,
					}}
				/>
				<Tabs.Screen
					name="new-fault"
					options={{
						title: 'Falla',
						tabBarIcon: 'alert-circle' as any,
					}}
				/>
				<Tabs.Screen
					name="new-service"
					options={{
						title: 'Servicio',
						tabBarIcon: 'document-text' as any,
					}}
				/>
			</Tabs>
		</View>
	);
}
