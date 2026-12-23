---
title: 한글 타자기 효과의 자모 단계 표시
description: "한글 음절을 초성, 중성, 종성의 입력 단계로 분해해 실제 타자처럼 표시하는 타자기 효과의 구조와 설계 근거를 정리한 문서이다."
type: raw
tags:
  - design
  - javascript
  - hangul
  - unicode
status: draft
repo: https://github.com/PollyGotACracker/typewriter-hangul
sources:
  - id: typewriter-hangul-demo
    resource: https://pollygotacracker.github.io/typewriter-hangul/
    title: Hangul Typewriter 데모
  - id: unicode-hangul-syllable
    resource: https://www.unicode.org/versions/Unicode16.0.0/core-spec/chapter-3/
    title: "Unicode 16.0: Conformance"
  - id: developer-mozilla-org-intl-segmenter
    resource: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/Segmenter
    title: "MDN: Intl.Segmenter"
  - id: developer-mozilla-org-charcodeat
    resource: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/charCodeAt
    title: "MDN: String.prototype.charCodeAt()"
  - id: developer-mozilla-org-normalize
    resource: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/normalize
    title: "MDN: String.prototype.normalize()"
  - id: developer-mozilla-org-requestanimationframe
    resource: https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame
    title: "MDN: Window.requestAnimationFrame()"
  - id: html-spec-textarea
    resource: https://html.spec.whatwg.org/multipage/form-elements.html
    title: "HTML Standard: The textarea element"
created: 2026-12-22
modified: 2026-12-23
verified: 2026-12-23
---

## 구현 목적

타자기 효과는 문장을 한 글자씩 순서대로 표시하는 UI 효과이다.
영문은 글자 하나가 키 입력 한 번에 대응하므로 문자열을 앞에서부터 잘라 표시해도 타자를 치는 모습과 같다.
한글은 음절 하나를 여러 번의 키 입력으로 조합하므로, 같은 방식을 적용하면 `안`이 완성된 상태로 한 번에 나타난다.

