import type { ApiUser } from './users.types';

export type User = ApiUser;

export interface AuthResponse {
	token: string;
	user: ApiUser;
}
