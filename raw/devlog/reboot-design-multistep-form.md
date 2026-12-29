---
title: 다단계 폼의 단계 전환과 입력값 복원
description: "4단계 생성 폼에서 쿼리스트링으로 단계를 전환하고 sessionStorage로 입력값을 복원하는 구조와 채택 근거, 폐기한 대안과 한계를 정리한 문서이다."
type: raw
tags:
  - design
  - nextjs
  - react
  - form
status: draft
repo: https://github.com/Re-bootWorks/Reboot
sources:
  - id: nextjs-native-history
    resource: https://nextjs.org/docs/app/getting-started/linking-and-navigating
    title: "Next.js: Linking and Navigating (Native History API)"
  - id: developer-mozilla-org-sessionstorage
    resource: https://developer.mozilla.org/en-US/docs/Web/API/Window/sessionStorage
    title: "MDN: Window.sessionStorage"
created: 2026-05-08
modified: 2026-12-29
---

## 구현 목적

모임의 유형, 기본 정보, 설명, 일정을 4단계로 나누어 입력받는 모임 생성 폼을 추가한다.
현재 단계와 입력값은 새로고침이나 페이지 이탈 후에도 유지되어, 재진입 시 이어서 작성할 수 있어야 한다.
모달과 전용 페이지 두 가지 진입점이 같은 폼 컴포넌트를 공유하는 구조로 구성한다.

## 요구사항

- 단계 이동은 페이지 전체 리렌더링 없이 즉시 반영한다.
- 현재 단계를 주소에 기록해 새로고침 후에도 같은 단계에서 시작한다.
- 주소의 `step` 값이 범위를 벗어나거나 숫자가 아니면 1단계로 보정한다.
- 입력값을 변경할 때마다 저장하고 재진입 시 복원한다.
- 복원한 입력값에 대해 각 단계의 유효성을 다시 계산한다.
- 모임 생성에 성공하면 저장한 입력값을 삭제한다.
- 로그아웃하면 저장한 입력값이 남지 않는다.

## 환경

- Next.js `15.5.12` App Router, React `19.1.0`, TypeScript `^5`
- 입력값 저장소: 브라우저 `sessionStorage`

## 데이터 흐름

```text
진입(/create?step=N 또는 step 없음)
  → Next.js 미들웨어가 step 범위 검사(1~4 정수가 아니면 step=1로 리다이렉트)
  → 단계 상태 Provider가 주소의 step 읽기(없으면 기본 1)
  → 입력값 Provider가 첫 렌더링은 초기값으로 두고, 마운트 후 effect에서 sessionStorage 복원
  → 각 단계 컴포넌트의 유효성 effect가 복원된 입력값으로 단계 유효성 재계산

입력 변경
  → 입력값 상태 갱신 → 저장 effect가 sessionStorage 갱신(첫 마운트 제외)

다음 / 이전
  → history.replaceState로 주소의 step 갱신 → 현재 단계 컴포넌트 표시

생성 성공 → sessionStorage 항목 삭제 / 로그아웃 → sessionStorage 전체 삭제
```

## 설계 흐름

### 쿼리스트링 단계 전환

현재 단계는 단계 상태 Provider인 `FormStepProvider`가 주소의 `step` 쿼리 값으로 보관한다.
주소를 단일 출처로 두면 새로고침 후에도 별도 복원 코드 없이 같은 단계가 유지된다.
쿼리스트링을 갱신하는 `useQueryParams` 훅의 `set`은 `window.history.replaceState`로 주소만 바꾸고 서버 컴포넌트를 다시 렌더링하지 않는다.
Next.js 문서는 `pushState`와 `replaceState` 호출이 라우터에 통합되어 `useSearchParams`를 사용하는 컴포넌트가 URL 변경에 맞춰 갱신된다고 설명한다.

