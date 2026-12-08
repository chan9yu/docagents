export class RetryPolicy {
	readonly maxAttempts: number;
	readonly backoffMs: number;

	constructor(maxAttempts: number, backoffMs: number) {
		this.maxAttempts = maxAttempts;
		this.backoffMs = backoffMs;
	}

	withBackoff(backoffMs: number) {
		return new RetryPolicy(this.maxAttempts, backoffMs);
	}

	async run<T>(task: () => Promise<T>) {
		let lastError: unknown;

		for (let attempt = 1; attempt <= this.maxAttempts; attempt += 1) {
			try {
				return await task();
			} catch (error) {
				lastError = error;
				await new Promise((resolve) => setTimeout(resolve, this.backoffMs));
			}
		}

		throw lastError;
	}
}

export function makeRetryPolicy() {
	return new RetryPolicy(3, 1000);
}
