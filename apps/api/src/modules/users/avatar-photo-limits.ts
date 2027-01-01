export const MAX_AVATAR_INPUT_BYTES = 2 * 1024 * 1024;
export const MAX_AVATAR_OUTPUT_BYTES = 512 * 1024;
export const MAX_AVATAR_INPUT_PIXELS = 16_000_000;
export const AVATAR_PHOTO_SIZE = 512;
export const AVATAR_PHOTO_QUALITY = 82;

export function buildAvatarPhotoUrl(
	userId: string,
	avatarPhoto?: { version: string } | null,
): string | null {
	if (!avatarPhoto?.version) return null;
	return `/users/${userId}/avatar-photo?v=${avatarPhoto.version}`;
}

export function withAvatarPhotoUrl<
	T extends { id: string; avatarPhoto?: { version: string } | null },
>(user: T): Omit<T, 'avatarPhoto'> & { avatarPhotoUrl: string | null } {
	const { avatarPhoto, ...rest } = user;
	return {
		...rest,
		avatarPhotoUrl: buildAvatarPhotoUrl(user.id, avatarPhoto),
	};
}
