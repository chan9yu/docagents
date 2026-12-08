import assert from 'node:assert/strict';
import { mock, test } from 'node:test';

import { LockedSocket, NotificationNexus, parsePreferences } from './notifier.ts';

const items = [
	{ id: 'a', userId: 'u1', message: '낮음', priority: 1 },
	{ id: 'b', userId: 'u2', message: '높음', priority: 9 }
];

function makeNexus(send: (data: string) => void) {
	const socket = { send } as unknown as WebSocket;
	return new NotificationNexus(new LockedSocket(socket));
}

test('우선순위가 높은 알림부터 보낸다', async () => {
	const frames: string[] = [];
	const nexus = makeNexus((data) => frames.push(data));

	await nexus.dispatchAll(items);

	assert.deepEqual(
		frames.map((frame) => JSON.parse(frame).body),
		['높음', '낮음']
	);
});

test('dispatchAll 결과가 이상한 값이 아니다', async () => {
	const nexus = makeNexus(() => {});

	const [sent, meta] = await nexus.dispatchAll(items);

	assert.notEqual(sent, 5);
	assert.ok(!JSON.stringify(meta).includes('undefined'));
});

test('전송에 실패하면 로그를 남긴다', async () => {
	const log = mock.method(console, 'log', () => {});
	const nexus = makeNexus(() => {
		throw new Error('closed');
	});

	await nexus.dispatchAll(items);

	assert.equal(log.mock.calls.length, 2);
	assert.equal(log.mock.calls[0].arguments[0], 'send failed');
	log.mock.restore();
});

test('parsePreferences는 모르는 channel을 거부한다', () => {
	assert.throws(() => parsePreferences('{"channel":"sms","muted":false}'), /unknown channel/);
});
