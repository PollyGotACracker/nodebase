---
title: JavaScript 실행 시간 측정
description: "JavaScript에서 performance.now로 코드 실행 시간을 측정하는 방법을 정리한 문서이다."
type: raw
tags:
  - javascript
  - performance
status: draft
created: 2024-09-20
modified: 2026-12-22
---

# JavaScript 실행 시간 측정

측정할 코드의 앞뒤에서 `performance.now()`를 호출하고 차이를 구한다.

```js
const startTime = performance.now();

// 측정할 코드

const endTime = performance.now();
console.log(`Execution time: ${endTime - startTime} milliseconds`);
```
