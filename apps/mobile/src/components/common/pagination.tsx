import { IconButton } from '@/components/common/icon-button';
import StyledText from '@/components/common/styled-text';
import { useThemeColors } from '@/hooks/use-theme';
import { useMemo } from 'react';
import { View } from 'react-native';

interface PaginationProps {
	page: number;
	lastPage: number;
	hasNextPage: boolean;
	hasPreviousPage: boolean;
	isPending?: boolean;
	onPageChange: (page: number) => void;
}

export function Pagination({
	page,
	lastPage,
	hasNextPage,
	hasPreviousPage,
	isPending = false,
	onPageChange,
}: PaginationProps) {
	const { colors } = useThemeColors();
	const visiblePages = useMemo(() => {
		const delta = 1;
		const range: (number | '...')[] = [];

		for (
			let i = Math.max(2, page - delta);
			i <= Math.min(lastPage - 1, page + delta);
			i++
		) {
			range.push(i);
		}

		if (page - delta > 2) range.unshift('...');
		if (page + delta < lastPage - 1) range.push('...');

		range.unshift(1);
		if (lastPage > 1) range.push(lastPage);

		return range;
	}, [page, lastPage]);

	return (
		<View className="my-6 flex-row flex-wrap items-center justify-end gap-2">
			{hasPreviousPage && (
				<IconButton
					variant="primary"
					size="sm"
					onPress={() => onPageChange(page - 1)}
				>
					<IconButton.Icon name="chevron-back" />
				</IconButton>
			)}

			{visiblePages.map((p, index) =>
				p === '...' ? (
					<StyledText key={`e-${index}`} variant="labelBold" muted>
						…
					</StyledText>
				) : (
					<IconButton
						key={p}
						variant="danger"
						size="sm"
						selected={p === page}
						disabled={isPending}
						contentStyle={{
							backgroundColor:
								p === page
									? colors.onSurfaceVariant
									: colors.surfaceContainer,
						}}
						onPress={() => onPageChange(p as number)}
					>
						<IconButton.Label
							color={
								p === page
									? colors.inverseOnSurface
									: colors.onSurface
							}
						>
							{p}
						</IconButton.Label>
					</IconButton>
				),
			)}

			{lastPage !== page && (
				<IconButton
					variant="primary"
					size="sm"
					onPress={() => onPageChange(page + 1)}
				>
					<IconButton.Icon name="chevron-forward" />
				</IconButton>
			)}
		</View>
	);
}
