export const WORK_LOG_MAX_LENGTH = 500;

export function validateWorkLogComment(
	comment: string,
): { ok: true; comment: string } | { ok: false; error: string } {
	const trimmed = comment.trim();

	if (!trimmed) {
		return { ok: false, error: 'El registro de trabajo es obligatorio.' };
	}

	if (trimmed.length > WORK_LOG_MAX_LENGTH) {
		return {
			ok: false,
			error: `El registro es muy largo, máximo ${WORK_LOG_MAX_LENGTH} caracteres.`,
		};
	}

	return { ok: true, comment: trimmed };
}
