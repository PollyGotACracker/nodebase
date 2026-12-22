---
title: CSS 중첩 border-radius
description: "중첩된 요소의 모서리 간격이 일정하도록 안쪽 border-radius를 계산하는 방법을 정리한 문서이다."
type: raw
tags:
  - css
  - design
status: draft
created: 2025-08-07
modified: 2026-12-22
---

# CSS 중첩 border-radius

둥근 모서리를 가진 요소를 중첩할 때 안쪽과 바깥쪽에 같은 `border-radius`를 적용하면 모서리의 간격이 직선 부분의 간격보다 넓어 보인다.
두 모서리의 중심점이 같으면 간격이 일정하게 유지된다.

## 계산식

```text
바깥쪽 반지름 = 안쪽 반지름 + padding
안쪽 반지름 = 바깥쪽 반지름 - padding
```

| **바깥쪽 반지름** | **padding** | **안쪽 반지름** | **모서리 간격** |
| :---: | :---: | :---: | :---: |
| `24px` | `8px` | `24px` | 일정하지 않음 |
| `24px` | `8px` | `16px` | 일정함 |

## 적용 예시

CSS 변수로 바깥쪽 반지름과 `padding`을 정하고 안쪽 반지름을 계산한다.

```css
.outer {
  --outer-radius: 24px;
  --outer-padding: 8px;

  border-radius: var(--outer-radius);
  padding: var(--outer-padding);
}

.inner {
  border-radius: calc(var(--outer-radius) - var(--outer-padding));
}
```

- `padding`이 바깥쪽 반지름 이상이면 안쪽 모서리는 직각이 된다.
- 바깥쪽 요소에 `border`가 있으면 안쪽 반지름에서 `border` 두께도 뺀다.
- 안쪽 반지름은 바깥쪽 반지름에 일정한 비율을 곱해 정할 수도 있다.
- 안쪽 요소를 바깥쪽 요소의 크기로 확대하여 두 모서리의 모양을 비교할 수 있다.
