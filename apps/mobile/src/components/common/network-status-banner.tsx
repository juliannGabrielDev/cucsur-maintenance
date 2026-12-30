import StyledText from '@/components/common/styled-text';
import { brand, spacing } from '@/constants/theme';
import { useT } from '@/hooks/use-t';
import NetInfo from '@react-native-community/netinfo';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

export function NetworkStatusBanner() {
	const insets = useSafeAreaInsets();
	const { t } = useT();
	const [isOffline, setIsOffline] = useState(false);
	const [restored, setRestored] = useState(false);
	const wasOfflineRef = useRef(false);
	const restoreTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(
		undefined,
	);

	useEffect(() => {
		const unsubscribe = NetInfo.addEventListener((state) => {
			const offline =
				state.isConnected === false ||
				state.isInternetReachable === false;

			if (offline) {
				if (restoreTimerRef.current) {
					clearTimeout(restoreTimerRef.current);
				}
				wasOfflineRef.current = true;
				setRestored(false);
				setIsOffline(true);
				return;
			}

			setIsOffline(false);
			if (wasOfflineRef.current) {
				wasOfflineRef.current = false;
				setRestored(true);
				if (restoreTimerRef.current) {
					clearTimeout(restoreTimerRef.current);
				}
				restoreTimerRef.current = setTimeout(() => {
					setRestored(false);
				}, 3000);
			}
		});

		return () => {
			unsubscribe();
			if (restoreTimerRef.current) {
				clearTimeout(restoreTimerRef.current);
			}
		};
	}, []);

	if (!isOffline && !restored) {
		return null;
	}

	return (
		<View
			pointerEvents="none"
			style={[styles.wrapper, { top: insets.top + spacing.sp2 }]}
		>
			<View
				accessibilityRole="alert"
				accessibilityLiveRegion="polite"
				style={[
					styles.pill,
					{
						backgroundColor: isOffline
							? brand.brutalistYellow
							: brand.brutalistGreen,
					},
				]}
			>
				<Svg
					viewBox="0 0 24 24"
					width={20}
					height={20}
					fill="none"
					stroke="#09090b"
					strokeWidth={2.2}
					strokeLinecap="round"
					strokeLinejoin="round"
				>
					<Path
						d={
							isOffline
								? 'M3 3l18 18M2 8l2-1.5M10 4.3Q17 3.5 22 8M5 12l3-2M16 10l3 2M8.5 16q3.5-3 7 0M12 20h.01'
								: 'M4 12l5 5L20 6'
						}
					/>
				</Svg>
				{isOffline ? (
					<StyledText variant="label" style={styles.text}>
						<StyledText variant="labelBold" style={styles.text}>
							{t('common.offlinePrefix')}
						</StyledText>{' '}
						{t('common.offlineMessage')}
					</StyledText>
				) : (
					<StyledText variant="labelBold" style={styles.text}>
						{t('common.onlineRestored')}
					</StyledText>
				)}
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	wrapper: {
		position: 'absolute',
		left: spacing.sp3,
		right: spacing.sp3,
		alignItems: 'center',
		zIndex: 9998,
	},
	pill: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: spacing.sp2,
		paddingHorizontal: spacing.sp4,
		paddingVertical: spacing.sp2,
		borderRadius: 16,
		shadowColor: '#000000',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.08,
		shadowRadius: 6,
		elevation: 2,
	},
	text: {
		color: '#09090b',
		flexShrink: 1,
	},
});
