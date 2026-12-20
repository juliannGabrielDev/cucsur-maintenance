import type { PaginationMeta } from './pagination.types';

export type ApiResponse<T> = {
	data: T[];
	meta: PaginationMeta;
};

export type ApiSuccessResponse = {
	success: boolean;
};
