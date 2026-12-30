import type { auth as esAuth } from '../es-MX/auth';

export const auth: Record<keyof typeof esAuth, string> = {
	// Login
	'auth.emailLabel': 'Email Address',
	'auth.emailPlaceholder': 'Enter your email address',
	'auth.passwordLabel': 'Password',
	'auth.rememberEmail': 'Remember my email',
	'auth.signIn': 'Sign In',
	'auth.forgotPasswordLink': 'Forgot your password?',
	'auth.createAccountLink': 'Create an account',
	'auth.resendLink': 'Resend verification link',

	// Forgot Password
	'forgot.title': 'Forgot your password?',
	'forgot.description':
		'Enter your institutional email and we will send you a link to create a new password.',
	'forgot.emailPlaceholder': 'name@cucsur.udg.mx',
	'forgot.sendButton': 'Send link',
	'forgot.sending': 'Sending...',
	'forgot.sentTitle': 'Check your email',
	'forgot.sentDefaultMessage':
		'If the email is registered and active, you will receive a link to reset your password.',
	'forgot.sentHint':
		'Open the link from your email to choose a new password in your browser. The link is single-use and expires in 1 hour.',
	'forgot.backToLogin': 'Back to sign in',
	'forgot.cooldown': 'Resend available in {seconds} s',
	'forgot.resendOrChange': 'Use another email or resend',

	// Register
	'register.staffHeading': 'Staff registration',
	'register.memberHeading': 'Sign up!',
	'register.stepProgress': 'Step {step} of {total}',
	'register.titleIdentity': 'Personal details',
	'register.titleAffiliationStaff': 'Activation code',
	'register.titleAffiliationMember': 'Program or area (optional)',
	'register.titlePassword': 'Security',
	'register.titleSent': 'Check your email',
	'register.titleResend': 'Request another link',
	'register.validateCode': 'Validate code',
	'register.createAccount': 'Create account',
	'register.resendButton': 'Resend link',
	'register.validatedCode': 'Code validated · {details}',
	'register.institutionalEmailLabel': 'Institutional email',
	'register.institutionalEmailPlaceholder': 'name@cucsur.udg.mx',
	'register.fullNameLabel': 'Full name',
	'register.fullNamePlaceholder': 'First and last name',
	'register.staffInstructions':
		'Enter the code provided by administration to validate your role.',
	'register.memberOptionalHint':
		'You can create your account without choosing a program or area.',
	'register.hasPrivateCode': 'I have a private area code',
	'register.noDepartment': 'No program or area',
	'register.reloadDepartments': 'Reload areas',
	'register.staffCodeLabel': 'Access code',
	'register.privateCodeLabel': 'Private area code',
	'register.codePlaceholder': 'Enter the code you received',
	'register.selectSpecialties': 'Choose one or more specialties',
	'register.passwordHint': 'Use at least 6 characters.',
	'register.passwordLabel': 'Password',
	'register.confirmPasswordLabel': 'Confirm password',
	'register.sentResendText':
		'If the account is still pending, you will receive a link at',
	'register.sentDefaultText': 'We sent a verification link to',
	'register.sentInstructions':
		'Open the link in your browser and return to the app to sign in. The link expires in 24 hours and can only be used once.',
	'register.sending': 'Sending…',
	'register.resendSuccess':
		'Request sent. Please also check your spam folder.',
	'register.switchToMember': 'Back to member registration',
	'register.switchToStaffPrefix': 'I am a ',
	'register.switchToStaffRole1': 'Department Head',
	'register.switchToStaffMiddle': ' or part of ',
	'register.switchToStaffRole2': 'Maintenance Staff',
	'register.alreadyHaveAccount': 'Already have an account? ',
	'register.loginAction': 'Sign in',
	'register.errorDepartments': 'Could not load areas.',
	'register.errorValidateCode': 'Could not validate the invitation.',
	'register.errorRegister': 'Could not complete registration.',
	'register.errorResend': 'Could not resend the link.',
	'register.errorFallback': 'Check your details and try again.',
	'register.errorEmptyCode': 'Enter your code.',
	'register.errorCheckCode': 'Check your invitation code.',
	'register.errorSelectSpecialty': 'Select at least one specialty.',
};
