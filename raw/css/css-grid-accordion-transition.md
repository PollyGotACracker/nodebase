---
title: CSS Grid 아코디언 전환
description: "grid-template-rows를 0fr와 1fr 사이에서 전환해 높이를 모르는 콘텐츠를 열고 닫는 아코디언의 구현 방법과 원리를 정리한 문서이다."
type: raw
tags:
  - accessibility
  - animation
  - css
  - react
status: draft
sources:
  - id: csswg-css-grid-2
    resource: https://drafts.csswg.org/css-grid-2/#algo-flex-tracks
    title: "CSS Grid Layout Module Level 2: Expand Flexible Tracks"
  - id: csswg-min-size-auto
    resource: https://drafts.csswg.org/css-grid-2/#min-size-auto
    title: "CSS Grid Layout Module Level 2: Automatic Minimum Size of Grid Items"
  - id: mdn-grid-template-rows
    resource: https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/grid-template-rows
    title: "MDN: grid-template-rows"
  - id: mdn-interpolate-size
    resource: https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/interpolate-size
    title: "MDN: interpolate-size"
  - id: mdn-aria-expanded
    resource: https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-expanded
    title: "MDN: aria-expanded"
  - id: mdn-inert
    resource: https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/inert
    title: "MDN: inert"
created: 2026-12-23
modified: 2026-12-23
verified: 2026-12-23
---

# CSS Grid 아코디언 전환

아코디언(Accordion)은 제목을 누르면 아래 콘텐츠가 펼쳐지고, 다시 누르면 접히는 UI이다.
이 문서는 콘텐츠가 부드럽게 펼쳐지고 접히는 애니메이션을 CSS Grid로 구현하는 방법을 설명한다.

## 구현 코드

콘텐츠는 `wrapper`와 `content` 두 요소로 감싼다.
`wrapper`는 높이를 조절하고, `content`는 줄어든 높이를 넘는 내용을 가린다.

```tsx
function Accordion({ title, children }: AccordionProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div>
      <button onClick={() => setIsOpen(!isOpen)}>{title}</button>
      <div className={isOpen ? "wrapper open" : "wrapper"}>
        <div className="content">{children}</div>
      </div>
    </div>
  );
}
```

```css
.wrapper {
  display: grid;
  grid-template-rows: 0fr; /* 접힘 */
  transition: grid-template-rows 0.2s ease-in-out;
}

.wrapper.open {
  grid-template-rows: 1fr; /* 펼침 */
}

.content {
  min-height: 0;
  overflow: hidden;
}
```

## 버튼 클릭 시 동작

`isOpen`은 콘텐츠가 열려 있는지를 저장하는 변수이다.
접힌 상태에서 버튼을 누르면 다음 순서로 펼쳐진다.

1. `isOpen`이 `false`에서 `true`로 바뀐다.
2. `wrapper` 요소에 `open` 클래스가 추가된다.
3. `.wrapper.open`의 스타일이 적용되어 행 높이가 `0fr`에서 `1fr`로 바뀐다.
4. `transition`에 지정한 0.2초 동안 높이가 조금씩 늘어난다.

다시 누르면 `open` 클래스가 제거되고, 같은 과정이 반대로 진행되어 접힌다.

## 코드별 역할

### 0fr와 1fr

`fr`는 grid에서 행이나 열의 크기를 비율로 지정하는 단위이다.
`wrapper`에는 높이를 지정하지 않았고 행도 하나뿐이므로, `1fr`는 콘텐츠의 원래 높이와 같다.
`0fr`는 그 높이의 0배, `0.5fr`는 0.5배이다.[^csswg-css-grid-2]
`height: auto`와 달리 숫자 값이므로 `transition`으로 중간 높이를 거쳐 바뀐다.
콘텐츠의 원래 높이가 `200px`이면 펼쳐지는 동안 높이가 다음과 같이 바뀐다.

| **시점**  | **행 높이** | **실제 높이** |
| :-------: | :---------: | :-----------: |
|   접힘    |    `0fr`    |     `0px`     |
| 펼치는 중 |   `0.5fr`   |    `100px`    |
|   펼침    |    `1fr`    |    `200px`    |

### min-height와 overflow

grid 안의 요소는 기본적으로 자기 내용보다 작아지지 않는다.
따라서 `0fr`만 지정하면 콘텐츠가 접히지 않고 원래 높이로 남는다.
`content`에 지정한 두 속성이 이 문제를 해결한다.

- `min-height: 0`: 요소가 내용보다 작아지도록 허용한다.
- `overflow: hidden`: 줄어든 높이를 넘는 내용을 가린다. 이 속성만으로도 최소 높이는 0이 된다.[^csswg-min-size-auto]

