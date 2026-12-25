import { Button } from '@/components/common/button';
import StyledText from '@/components/common/styled-text';
import { DotBackground } from '@/components/ui/dot-background';
import { spacing } from '@/constants/theme';
import { useStyles, type ThemeColors } from '@/hooks/use-theme';
import { useAuthStore } from '@/stores/use-auth-store';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, type Href } from 'expo-router';
import { StyleSheet, View } from 'react-native';

function getRoleHomeRoute(
	isAuthenticated: boolean,
	role?: string | null,
): Href {
	if (!isAuthenticated) return '/auth';
	switch (role) {
		case 'MANAGER':
			return '/(manager)/(tabs)/faults';
		case 'DEPARTMENT_HEAD':
			return '/(head)/(tabs)';
		case 'TECHNICIAN':
			return '/(technician)/(tabs)';
		default:
			return '/(member)/(tabs)';
	}
}

export default function NotFoundScreen() {
	const router = useRouter();
	const { user, isAuthenticated } = useAuthStore();
	const styles = useStyles(createStyles);

	const homeRoute = getRoleHomeRoute(isAuthenticated, user?.role);

	return (
		<DotBackground style={styles.container}>
			<View style={styles.content}>
				<Ionicons
					name="compass-outline"
					size={64}
					color={styles.icon.color}
				/>
				<StyledText variant="h1" style={styles.code}>
					404
				</StyledText>
				<StyledText variant="h2" style={styles.centered}>
					Esta página no existe o ya no está disponible.
				</StyledText>
				<StyledText variant="body" muted style={styles.centered}>
					Es posible que el enlace haya caducado o que la dirección
					esté mal escrita.
				</StyledText>
				<Button
					variant="primary"
					onPress={() => router.replace(homeRoute)}
					style={styles.button}
				>
					<Button.Icon>
						<Ionicons name="home-outline" size={20} color="#ffffff" />
					</Button.Icon>
					<Button.Text className="uppercase">
						Volver al inicio
					</Button.Text>
				</Button>
			</View>
		</DotBackground>
	);
}

const createStyles = (colors: ThemeColors) =>
	StyleSheet.create({
		container: {
			flex: 1,
			backgroundColor: colors.surface,
		},
		content: {
			flex: 1,
			alignItems: 'center',
			justifyContent: 'center',
			paddingHorizontal: spacing.sp6,
			gap: spacing.sp3,
		},
		icon: {
			color: colors.onSurfaceVariant,
		},
		code: {
			color: colors.onSurfaceVariant,
		},
		centered: {
			textAlign: 'center',
		},
		button: {
			marginTop: spacing.sp3,
		},
	});
