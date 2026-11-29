---
title: 무한 스크롤 목록의 TanStack Query 훅
description: "서버 prefetch 여부와 로딩 UI 처리 방식에 따라 useSuspenseInfiniteQuery와 useInfiniteQuery를 선택하는 기준, 사용 예시, 비교표와 prefetch 시점을 정리한 문서이다."
type: raw
tags:
  - tech
  - tanstack-query
status: draft
repo: https://github.com/Re-bootWorks/Reboot
sources:
  - id: notion-suspense-infinite-query
    resource: https://www.notion.so/pollygotacracker/useSuspenseInfiniteQuery-vs-useInfiniteQuery-34858080f6ed8041a4f9dc1c6743471c
    title: 무한 스크롤 목록의 TanStack Query 훅 Notion 페이지
  - id: tanstack-com-advanced-ssr
    resource: https://tanstack.com/query/latest/docs/framework/react/guides/advanced-ssr
    title: "Advanced Server Rendering | TanStack Query React Docs"
  - id: tanstack-com-ssr
    resource: https://tanstack.com/query/latest/docs/framework/react/guides/ssr
    title: "Server Rendering & Hydration | TanStack Query React Docs"
  - id: tanstack-com-query-cancellation
    resource: https://tanstack.com/query/latest/docs/framework/react/guides/query-cancellation
    title: "Query Cancellation | TanStack Query React Docs"
  - id: tanstack-com-prefetching
    resource: https://tanstack.com/query/latest/docs/framework/react/guides/prefetching
    title: "Prefetching & Router Integration | TanStack Query React Docs"
  - id: tanstack-com-request-waterfalls
    resource: https://tanstack.com/query/v5/docs/framework/react/guides/request-waterfalls#single-component-waterfalls--serial-queries
    title: "Performance & Request Waterfalls | TanStack Query React Docs"
  - id: tanstack-com-suspense
    resource: https://tanstack.com/query/v5/docs/framework/react/guides/suspense#fetch-on-render-vs-render-as-you-fetch
    title: "Suspense | TanStack Query React Docs"
created: 2026-05-08
modified: 2026-11-29
---

# 무한 스크롤 목록의 TanStack Query 훅

## 개념

시간 흐름에 따라 실행되는 동작은 다음과 같다.

1. In event handlers:  
   사용자 인터렉션(hover, focus) 시 미리 prefetch
2. In components:  
   Request Waterfall 회피 (`usePrefetchQuery`/`usePrefetchInfiniteQuery`)
3. 라우터 통합(Router Integration):  
   라우트 진입 시 필요 데이터 선언
4. 서버 렌더링

상황에 따라 적절한 API를 선택한다.

> ❔
>
> ```text
> 서버에서 prefetchInfiniteQuery로 prefetch하는가?
> ├─ Yes → 로딩 UI를 <Suspense>로 처리할 것인가?
> │        ├─ Yes → useSuspenseInfiniteQuery ✅ (권장)
> │        └─ No  → useInfiniteQuery (status 분기)
> └─ No  → 클라이언트에서만 fetch하는가?
> ├─ 로딩 중 UI 필요 → useInfiniteQuery
> └─ Suspense 경계 사용 → useSuspenseInfiniteQuery ⚠️ (주의)
> ```

| 기준                          | `useInfiniteQuery`                     | `useSuspenseInfiniteQuery`                               |
| ----------------------------- | -------------------------------------- | -------------------------------------------------------- |
| 서버 prefetch 필수 여부       | 불필요                                 | 사실상 필수 <br>(안 하면 Suspend)                        |
| 로딩 UI 위치                  | 컴포넌트 내부 (`status === 'pending'`) | 상위 `<Suspense>` fallback                               |
| 에러 UI 위치                  | 컴포넌트 내부                          | 상위 `<ErrorBoundary>`                                   |
| Pages Router 적합성           | ✅ 안전                                | ⚠️ 제한적                                                |
| App Router + Server Component | ✅ 가능                                | ✅ 권장                                                  |
| TTFB                          | 빠름                                   | await prefetch 시 느려짐, prefetch 없이 스트리밍 시 빠름 |
| 쿼리 취소(Cancellation)       | 지원                                   | 미지원                                                   |
| 조건부/lazy 로드              | `enabled: false`로 제어 가능           | `enabled` 옵션 없음 → 부적합                             |
| 코드 간결성                   | 분기문 필요                            | 분기 없이 성공 케이스만 처리                             |

## 상황별 API 비교

### 상황 1: App Router + 서버에서 prefetch (권장)

Server Component에서 `prefetchInfiniteQuery`로 데이터를 미리 채운 뒤,  
Client Component에서 `useSuspenseInfiniteQuery`사용

```javascript
// app/projects/page.tsx (Server Component)
import { dehydrate, HydrationBoundary } from '@tanstack/react-query'
import { getQueryClient } from './get-query-client'
import { ProjectList } from './project-list'

export default function ProjectsPage() {
  const queryClient = getQueryClient()

  // 클라이언트 컴포넌트에서 Suspense 경계 앞에 실행되는 경우,
  // usePrefetchInfiniteQuery를 사용
  queryClient.prefetchInfiniteQuery({
    queryKey: ['projects'],
    queryFn: ({ pageParam }: { pageParam: number }) =>
      fetch(`/api/projects?cursor=${pageParam}`).then((r) => r.json()),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    pages: 1, // 첫 페이지만 prefetch
  })

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <ProjectList />
    </HydrationBoundary>
  )
}
```

```javascript
// app/projects/project-list.tsx (Client Component)
'use client'
import { useSuspenseInfiniteQuery } from '@tanstack/react-query'

export function ProjectList() {
  const { data, fetchNextPage, hasNextPage } = useSuspenseInfiniteQuery({
    queryKey: ['projects'],
    queryFn: ({ pageParam }: { pageParam: number }) =>
      fetch(`/api/projects?cursor=${pageParam}`).then((r) => r.json()),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
  })

  // data는 항상 정의되어 있음
  return <>{data.pages.map(/* ... */)}</>
}
```

### 상황 2: 클라이언트에서만 데이터 fetch

`useInfiniteQuery` 사용

- 사용자 인터랙션 이후에만 필요한 데이터(예: 모달 내부, 탭 전환 후 로드되는 섹션)
- "Load more" 버튼이 있는 인피니트 스크롤 목록을 서버에서 prefetch하지 않고 그대로 클라이언트에서 처리하는 경우

```javascript
'use client'
import { useInfiniteQuery } from '@tanstack/react-query'

export function Comments() {
  const { data, status, error, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useInfiniteQuery({
      queryKey: ['comments'],
      queryFn: ({ pageParam }: { pageParam: number }) =>
        fetch(`/api/comments?cursor=${pageParam}`).then((r) => r.json()),
      initialPageParam: 0,
      getNextPageParam: (lastPage) => lastPage.nextCursor,
    })

  if (status === 'pending') return <Spinner />
  if (status === 'error') return <Error message={error.message} />

  return <>{data.pages.map(/* ... */)}</>
}
```

## 제약과 이슈

⚠️ 서버 prefetch 없이 클라이언트에서만 `useSuspenseInfiniteQuery` 를 사용해 fetch 하는 경우…

- Request Waterfall 이 발생, 쿼리가 직렬로 순차 실행되어 성능이 나빠지게 된다.
- 렌더링 시도 → suspend → fetch → 리렌더링 흐름이 되어 비효율적이다.  
   또한 로딩 스피너를 먼저 표시하므로(Suspense fallback) SSR의 이점을 놓치게 된다.
