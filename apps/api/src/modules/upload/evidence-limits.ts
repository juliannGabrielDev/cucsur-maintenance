export const MAX_EVIDENCE_FILES = 2;
export const MAX_EVIDENCE_BYTES = 3 * 1024 * 1024;

export function evidencePendingCutoff() {
	return new Date(Date.now() - 24 * 60 * 60 * 1000);
}
