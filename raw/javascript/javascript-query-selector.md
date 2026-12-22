---
title: JavaScript querySelector 축약 함수
description: "document.querySelector를 짧은 이름으로 호출하는 유틸 함수의 구현과 반환값을 정리한 문서이다."
type: raw
tags:
  - javascript
  - dom
status: draft
sources:
  - id: mdn-query-selector
    resource: https://developer.mozilla.org/en-US/docs/Web/API/Document/querySelector
    title: MDN Document querySelector() method
  - id: mdn-query-selector-all
    resource: https://developer.mozilla.org/en-US/docs/Web/API/Document/querySelectorAll
    title: MDN Document querySelectorAll() method
created: 2023-06-28
modified: 2026-12-23
verified: 2026-12-23
---

# JavaScript querySelector 축약 함수

`document.querySelector()`는 CSS 선택자와 일치하는 첫 번째 요소를 반환하는 메서드이다.[^mdn-query-selector] 여러 번 호출하는 코드에서는 `$`처럼 짧은 이름의 함수로 감싸 반복되는 코드를 줄일 수 있다.

## 구현

```js
const $ = (selector) => document.querySelector(selector);
```

`selector`에는 CSS 선택자 문자열을 전달한다. e.g. `"#title"`, `".item"`

## 사용 예시

```html
<h1 id="title">제목</h1>
<ul>
  <li class="item">첫 번째</li>
  <li class="item">두 번째</li>
</ul>

<script>
  const $ = (selector) => document.querySelector(selector);

  console.log($("#title").textContent); // 제목
  console.log($(".item").textContent); // 첫 번째
  console.log($("#unknown")); // null
</script>
```

## 반환값

| **조건**                      | **결과**                  |
| :---------------------------- | :------------------------ |
| 일치하는 요소가 하나 이상이다 | 첫 번째 요소를 반환한다.  |
| 일치하는 요소가 없다          | `null`을 반환한다.        |
| 선택자 문법이 잘못되었다      | `SyntaxError`가 발생한다. |

일치하는 요소가 없을 수 있으면 `$("#unknown")?.textContent`처럼 옵셔널 체이닝으로 `null`을 처리한다. 일치하는 모든 요소가 필요하면 `NodeList`를 반환하는 `document.querySelectorAll()`을 사용한다.[^mdn-query-selector-all]

[^mdn-query-selector]: [MDN Document querySelector() method](https://developer.mozilla.org/en-US/docs/Web/API/Document/querySelector)

[^mdn-query-selector-all]: [MDN Document querySelectorAll() method](https://developer.mozilla.org/en-US/docs/Web/API/Document/querySelectorAll)
