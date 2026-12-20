import type { SelectOption } from '@/components/forms/select';
import { CAMPUS_LABELS } from '@/utils/labels';

export const campusOptions: SelectOption[] = Object.entries(CAMPUS_LABELS).map(
	([value, label]) => ({
		label,
		value,
	}),
);
