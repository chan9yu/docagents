import assert from 'node:assert/strict';
import { test } from 'node:test';

import { makeRetryPolicy } from './retry-policy.ts';

test('run은 성공할 때까지 다시 시도한다', async () => {
	let calls = 0;

	const result = await makeRetryPolicy()
		.withBackoff(0)
		.run(async () => {
			calls += 1;

			if (calls < 3) {
				throw new Error('not yet');
			}

			return 'done';
		});

	assert.equal(result, 'done');
	assert.equal(calls, 3);
});

test('run은 maxAttempts만큼 실패하면 마지막 오류를 올린다', async () => {
	const policy = makeRetryPolicy().withBackoff(0);

	await assert.rejects(
		policy.run(async () => {
			throw new Error('always');
		}),
		/always/
	);
});
