import { useAuthStore } from '~/stores/auth';
import type { ApiDepartment } from '~/types/departments.types';
import { Role } from '~/types/domain.types';

/**
 * Provides the list of departments coordinated (`headUserId`) by the current
 * `DEPARTMENT_HEAD` user, fetched dynamically via `GET /departments/my`.
 */
export function useHeadedDepartments() {
	const { $api } = useNuxtApp();
	const authStore = useAuthStore();

	const { data, pending, error, refresh } = useAsyncData<ApiDepartment[]>(
		'my-headed-departments',
		async () => {
			if (authStore.userRole !== Role.DEPARTMENT_HEAD) return [];
			return await $api<ApiDepartment[]>('/departments/my');
		},
		{
			default: () => [],
			watch: [() => authStore.user?.id, () => authStore.userRole],
		},
	);

	const headedDepartments = computed(() => data.value ?? []);
	const isMultiDepartmentHead = computed(() => headedDepartments.value.length > 1);
	const departmentFilterOptions = computed<Record<string, string>>(() =>
		Object.fromEntries(headedDepartments.value.map((dept) => [dept.id, dept.name])),
	);

	return {
		headedDepartments,
		isMultiDepartmentHead,
		departmentFilterOptions,
		pending,
		error,
		refresh,
	};
}
