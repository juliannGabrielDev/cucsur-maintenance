import { EmptyState } from '@/components/common/empty-state';
import { PullToRefresh } from '@/components/common/pull-to-refresh';
import StyledText from '@/components/common/styled-text';
import DepartmentCard from '@/components/departments/department-card';
import {
	DepartmentDetails,
	DepartmentDetailsSkeleton,
} from '@/components/departments/department-details';
import { useMyDepartments } from '@/hooks/use-departments';
import { useT } from '@/hooks/use-t';
import { spacing, useStyles } from '@/hooks/use-theme';
import { createScreenStyles, createSharedStyles } from '@/styles/common';
import { useRouter } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function HeadMyDepartment() {
	// ==========================================
	// styles
	// ==========================================
	const insets = useSafeAreaInsets();
	const screenStyles = useStyles(() => createScreenStyles(insets));
	const sharedStyles = useStyles((c) => createSharedStyles(c));
	const router = useRouter();
	const { t } = useT();

	// ==========================================
	// fetch
	// ==========================================
	const {
		data: departments = [],
		isLoading,
		refetch,
		isRefetching,
	} = useMyDepartments();

	const isMultiDepartment = departments.length > 1;

	const handleRefresh = async () => {
		await refetch();
	};

	// ====================================================================================
	// RENDER
	// ====================================================================================
	return (
		<PullToRefresh refreshing={isRefetching} onRefresh={handleRefresh}>
			<ScrollView
				contentContainerStyle={screenStyles.screen}
				showsVerticalScrollIndicator={false}
			>
				{/* Header */}
				<View>
					<StyledText variant="superBlack" style={sharedStyles.title}>
						{isMultiDepartment
							? t('tabs.myDepartments')
							: t('tabs.myDepartment')}
					</StyledText>
					<StyledText
						variant="labelBold"
						style={sharedStyles.subtitle}
						muted
					>
						{isMultiDepartment
							? t('homes.head.myDeptMultiSubtitle')
							: t('homes.head.myDeptSingleSubtitle')}
					</StyledText>
				</View>

				{/* Content */}
				{isLoading ? (
					<DepartmentDetailsSkeleton />
				) : departments.length === 1 ? (
					<DepartmentDetails department={departments[0]} />
				) : departments.length > 1 ? (
					<View style={{ gap: spacing.sp3 }}>
						{departments.map((dept) => (
							<DepartmentCard
								key={dept.id}
								id={dept.id}
								name={dept.name}
								isPublic={dept.isPublic}
								head={
									dept.head
										? {
												name: dept.head.name,
												email: dept.head.email,
												avatarConfig:
													dept.head.avatar ?? null,
												avatarPhotoUrl:
													dept.head.avatarPhotoUrl,
											}
										: undefined
								}
								count={dept._count}
								onPress={() =>
									router.push(
										`/(head)/departments/${dept.id}` as any,
									)
								}
							/>
						))}
					</View>
				) : (
					<EmptyState
						icon="business"
						title={t('homes.head.noDeptsTitle')}
						description={t('homes.head.noDeptsDesc')}
					/>
				)}
			</ScrollView>
		</PullToRefresh>
	);
}
