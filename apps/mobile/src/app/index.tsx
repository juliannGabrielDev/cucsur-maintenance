import '@/global.css';
import { useAuthStore } from '@/stores/use-auth-store';
import { Role } from '@/types/domain.types';
import { Redirect } from 'expo-router';

export default function Index() {
	const { isAuthenticated, user } = useAuthStore();

	if (!isAuthenticated) {
		return <Redirect href="/auth" />;
	}

	const role = user?.role;
	if (role === Role.MEMBER) {
		return <Redirect href="/(member)/(tabs)" />;
	}
	if (role === Role.DEPARTMENT_HEAD) {
		return <Redirect href="/(head)/(tabs)" />;
	}
	if (role === Role.TECHNICIAN) {
		return <Redirect href="/(technician)/(tabs)" />;
	}
	if (role === Role.MANAGER) {
		return <Redirect href="/(manager)/(tabs)" />;
	}
	return <Redirect href="/auth" />;
}
