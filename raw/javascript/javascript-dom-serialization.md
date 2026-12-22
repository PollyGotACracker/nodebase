---
title: JavaScript DOM 직렬화
description: "JavaScript에서 DOM 요소를 문자열로 직렬화하고 다시 요소로 복원하는 방법을 정리한 문서이다."
type: raw
tags:
  - javascript
  - dom
status: draft
created: 2024-12-30
modified: 2026-12-22
---

# JavaScript DOM 직렬화

DOM 요소는 `JSON.stringify()`나 `Object.toString()`으로 내용을 문자열로 바꿀 수 없다.

## 직렬화

`outerHTML`은 요소 자신과 자식 요소를 HTML 문자열로 반환한다.

```js
const stringified = element.outerHTML;
```

## 복원

`DOMParser`로 문자열을 파싱한 뒤 `body`의 첫 번째 자식을 가져온다.

```js
const parsed = new DOMParser().parseFromString(stringified, "text/html");
const restored = parsed.body.firstChild;
```

- 이벤트 리스너는 문자열에 포함되지 않으므로 다시 등록한다.
- 신뢰할 수 없는 문자열로 만든 요소는 문서에 삽입하기 전에 sanitize한다.
