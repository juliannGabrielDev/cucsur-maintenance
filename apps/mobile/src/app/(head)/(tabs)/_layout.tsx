import { DotBackground } from '@/components/ui/dot-background';
import { CustomTabBar } from '@/components/ui/tabs/custom-tab-bar';
import TopAppBar from '@/components/ui/top-app-bar';
import { useMyDepartments } from '@/hooks/use-departments';
import { useT } from '@/hooks/use-t';
import { Tabs } from 'expo-router';
import { View } from 'react-native';

export default function HeadTabsLayout() {
	const { t } = useT();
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
						title: t('tabs.home'),
						tabBarIcon: 'home' as any,
					}}
				/>
				<Tabs.Screen
					name="users"
					options={{
						title: t('tabs.users'),
						tabBarIcon: 'people' as any,
					}}
				/>
				<Tabs.Screen
					name="my-department"
					options={{
						title: isMultiDepartment
							? t('tabs.myDepartments')
							: t('tabs.myDepartment'),
						tabBarIcon: 'business' as any,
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
