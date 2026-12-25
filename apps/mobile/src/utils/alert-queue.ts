export interface AlertQueueItem<TOptions = unknown> {
	title: string;
	options?: TOptions & { message?: string };
}

export function enqueueAlert<TOptions>(
	queue: AlertQueueItem<TOptions>[],
	next: AlertQueueItem<TOptions>,
): AlertQueueItem<TOptions>[] {
	const nextMessage = next.options?.message ?? '';
	const isDuplicate = queue.some(
		(item) =>
			item.title === next.title &&
			(item.options?.message ?? '') === nextMessage,
	);
	if (isDuplicate) {
		return queue;
	}
	return [...queue, next];
}

export function dequeueAlert<TOptions>(
	queue: AlertQueueItem<TOptions>[],
): AlertQueueItem<TOptions>[] {
	if (queue.length === 0) return queue;
	return queue.slice(1);
}
