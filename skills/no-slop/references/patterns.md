# 슬롭 패턴 상세

패턴마다 신호와 고치기 전후 코드, 슬롭이 아닌 경우를 적었다. 예제는 TypeScript로 썼지만 패턴은 언어를 가리지 않는다.

## 목차

1. 흔한 부품을 묶은 목적 없는 저수준 클래스
2. 이미 보장된 것을 다시 검사하기
3. 필요가 사라진 의존성을 붙잡는 파사드
4. 일어나지 않는 일을 확인하는 테스트
5. 구현의 모든 줄을 확인하는 테스트
6. 타입 없는 dict에 담아 넘기는 데이터
7. 유의어 사전에서 고른 이름
8. 글자 수를 아끼는 이름
9. 정규식과 replace로 하는 파싱과 이스케이프
10. 한 번만 쓰는 클로저와 구조체, 인터페이스
11. 실패를 감추는 에러 처리
12. 작업 과정을 적은 주석

## 1. 흔한 부품을 묶은 목적 없는 저수준 클래스

원문 이름은 MacGyver Class다. 남이 만든 것을 쓰지 않고 직접 만드는 습관(NIH)과 모든 일을 떠맡은 클래스(갓 클래스)를 합친 모양이다.

**신호.** 클래스의 필드가 흔한 부품 두세 개뿐이고(소켓과 락, 맵과 타이머, fetch와 카운터) 이름이 부품 이름을 이어 붙인 것이다. "재사용 가능한", "범용" 같은 말이 문서에 있다. 이 클래스가 무엇을 보장하는지 한 문장으로 말할 수 없다.

```ts
/** 스레드 안전한 재사용 가능 소켓 */
class LockedSocket {
	socket: WebSocket;
	lock: Mutex;

	async send(data: string) {
		await this.lock.acquire();
		try {
			this.socket.send(data);
		} finally {
			this.lock.release();
		}
	}
}
```

`WebSocket.send`는 동기 호출이라 락이 막는 것이 없다. 그런데 다른 코드가 `LockedSocket`을 쓰기 시작하면 락이 필요한 줄 알고 그 위에 코드를 쌓는다.

**고치는 법.** 저장소에 같은 일을 하는 것이 있는지 먼저 찾는다. 없으면 왜 이런 부품이 필요해졌는지를 본다. 여러 곳이 한 소켓에 순서를 지켜 써야 한다면 보낼 메시지를 큐 하나로 모으는 쪽이 설계다. 정말 새 기본 요소가 필요하면 별도 PR로 나눠 따로 검토받는다.

**슬롭이 아닌 경우.** 그 부품을 만드는 것이 제품의 일일 때다. 연결 풀 라이브러리가 소켓과 락을 묶는 것은 정상이다.

## 2. 이미 보장된 것을 다시 검사하기

원문 이름은 Validate, Don't Parse다. "Parse, don't validate" 원칙을 거꾸로 한 것이다.

**신호.** 값을 만든 바로 뒤에 그 값의 성질을 확인한다.

```ts
const tiers = sortTiers(response.tiers);
assertSortedByMinAmount(tiers);

cache.set(key, value);
if (!cache.has(key)) {
	throw new Error('cache write failed');
}

const name = input.trim();
if (name !== name.trim()) {
	throw new Error('name has whitespace');
}
```

검사는 맞는 코드라서 지적하기 어렵다. 읽을 줄과 돌릴 테스트만 늘고, 막는 것처럼 보이는 경우 가운데 일부는 여전히 빠져나간다.

**고치는 법.** 검사를 지운다. 보장을 여러 함수가 주고받아야 하면 타입에 담는다.

```ts
declare const sorted: unique symbol;
type SortedTiers = readonly Tier[] & { readonly [sorted]: true };

function sortTiers(tiers: readonly Tier[]): SortedTiers { ... }
function findTier(tiers: SortedTiers, amount: number) { ... }
```

`findTier`는 정렬되지 않은 배열을 받을 수 없다. 쓰는 곳이 한 곳이면 이 타입도 만들지 않고 검사만 지운다.

**슬롭이 아닌 경우.** 값이 외부에서 온다. 서버가 정렬해 준다고 문서에 적었어도 응답은 외부 입력이니 받는 곳에서 정렬하거나 확인한다.

## 3. 필요가 사라진 의존성을 붙잡는 파사드

원문 이름은 Load-bearing Façade다.

**신호.** 여러 단계를 한 함수로 감싼 파사드가 있고, 리팩터링 뒤에도 더는 필요 없는 단계가 남아 있다. 남긴 이유가 "테스트에서 쓴다", "사이드 이펙트가 있을지 모른다"다.

```ts
function createUploader(endpoint: string) {
	const retryPolicy = makeRetryPolicy().withBackoff(200);
	return new Uploader(endpoint);
}

test('makeRetryPolicy는 정책을 만든다', () => {
	assert.notEqual(makeRetryPolicy(), null);
});
```

`Uploader`는 이제 `retryPolicy`를 받지 않는다. `makeRetryPolicy`를 쓰는 곳은 이 줄과 저 테스트뿐이다.

