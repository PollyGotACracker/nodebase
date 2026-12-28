---
title: Next.js 화면 크기별 이미지
description: "Next.js에서 picture 요소로 화면 크기에 따라 다른 이미지 파일을 표시하는 방법을 정리한 문서이다."
type: raw
tags:
  - nextjs
  - html
  - responsive
status: draft
sources:
  - id: mdn-picture
    resource: https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/picture
    title: MDN picture 요소
created: 2026-10-09
modified: 2026-12-29
verified: 2026-12-29
---

화면 크기에 따라 서로 다른 이미지 파일을 표시할 때 `<picture>`를 사용한다.[^mdn-picture]
브라우저는 `<source>`의 `media` 조건이 맞으면 해당 이미지를, 맞는 조건이 없으면 `<img>`의 이미지를 표시한다.

## import한 이미지 사용

Next.js에서 import한 이미지는 객체이므로 `srcSet`과 `src`에 `.src`를 전달한다.
객체를 그대로 전달하면 주소가 `[object Object]`로 변환되어 이미지가 표시되지 않는다.

```tsx
import emptySm from "@/images/todo_empty_sm.svg";
import emptyLg from "@/images/todo_empty_lg.svg";

export function EmptyState() {
  return (
    <picture>
      <source media="(min-width: 1024px)" srcSet={emptyLg.src} />
      <img src={emptySm.src} alt="할 일이 없어요" />
    </picture>
  );
}
```

- 화면 너비가 1024px 이상이면 `todo_empty_lg.svg`를 표시한다.
- 화면 너비가 1024px 미만이면 `todo_empty_sm.svg`를 표시한다.

[^mdn-picture]: [MDN: picture](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/picture)
