---
title: JavaScript canvas 원 그리기
description: "Canvas API의 arc()로 원과 호를 그릴 때 사용하는 파라미터와 각도의 방향을 정리한 문서이다."
type: raw
tags:
  - javascript
  - canvas
status: draft
created: 2025-09-03
modified: 2026-12-22
---

# JavaScript canvas 원 그리기

`arc()`는 중심점, 반지름, 시작 각도와 끝 각도로 원이나 호의 경로를 추가한다.

## 파라미터

```js
ctx.arc(centerX, centerY, r, 0, Math.PI * 2);
```

| **파라미터** | **예시** | **설명** |
| :---: | :---: | :--- |
| `x`, `y` | `centerX`, `centerY` | 원의 중심점 좌표 |
| `radius` | `r` | 반지름 |
| `startAngle` | `0` | 시작 각도(라디안) |
| `endAngle` | `Math.PI * 2` | 끝 각도(라디안) |
| `counterclockwise` | 생략 | `true`이면 반시계 방향으로 그리며 기본값은 `false`이다. |

## 각도

각도는 오른쪽 방향을 `0`으로 하고 시계 방향으로 증가한다.

```text
             270° (3π/2)
                  |
                  |
180° (π) ---------+--------- 0° (0)
                  |
                  |
              90° (π/2)
```

| **라디안** | **각도** | **방향** |
| :---: | :---: | :---: |
| `0` | 0° | 오른쪽 |
| `Math.PI / 2` | 90° | 아래쪽 |
| `Math.PI` | 180° | 왼쪽 |
| `Math.PI * 1.5` | 270° | 위쪽 |
| `Math.PI * 2` | 360° | 한 바퀴 |

도 단위의 각도는 다음 식으로 라디안으로 변환한다.

```js
const radians = (Math.PI / 180) * degrees;
```

## 원 그리기 예시

`arc()`는 경로만 추가하므로 `stroke()`나 `fill()`을 호출해야 화면에 표시된다.

```js
const canvas = document.querySelector("canvas");
const ctx = canvas.getContext("2d");
const centerX = canvas.width / 2;
const centerY = canvas.height / 2;
const r = 50;

ctx.beginPath();
ctx.arc(centerX, centerY, r, 0, Math.PI * 2);
ctx.stroke();
```

## 참고 자료

- [MDN arc()](https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/arc)
- [MDN Canvas 도형 그리기](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API/Tutorial/Drawing_shapes)
