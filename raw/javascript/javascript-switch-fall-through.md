---
title: JavaScript switch fall-through
description: "JavaScript switch 문에서 fall-through의 동작과 의도적인 사용 방법을 정리한 문서이다."
type: raw
tags:
  - javascript
status: draft
created: 2025-01-15
modified: 2026-12-22
---

# JavaScript switch fall-through

fall-through는 `case`에 `break`가 없어 다음 `case`의 코드가 이어서 실행되는 동작이다.

## 여러 case 통합

다음은 `case 'a'`와 `case 'b'`의 본문이 중복되는 코드이다. `break`를 쓰는 구조에도 같은 방법을 적용한다.

```js
switch (target) {
  case "a":
    return "nice to see you!";
  case "b":
    return "nice to see you!";
  case "c":
    return "nice to meet you!";
  default:
    return "hello!";
}
```

같은 코드를 실행하는 `case`는 연속해서 작성한다.

```js
switch (target) {
  case "a":
  case "b":
    return "nice to see you!";
  case "c":
    return "nice to meet you!";
  default:
    return "hello!";
}
```

## 다음 case 실행

특정 동작 뒤에 다음 `case`까지 실행할 때는 의도를 주석으로 남긴다.

```js
switch (value) {
  case "a":
    console.log("Case A");
  // fall-through
  case "b":
    console.log("Case B");
    break;
  default:
    console.log("Default case");
}
```

`value`가 `'a'`이면 `Case A`와 `Case B`가 차례로 출력된다.

## 주의

의도하지 않은 fall-through는 ESLint의 `no-fallthrough` 규칙으로 확인한다.
