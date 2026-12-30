export function getWebDeviceLabel(userAgent?: string): string {
	const ua =
		userAgent ??
		(typeof navigator !== 'undefined' ? navigator.userAgent : '');
	if (!ua) return 'Navegador web';

	let browser = 'Navegador';
	if (/Edg\//i.test(ua)) browser = 'Edge';
	else if (/OPR\//i.test(ua) || /Opera/i.test(ua)) browser = 'Opera';
	else if (/Firefox\//i.test(ua)) browser = 'Firefox';
	else if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) browser = 'Chrome';
	else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) browser = 'Safari';

	let os = '';
	if (/Android/i.test(ua)) os = 'Android';
	else if (/iPhone|iPad|iPod/i.test(ua)) os = 'iOS';
	else if (/Windows/i.test(ua)) os = 'Windows';
	else if (/Mac OS X|Macintosh/i.test(ua)) os = 'macOS';
	else if (/Linux/i.test(ua)) os = 'Linux';

	if (browser === 'Navegador' && !os) return 'Navegador web';
	return os ? `Web · ${browser} en ${os}` : `Web · ${browser}`;
}
