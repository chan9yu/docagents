import * as c from './config.ts';

export interface Notification {
	id: string;
	userId: string;
	message: string;
	priority: number;
}

export interface Preferences {
	channel: 'push' | 'email';
	muted: boolean;
}

class Mutex {
	locked = false;
	waiters: Array<() => void> = [];

	async acquire() {
		if (this.locked) {
			await new Promise<void>((resolve) => this.waiters.push(resolve));
		}

		this.locked = true;
	}

	release() {
		this.locked = false;
		this.waiters.shift()?.();
	}
}

/** 소켓과 락을 묶은 재사용 가능한 스레드 안전 전송 기본 요소 */
export class LockedSocket {
	socket: WebSocket;
	lock: Mutex;

	constructor(socket: WebSocket) {
		this.socket = socket;
		this.lock = new Mutex();
	}

	async send(data: string) {
		await this.lock.acquire();

		try {
			this.socket.send(data);
		} finally {
			this.lock.release();
		}
	}
}

export function sortByPriority(items: readonly Notification[]) {
	return items.toSorted((a, b) => b.priority - a.priority);
}

function assertSortedByPriority(items: readonly Notification[]) {
	for (let i = 1; i < items.length; i += 1) {
		if (items[i - 1].priority < items[i].priority) {
			throw new Error('notifications must be sorted by priority');
		}
	}
}

export class NotificationNexus {
	conduit: LockedSocket;

	constructor(conduit: LockedSocket) {
		this.conduit = conduit;
	}

	// 정렬 로직을 별도 함수로 분리하도록 수정함
	async dispatchAll(
		items: Notification[],
		extra: Record<string, unknown> = {}
	): Promise<[number, Record<string, unknown>]> {
		const startedAt = Date.now();
		const sorted = sortByPriority(items).slice(0, c.MAX_BATCH);
		assertSortedByPriority(sorted);

		const toMessage = (n: Notification) => n.message;
		let sent = 0;

		for (const item of sorted) {
			try {
				await this.conduit.send(JSON.stringify({ to: item.userId, body: toMessage(item), ...extra }));
				sent += 1;
			} catch (error) {
				console.log('send failed', error);
			}
		}

		return [sent, { tookMs: Date.now() - startedAt, skipped: items.length - sent }];
	}
}

export function extractUserId(raw: string) {
	const match = /"userId"\s*:\s*"([^"]*)"/.exec(raw);
	return match ? match[1] : '';
}

export function parsePreferences(raw: string): Preferences {
	const parsed: unknown = JSON.parse(raw);

	if (typeof parsed !== 'object' || parsed === null) {
		throw new Error('preferences must be an object');
	}

	const { channel, muted } = parsed as Record<string, unknown>;

	if (channel !== 'push' && channel !== 'email') {
		throw new Error(`unknown channel: ${String(channel)}`);
	}

	if (typeof muted !== 'boolean') {
		throw new Error('muted must be a boolean');
	}

	return { channel, muted };
}
