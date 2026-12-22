---
title: CSS 강제 줄바꿈
description: "CSS에서 공백 위치의 줄바꿈을 유도하는 방법을 정리한 문서이다."
type: raw
tags:
  - css
status: draft
created: 2025-09-26
modified: 2026-12-22
---

# CSS 강제 줄바꿈

`word-spacing`으로 공백을 넓혀 다음 단어가 다음 줄로 넘어가게 한다.

```css
.target-ele {
  white-space: pre-line;
  word-spacing: 100px; /* 줄바꿈이 일어나는 값으로 조정 */
}
```

컨테이너 너비에 따라 줄바꿈 위치가 달라지므로 대상 화면 크기에서 확인한다.
