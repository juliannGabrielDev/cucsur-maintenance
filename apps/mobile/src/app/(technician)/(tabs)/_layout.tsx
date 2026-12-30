import { DotBackground } from '@/components/ui/dot-background';
import { CustomTabBar } from '@/components/ui/tabs/custom-tab-bar';
import TopAppBar from '@/components/ui/top-app-bar';
import { useT } from '@/hooks/use-t';
import { Tabs } from 'expo-router';
import { View } from 'react-native';

export default function TechnicianTabsLayout() {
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
						title: t('tabs.myTasks'),
						tabBarIcon: 'home' as any,
					}}
				/>
				<Tabs.Screen
					name="history"
					options={{
						title: t('tabs.history'),
						tabBarIcon: 'time' as any,
					}}
				/>
				<Tabs.Screen
					name="new-fault"
					options={{
						title: t('tabs.fault'),
						tabBarIcon: 'alert-circle' as any,
					}}
				/>

				<Tabs.Screen
					name="new-service"
					options={{
						title: t('tabs.service'),
						tabBarIcon: 'document-text' as any,
					}}
				/>
			</Tabs>
		</View>
	);
}
