---
title: JavaScript export 값 참조
description: "JavaScript export 방식에 따라 import한 쪽에서 값의 변경을 참조할 수 있는지 정리한 문서이다."
type: raw
tags:
  - javascript
  - module
status: draft
created: 2025-09-30
modified: 2026-12-29
---

ES module의 이름 있는 export는 변수 연결(live binding)을 전달한다.

|       **export 대상**        | **변경 참조** | **설명**                                                       |
| :--------------------------: | :-----------: | :------------------------------------------------------------- |
|   `export default <변수>`    |       X       | 평가 시점의 값을 내보낸다. 값이 객체이면 속성 변경은 참조된다. |
|       `export { ... }`       |       O       | 변수 연결을 내보낸다.                                          |
|      `const A = false`       |       X       | `const`는 값을 다시 할당할 수 없다.                            |
| `const A = { value: false }` |       O       | 객체의 속성은 변경할 수 있다.                                  |
|       `let A = false`        |       O       | 다시 할당한 값이 반영된다.                                     |

- `const`와 `let` 행은 이름 있는 export를 기준으로 한다.
- `export { A as default }`는 `default`로 내보내도 변수 연결이 유지된다.
