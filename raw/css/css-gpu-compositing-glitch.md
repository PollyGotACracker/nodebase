---
title: CSS GPU 합성 이슈
description: "CSS GPU 레이어 합성에서 화면이 깨지는 문제를 will-change로 해결한 방법을 정리한 문서이다."
type: raw
tags:
  - css
  - troubleshooting
status: draft
created: 2025-06-11
modified: 2026-12-22
---

# CSS GPU 합성 깨짐

## 증상

antd `message` 컴포넌트에서 간헐적인 깜빡임, 화면 찢어짐(tearing), 픽셀 왜곡이 발생하였다.

## 해결

문제가 나타나는 요소에 `will-change`를 추가해 별도 레이어로 처리하게 한다.

```css
.target-ele {
  will-change: transform, opacity;
}
```

`will-change`는 메모리를 추가로 사용하므로 문제가 있는 요소에만 적용한다.
