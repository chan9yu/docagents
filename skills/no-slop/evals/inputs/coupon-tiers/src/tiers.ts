export interface Tier {
	/** 이 금액 이상 구매하면 적용된다. 원 단위 */
	minAmount: number;
	/** 할인율. 0.05는 5% */
	rate: number;
}

export function sortTiers(tiers: readonly Tier[]) {
	return tiers.toSorted((a, b) => a.minAmount - b.minAmount);
}
