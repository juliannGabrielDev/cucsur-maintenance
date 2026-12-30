import type { profile as esProfile } from '../es-MX/profile';

export const profile: Record<keyof typeof esProfile, string> = {
	'profile.title': 'My Profile',
	'profile.specialtiesLabel': 'Specialties:',
	'profile.noDepartment': 'No Department',
	'profile.accountInfoTitle': 'Account Information',
	'profile.nameLabel': 'Name',
	'profile.emailLabel': 'Email',
	'profile.passwordLabel': 'Password',
	'profile.avatarLabel': 'Avatar',
	'profile.customizeAvatar': 'Customize',
	'profile.updatePasswordTitle': 'Update Password',
	'profile.newPasswordLabel': 'New Password',
	'profile.newPasswordPlaceholder': 'Optional (minimum 8 characters)',
	'profile.confirmPasswordLabel': 'Confirm Password',
	'profile.avatarSaveError':
		'Could not update your avatar. Please try again.',
	'profile.profileSaveError':
		'Could not save your profile changes. Please try again.',
	'profile.profileUpdated': 'Your profile has been updated.',
	'profile.emailChangeSent':
		'We sent a confirmation link to {email}. Your current email will stay active until verified.',
	'profile.pendingEmailTitle': 'Email change pending verification',
	'profile.pendingEmailDescription':
		'Check the inbox for {email} to confirm the change. Your current email will stay active in the meantime.',
	'profile.cancelEmailChange': 'Cancel change',
	'profile.cancellingEmailChange': 'Cancelling...',
	'profile.emailChangeCancelled': 'The email change request was cancelled.',
	'profile.emailChangeCancelError':
		'Could not cancel the email change. Please try again.',
};