**고치는 법.** 무언가를 필요로 한다고 말하는 코드가 그 자체로 아직 필요한지 확인한다. `makeRetryPolicy`를 쓰는 곳을 검색하고, 남은 곳이 지우려는 파사드 줄과 그 함수만 확인하는 테스트면 셋을 함께 지운다. 사이드 이펙트가 걱정되면 `withBackoff`를 열어 읽는다.

**슬롭이 아닌 경우.** 그 함수가 공개 API라서 저장소 밖에서 쓴다. 이때는 지우지 말고 쓰는 곳이 내부에 없다는 사실을 보고한다.

## 4. 일어나지 않는 일을 확인하는 테스트

원문 이름은 Paranoia-Driven Tests다.

**신호.** 단언이 "아니다"로 끝난다. 틀린 값 가운데 하나를 골라 그것이 아님을 확인한다.

```ts
test('add', () => {
	assert.notEqual(add(1, 2), 5);
	assert.throws(() => add('1' as never, null as never));
});

test('validate', () => {
	assert.ok(!validate(form).includes('undefined'));
});
```

**고치는 법.** 맞는 값을 확인하는 단언 하나로 바꾸거나 지운다. `assert.equal(add(1, 2), 3)`이 있으면 5가 아니라는 확인은 더할 것이 없다. 타입이 막는 인자를 캐스팅으로 넣는 테스트는 지운다.

**슬롭이 아닌 경우.** 그 "아닌 것"이 실제로 있었던 결함이다. 비밀번호가 로그에 찍힌 적이 있어서 로그에 비밀번호가 없는지 확인하는 테스트는 재현 테스트다.

## 5. 구현의 모든 줄을 확인하는 테스트

