---
title: JavaScript DOM 직렬화
description: "JavaScript에서 DOM 요소를 문자열로 직렬화하고 다시 요소로 복원하는 방법을 정리한 문서이다."
type: raw
tags:
  - javascript
  - dom
status: draft
created: 2024-12-30
modified: 2026-12-29
---

DOM 요소는 `JSON.stringify()`나 `Object.toString()`으로 내용을 문자열로 바꿀 수 없다.

## 직렬화

`outerHTML`은 요소 자신과 자식 요소를 HTML 문자열로 반환한다.

```js
const stringified = element.outerHTML;
```

## 복원

`<template>` 요소의 `innerHTML`에 문자열을 지정한 뒤 `content`의 첫 번째 자식을 가져온다.
`<tr>`, `<td>`처럼 `body` 바로 아래에 올 수 없는 요소도 복원된다.

```js
const template = document.createElement("template");
template.innerHTML = stringified;
const restored = template.content.firstChild;
```

- 이벤트 리스너는 문자열에 포함되지 않으므로 다시 등록한다.
- 신뢰할 수 없는 문자열로 만든 요소는 문서에 삽입하기 전에 sanitize한다.
