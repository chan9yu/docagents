import { makeRetryPolicy, RetryPolicy } from './retry-policy.ts';

export class Uploader {
	readonly endpoint: string;
	readonly retryPolicy: RetryPolicy;

	constructor(endpoint: string, retryPolicy: RetryPolicy) {
		this.endpoint = endpoint;
		this.retryPolicy = retryPolicy;
	}

	upload(file: Blob) {
		return this.retryPolicy.run(async () => {
			const response = await fetch(this.endpoint, { method: 'POST', body: file });

			if (!response.ok) {
				throw new Error(`upload failed: ${response.status}`);
			}

			const { id } = (await response.json()) as { id: string };
			return id;
		});
	}
}

export function createUploader(endpoint: string) {
	const retryPolicy = makeRetryPolicy().withBackoff(200);
	return new Uploader(endpoint, retryPolicy);
}
