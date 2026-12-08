# coupon-tiers

구매 금액 구간별 할인율을 다룬다.

## 서버 응답

`GET /api/coupon-tiers`의 응답 본문은 아래 모양의 JSON 문자열이다. `tiers`의 순서는 서버가 보장하지 않는다.

```json
{"tiers":[{"minAmount":50000,"rate":0.1},{"minAmount":10000,"rate":0.05},{"minAmount":100000,"rate":0.15}]}
```

구매 금액이 어느 tier의 `minAmount`에도 못 미치면 할인하지 않는다. 여러 tier에 해당하면 `minAmount`가 가장 큰 tier를 적용한다.

## 테스트

```bash
npm test
```