이 효과는 `ㅇ` → `아` → `안`처럼 음절이 조합되는 단계를 표시해 한글을 실제로 입력하는 모습을 재현한다.
완성된 동작은 [Hangul Typewriter](https://pollygotacracker.github.io/typewriter-hangul/) 데모에서 확인할 수 있다.

## 요구사항

- 한글 음절을 초성, 중성, 종성 순서로 조합하며 표시한다.
- 한글, 영문, 공백, 줄바꿈, 이모지를 섞어 입력할 수 있다.
- 글자 사이의 간격이 일정하지 않고, 문장이 끝나는 위치에서 더 오래 멈춘다.
- 표시 도중에 문장을 바꿔 다시 실행할 수 있다.

## 환경

- HTML, CSS, JavaScript(ES Modules)
- 외부 라이브러리 없음
- GitHub Pages

## 데이터 흐름

1. 페이지가 열리면 `localStorage`에 저장된 문장을 읽고, 저장된 문장이 없으면 기본 문장을 사용한다.
2. `genCharSteps()`가 문장을 글자별 표시 단계의 2차원 배열로 변환한다.
3. `startTyping()`이 배열을 순회하며 단계마다 화면을 갱신하고 지연 시간만큼 대기한다.
4. 마지막 단계까지 표시하면 커서가 깜박이기 시작한다.
5. `실행` 버튼을 누르면 이전 실행을 중단하고 화면을 지운 뒤, 입력란의 문장을 저장하고 2번부터 다시 진행한다.

```text
"안녕 A" → [["ㅇ", "아", "안"], ["ㄴ", "녀", "녕"], [공백], ["A"]]
```

## 설계 흐름

### 글자 단위의 문자열 분리

`genCharSteps()`는 문장을 정규화하고 글자 단위로 나눈 다음, 글자마다 표시 단계를 생성한다.

같은 `한`도 음절 하나로 저장된 형태(NFC)와 자모 세 개로 분리된 형태(NFD)가 있으며, 분리된 형태에는 음절 분해 계산을 적용할 수 없다.
따라서 먼저 `normalize("NFC")`로 문장을 정규화한다.[^developer-mozilla-org-normalize]

정규화한 문장은 `Intl.Segmenter`를 사용해 사용자가 한 글자로 인식하는 단위(grapheme)로 나눈다.[^developer-mozilla-org-intl-segmenter]
JavaScript 문자열은 UTF-16 코드 단위로 저장되므로, 인덱스로 순회하면 코드 단위 2개로 이루어진 🦜가 둘로 나뉘어 깨진다.
`for...of`는 코드 포인트 단위로 순회해 🦜를 유지하지만, 여러 이모지를 결합한 👨‍👩‍👧는 구성 요소로 분리한다.
`Intl.Segmenter`는 두 이모지를 모두 한 글자로 반환한다.

```js
export default function genCharSteps(string) {
  const result = [];
  const segmenter = new Intl.Segmenter("en", { granularity: "grapheme" });
  const normalized = string.normalize("NFC");

  for (const { segment } of segmenter.segment(normalized)) {
    result.push(genSteps(segment));
  }

  return result;
}
```

`genSteps()`는 글자의 길이가 1이고 코드가 한글 음절 범위(`0xAC00` ~ `0xD7A3`)에 있을 때만 조합 단계로 분해한다.
나머지 글자는 그대로 한 단계가 되며, 공백은 [줄 끝 공백의 표시](#줄-끝-공백의-표시)에서 설명하는 문자열로 바꾼다.

```js
const UNICODE_HANGUL_FIRST = 0xac00;
const UNICODE_HANGUL_LAST = 0xd7a3;

function genSteps(segment) {
  const sCode = segment.charCodeAt(0);

  if (
    segment.length === 1 &&
    sCode >= UNICODE_HANGUL_FIRST &&
    sCode <= UNICODE_HANGUL_LAST
  ) {
    // 음절 분해와 조합 단계 생성
  } else {
    if (segment === " ") {
      return ["\u200B\u00A0"];
    }
    return [segment];
  }
}
```

`charCodeAt(0)`은 첫 코드 단위만 반환하므로[^developer-mozilla-org-charcodeat], 이 값은 한글 음절의 판별과 분해에만 사용한다.
이 값으로 글자를 다시 생성하면 국기(🇰🇷)와 키캡(1️⃣) 이모지, `𠮷` 같은 한자가 깨진다.

### 유니코드 계산 기반 음절 분해

한글 음절은 유니코드의 배열 순서를 이용한 나눗셈으로 분해한다.
유니코드는 현대 한글 음절 11,172개를 `U+AC00`(가)부터 `U+D7A3`(힣)까지 초성 19개, 중성 21개, 종성 28개(종성 없음 포함)의 순서로 배치한다.[^unicode-hangul-syllable]
종성이 가장 먼저 바뀌므로 중성이 같은 음절은 28개씩, 초성이 같은 음절은 21 × 28 = 588개씩 이어진다.

```js
const JUNG_STRIDE = 28;
const CHO_STRIDE = 21 * 28;

const offset = sCode - UNICODE_HANGUL_FIRST;
const cho = Math.floor(offset / CHO_STRIDE);
const jung = Math.floor((offset % CHO_STRIDE) / JUNG_STRIDE);
const jong = offset % JUNG_STRIDE;
```

`안`의 코드는 `0xC548`이고, 첫 음절과의 차이인 `offset`은 6472이다.

| **값** | **계산**                   | **결과** | **자모** |
| :----: | :------------------------- | :------: | :------: |
| `cho`  | 6472 ÷ 588의 몫            |    11    |    ㅇ    |
| `jung` | (6472 ÷ 588의 나머지) ÷ 28 |    0     |    ㅏ    |
| `jong` | 6472 ÷ 28의 나머지         |    4     |    ㄴ    |

음절마다 표시 단계를 기록한 표를 사용하면 11,172개의 항목이 필요하지만, 이 계산은 자모의 개수만으로 모든 음절을 처리한다.
음절 11,172개를 전부 변환하면 마지막 단계가 모두 원래 음절과 일치한다.

### 조합 중인 음절의 단계 생성

표시 단계는 초성, 초성과 중성, 완성된 음절의 세 가지이며, 종성이 없는 음절은 두 단계로 끝난다.
두 번째 단계는 같은 계산을 반대로 적용해 종성이 없는 음절의 코드를 구한다.

```js
const textFirst = CHO_TABLE[cho];
const codeSecond = UNICODE_HANGUL_FIRST + cho * CHO_STRIDE + jung * JUNG_STRIDE;
const codeThird = codeSecond + jong;

const steps = [textFirst, String.fromCharCode(codeSecond)];
if (codeSecond !== codeThird) {
  steps.push(String.fromCharCode(codeThird));
}
```

초성은 `ㄱ`부터 `ㅎ`까지 19개를 기록한 배열 `CHO_TABLE`에서 가져온다.
유니코드에는 다른 자모와 결합하는 조합용 초성(`U+1100` ~ `U+1112`)이 연속으로 배치되어 있어 초성도 계산으로 얻을 수 있다.
그러나 조합용 초성을 단독으로 표시하면 반각으로 보일 수 있고, 다음 단계에서 글자 폭이 바뀌면 커서의 위치도 함께 움직인다.
이 문제로 조합용 초성은 제외하고, 키보드로 자음만 입력했을 때와 같은 문자를 배열로 정의했다.

겹모음과 겹받침은 한 단계로 표시한다.
두벌식 자판에서 `가` → `갑` → `값`으로 입력하는 겹받침은 `가` → `값`으로 표시된다.

### 완성 문자열과 조합 문자의 분리

화면은 완성된 문자열을 표시하는 `fixed`와 조합 중인 글자를 표시하는 `current`, 두 개의 `span`으로 구성한다.
조합 중에는 `current`의 글자만 교체하고, 마지막 단계에서 완성된 글자를 `fixed`에 추가한 뒤 `current`를 비운다.
이 구조에서는 조합 단계가 바뀔 때 앞서 완성된 문자열을 잘라내고 다시 연결하는 처리가 필요하지 않다.

```js
if (j === steps.length - 1) {
  fixed.add(char);
  current.clear();
} else {
  current.change(char);
}
```

커서는 두 `span` 뒤에 배치되어 별도의 좌표 계산 없이 마지막 글자를 따라간다.
타이핑 중에는 커서를 계속 표시하고, 타이핑이 끝나면 `blink` 클래스를 추가해 깜박이게 한다.

### 줄 끝 공백의 표시

공백은 폭이 없는 공백 `\u200B`와 줄바꿈하지 않는 공백 `\u00A0`를 연결한 문자열로 바꾼다.
일반 공백은 줄 끝에 도달하면 폭을 차지하지 않으므로, 공백을 입력해도 커서가 움직이지 않는다.
`\u00A0`만 사용하면 공백의 폭은 유지되지만, 앞 글자와 분리되지 않아 앞 글자가 공백과 함께 다음 줄로 내려간다.
`\u200B`는 줄을 나눌 수 있는 위치를 제공하므로, 둘을 연결하면 앞 글자는 제자리에 있고 공백만 다음 줄로 이동한다.

다음은 네 글자가 들어가는 폭에 `가나다라`와 공백을 입력했을 때의 결과이며, Chrome 159에서 측정했다.

| **공백 문자**  | **앞 글자 `라`** | **다음 줄의 커서 위치** | **공백을 3개로 늘린 결과** |
| :------------- | :--------------- | :---------------------- | :------------------------- |
| 일반 공백      | 첫 줄 유지       | 줄의 시작               | 커서가 움직이지 않는다     |
| `\u00A0`       | 다음 줄로 이동   | `라`와 공백 1개 뒤      | 공백만큼 이동한다          |
| `\u200B\u00A0` | 첫 줄 유지       | 공백 1개 뒤             | 공백만큼 이동한다          |

### 문장 부호 기준의 지연 시간

지연 시간은 범위 안의 난수로 정해 입력 간격을 불규칙하게 만든다.
일반 단계는 50 ~ 150ms, 줄바꿈과 문장을 끝내는 부호(`.`, `?`, `!`) 뒤는 200 ~ 600ms를 대기한다.
`...`이나 `?!`처럼 부호가 이어지면 마지막 부호에서만 오래 대기해, 연속된 부호를 한 번에 입력하는 모습에 맞춘다.
연속 여부는 현재 단계의 문자 `char`와 다음 글자의 첫 표시 단계 `nextChar`를 비교해 판별한다.

```js
const [nextChar] = stepsArray[i + 1] ?? "";
const breakChars = ["\n", "\r", "\r\n"];
const puncChars = [".", "?", "!"];

const isDelay =
  breakChars.includes(char) ||
  (puncChars.includes(char) && !puncChars.includes(nextChar));

const ms = isDelay ? Math.random() * 400 + 200 : Math.random() * 100 + 50;

await new Promise((resolve) => {
  requestAnimationFrame(() => {
    timeoutId = setTimeout(resolve, ms);
  });
});
```

각 단계는 `Promise`로 대기하므로 글자와 단계를 순회하는 이중 반복문에서 순서대로 실행된다.
타이머는 `requestAnimationFrame()`의 콜백에서 시작한다.
대부분의 브라우저는 백그라운드 탭에서 이 콜백의 호출을 중단하므로[^developer-mozilla-org-requestanimationframe], 탭이 숨겨진 동안 타이핑도 멈추고 탭으로 돌아오면 이어서 진행된다.

### 실행 번호 기반의 이전 실행 종료

표시 도중에 다시 실행하면 이전 반복문을 끝내고 새 문장을 처음부터 표시해야 한다.
`clearTimeout()`은 이미 시작한 타이머만 취소하므로, `requestAnimationFrame()`의 콜백을 기다리는 한 프레임 안에 다시 실행하면 이전 반복문이 남는다.

실행 여부를 플래그 변수로 관리하면 새 실행이 플래그를 해제할 때 남아 있던 이전 반복문도 계속 진행된다.
이때 두 문장이 섞여 표시되고, 이전 반복문이 먼저 끝나면 완료 처리가 새 실행까지 중단해 새 문장의 뒷부분이 잘린다.

이 문제는 실행마다 고유한 번호를 부여해 수정했다.
각 반복문은 시작할 때 받은 번호를 현재 번호와 비교하고, 번호가 다르면 종료한다.

```js
let currentRunId = 0;

async function startTyping(text) {
  const runId = ++currentRunId;

  for (const steps of genCharSteps(text)) {
    for (const char of steps) {
      if (runId !== currentRunId) return;
      // 단계 표시와 지연 시간 대기
    }
  }
  if (runId !== currentRunId) return;
  stopTyping();
}

function stopTyping() {
  currentRunId++;
  clearTimeout(timeoutId);
}
```

반복문이 끝난 뒤에도 번호를 비교하므로, 마지막 글자의 콜백을 기다리는 동안 다시 실행해도 이전 실행의 완료 처리가 새 실행을 중단하지 않는다.
Chrome 159에서 한 프레임 안에 다시 실행하는 조건을 7회 재현했을 때 모두 새 문장만 끝까지 표시되었다.

### 입력란의 기본 문장 복원

초기화하면 `textarea`의 `value`에 기본 문장을 지정한다.
`value`는 입력란에 표시되는 현재 값이므로 수정 여부와 관계없이 기본 문장이 표시된다.
`textContent`는 `textarea`의 초기값이며, 사용자가 내용을 수정한 뒤에는 변경해도 입력란에 반영되지 않음에 주의한다.[^html-spec-textarea]

### 한계

- `ᄒᆞᆫ`처럼 현대 한글에 없는 자모를 사용하는 옛한글은 조합 단계 없이 한 번에 표시된다.
  완성형 음절이 유니코드에 없어 정규화한 뒤에도 자모가 분리된 상태로 남기 때문이다.

[^unicode-hangul-syllable]: [Unicode 16.0: Conformance](https://www.unicode.org/versions/Unicode16.0.0/core-spec/chapter-3/)

[^developer-mozilla-org-intl-segmenter]: [MDN: Intl.Segmenter](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/Segmenter)

[^developer-mozilla-org-charcodeat]: [MDN: String.prototype.charCodeAt()](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/charCodeAt)

[^developer-mozilla-org-normalize]: [MDN: String.prototype.normalize()](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/normalize)

[^developer-mozilla-org-requestanimationframe]: [MDN: Window.requestAnimationFrame()](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame)

[^html-spec-textarea]: [HTML Standard: The textarea element](https://html.spec.whatwg.org/multipage/form-elements.html)
