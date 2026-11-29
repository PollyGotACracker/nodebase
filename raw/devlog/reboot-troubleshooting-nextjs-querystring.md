---
title: Next.js 쿼리스트링 갱신 후 이슈 해결
description: "Next.js의 useSearchParams 커스텀 훅에서 router.replace를 window.history.replaceState로 바꾼 뒤 발생한 리렌더링 누락과 Request 값 불일치 문제의 원인과 해결 과정을 정리한 문서이다."
type: raw
tags:
  - troubleshooting
  - nextjs
  - query-string
status: draft
repo: https://github.com/Re-bootWorks/Reboot
sources:
  - id: notion-query-string
    resource: https://www.notion.so/pollygotacracker/34858080f6ed81e58f91f0bf242ee951
    title: Next.js 쿼리스트링 갱신 후 이슈 해결 Notion 페이지
  - id: nextjs-org-linking-and-navigating
    resource: https://nextjs.org/docs/app/getting-started/linking-and-navigating#native-history-api
    title: "Getting Started: Linking and Navigating"
created: 2026-05-08
modified: 2026-11-29
---

# Next.js 쿼리스트링 갱신 후 이슈 해결

## 증상

하나의 커스텀 훅으로 여러 페이지에서 쿼리스트링을 통한 데이터 요청을 구현하였다.  
해당 커스텀 훅은 `useSearchParams` 를 사용하여 `get`, `set` 메서드를 반환한다. 아래는 최초로 작성했던 코드이다.

```javascript
import { useSearchParams } from "next/navigation";
import { useRouter } from "next/navigation";
import { useCallback } from "react";

/**
 * @example
 * const value = get(<keyA>);
 * set({ <keyA>: <valueA>, <keyB>: <valueB> });
 * set({ <keyA>: null });
 * set({ <keyA>: null, <keyB>: <valueB> });
 */
export function useQueryParams() {
	const searchParams = useSearchParams();
	const router = useRouter();

	const get = (key: string) => searchParams.get(key);

	const set = useCallback(
		(params: Record<string, string | null | undefined>) => {
			const newParams = new URLSearchParams(searchParams.toString());

			Object.entries(params).forEach(([key, value]) => {
				if (value === null || value === undefined) {
					newParams.delete(key);
				} else {
					newParams.set(key, value);
				}
			});

			router.replace(`?${newParams.toString()}`);
		},
		[searchParams, router],
	);

	return { get, set };
}

```

그러나 커스텀 훅에서 `router.replace` 를 사용하는 경우 렌더링 속도가 심각하게 저하되는 문제가 발생했다.  
이를 해결하기 위해 Next.js 공식문서를 확인하고 문제가 없다는 판단 하에 `window.history.replaceState` 로 변경하였다.

```javascript
const router = useRouter();
// ...
router.replace(`?${newParams.toString()}`);

// 아래와 같이 변경
window.history.replaceState(null, "", `?${newParams.toString()}`);
```

그러나 코드를 바꾸고 나서 3가지 이슈가 발생하였다.

1. 리렌더링 누락 이슈: 쿼리스트링을 가져올 때 팀원 A는 커스텀 훅의 `get` (`useSearchParams`),  
   팀원 B는 prefetch 를 위해 서버 컴포넌트에서 `searchParams` prop 을 사용했다.  
   팀원 A의 페이지에서는 문제가 없었지만 팀원 B의 페이지에서 브라우저 주소만 변경되고 리렌더링되지 않았다.
2. 값 불일치 이슈: 간헐적으로 쿼리스트링과 API 요청 시 Request 값이 일치하지 않는 경우가 생겼다.
3. 속도 저하 이슈: 필터 영역에서 버튼을 클릭한 직후 페이지가 전환되는 속도가 느렸다.

## 원인

- `router.replace` vs `window.history.replaceState`
  - `router.replace`  
    서버 컴포넌트 리렌더링 → 클라이언트 컴포넌트 리렌더링
  - `window.history.replaceState`  
    서버 컴포넌트 리렌더링 X, 클라이언트 컴포넌트 리렌더링  
    따라서 서버 컴포넌트 `searchParams` prop 갱신 X  
    Next.js 가 monkey patch하여 `useSearchParams`와 동기화
- `useSearchParams` vs `window.location.search`
  - `window.location.search`
    - 호출 시점에 브라우저에서 직접 읽으므로 항상 최신값 보장
  - `useSearchParams`
    - React 상태이기 때문에 의존성 없이 메모이제이션 되는 경우 갱신값을 읽을 수 없음

## 해결 흐름

### `replaceState` 갱신과 호출 시점 URL 조회

- 기존: `router.replace` + 메모이제이션 의존성 + `searchParams.toString()` 사용
- 리렌더링 누락 이슈: `searchParams` 부모→자식 전달 제거 → 자식에서 `useSearchParams` 사용
- 값 불일치 이슈:
  1. `set` 의 의존성에서 `router` 제거 → `[]`로 변경
  2. `searchParams.toString()` → `window.location.search`로 변경
- 속도 저하 이슈: `router.replace` → `window.history.replaceState`로 변경

최종 코드는 아래와 같다.

```javascript
import { useSearchParams } from "next/navigation";
import { useCallback } from "react";

/**
 * @example
 * const value = get(<keyA>);
 * set({ <keyA>: <valueA>, <keyB>: <valueB> });
 * set({ <keyA>: null });
 * set({ <keyA>: null, <keyB>: <valueB> });
 */
export function useQueryParams() {
	const searchParams = useSearchParams();

	const get = (key: string) => searchParams.get(key);

	const set = useCallback((params: Record<string, string | null | undefined>) => {
		const newParams = new URLSearchParams(window.location.search);

		Object.entries(params).forEach(([key, value]) => {
			if (value === null || value === undefined) {
				newParams.delete(key);
			} else {
				newParams.set(key, value);
			}
		});

		window.history.replaceState(null, "", `?${newParams.toString()}`);
	}, []);

	return { get, set };
}
```

- 팀원 B의 페이지에서  
   `searchParams` 는 prefetch 할 때만 사용하도록 기존 부모→자식 컴포넌트 전달을 제거하고,  
   `useSearchParams` 를 자식에서 사용하도록 구조를 변경하였다.
- `set` 의 메모이제이션 의존성을 빈 배열로 변경하였다.  
   그러나 의존성을 비우면서 함수 내부에서 참조하는 `useSearchParams` 반환값 `searchParams`가 마운트 시점 값으로 고정되는 문제가 발생하였다.  
   따라서 `searchParams.toString()` 대신 `window.location.search`를 사용하여 호출 시점의 실제 URL을 직접 읽도록 변경하였다.

```javascript
const newParams = new URLSearchParams(searchParams.toString());

// 아래와 같이 변경
const newParams = new URLSearchParams(window.location.search);
```

- 쿼리스트링(필터값) 변경 시 렌더링 속도가 크게 개선되었다.
- 최초 로드 시 한 번 표시되던 스켈레톤이 매 쿼리스트링 변경 시 정상적으로 표시되었다.
- 쿼리스트링과 Request 값의 불일치 문제가 해결되었다.
