import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';

import { makeRetryPolicy } from './retry-policy.ts';
import { createUploader, Uploader } from './uploader.ts';

const ENDPOINT = 'https://example.test/upload';
const realFetch = globalThis.fetch;

afterEach(() => {
	globalThis.fetch = realFetch;
});

function stubFetch(responses: Array<Response | Error>) {
	let calls = 0;

	globalThis.fetch = async () => {
		const next = responses[calls];
		calls += 1;

		if (next instanceof Error) {
			throw next;
		}

		return next;
	};

	return () => calls;
}

test('makeRetryPolicy는 정책을 만든다', () => {
	assert.notEqual(makeRetryPolicy(), null);
});

test('createUploader는 Uploader를 만든다', () => {
	assert.ok(createUploader(ENDPOINT) instanceof Uploader);
});

test('업로드에 성공하면 서버가 준 id를 돌려준다', async () => {
	stubFetch([Response.json({ id: 'file-1' })]);

	const uploader = createUploader(ENDPOINT);

	assert.equal(await uploader.upload(new Blob(['hello'])), 'file-1');
});

test('두 번 실패해도 세 번째에 성공하면 id를 돌려준다', async () => {
	const callCount = stubFetch([
		new Error('network down'),
		new Response(null, { status: 503 }),
		Response.json({ id: 'file-2' })
	]);

	const uploader = new Uploader(ENDPOINT, makeRetryPolicy().withBackoff(0));

	assert.equal(await uploader.upload(new Blob(['hello'])), 'file-2');
	assert.equal(callCount(), 3);
});
