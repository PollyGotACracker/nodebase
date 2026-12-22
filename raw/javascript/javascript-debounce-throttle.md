---
title: JavaScript debounce와 throttle
description: "JavaScript에서 함수 호출 빈도를 제한하는 debounce와 throttle 구현을 정리한 문서이다."
type: raw
tags:
  - javascript
  - performance
status: draft
created: 2025-08-12
modified: 2026-12-22
---

# JavaScript debounce와 throttle

## debounce

호출이 `time` 밀리초 동안 멈춘 뒤 마지막 호출을 한 번 실행한다.

```js
export const debounce = (cb, time = 300) => {
  let timerId = null;
  return function (...args) {
    clearTimeout(timerId);
    timerId = setTimeout(() => {
      cb.apply(this, args);
    }, time);
  };
};
```

## throttle

첫 호출을 바로 실행하고 `time` 밀리초 동안의 다음 호출은 무시한다.

```js
export const throttle = (cb, time = 300) => {
  let timerId = null;
  return function (...args) {
    if (timerId) return;
    cb.apply(this, args);
    timerId = setTimeout(() => {
      timerId = null;
    }, time);
  };
};
```