```tsx
const QUERY_KEY = "step";

export default function FormStepProvider({ step = 1, totalSteps, children }) {
  const { get, set } = useQueryParams();
  const currentStep = Number(get(QUERY_KEY)) || step;

  const next = useCallback(() => {
    set({ [QUERY_KEY]: String(Math.min(currentStep + 1, totalSteps)) });
  }, [set, currentStep, totalSteps]);

  const prev = useCallback(() => {
    set({ [QUERY_KEY]: String(Math.max(currentStep - 1, 1)) });
  }, [set, currentStep]);

  return (
    <FormStepContext.Provider value={{ currentStep, totalSteps, next, prev }}>
      {children}
    </FormStepContext.Provider>
  );
}
```

주소를 사용자가 직접 수정하는 경우는 미들웨어가 처리한다.
`/create` 경로에서 `step`이 정수가 아니거나 1~4 범위를 벗어나면 다른 쿼리를 유지한 채 `step=1`로 리다이렉트한다.

단계를 `replaceState`로 바꾸면 방문 기록이 추가되지 않아 브라우저의 뒤로 가기 버튼은 폼 페이지를 벗어난다.
이전 단계로는 폼의 `이전` 버튼으로 이동한다. 상황에 따라 이는 구조적 한계가 된다.

### 전 단계 동시 마운트

열지 않은 단계의 유효성도 계산할 수 있도록 현재 단계와 관계없이 4개의 단계 컴포넌트를 모두 마운트한다.

```tsx
// 모든 단계를 마운트해 단계 내부 상태와 useEffect를 단계 이동 후에도 유지
const STEP_COMPS = [
  <StepTypeSelect key="type" step={1} />,
  <StepInfo key="info" step={2} /* ... */ />,
  <StepDesc key="desc" step={3} />,
  <StepSchedule key="schedule" step={4} />,
];

{
  STEP_COMPS.map((Comp) => {
    // inert: 숨긴 단계의 입력 요소가 키보드 포커스와 보조 기술에 노출되지 않음
    const isInvisible = Comp.props.step !== currentStep;
    return (
      <div
        className={cn("w-full shrink-0", isInvisible && "h-0 overflow-hidden")}
        key={Comp.key}
        inert={isInvisible || undefined}
        aria-hidden={isInvisible ? "true" : "false"}
      >
        {Comp}
      </div>
    );
  });
}
```

`FormDataProvider`는 입력값 `data`와 단계별 유효성을 보관한다.
각 단계 컴포넌트는 `data`로 자기 단계의 유효성을 계산하고, 결과를 `setStepValid(step, boolean)`으로 `FormDataProvider`에 저장하는 `useEffect`를 가진다.
전 단계가 마운트되어 있으므로 세션에서 복원한 `data`가 반영되면 4개 단계의 유효성이 모두 다시 계산된다.
마지막 단계의 제출 버튼은 `checkAllStepValid()`로 전체 단계의 유효성을 확인한다. 사용자가 1~3단계를 열지 않아도 복원 직후 이 값이 계산된다.
일정 단계는 복원된 날짜와 시간이 현재 시각 이후인지 다시 검사한다. 저장 후 시간이 지나 일정이 과거가 되면 이 단계는 무효가 된다.

현재 단계만 마운트하면 열지 않은 단계의 유효성이 계산되지 않는다. 복원 직후 `checkAllStepValid()`가 거짓이 되어 이전 단계를 거쳐야 제출할 수 있다.
반면 전 단계 마운트 방식은 첫 렌더링에서 4개 단계의 DOM을 모두 생성하므로 초기 렌더링 비용이 단계 수에 비례하고, 마운트 시 부수 효과(전환 애니메이션 등)가 숨긴 상태에서도 실행되는 부담이 있다.

### sessionStorage 저장과 삭제

입력값 저장소로 `sessionStorage`를 사용한다. 저장값은 탭 단위로 격리되고 탭을 닫으면 삭제된다.

