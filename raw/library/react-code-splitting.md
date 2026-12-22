---
title: React 코드 분할
description: "React lazy와 Suspense로 컴포넌트를 지연 로딩하는 방법과 barrel export 사용 시 고려사항을 정리한 문서이다."
type: raw
tags:
  - react
  - performance
  - module
status: draft
created: 2025-07-11
modified: 2026-12-22
---

# React 코드 분할

코드 분할(Code Splitting)은 최초 로딩 시 바로 사용하지 않는 코드를 별도 파일로 나누고 필요할 때 불러오는 방법이다.

## lazy와 Suspense

`lazy`는 컴포넌트 코드의 로딩을 지연시키고, `Suspense`는 로딩 중에 `fallback`을 표시한다.

```jsx
import { lazy, Suspense } from "react";

const Acomponent = lazy(() => import("./Amodule"));

const Page = () => (
  <Suspense fallback={<Loading />}>
    <Acomponent />
  </Suspense>
);
```

- `lazy`로 불러오는 컴포넌트는 `default`로 export한다.
- `lazy`는 컴포넌트 밖에서 선언한다.
- `lazy`는 컴포넌트 코드의 로딩에 적용한다. `useEffect`에서 요청한 데이터의 로딩 상태는 컴포넌트에서 별도로 처리한다.

## 적용 대상

- 전체 화면 `fallback`을 표시할 페이지
- 위젯 컨테이너 내부의 용량이 큰 컴포넌트

## barrel export 고려사항

barrel export는 폴더의 `index.js`에서 여러 모듈을 다시 export하는 방식이다.

### 여러 컴포넌트의 export

`index.js`를 정적으로 import하면 함께 export한 컴포넌트도 최초 로딩에 포함되어 `lazy`를 사용해도 지연 로딩되지 않을 수 있다.
`/components`처럼 크기가 크고 개별 import 가능성이 높은 컴포넌트를 포함하는 폴더에서는 barrel export를 피한다.

### 컴포넌트와 유틸 함수의 export

`Amodule/index.js`에서 컴포넌트와 유틸 함수를 함께 export하는 경우이다.

```js
import Acomponent from "./Acomponent";
import bUtil from "./bUtil";
import cUtil from "./cUtil";

export { bUtil, cUtil };
export default Acomponent;
```

같은 `index.js`를 정적 import와 동적 import로 함께 불러오면 `Acomponent`는 지연 로딩되지 않는다.

```js
import { bUtil, cUtil } from "./Amodule";

const Acomponent = lazy(() => import("./Amodule"));
```

유틸 함수의 export 파일을 분리하면 `Acomponent`만 지연 로딩된다.

```js
// Amodule/index.js
import Acomponent from "./Acomponent";

export default Acomponent;
```

```js
// Amodule/utils.js
import bUtil from "./bUtil";
import cUtil from "./cUtil";

export { bUtil, cUtil };
```

```js
import { bUtil, cUtil } from "./Amodule/utils";

const Acomponent = lazy(() => import("./Amodule"));
```

## 참고 자료

- [React lazy](https://react.dev/reference/react/lazy)
- [React Suspense](https://react.dev/reference/react/Suspense)
- [Vite 성능](https://vite.dev/guide/performance)