## 크기가 정해진 패널

화면 아래에서 열리는 패널처럼 펼친 높이가 정해져 있으면 `fr` 대신 `px`를 사용한다.
다음은 본문 아래의 패널을 `0px`와 `200px` 사이에서 여닫는 예시이다.

```html
<div class="layout open">
  <main>본문</main>
  <div class="panel">패널</div>
</div>
```

```css
.layout {
  display: grid;
  grid-template-rows: 1fr 0px; /* 본문, 닫힌 패널 */
  height: 100dvh;
  transition: grid-template-rows 0.3s ease-in-out;
}

.layout.open {
  grid-template-rows: 1fr 200px; /* 본문, 열린 패널 */
}

.panel {
  overflow: hidden;
  padding: 0;
  transition: padding 0s 0.3s;
}

.layout.open > .panel {
  padding: 10px;
  transition: none;
}
```

패널에 `padding`이 있으면 행 높이가 `0px`이어도 `padding`만큼 화면에 남으므로, 닫을 때 `padding`도 `0`으로 바꾼다.
이때 `padding`이 바로 사라지면 닫히는 도중 패널 내용의 위치가 갑자기 변한다.
`transition: padding 0s 0.3s`는 패널이 다 닫히는 0.3초 뒤에 `padding`을 제거해 이 현상을 막는다.

## 다른 방법과의 비교

| **방법**                   | **콘텐츠 높이**     | **특징**                                                       |
| -------------------------- | ------------------- | -------------------------------------------------------------- |
| `grid-template-rows` 전환  | 몰라도 됨           | 콘텐츠를 감싸는 요소가 하나 더 필요하다.                       |
| `max-height` 전환          | 충분히 큰 값을 추정 | 추정값과 실제 높이의 차이만큼 전환 속도와 시점이 어긋난다.     |
| JavaScript로 `height` 계산 | 실행 중 측정        | 콘텐츠 크기가 바뀌면 다시 측정해야 한다.                       |
| `interpolate-size`         | 몰라도 됨           | `height: auto`로 직접 전환하지만 지원하는 브라우저가 제한된다. |

`interpolate-size: allow-keywords`는 길이와 `auto` 같은 콘텐츠 기준 크기 사이의 전환을 허용하는 실험적 속성이다.[^mdn-interpolate-size]
2026년 12월 기준 Chrome 129 이상에서 지원하며, Firefox와 Safari 정식 버전은 지원하지 않는다.
`grid-template-rows`의 전환은 Chrome 107, Firefox 66, Safari 16부터 지원한다.[^mdn-grid-template-rows]

## 주의 사항

- `content`에 세로 `padding`이나 `border`를 지정하면 접힌 상태에서도 그 크기만큼 화면에 남는다. 여백은 `content` 안에 요소를 하나 더 두고 그 요소에 지정한다.
- 바꾸기 전과 후의 행 개수가 같아야 한다. 개수가 다르면 애니메이션 없이 바뀐다.
- 높이가 바뀌는 동안 브라우저가 화면 배치를 계속 다시 계산하므로, 콘텐츠가 많으면 움직임이 끊기는지 확인한다.

## 접근성

접힌 콘텐츠는 눈에 보이지 않을 뿐 페이지에 남아 있다.
그래서 Tab 키를 누르면 보이지 않는 링크나 버튼으로 이동하고, 화면 낭독기도 그 내용을 읽는다.
다음 두 속성을 추가하면 이 문제를 해결할 수 있다.

```tsx
<button aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)}>
  {title}
</button>
<div className={isOpen ? "wrapper open" : "wrapper"} inert={!isOpen}>
  <div className="content">{children}</div>
</div>
```

- `inert`: 접힌 콘텐츠를 Tab 키 이동과 화면 낭독기의 대상에서 제외한다.[^mdn-inert]
- `aria-expanded`: 콘텐츠가 펼쳐져 있는지를 화면 낭독기에 알린다.[^mdn-aria-expanded]

[^csswg-css-grid-2]: [CSS Grid Layout Module Level 2: Expand Flexible Tracks](https://drafts.csswg.org/css-grid-2/#algo-flex-tracks)

[^csswg-min-size-auto]: [CSS Grid Layout Module Level 2: Automatic Minimum Size of Grid Items](https://drafts.csswg.org/css-grid-2/#min-size-auto)

[^mdn-grid-template-rows]: [MDN: grid-template-rows](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/grid-template-rows)

[^mdn-interpolate-size]: [MDN: interpolate-size](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/interpolate-size)

[^mdn-aria-expanded]: [MDN: aria-expanded](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-expanded)

[^mdn-inert]: [MDN: inert](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/inert)