```tsx
const SESSION_KEY = "create-form-data";
export const createSessionStore = {
  get() {
    const data = sessionStorage.getItem(SESSION_KEY);
    if (data) return JSON.parse(data);
  },
  set(patch: Partial<CreateFormData>) {
    const prev = createSessionStore.get() as
      | Partial<CreateFormData>
      | undefined;
    sessionStorage.setItem(
      SESSION_KEY,
      JSON.stringify({ ...(prev ?? {}), ...patch }),
    );
  },
  remove() {
    sessionStorage.removeItem(SESSION_KEY);
  },
};

// FormDataProvider
const isInitialMount = useRef(true);

// 세션 복원
useEffect(() => {
  const stored = createSessionStore.get();
  if (stored && typeof stored === "object") {
    // 필드가 추가되어도 저장값에 없는 필드는 초기값으로 채움
    setData({ ...initialData, ...stored } as CreateFormData);
  }
}, []);

// 세션 실시간 저장(최초 mount 시점 외)
useEffect(() => {
  // 복원 전 첫 렌더링의 초기값이 기존 저장값을 덮어쓰지 않도록 최초 마운트는 저장하지 않음
  if (isInitialMount.current) {
    isInitialMount.current = false;
    return;
  }
  createSessionStore.set(data);
}, [data]);
```

`data`는 서버 요청 타입에 폼 전용 필드를 더한 타입이다.
`_dateTime`, `_registrationEnd`, `_addressName`, `_addressDetail`이 입력 단계의 원본 값이며, 저장소에는 이 원본 값을 저장한다.
제출 시점에 `extractMeetupData`가 이 값을 서버 요청 형식으로 변환한다.

최초 구현은 `data`가 초기값과 JSON 문자열로 같으면 저장하지 않았다.
이 방식에서는 사용자가 모든 입력을 지워 `data`가 초기값과 같아지면 저장소가 갱신되지 않아 이전 값이 남는다.
이를 해결하기 위해 비교 조건을 `useRef` 플래그로 바꿨다. 최초 마운트만 저장에서 제외하고, 입력을 모두 지운 상태는 저장한다.

폼이 닫힐 때 `data`와 단계 유효성을 초기화하는 방식은 폐기했다.
최초 구현은 `FormDataProvider`의 effect에서 모달이 닫히면 두 상태를 초기값으로 되돌렸으며, 임시 저장을 도입하면서 제거했다.
언마운트 시 초기화는 재진입 시 복원이라는 요구와 충돌한다.

입력값 복원 과정에는 두 가지 한계가 있다.
첫째, 복원이 마운트 후 effect에서 실행되므로 첫 렌더링은 빈 폼이고 복원값은 그다음 렌더링에 반영된다.
둘째, `JSON.parse`가 `try/catch` 없이 호출되어 저장값이 손상되면 예외가 발생한다.

생성 성공 시 삭제는 폼의 성공·닫기 콜백을 제공하는 `useCreateMeetup` 훅의 `onSuccess`가 담당한다.
이 훅은 성공 토스트, 모달 닫기, 상세 페이지 이동도 함께 처리하므로 모달과 전용 페이지가 같은 삭제 경로를 공유한다.
로그아웃은 `sessionStorage` 전체를 삭제하므로 로그아웃 코드가 폼의 저장 키를 알 필요가 없다.

```ts
function onSuccess(id: number) {
	createSessionStore.remove();
	handleShowToast({ message: "생성이 완료되었습니다!", status: "success" });
	if (close) close();
	setTimeout(() => router.replace(DETAIL_PATH(id)), 2000);
}

// 로그아웃 mutation
onSettled: () => {
	queryClient.clear();
	sessionStorage.clear();
	router.refresh();
},
```

취소와 모달 닫기는 저장값을 삭제하지 않아 같은 탭에서 폼을 다시 열면 이전 입력값이 복원된다.
단계는 주소의 `step`을 따르므로 `step`이 없는 주소로 진입하면 1단계에서 시작한다.

```ts
function onClose() {
  if (close) close();
  router.back();
}
```
