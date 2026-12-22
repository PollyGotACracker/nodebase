---
title: TanStack Query v5
description: "TanStack Query v5의 콜백 변경 사항과 쿼리 무효화 방법을 정리한 문서이다."
type: raw
tags:
  - tanstack-query
  - react
status: draft
created: 2024-06-04
modified: 2026-12-22
---

# TanStack Query v5

## 콜백 변경

- `useQuery`에서는 `onError`, `onSettled`, `onSuccess`가 삭제되었다.
- `useMutation`에서는 세 콜백을 계속 사용할 수 있다.
- `useQuery`의 에러는 반환값의 `error`(기본 타입 `Error`)로 처리한다.

```js
const { data, error } = useQuery({ queryKey: ["todos"], queryFn: fetchTodos });
```

## 쿼리 무효화

`invalidateQueries`로 쿼리를 무효화하면 사용 중인 쿼리를 다시 요청하고 화면이 갱신된다.
`useEffect` 등에서 새 데이터를 직접 넣지 않아도 된다.

```js
queryClient.invalidateQueries({ queryKey: ["todos"] });
```
