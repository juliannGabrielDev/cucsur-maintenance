import { DotBackground } from '@/components/ui/dot-background';
import { CustomTabBar } from '@/components/ui/tabs/custom-tab-bar';
import TopAppBar from '@/components/ui/top-app-bar';
import { useMyDepartments } from '@/hooks/use-departments';
import { Tabs } from 'expo-router';
import { View } from 'react-native';

export default function HeadTabsLayout() {
	const { data: myDepartments = [] } = useMyDepartments();
	const isMultiDepartment = myDepartments.length > 1;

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
					name="users"
					options={{
						title: 'Usuarios',
						tabBarIcon: 'people' as any,
					}}
				/>
				<Tabs.Screen
					name="my-department"
					options={{
						title: isMultiDepartment ? 'Mis Áreas' : 'Mi Área',
						tabBarIcon: 'business' as any,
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
