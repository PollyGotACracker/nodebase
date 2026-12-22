---
title: JavaScript Vibration API
description: "navigator.vibrate로 모바일 기기의 진동을 시작하고 중지하는 방법과 브라우저 지원 범위를 정리한 문서이다."
type: raw
tags:
  - javascript
  - web-api
  - mobile
status: draft
sources:
  - id: doolyit-vibration
    resource: https://doolyit.tistory.com/130
    title: 동해둘리의 IT Study
  - id: mdn-vibrate
    resource: https://developer.mozilla.org/en-US/docs/Web/API/Navigator/vibrate
    title: MDN Navigator vibrate() method
  - id: mdn-vibration-api
    resource: https://developer.mozilla.org/en-US/docs/Web/API/Vibration_API
    title: MDN Vibration API
created: 2021-07-17
modified: 2026-12-23
---

# JavaScript Vibration API

`navigator.vibrate()`는 진동 장치가 있는 기기에서 진동을 실행하는 메서드이다.[^mdn-vibrate]
배열로 진동 패턴을 지정하는 방법은 블로그 예제를 참고하였다.[^doolyit-vibration]

## 진동 패턴

| **인자**          | **동작**                                              |
| :---------------- | :---------------------------------------------------- |
| `200`             | 200ms 동안 진동한다.                                  |
| `[200, 100, 200]` | 200ms 진동, 100ms 정지, 200ms 진동을 차례로 실행한다. |
| `0`, `[]`         | 진행 중인 진동을 중지한다.                            |

진행 중인 진동이 있을 때 다시 호출하면 기존 패턴을 중지하고 새 패턴을 시작한다.[^mdn-vibrate]

## 사용 예시

```html
<button type="button" id="start">진동 시작</button>
<button type="button" id="stop">진동 중지</button>
<p id="message" role="status"></p>

<script>
  const VIBRATION_PATTERN = [200, 100, 200];
  const message = document.querySelector("#message");

  const vibrate = (pattern) => {
    if (!("vibrate" in navigator)) {
      message.textContent = "진동을 지원하지 않는 브라우저입니다.";
      return;
    }
    navigator.vibrate(pattern);
  };

  document
    .querySelector("#start")
    .addEventListener("click", () => vibrate(VIBRATION_PATTERN));
  document.querySelector("#stop").addEventListener("click", () => vibrate(0));
</script>
```

## 실행 조건

- 사용자가 페이지나 UI 요소와 상호작용한 뒤에 호출해야 한다.[^mdn-vibrate]
- 무음 모드나 방해 금지 모드에서는 진동하지 않을 수 있다.[^mdn-vibrate]
- 반환값 `true`는 인자가 유효하다는 뜻이며, 실제 진동 여부와 다를 수 있다.

## 브라우저 지원

| **브라우저**                   | **지원**                                                |
| :----------------------------- | :------------------------------------------------------ |
| Chrome, Edge, Samsung Internet | 지원                                                    |
| Firefox                        | 데스크톱은 129에서 제거, Android는 79부터 진동 비활성화 |
| Safari(iOS 포함)               | 미지원                                                  |

2026년 12월 MDN 호환성 데이터를 기준으로 한다.[^mdn-vibration-api] Android용 Firefox는 진동하지 않아도 `true`를 반환하므로, 진동 외의 시각적 피드백을 함께 제공한다.

[^doolyit-vibration]: [동해둘리의 IT Study](https://doolyit.tistory.com/130)

[^mdn-vibrate]: [MDN Navigator vibrate() method](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/vibrate)

[^mdn-vibration-api]: [MDN Vibration API](https://developer.mozilla.org/en-US/docs/Web/API/Vibration_API)
