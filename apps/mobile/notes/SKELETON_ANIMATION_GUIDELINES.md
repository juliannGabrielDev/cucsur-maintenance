# Skeleton Animation & Loading States Guidelines

Guide and standard implementation patterns for animated skeleton loaders in **reportes-mobile**.

---

## 1. Purpose & Best Practices

Skeleton screens improve perceived performance during async data fetching (`React Query`) by showing layout placeholders with a subtle pulse animation instead of full-screen spinners.

- **Match Layout Geometry**: Skeletons must replicate the exact dimensions, spacing, border radius, and structure of the actual loaded components.
- **Pair Component & Skeleton**: Export component skeletons alongside the main components (e.g. `UserDetails` + `UserDetailsSkeleton` in `user-details.tsx`, `UserCard` + `UserCardSkeleton` in `user-card.tsx`).
- **Smooth Opacity Animation**: Use native driver animations (`useNativeDriver: true`) to alternate opacity smoothly between 0.3 and 0.8.
- **Accessibility**: Hide skeleton containers from screen readers using `accessibilityElementsHidden={true}` and `importantForAccessibility="no-hide-descendants"`.

---

## 2. Reusable Primitive (`Skeleton` Component)

Located in `src/components/common/skeleton.tsx`:

```tsx
import { useEffect, useState } from 'react';
import { Animated, StyleProp, ViewStyle } from 'react-native';

interface SkeletonProps {
	width?: number | `${number}%`;
	height?: number;
	borderRadius?: number;
	style?: StyleProp<ViewStyle>;
	className?: string;
}

export function Skeleton({
	width = '100%',
	height = 20,
	borderRadius = 8,
	style,
	className = '',
}: SkeletonProps) {
	const [opacity] = useState(() => new Animated.Value(0.3));

	useEffect(() => {
		const animation = Animated.loop(
			Animated.sequence([
				Animated.timing(opacity, {
					toValue: 0.8,
					duration: 800,
					useNativeDriver: true,
				}),
				Animated.timing(opacity, {
					toValue: 0.3,
					duration: 800,
					useNativeDriver: true,
				}),
			]),
		);

		animation.start();

		return () => animation.stop();
	}, [opacity]);

	return (
		<Animated.View
			accessibilityElementsHidden={true}
			importantForAccessibility="no-hide-descendants"
			className={`bg-zinc-700/50 ${className}`}
			style={[
				{
					width,
					height,
					borderRadius,
					opacity,
				},
				style,
			]}
		/>
	);
}
```

---

## 📐 3. Standard Component Skeletons in the App

### A. User Details Skeleton (`UserDetailsSkeleton`)

Location: [`src/components/users/user-details.tsx`](file:///home/juliann/Desktop/reportes-mobile/src/components/users/user-details.tsx)

Mirrors both the header profile card and the account info card:

```tsx
export function UserDetailsSkeleton() {
	const styles = useStyles((c) => createStyles(c));
	const sharedStyles = useStyles((c) => createSharedStyles(c));

	return (
		<View style={styles.container}>
			{/* Header Profile Card Skeleton */}
			<View style={[sharedStyles.card, styles.header]}>
				<Skeleton width={80} height={80} borderRadius={40} />
				<View style={styles.nameContainer}>
					<Skeleton width={180} height={24} borderRadius={6} />
					<Skeleton width={140} height={16} borderRadius={4} />
				</View>
				<View style={styles.tagsContainer}>
					<Skeleton width={90} height={26} borderRadius={6} />
					<Skeleton width={75} height={26} borderRadius={6} />
				</View>
				<View style={sharedStyles.divider} />
				<View style={styles.additionalInfo}>
					<View style={styles.additionalInfoItem}>
						<Skeleton width={24} height={24} borderRadius={12} />
						<Skeleton width={160} height={20} borderRadius={4} />
					</View>
					<View style={styles.additionalInfoItem}>
						<Skeleton width={24} height={24} borderRadius={12} />
						<Skeleton width={140} height={20} borderRadius={4} />
					</View>
				</View>
			</View>

			{/* Account Info Card Skeleton */}
			<Box contentStyle={styles.accountInfoCardContent}>
				<View style={styles.cardHeaderRow}>
					<Skeleton width={20} height={20} borderRadius={10} />
					<Skeleton width={180} height={24} borderRadius={6} />
				</View>
				<View style={styles.infoFieldsGroup}>
					<View style={styles.infoField}>
						<Skeleton width={60} height={14} borderRadius={4} />
						<Skeleton width={140} height={20} borderRadius={4} />
					</View>
					<View style={styles.infoField}>
						<Skeleton width={60} height={14} borderRadius={4} />
						<Skeleton width={180} height={20} borderRadius={4} />
					</View>
					<View style={styles.infoField}>
						<Skeleton width={60} height={14} borderRadius={4} />
						<Skeleton width={90} height={20} borderRadius={4} />
					</View>
					<View style={styles.infoField}>
						<Skeleton width={80} height={14} borderRadius={4} />
						<Skeleton width={100} height={20} borderRadius={4} />
					</View>
				</View>
				<View style={styles.bottomDecoration} />
			</Box>
		</View>
	);
}
```

### B. User Card List Skeleton (`UserCardListSkeleton`)

Location: `src/components/users/user-card.tsx`

Render a list of card skeletons while fetching paginated users:

```tsx
export function UserCardListSkeleton({ count = 3 }: { count?: number }) {
	return (
		<View style={{ gap: 12 }}>
			{Array.from({ length: count }).map((_, index) => (
				<UserCardSkeleton key={index} />
			))}
		</View>
	);
}
```

### C. Stat Card Skeleton (`StatCard`)

Location: `src/components/common/stat-card.tsx`

`<StatCard isLoading={true} />` displays internal skeleton placeholders for metric numbers and labels.

---

## ⚡ 4. Integration Pattern with React Query

Screen views check `isLoading` and render the matching component skeleton:

```tsx
import {
	UserDetails,
	UserDetailsSkeleton,
} from '@/components/users/user-details';
import { useViewUser } from '@/hooks/use-users';

export default function ViewUserScreen() {
	const { id } = useLocalSearchParams<{ id: string }>();
	const { data: user, isLoading } = useViewUser(String(id));

	if (isLoading) {
		return <UserDetailsSkeleton />;
	}

	if (!user) {
		return <EmptyState title="Usuario no encontrado" />;
	}

	return <UserDetails user={user} />;
}
```

---

## ❌ Anti-Patterns to Avoid

- ❌ **Nested `<Box>` Skeletons**: Avoid nesting a `<Box>` skeleton inside another `<Box>` skeleton to prevent double brutalist shadow artifacts.
- ❌ **Layout Shifts**: Ensure skeleton heights and padding match the exact dimensions of actual rendered cards.
- ❌ **Spinners on Screen Reloads**: Avoid full screen activity indicators when a component-level skeleton is available.
