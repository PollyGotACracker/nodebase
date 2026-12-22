---
title: JavaScript 클래스와 클로저 비교
description: "JavaScript에서 상태를 관리하는 클래스와 클로저의 구현 방식, 공통점과 차이점, 선택 기준을 비교한 문서이다."
type: raw
tags:
  - javascript
  - class
  - closure
status: draft
sources:
  - id: mdn-closures
    resource: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Closures
    title: MDN Closures
  - id: mdn-classes
    resource: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Classes
    title: MDN Classes
created: 2026-12-22
modified: 2026-12-23
verified: 2026-12-23
---

# JavaScript 클래스와 클로저 비교

클래스(Class)는 데이터와 그 데이터를 다루는 코드를 캡슐화하여 객체를 생성하는 템플릿이다.[^mdn-classes] 클로저(Closure)는 함수와 그 함수가 선언될 당시의 Lexical Environment의 조합이다.[^mdn-closures] 두 방식 모두 상태와 그 상태를 변경하는 동작을 함께 관리한다.

각 개념의 동작 원리는 [JavaScript 핵심 개념](javascript-core.md)에서 설명한다.

## 구현 비교

다음은 같은 카운터를 두 방식으로 구현한 예시이다.

### 클래스

```js
class Counter {
  #count;

  constructor(initialCount) {
    this.#count = initialCount;
  }

  increase() {
    this.#count += 1;
    return this.#count;
  }
}

const counter = new Counter(0);
console.log(counter.increase()); // 1
console.log(counter.increase()); // 2
```

### 클로저

```js
const createCounter = (initialCount) => {
  let count = initialCount;

  return {
    increase: () => {
      count += 1;
      return count;
    },
  };
};

const counter = createCounter(0);
console.log(counter.increase()); // 1
console.log(counter.increase()); // 2
```

## 공통점

두 방식 모두 독립된 상태를 여러 개 생성하고, 외부의 직접 접근을 막을 수 있다.

| **구분**  | **클래스**                                   | **클로저**                                                            |
| :-------- | :------------------------------------------- | :-------------------------------------------------------------------- |
| 상태 선언 | 클래스 필드 또는 `constructor`의 `this` 속성 | 외부 함수의 매개변수 또는 지역 변수                                   |
| 상태 생성 | `new` 연산자로 instance를 생성한다.          | 외부 함수를 호출하여 내부 함수 또는 내부 함수를 담은 객체를 반환한다. |
| 정보 은닉 | `#`으로 선언한 private 필드(ES2022)          | 외부 함수의 스코프                                                    |

private 필드는 클래스 본문에서만 읽고 쓸 수 있다.[^mdn-classes] 클로저의 변수는 외부 함수 안에서 선언한 함수로만 접근한다.[^mdn-closures]

## 차이점

| **구분**    | **클래스**                           | **클로저**                                  |
| :---------- | :----------------------------------- | :------------------------------------------ |
| 상태 참조   | `this`로 참조한다.                   | Lexical Environment의 변수를 직접 참조한다. |
| 상태 변경   | `this`의 속성이나 필드에 재할당한다. | 외부 함수의 변수나 매개변수에 재할당한다.   |
| 메서드 생성 | `prototype`의 메서드를 공유한다.     | 외부 함수를 호출할 때마다 생성한다.         |
| 확장 방법   | 상속(`extends`), 프로토타입 체인     | 함수 합성(`compose`, `pipe` 등)             |

### this 바인딩

클래스의 메서드를 변수에 할당하여 호출하면 `this`가 `undefined`가 되어 `TypeError`가 발생한다. 위의 클로저 예시는 `this`를 사용하지 않으므로 그대로 동작한다.

```js
const { increase } = new Counter(0);
increase(); // TypeError

const { increase: increaseByClosure } = createCounter(0);
increaseByClosure(); // 1
```

### 메모리 사용

클래스의 메서드는 `prototype`에 정의되어 모든 instance가 공유한다.[^mdn-classes] 클로저는 외부 함수를 호출할 때마다 내부 함수를 새로 생성하므로, 객체를 많이 생성하면 메모리 사용량이 늘어난다.[^mdn-closures]

## 선택 기준

| **방식** | **적합한 상황**                                                                             |
| :------- | :------------------------------------------------------------------------------------------ |
| 클래스   | 도메인 모델링, UI 컴포넌트처럼 메서드가 여러 개인 객체를 많이 생성하거나 상속이 필요한 경우 |
| 클로저   | 이벤트 핸들러, 데이터 변환, 부분 적용, 커링처럼 함수 하나에 상태를 연결하는 경우            |

클래스는 객체 지향 프로그래밍(OOP), 클로저는 상태의 불변성을 지향하는 함수형 프로그래밍(FP)에서 주로 사용한다. 클로저로도 객체 지향 프로그래밍의 정보 은닉과 캡슐화를 구현할 수 있으므로, 프로그래밍 패러다임보다 필요한 메서드의 수와 상속 여부를 기준으로 선택한다.

[^mdn-closures]: [MDN Closures](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Closures)

[^mdn-classes]: [MDN Classes](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Classes)
