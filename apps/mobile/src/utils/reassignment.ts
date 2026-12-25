export interface AssignableTechnicianCandidate {
	id: string;
	isActive?: boolean;
}

export function isAssignableTechnicianActive(
	tech: AssignableTechnicianCandidate,
): boolean {
	return tech.isActive !== false;
}

export function isCurrentAssignee(
	techId: string,
	currentAssigneeId?: string | null,
): boolean {
	return Boolean(currentAssigneeId && techId === currentAssigneeId);
}

export function filterActiveTechnicians<
	T extends AssignableTechnicianCandidate,
>(technicians: T[]): T[] {
	return technicians.filter(isAssignableTechnicianActive);
}

export function validateAssignmentSelection({
	selectedTechnicianId,
	currentAssigneeId,
	comment,
	technicians,
}: {
	selectedTechnicianId: string | null;
	currentAssigneeId?: string | null;
	comment: string;
	technicians: AssignableTechnicianCandidate[];
}): { ok: true; comment?: string } | { ok: false; error: string } {
	if (!selectedTechnicianId) {
		return { ok: false, error: 'Selecciona un técnico para asignar.' };
	}

	if (isCurrentAssignee(selectedTechnicianId, currentAssigneeId)) {
		return {
			ok: false,
			error: 'El técnico seleccionado ya está asignado a este reporte.',
		};
	}

	const candidate = technicians.find((tech) => tech.id === selectedTechnicianId);
	if (candidate && !isAssignableTechnicianActive(candidate)) {
		return {
			ok: false,
			error: 'El técnico seleccionado está inactivo.',
		};
	}

	const trimmed = comment.trim();
	if (trimmed && (trimmed.length < 5 || trimmed.length > 500)) {
		return {
			ok: false,
			error: 'El comentario debe tener entre 5 y 500 caracteres.',
		};
	}

	return { ok: true, comment: trimmed || undefined };
}
