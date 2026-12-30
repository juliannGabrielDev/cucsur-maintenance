import { DotBackground } from '@/components/ui/dot-background';
import { CustomTabBar } from '@/components/ui/tabs/custom-tab-bar';
import TopAppBar from '@/components/ui/top-app-bar';
import { useT } from '@/hooks/use-t';
import { Tabs } from 'expo-router';
import { View } from 'react-native';

export default function ManagerTabsLayout() {
	const { t } = useT();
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
						title: t('tabs.home'),
						tabBarIcon: 'home' as any,
					}}
				/>

				<Tabs.Screen
					name="faults"
					options={{
						title: t('tabs.faults'),
						tabBarIcon: 'alert-circle' as any,
					}}
				/>

				<Tabs.Screen
					name="services"
					options={{
						title: t('tabs.services'),
						tabBarIcon: 'document-text' as any,
					}}
				/>

				<Tabs.Screen
					name="departments"
					options={{
						title: t('tabs.departments'),
						tabBarIcon: 'business' as any,
					}}
				/>

				<Tabs.Screen
					name="users"
					options={{
						title: t('tabs.users'),
						tabBarIcon: 'people' as any,
					}}
				/>
			</Tabs>
		</View>
	);
}
