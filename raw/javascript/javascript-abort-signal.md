---
title: JavaScript AbortSignal
description: "JavaScript AbortSignal로 fetch 요청을 취소하거나 시간 제한을 두는 방법을 정리한 문서이다."
type: raw
tags:
  - javascript
  - fetch
status: draft
sources:
  - id: hello-javascript
    resource: https://github.com/PollyGotACracker/hello-javascript/tree/HEAD/011.abort_signal
    title: hello-javascript AbortSignal 예제
  - id: mdn-abort-controller
    resource: https://developer.mozilla.org/en-US/docs/Web/API/AbortController
    title: MDN AbortController
  - id: mdn-timeout
    resource: https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal/timeout_static
    title: MDN AbortSignal.timeout()
  - id: mdn-any
    resource: https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal/any_static
    title: MDN AbortSignal.any()
created: 2024-05-18
modified: 2026-12-29
---

cf. [PollyGotACracker/hello-javascript](https://github.com/PollyGotACracker/hello-javascript/tree/HEAD/011.abort_signal)

`AbortSignal`을 `fetch()`의 `signal` 옵션으로 전달하면 사용자 취소나 시간 초과로 요청을 중단할 수 있다.

## 사용자 취소

`AbortController`의 `abort()`를 호출하면 요청이 `AbortError`로 중단된다.[^mdn-abort-controller]

```js
const controller = new AbortController();
fetch(url, { signal: controller.signal });

controller.abort();
```

## 시간 제한

`AbortSignal.timeout()`은 지정한 밀리초가 지나면 중단되는 signal을 만들며, 이때 에러 이름은 `TimeoutError`이다.[^mdn-timeout]

```js
fetch(url, { signal: AbortSignal.timeout(10_000) });
```

`10_000`의 `_`는 자릿수를 구분해 읽기 쉽게 하는 숫자 구분자이다.

## signal 결합

`AbortSignal.any()`는 전달한 signal 중 하나라도 중단되면 함께 중단되는 signal을 만든다.[^mdn-any]

```js
const signal = AbortSignal.any([
  controller.signal,
  AbortSignal.timeout(10_000),
]);
```

## 취소와 재시도 예제

요청을 취소하거나 10초가 지나면 중단하고, 그 밖의 에러는 최대 5회까지 시도한다.

```js
const cancelBtn = document.querySelector("button.cancel");
let controller;

const fetchMyData = async (attempts = 5) => {
  controller = new AbortController();
  const signal = AbortSignal.any([
    controller.signal,
    AbortSignal.timeout(10_000),
  ]);

  for (let attempt = 1; ; attempt += 1) {
    try {
      const response = await fetch("https://httpbin.org/delay/5", { signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return await response.json();
    } catch (err) {
      if (signal.aborted || attempt >= attempts) throw err;
    }
  }
};

cancelBtn.addEventListener("click", () => controller?.abort());
```

에러 이름으로 중단 원인을 구분한다.

```js
try {
  const data = await fetchMyData();
  console.log(data);
} catch (err) {
  if (err.name === "AbortError") console.error("요청 취소");
  else if (err.name === "TimeoutError") console.error("시간 초과");
  else console.error(err);
}
```

## 주의 사항

- 중단된 signal은 다시 사용할 수 없으므로 요청마다 새로 만든다.
- `AbortSignal.timeout()`의 시간 제한은 요청마다 새로 만들어야 요청 시점부터 적용된다.
- 재시도에 같은 signal을 쓰면 시간 제한은 전체 시도에 적용된다.

[^mdn-abort-controller]: [MDN AbortController](https://developer.mozilla.org/en-US/docs/Web/API/AbortController)

[^mdn-timeout]: [MDN AbortSignal.timeout()](https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal/timeout_static)

[^mdn-any]: [MDN AbortSignal.any()](https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal/any_static)
