---
title: TanStack Query try-catch 사용
description: "TanStack Query v5의 요청 함수와 콜백에서 try-catch를 사용할 때 에러 상태가 누락되는 원인과 처리 방법을 정리한 문서이다."
type: raw
tags:
  - tanstack-query
  - react
status: draft
created: 2024-06-04
modified: 2026-12-22
---

# TanStack Query try-catch 사용

TanStack Query는 `queryFn`과 `mutationFn`이 에러를 던지거나 거부된 Promise를 반환할 때 요청을 실패로 처리한다.
두 함수에서 `try-catch`로 에러를 잡고 다시 던지지 않으면 원래 에러가 TanStack Query에 전달되지 않는다.

## 에러 누락

다음 코드는 요청이 실패해도 빈 배열을 반환하므로 성공으로 처리된다.

```js
const { data, isError } = useQuery({
  queryKey: ["todos"],
  queryFn: async () => {
    try {
      return await fetchTodos();
    } catch (error) {
      console.error(error);
      return [];
    }
  },
});
```

- `isError`는 `false`, `error`는 `null`이 된다.
- 실패한 요청을 재시도하지 않는다.
- `useMutation`의 `mutationFn`에서 같은 방식으로 에러를 잡으면 `onSuccess`가 실행된다.

`queryFn`의 `catch`에서 값을 반환하지 않으면 결과가 `undefined`가 되어 실패로 처리되지만, 원래 에러는 `error`에 전달되지 않는다.

## 처리 방법

### 요청 함수

`try-catch` 없이 요청 함수를 전달하고 반환값의 `error`로 에러를 처리한다.

```js
const { data, error, isError } = useQuery({
  queryKey: ["todos"],
  queryFn: fetchTodos,
});
```

에러를 기록하거나 변환해야 하면 `catch`에서 에러를 다시 던진다.

```js
const queryFn = async () => {
  try {
    return await fetchTodos();
  } catch (error) {
    console.error(error);
    throw error;
  }
};
```

`fetch`는 `4xx`, `5xx` 응답에서 에러를 던지지 않으므로 응답 상태를 확인하여 직접 던진다.

```js
const fetchTodos = async () => {
  const response = await fetch("/api/todos");
  if (!response.ok) throw new Error(`요청 실패: ${response.status}`);
  return response.json();
};
```

### mutation 콜백

요청 실패는 `onError`에서 처리한다.

```js
const mutation = useMutation({
  mutationFn: addTodo,
  onSuccess: () => queryClient.invalidateQueries({ queryKey: ["todos"] }),
  onError: (error) => showErrorMessage(error.message),
});
```

`useMutation`의 `onSuccess`에서 에러가 발생하면 요청이 성공했어도 `onError`가 실행되고 mutation은 실패 상태가 된다.
요청 결과와 관계없는 작업의 에러는 `onSuccess` 내부에서 `try-catch`로 처리할 수 있다.

### mutateAsync

`mutateAsync`는 실패하면 거부된 Promise를 반환하므로 호출하는 위치에서 `try-catch`를 사용한다.

```js
const handleSubmit = async (todo) => {
  try {
    await mutation.mutateAsync(todo);
    closeModal();
  } catch (error) {
    console.error(error);
  }
};
```

## 사용 기준

| **위치** | **try-catch** | **조건** |
| :---: | :---: | :--- |
| `queryFn`, `mutationFn` | 조건부 사용 | `catch`에서 에러를 다시 던진다. |
| `useMutation`의 `onSuccess` | 조건부 사용 | 요청 결과와 관계없는 작업의 에러를 처리한다. |
| `mutateAsync` 호출부 | 사용 | 거부된 Promise를 처리한다. |

## 참고 자료

- [TanStack Query Functions](https://tanstack.com/query/latest/docs/framework/react/guides/query-functions)
- [TanStack Query Retries](https://tanstack.com/query/latest/docs/framework/react/guides/query-retries)
- [TanStack Query Mutations](https://tanstack.com/query/latest/docs/framework/react/guides/mutations)
- [TanStack/query mutation.ts](https://github.com/TanStack/query/blob/main/packages/query-core/src/mutation.ts)
