import { DotBackground } from '@/components/ui/dot-background';
import { CustomTabBar } from '@/components/ui/tabs/custom-tab-bar';
import TopAppBar from '@/components/ui/top-app-bar';
import { Tabs } from 'expo-router';
import { View } from 'react-native';

export default function ManagerTabsLayout() {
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
					name="faults"
					options={{
						title: 'Fallas',
						tabBarIcon: 'alert-circle' as any,
					}}
				/>

				<Tabs.Screen
					name="services"
					options={{
						title: 'Servicios',
						tabBarIcon: 'document-text' as any,
					}}
				/>

				<Tabs.Screen
					name="departments"
					options={{
						title: 'Áreas',
						tabBarIcon: 'business' as any,
					}}
				/>

				<Tabs.Screen
					name="users"
					options={{
						title: 'Usuarios',
						tabBarIcon: 'people' as any,
					}}
				/>
			</Tabs>
		</View>
	);
}