원문 이름은 Insanity-Driven Tests다. Google Testing Blog가 "Change-Detector Tests Considered Harmful"(https://testing.googleblog.com/2015/01/testing-on-toilet-change-detector-tests.html)에서 다룬 테스트의 극단이다.

**신호.** 함수 본문의 줄마다 대응하는 단언이 있다.

```ts
test('request', async () => {
	await doRequest();

	assert.ok(requestTookMetric.value > 0);
	assert.deepEqual(logger.info.mock.calls[0].arguments, ['Request done.']);
});
```

로그 문구를 고치면 동작이 같아도 테스트가 깨진다. 테스트가 깨질 때마다 테스트를 구현에 맞춰 고치게 되고, 그런 테스트는 결함을 잡지 못한다.

**고치는 법.** 지운다. 호출자가 받는 결과와 밖에서 관찰되는 상태만 확인한다.

**슬롭이 아닌 경우.** 다른 시스템이나 사람이 그 로그나 이벤트를 읽는다. 감사 로그, 과금 이벤트, 다른 팀이 파싱하는 로그 형식이 그렇다.

## 6. 타입 없는 dict에 담아 넘기는 데이터

원문 이름은 Sneaky Dict Side Dish다.

**신호.** 인자나 반환값에 `Record<string, unknown>`, `dict`, `meta`, `extra`, `stuff`가 붙어 있고 정식 필드로 넣기 번거로운 값이 그 안에 들어 있다.

```ts
function processOrder(order: Order, extra: Record<string, unknown> = {}): [number, Record<string, unknown>] {
	...
	return [total, { tookMs: Date.now() - startedAt, skipped }];
}
```

받는 쪽은 어떤 키가 오는지 구현을 읽어야 알고, 키 이름을 바꿔도 타입 검사가 알려주지 않는다.

**고치는 법.** 하거나 하지 않는다. 그 데이터가 중요하면 타입과 이름을 준다.

```ts
interface OrderResult {
	total: number;
	/** 재고가 없어 건너뛴 항목 수 */
	skipped: number;
}
```

중요하지 않으면 뺀다. 걸린 시간처럼 관측이 목적인 값은 반환값에 싣지 말고 저장소가 쓰는 로거나 메트릭으로 내보낸다.

**슬롭이 아닌 경우.** 키를 미리 알 수 없는 데이터를 그대로 전달하는 것이 그 함수의 일이다. 사용자가 정의한 메타데이터를 저장하는 API가 그렇다.

## 7. 유의어 사전에서 고른 이름

원문 이름은 Thesaurus-Oriented Naming이다.

**신호.** 평범한 낱말이 있는데 드문 낱말을 썼다. `Nexus`, `Conduit`, `Coupler`, `Junction`, `entwine`, `unite`가 `connect` 대신 나온다.

```ts
class NotificationNexus {
	conduit: DispatchConduit;
}
```

읽는 사람은 `Nexus`가 `Service`나 `Sender`와 무엇이 다른지 찾으려고 구현을 연다. 사람이 읽기 어려운 이름이 쌓이면 그 코드는 LLM만 고치게 된다.

**고치는 법.** 가장 평범한 낱말을 쓴다. `NotificationSender`와 `socket`이다. 수식어는 수식어 없는 것이 따로 있을 때만 붙인다. `MiddleConnection`은 가운데가 아닌 `Connection`이 따로 있을 때만 필요하다.

**슬롭이 아닌 경우.** 그 낱말이 도메인 용어다. 업무에서 실제로 "허브"라고 부르는 것은 `Hub`가 맞다.

## 8. 글자 수를 아끼는 이름

원문 이름은 Pinching Keystrokes다.

**신호.** 이름이나 import 별칭을 한두 글자로 줄였다.

```ts
import * as c from './config';
import * as p from 'node:path';

const cfg = c.load();
const usrMgr = new UserManager(cfg);
```

**고치는 법.** 널리 쓰이고 문서에 나오는 약어(`np`, `id`, `url`)가 아니면 전체 이름을 쓴다.

**슬롭이 아닌 경우.** 저장소가 이미 그 약어를 쓴다. 저장소 관례를 따른다.

## 9. 정규식과 replace로 하는 파싱과 이스케이프

원문 이름은 Parsing XML with Regexes다.

**신호.** 구조가 있는 형식을 정규식으로 읽거나 `replace`를 겹쳐 이스케이프한다.

```ts
const name = /"name"\s*:\s*"([^"]*)"/.exec(body)?.[1];

const url = `${base}?q=${query.replace(/ /g, '%20').replace(/&/g, '%26')}`;

const line = `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
```

지금 들어오는 입력에서는 다 맞는다. 값에 이스케이프된 따옴표나 줄바꿈, 유니코드가 들면 틀린다.

**고치는 법.** `JSON.parse`와 `JSON.stringify`, `URL`과 `URLSearchParams`, `DOMParser`를 쓴다. 그리고 한 단계 위를 본다. 이런 코드는 다른 곳이 잘못됐다는 신호인 경우가 많다. 앞 단계가 이미 객체를 갖고 있었는데 문자열로 바꿔 넘겼다면 객체를 넘기게 고친다.

**슬롭이 아닌 경우.** 구조가 없는 텍스트에서 패턴을 찾는다. 로그 줄에서 날짜를 뽑는 정규식은 정상이다.

## 10. 한 번만 쓰는 클로저와 구조체, 인터페이스

원문 이름은 Disposable Reusable {Closure,Struct,Interface}다.

**신호.** 이름과 문서, 테스트까지 갖췄는데 쓰는 곳이 한 곳이다.

```ts
const toMessage = (notification: Notification) => notification.message;
const messages = notifications.map((notification) => toMessage(notification));

interface PriceFormatter {
	format(price: number): string;
}

class DefaultPriceFormatter implements PriceFormatter { ... }
```

**고치는 법.** 쓰는 자리에 풀어 쓴다. `notifications.map((notification) => notification.message)`다. 구현이 하나뿐인 인터페이스는 지우고 함수 하나로 둔다.

**슬롭이 아닌 경우.** 이름이 본문보다 많은 것을 말한다. `const canStart = session.state === 'connected' && isOwner && !active`는 한 번만 써도 읽는 사람에게 조건의 뜻을 알려준다. 테스트에서 실물 대신 넣을 구현이 실제로 있는 인터페이스도 남긴다.

## 11. 실패를 감추는 에러 처리

원문에는 없고 토론에서 독자가 더한 패턴이다. LLM이 쓴 코드가 지나치게 방어적이라는 지적과 같은 내용이다.

**신호.** 호출마다 `try/catch`가 있고 `catch`가 로그를 남긴 뒤 빈 값이나 기본값을 돌려준다.

```ts
async function loadTiers(): Promise<Tier[]> {
	try {
		const response = await fetch('/api/tiers');
		return (await response.json()).tiers;
	} catch (error) {
		console.log('failed to load tiers', error);
		return [];
	}
}
```

tier가 없는 것과 서버를 읽지 못한 것이 같은 값이 된다.

**고치는 법.** `try/catch`를 지워 예외가 올라가게 하거나 실패를 반환 타입에 드러낸다(`Tier[] | null`). 저장소에 `no-fallback` 룰이 있으면 그 룰을 따른다.

**슬롭이 아닌 경우.** 실패했을 때 무엇을 보여줄지가 제품 결정으로 정해져 있고, 화면에서 실패가 구분되고, 로그가 남는다.

## 12. 작업 과정을 적은 주석

원문에는 없고 토론에서 독자가 더한 패턴이다.

**신호.** 주석이 코드가 아니라 고친 과정을 설명한다.

```ts
// 정렬 로직을 별도 함수로 분리하도록 수정함
// 이전에는 배열을 복사했지만 이제 참조를 넘긴다
// 버그 수정: null 체크 추가
```

코드를 읽는 사람에게는 이전 코드가 없으니 "이전에는"이 가리키는 것이 없다.

**고치는 법.** 지운다. 바꾼 이유는 커밋 메시지에 적는다.

**슬롭이 아닌 경우.** 주석이 지금 코드의 제약을 적는다. "핸들러를 등록한 뒤에 발행해야 한다"는 과정이 아니고 순서 제약이다.
