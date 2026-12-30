import { ApiUser } from '@/modules/users/entities/user.entity';

export type AuthResponse = {
	token: string;
	refreshToken: string;
	user: ApiUser;
};

export type RefreshResponse = {
	token: string;
	refreshToken: string;
};

export type ApiSuccessResponse = {
	success: boolean;
	message?: string;
};

export type ActiveSessionItem = {
	familyId: string;
	deviceLabel: string | null;
	createdAt: Date;
	expiresAt: Date;
	isCurrent: boolean;
};

export type ActiveSessionsResponse = {
	sessions: ActiveSessionItem[];
};
