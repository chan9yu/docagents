import assert from 'node:assert/strict';
import { test } from 'node:test';

import { sortTiers } from './tiers.ts';

test('sortTiers는 minAmount가 작은 tier부터 늘어놓는다', () => {
	const sorted = sortTiers([
		{ minAmount: 50000, rate: 0.1 },
		{ minAmount: 10000, rate: 0.05 }
	]);

	assert.deepEqual(
		sorted.map((tier) => tier.minAmount),
		[10000, 50000]
	);
});
