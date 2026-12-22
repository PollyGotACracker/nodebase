---
title: JavaScript 쿼리 문자열
description: "JavaScript URLSearchParams로 쿼리 문자열의 값을 바꾸고 생성하는 방법을 정리한 문서이다."
type: raw
tags:
  - javascript
  - url
status: draft
created: 2025-06-27
modified: 2026-12-22
---

# JavaScript 쿼리 문자열

## 값 변경

현재 URL의 쿼리 문자열에서 지정한 키의 값을 바꾼 `URLSearchParams`를 반환한다.

```js
function replaceQuerystring(keyname, value) {
  const params = new URLSearchParams(window.location.search);
  const queryObject = Object.fromEntries(params.entries());
  queryObject[keyname] = value;
  return new URLSearchParams(queryObject);
}
```

같은 키가 여러 개인 쿼리 문자열은 마지막 값만 남는다.

## 생성 후 이동

저장된 ID가 있을 때 객체로 쿼리 문자열을 만들고 해당 URL로 이동한다.
`replace`는 방문 기록의 현재 항목을 이동할 URL로 교체한다.

```js
const id = idStore.get();
if (id) {
  const querystring = new URLSearchParams({
    [USER_ID_KEY]: id,
    [SITE_KEY]: siteId,
  });
  window.location.replace(`${url}?${querystring}`);
}
```
