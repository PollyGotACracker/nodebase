---
title: JavaScript 기본 매개변수
description: "JavaScript 기본 매개변수에서 앞에 정의한 매개변수를 참조하는 방법을 정리한 문서이다."
type: raw
tags:
  - javascript
  - function
status: draft
created: 2025-08-07
modified: 2026-12-22
---

# JavaScript 기본 매개변수

기본값 표현식에서는 앞에 정의한 매개변수를 사용할 수 있다.

```js
function aFunc(value, params = { success: value, failed: "invalid" }) {
  return params;
}
```

`params`를 생략하면 `value`가 `success`에 들어간다.

```js
aFunc("ok"); // { success: 'ok', failed: 'invalid' }
```
