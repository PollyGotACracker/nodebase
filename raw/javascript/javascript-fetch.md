---
title: JavaScript fetch 기본 구조
description: "JavaScript fetch로 데이터를 요청할 때 응답 확인, 데이터 변환, 에러 처리를 구성하는 기본 구조를 정리한 문서이다."
type: raw
tags:
  - javascript
  - fetch
status: draft
created: 2026-12-22
modified: 2026-12-22
---

# JavaScript fetch 기본 구조

`fetch()`는 HTTP 요청을 보내고 `Response`로 이행되는 Promise를 반환한다.
데이터 요청은 다음 순서로 처리한다.

```text
요청 → 응답 상태 확인 → 데이터 변환 → 데이터 사용
```

## 요청 함수

요청 함수는 데이터를 반환하고, 실패하면 에러를 던진다.

```js
const fetchTodos = async () => {
  const response = await fetch("/api/todos");

  if (!response.ok) {
    throw new Error(`요청 실패: ${response.status}`);
  }

  return response.json();
};
```

1. `await fetch()`로 응답을 기다린다.
2. `response.ok`로 상태 코드가 `200`~`299`인지 확인한다.
3. `response.json()`으로 응답 본문을 JavaScript 값으로 변환한다.

`response.json()`도 Promise를 반환하므로 호출하는 위치에서 `await`를 사용한다.
응답 본문은 한 번만 읽을 수 있다.

## 호출부

호출부는 `try-catch-finally`로 성공, 실패, 로딩 상태를 처리한다.

```js
const loadTodos = async () => {
  showLoading();

  try {
    const todos = await fetchTodos();
    renderTodos(todos);
  } catch (error) {
    console.error(error);
    showErrorMessage("목록을 불러오지 못했습니다.");
  } finally {
    hideLoading();
  }
};
```

요청 함수에서 에러를 잡고 다시 던지지 않으면 `fetchTodos()`가 `undefined`로 이행되어 호출부의 `catch`가 실행되지 않는다.

## 에러 발생 조건

`fetch()`의 Promise는 네트워크 오류 등으로 요청이 실패할 때만 거부된다.
서버가 `404`, `500` 등의 상태 코드로 응답하면 `Response`로 이행되므로 `response.ok`로 실패를 구분한다.

| **상황** | **에러 발생 위치** |
| :---: | :--- |
| 네트워크 오류, CORS 차단 | `fetch()` |
| `4xx`, `5xx` 응답 | `response.ok` 확인 후 직접 던진다. |
| JSON 파싱 실패 | `response.json()` |

## 데이터 전송

데이터를 전송할 때는 `method`, `headers`, `body`를 지정한다.

```js
const createTodo = async (todo) => {
  const response = await fetch("/api/todos", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(todo),
  });

  if (!response.ok) {
    throw new Error(`요청 실패: ${response.status}`);
  }

  return response.json();
};
```

- 객체는 `JSON.stringify()`로 문자열로 변환한다.
- `Content-Type`을 지정하지 않으면 JSON 문자열이 `text/plain`으로 전송된다.
- `204` 응답처럼 본문이 없으면 `response.json()`에서 에러가 발생하므로 호출하지 않는다.

## 관련 문서

- [JavaScript AbortSignal](javascript-abort-signal.md): 요청 취소와 시간 제한
- [TanStack Query try-catch 사용](../library/tanstack-query-try-catch.md): `queryFn`의 에러 처리

## 참고 자료

- [MDN Fetch API 사용](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch)
- [MDN fetch()](https://developer.mozilla.org/en-US/docs/Web/API/Window/fetch)
