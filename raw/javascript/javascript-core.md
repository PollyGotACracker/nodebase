---
title: JavaScript 핵심 개념
description: "JavaScript의 데이터 타입, 실행 컨텍스트, this, 콜백 함수, 클로저, 프로토타입, 클래스의 동작 원리를 정리한 문서이다."
type: raw
tags:
  - javascript
  - execution-context
  - closure
  - prototype
  - class
status: draft
sources:
  - id: ecma262-execution-contexts
    resource: https://tc39.es/ecma262/#sec-execution-contexts
    title: ECMAScript Execution Contexts
created: 2022-09-25
modified: 2026-12-29
---

Core JavaScript와 jsFlow 강의에서 학습한 내용을 정리하였다. 예제의 전역 `this`는 브라우저의 non-strict 모드를 기준으로 한다.

## 데이터 타입

|        **구분**        | **할당 방식**                 | **종류**                                                                  |
| :--------------------: | :---------------------------- | :------------------------------------------------------------------------ |
| 기본형(Primitive Type) | 값을 그대로 할당              | Number, BigInt(ES2020), String, Boolean, null, undefined, Symbol(ES6)     |
| 참조형(Reference Type) | 값이 저장된 주소를 할당(참조) | Object, Array, Function, RegExp, Map, Set, WeakMap, WeakSet(이상 4개 ES6) |

아래의 메모리 표는 동작 원리를 설명하기 위한 모형이며, 주소는 임의의 값이다. `@`는 해당 주소를 참조한다는 뜻이다.

### 기본형 재할당

```js
var fruit = "apple";
fruit = "banana";
```

| **영역** | **주소** | **재할당 전**  | **재할당 후**  |
| :------: | :------: | :------------- | :------------- |
|   변수   |   1003   | `fruit`: @5004 | `fruit`: @5005 |
|  데이터  |   5004   | `"apple"`      | `"apple"`      |
|  데이터  |   5005   |                | `"banana"`     |

데이터 영역의 `"apple"`은 바뀌지 않는다. 새 값 `"banana"`를 다른 주소에 저장하고, 변수가 참조하는 주소를 @5004에서 @5005로 변경한다.

### 참조형 속성 변경

```js
var book = {
  page: 1,
  title: "JS",
};
book.page = 2;
```

| **영역** | **주소** | **변경 전**      | **변경 후**      |
| :------: | :------: | :--------------- | :--------------- |
|   변수   |   1002   | `book`: @5002    | `book`: @5002    |
|  데이터  |   5002   | @7103부터의 속성 | @7103부터의 속성 |
|  데이터  |   5003   | `1`              | `1`              |
|  데이터  |   5004   | `"JS"`           | `"JS"`           |
|  데이터  |   5005   |                  | `2`              |
|   속성   |   7103   | `page`: @5003    | `page`: @5005    |
|   속성   |   7104   | `title`: @5004   | `title`: @5004   |

변수 `book`이 참조하는 주소는 그대로이고, 속성 `page`가 참조하는 주소만 바뀐다.

### 중첩 객체와 Garbage Collection

중첩 객체(Nested Object)는 참조형 데이터 안에 참조형 데이터가 있는 객체이다.

```js
var cart = {
  count: 3,
  prices: [3, 4],
};
cart.prices = "none";
```

| **영역** | **주소** | **변경 전**      | **변경 후**      |
| :------: | :------: | :--------------- | :--------------- |
|   변수   |   1002   | `cart`: @5002    | `cart`: @5002    |
|  데이터  |   5002   | @7103부터의 속성 | @7103부터의 속성 |
|  데이터  |   5003   | `3`              | `3`              |
|  데이터  |   5004   | @8104부터의 요소 | 참조하는 곳 없음 |
|  데이터  |   5005   | `4`              | 참조하는 곳 없음 |
|  데이터  |   5006   |                  | `"none"`         |
|   속성   |   7103   | `count`: @5003   | `count`: @5003   |
|   속성   |   7104   | `prices`: @5004  | `prices`: @5006  |
|   요소   |   8104   | `0`: @5003       | 참조하는 곳 없음 |
|   요소   |   8105   | `1`: @5005       | 참조하는 곳 없음 |

`prices`가 참조하는 주소가 바뀌면 @5004를 참조하는 곳이 없어지고, 배열의 요소도 도달할 수 없는 데이터가 되어 Garbage Collection의 대상이 된다.

`count`의 값 `3`과 배열의 첫 요소 `3`은 같은 주소 @5003을 참조한다. 이 모형에서는 같은 기본형 값을 중복 생성하지 않는다. 값을 직접 저장하는 방식과 주소를 저장하는 방식은 다음과 같이 다르다.

|     **방식**     | **데이터 할당** | **비교**                                       | **메모리**         |
| :--------------: | :-------------- | :--------------------------------------------- | :----------------- |
|  값을 직접 저장  | 빠르다          | 비용이 많이 든다                               | 낭비가 심하다      |
| 값의 주소를 저장 | 느리다          | 이 모형에서는 같은 값을 하나만 저장해 공유한다 | 중복 저장을 줄인다 |

### 변수 복사

```js
var score = 10;
var copiedScore = score;
var user = { level: 10, name: "Kim" };
var copiedUser = user;

copiedScore = 15;
copiedUser.level = 20;

console.log(score); // 10
console.log(user.level); // 20
```

| **영역** | **주소** | **복사 직후**        | **값 변경 후**       |
| :------: | :------: | :------------------- | :------------------- |
|   변수   |   1002   | `score`: @5002       | `score`: @5002       |
|   변수   |   1003   | `copiedScore`: @5002 | `copiedScore`: @5004 |
|   변수   |   1004   | `user`: @5003        | `user`: @5003        |
|   변수   |   1005   | `copiedUser`: @5003  | `copiedUser`: @5003  |
|  데이터  |   5002   | `10`                 | `10`                 |
|  데이터  |   5003   | @7103부터의 속성     | @7103부터의 속성     |
|  데이터  |   5004   |                      | `15`                 |
|  데이터  |   5005   |                      | `20`                 |
|  데이터  |   5006   | `"Kim"`              | `"Kim"`              |
|   속성   |   7103   | `level`: @5002       | `level`: @5005       |
|   속성   |   7104   | `name`: @5006        | `name`: @5006        |

`copiedScore`는 새 주소를 참조하므로 `score`에 영향을 주지 않는다. `user`와 `copiedUser`는 계속 같은 객체를 참조하므로, 복사한 변수로 속성을 바꾸면 원본 변수에서도 바뀐 값이 조회된다. 이 동작은 불변성 문제의 원인이 된다.

### 메모리 구조

| **영역** | **저장 대상**       | **할당 방식** |
| :------: | :------------------ | :-----------: |
|  Stack   | 변수, 기본형 데이터 |   정적 할당   |
|   Heap   | 참조형 데이터       |   동적 할당   |

## 실행 컨텍스트

실행 컨텍스트(Execution Context)는 코드를 실행할 때 필요한 환경 정보를 담은 객체이다. 전역 공간, 함수, `eval`, module은 각각 하나의 환경을 지니는 코드 단위이다. ES6부터는 블록 스코프도 별도의 환경을 지닌다.

콜 스택(Call Stack)은 현재 동작하는 함수와 다음에 실행할 함수의 순서를 관리하는 자료구조이다.

### 중첩 함수의 실행 순서

```js
var count = 1;
function outer() {
  console.log(count); // 1
  function inner() {
    console.log(count); // undefined
    var count = 3;
  }
  inner();
  console.log(count); // 1
}
outer();
console.log(count); // 1
```

```mermaid
sequenceDiagram
  participant G as 전역 컨텍스트
  participant O as outer 컨텍스트
  participant I as inner 컨텍스트
  Note over G: count, outer 선언<br/>count에 1 할당
  G->>O: outer 호출
  Note over O: inner 선언
  Note over O: 전역의 count 검색<br/>1 출력
  O->>I: inner 호출
  Note over I: count 선언
  Note over I: 자신의 count 검색<br/>undefined 출력
  Note over I: count에 3 할당
  I-->>O: inner 종료
  Note over O: 전역의 count 검색<br/>1 출력
  O-->>G: outer 종료
  Note over G: count 검색<br/>1 출력 후 종료
```

### 메서드의 실행 순서

```js
var counter = {
  value: 1,
  printThis: function () {
    console.log(this === counter); // true
  },
  printValue: function () {
    console.log(this.value); // 1
  },
};
counter.printThis();
counter.printValue();
```

1. 전역 컨텍스트를 생성하고 변수 `counter`를 선언한다.
2. 객체를 생성하고 `counter`에 객체의 주소를 할당한다.
3. `counter.printThis`를 호출하여 실행 컨텍스트를 생성한다.
4. `this`에 `counter`를 바인딩하고 비교 결과를 출력한다.
5. `counter.printThis`의 실행 컨텍스트를 종료한다.
6. `counter.printValue`도 같은 순서로 실행하고 전역 컨텍스트를 종료한다.

### 구성 요소

| **구성 요소**       | **역할**                                                                  |
| :------------------ | :------------------------------------------------------------------------ |
| VariableEnvironment | `var` 선언으로 생성된 바인딩을 담는 환경[^ecma262-execution-contexts]     |
| LexicalEnvironment  | 코드의 식별자 참조를 해석할 때 사용하는 환경[^ecma262-execution-contexts] |
| ThisBinding         | `this`가 가리키는 대상                                                    |

강의에서는 VariableEnvironment를 값의 변화를 반영하지 않는 초기 상태의 snapshot으로, LexicalEnvironment를 값의 변화를 반영하는 환경으로 구분하였다. 현행 명세는 위의 표와 같이 담는 바인딩과 용도로 두 환경을 구분한다.

LexicalEnvironment는 다음 정보로 구성된다.

- `environmentRecord`: 현재 문맥의 식별자 정보
- `outerEnvironmentReference`: 현재 문맥과 관련된 외부 식별자 정보
  전역 컨텍스트에는 참조할 외부 환경이 없다.

### 호이스팅과 스코프 체인

호이스팅(Hoisting)은 현재 문맥의 식별자 정보를 `environmentRecord`에 수집하는 과정을 설명하는 추상적 개념이다. 변수와 함수의 선언을 실행 컨텍스트의 최상단으로 끌어올린 것처럼 동작하며, 할당은 원래 위치에서 실행된다.

스코프 체인(Scope Chain)은 식별자를 안쪽 스코프에서 바깥쪽 스코프로 차례로 검색하는 구조이다. `inner`는 `outer`와 전역의 식별자를, `outer`는 전역의 식별자를 참조할 수 있다. 가장 먼저 찾은 식별자에만 접근하므로 안쪽의 같은 이름이 바깥쪽 식별자를 가리며, 이를 shadowing이라 한다.

## this

`this`는 실행 컨텍스트가 활성화될 때, 즉 함수가 호출될 때 바인딩된다. 같은 함수도 호출 방식에 따라 `this`가 달라진다(동적 바인딩).

| **호출 방식**    | **this**                                                           |
| :--------------- | :----------------------------------------------------------------- |
| 전역 공간        | 전역 객체(브라우저 `window`)                                       |
| 함수 호출        | 전역 객체                                                          |
| 메서드 호출      | 메서드명 앞의 객체                                                 |
| 콜백 호출        | 기본적으로 함수 호출과 같으며, 제어권을 가진 함수가 지정할 수 있다 |
| 생성자 함수 호출 | 생성되는 instance                                                  |

Node.js 모듈 파일의 최상위 `this`는 CommonJS에서 `module.exports`, ES module에서 `undefined`이다.

### 메서드 호출

메서드는 객체와 관련된 동작을 하도록 객체를 통해 호출하는 함수이다. `a.b.c()`에서 `this`는 `a.b`이며, 점 표기법과 대괄호 표기법의 결과는 같다.

```js
var person = {
  info: {
    name: "Kim",
    getName: function () {
      return this.name;
    },
  },
};

console.log(person.info.getName()); // Kim
console.log(person.info["getName"]()); // Kim
console.log(person["info"].getName()); // Kim
console.log(person["info"]["getName"]()); // Kim
```

### 내부 함수의 this

메서드 안의 내부 함수를 함수로 호출하면 `this`는 전역 객체를 가리킨다. ES5에서는 `this`를 변수에 저장하고 스코프 체인으로 참조하거나 `call`, `apply`를 사용한다. 변수명은 `self`, `_this`, `that` 등을 사용한다.

```js
var size = 10;
var box = {
  size: 20,
  print: function () {
    var self = this;
    function printGlobal() {
      console.log(this.size); // 10
    }
    function printSelf() {
      console.log(self.size); // 20
    }
    const printArrow = () => {
      console.log(this.size); // 20
    };
    printGlobal();
    printSelf();
    printArrow();
  },
};
box.print();
```

ES6의 화살표 함수(Arrow Function)는 `this`를 바인딩하지 않고 바로 위 컨텍스트의 `this`를 참조하므로, 위의 우회 방법이 필요하지 않다.

### 명시적 바인딩

`call`, `apply`, `bind`의 첫 번째 인자(`thisArg`)로 `this`를 지정한다. `call`과 `apply`는 함수를 즉시 호출하고, `bind`는 `this`가 고정된 새 함수를 생성한다. `bind`에 인자를 미리 전달하면 부분 적용(Partial Application)이 된다.

```js
function print(x, y, z) {
  console.log(this.name, x, y, z);
}
var target = { name: "target" };

print.call(target, 1, 2, 3); // target 1 2 3
print.apply(target, [1, 2, 3]); // target 1 2 3

var boundPrint = print.bind(target);
boundPrint(1, 2, 3); // target 1 2 3

var partialPrint = print.bind(target, 1, 2);
partialPrint(3); // target 1 2 3
```

## 콜백 함수

콜백 함수(Callback Function)는 다른 함수에 인자로 전달하여 제어권을 위임한 함수이다. 제어권을 받은 함수는 미리 정해진 방식에 따라 콜백을 호출한다.

| **위임 대상** | **예시**                                  | **설명**                             |
| :-----------: | :---------------------------------------- | :----------------------------------- |
|   실행 시점   | `setInterval(callback, delay)`            | `delay`마다 콜백을 호출한다          |
|   매개변수    | `array.forEach(callback, thisArg)`        | 값, 인덱스, 배열을 순서대로 전달한다 |
|    `this`     | `target.addEventListener(type, callback)` | 이벤트 수신 대상을 `this`로 지정한다 |

### 콜백의 this

콜백의 `this`는 다음 순서로 결정되며, 1번의 우선순위가 가장 높다.

1. 개발자가 `bind`로 고정한 `this`
2. 제어권을 가진 함수가 지정한 `this`
3. 함수 호출과 같은 전역 객체

`setTimeout`은 전역 객체를, `addEventListener`는 이벤트 수신 대상을 `this`로 지정한다.

객체의 메서드를 콜백으로 전달하면 함수로 호출되어 원래 객체와의 `this` 연결이 사라진다. `this`를 유지하려면 `bind`나 `forEach`의 `thisArg`를 사용한다.

```js
var logger = {
  prefix: "log",
  print: function (value) {
    console.log(this.prefix, value);
  },
};

logger.print(1); // log 1
[1].forEach(logger.print); // undefined 1
[1].forEach(logger.print.bind(logger)); // log 1
[1].forEach(logger.print, logger); // log 1
```

## 클로저

클로저(Closure)는 함수와 그 함수가 선언될 당시의 Lexical Environment의 조합이다. 컨텍스트 A에서 선언한 변수를 참조하는 내부 함수 B를 A의 외부로 전달하면, A가 종료된 뒤에도 해당 변수가 사라지지 않는다.

스코프는 함수가 정의될 때 결정되므로, 함수를 외부로 반환하더라도 선언 당시의 환경을 유지한다.

### 변수가 유지되는 과정

```js
function createCounter() {
  var count = 0;
  return function () {
    return ++count;
  };
}
var increase = createCounter();
console.log(increase()); // 1
console.log(increase()); // 2
```

```mermaid
flowchart BT
  subgraph I["익명 함수 컨텍스트"]
    IR["environmentRecord: 비어 있음"]
    IO["outerEnvironmentReference"]
  end
  subgraph C["createCounter 환경"]
    CR["environmentRecord:<br/>count 0 → 1 → 2<br/>실행 종료 후 유지"]
  end
  subgraph G["전역 컨텍스트"]
    GR["environmentRecord: createCounter, increase"]
  end
  IO -->|"count 검색"| CR
  C -->|"외부 환경 참조"| G
```

1. `createCounter`를 호출하여 실행 컨텍스트를 생성하고 `count`에 `0`을 할당한다.
2. 익명 함수를 선언하여 반환하고 `createCounter`의 실행 컨텍스트를 종료한다.
3. 반환된 함수를 `increase`에 할당한다.
4. `increase`를 호출하면 익명 함수의 스코프에서 `count`를 찾고, 없으므로 `createCounter`의 스코프에서 찾는다.
5. 찾은 `count`를 1 증가시켜 반환한다.

매개변수도 지역 변수이므로 같은 방식으로 유지된다.

```js
function createGreeting(name) {
  return function () {
    return "Hello, " + name;
  };
}
var greet = createGreeting("Kim");
console.log(greet()); // Hello, Kim
```

### 클로저의 이점

- 지역 변수를 외부의 접근으로부터 보호한다.
- 함수 종료 후에도 데이터를 보존하고 활용한다.
- 전역 스코프의 변수를 최소화한다.
- 객체 지향 프로그래밍의 캡슐화와 함수형 프로그래밍의 currying에 활용한다.

### Private Member 구현

함수에서 지역 변수와 내부 함수를 생성하고, 외부에 공개할 멤버만 객체로 반환한다. 반환한 객체에 포함된 멤버는 public, 포함되지 않은 멤버는 private이 된다.

```js
function createAccount(initialName) {
  var name = initialName;
  var isActive = true;
  return {
    get name() {
      return name;
    },
    set name(value) {
      name = value;
    },
    deactivate() {
      isActive = false;
    },
    get status() {
      return isActive ? "active" : "inactive";
    },
  };
}

var account = createAccount("Kim");
account.name = "Lee";
console.log(account.name); // Lee

account.deactivate();
account.status = "active";
console.log(account.status); // inactive
```

`name`은 getter와 setter를 모두 공개하여 외부에서 변경할 수 있다. `status`는 getter만 있으므로 값을 할당해도 바뀌지 않으며, strict 모드에서는 `TypeError`가 발생한다. `isActive`에는 외부에서 직접 접근할 수 없다.

다음은 연료와 이동 거리를 보호하는 예시이다.

```js
function createCar(initialFuel, efficiency) {
  var fuel = initialFuel;
  var totalDistance = 0;
  return {
    run: function (distance) {
      var requiredFuel = distance / efficiency;
      if (fuel < requiredFuel) {
        console.log("이동 불가");
        return;
      }
      fuel -= requiredFuel;
      totalDistance += distance;
      console.log(totalDistance);
    },
  };
}

var car = createCar(10, 2);
car.run(10); // 10
car.run(20); // 이동 불가
```

## 프로토타입

생성자 함수(Constructor)를 `new` 연산자로 호출하면 instance가 생성되고, 생성자 함수의 `prototype`이 instance의 `[[Prototype]]`으로 연결된다. `Constructor.prototype`과 `instance.__proto__`는 같은 객체를 참조한다.

```mermaid
flowchart TB
  C["Constructor"] ---|"prototype 속성"| P["Constructor.prototype"]
  C -->|"new"| I["instance"]
  I -.->|"[[Prototype]]"| P
```

속성에 접근할 때 `__proto__`를 생략할 수 있으므로, instance는 `Constructor.prototype`의 메서드를 자신의 메서드처럼 호출한다.

### 프로토타입 접근

|  **대상**   | **접근 방법**                                 | **비고**                    |
| :---------: | :-------------------------------------------- | :-------------------------- |
| 프로토타입  | `Constructor.prototype`                       |                             |
| 프로토타입  | `Object.getPrototypeOf(instance)`             |                             |
| 프로토타입  | `instance.__proto__`                          | 호환성을 위해 지원하는 방법 |
| 생성자 함수 | `Constructor.prototype.constructor`           |                             |
| 생성자 함수 | `Object.getPrototypeOf(instance).constructor` |                             |
| 생성자 함수 | `instance.constructor`                        | `__proto__`를 생략한 접근   |

`[[Prototype]]`은 `console.dir`에 표시되는 내부 슬롯의 이름이며, 코드에서 속성명으로 사용할 수 없다.

```js
console.log([1, 2, 3].constructor === Array); // true
console.log([1, 2, 3].__proto__.constructor === Array); // true
console.log(Array.prototype.constructor === Array); // true
```

생성자 함수에 접근하는 모든 방법으로 새 instance를 생성할 수 있다. `Object.getPrototypeOf`를 사용할 때는 생성자 함수까지의 표현식을 괄호로 감싸야 하며, 괄호가 없으면 `Object.getPrototypeOf`에 `new`가 적용되어 `TypeError`가 발생한다.

```js
function Person(name, age) {
  this.name = name;
  this.age = age;
}
var original = new Person("original", 30);
var clone1 = new original.__proto__.constructor("clone1", 10);
var clone2 = new original.constructor("clone2", 25);
var clone3 = new (Object.getPrototypeOf(original).constructor)("clone3", 20);
var clone4 = new Person.prototype.constructor("clone4", 15);

console.log(clone1.name, clone2.name, clone3.name, clone4.name); // clone1 clone2 clone3 clone4
```

### 메서드 공유

instance마다 메서드를 정의하면 같은 코드가 중복된다. 메서드를 `prototype`으로 옮기면 모든 instance가 하나의 메서드를 공유한다(DRY, Don't Repeat Yourself).

```js
function Person(name, age) {
  this.name = name;
  this.age = age;
}
Person.prototype.setOlder = function () {
  this.age += 1;
};
Person.prototype.getAge = function () {
  return this.age;
};

var kim = new Person("Kim", 30);
var lee = new Person("Lee", 25);
kim.setOlder();
lee.setOlder();
lee.setOlder();
console.log(kim.getAge()); // 31
console.log(lee.getAge()); // 27
```

```mermaid
flowchart TB
  P["Person.prototype<br/>setOlder(), getAge()"]
  K["kim<br/>name, age"] -.->|"[[Prototype]]"| P
  L["lee<br/>name, age"] -.->|"[[Prototype]]"| P
```

- 메모리 사용량을 줄인다.
- 객체가 속한 집단의 공통 속성을 파악할 수 있다.

### 프로토타입 메서드의 this

`__proto__`를 명시하여 호출하면 메서드명 앞의 객체인 `kim.__proto__`가 `this`가 된다. `Person.prototype`에는 `age`가 없으므로 `undefined + 1`의 결과인 `NaN`이 저장된다.

```js
function Person(name, age) {
  this.name = name;
  this.age = age;
}
Person.prototype.setOlder = function () {
  this.age += 1;
};
Person.prototype.getAge = function () {
  return this.age;
};
var kim = new Person("Kim", 30);

kim.__proto__.setOlder();
console.log(kim.__proto__.getAge()); // NaN

Person.prototype.age = 100;
kim.__proto__.setOlder();
kim.setOlder();
console.log(kim.__proto__.getAge()); // 101
console.log(kim.getAge()); // 31
```

`__proto__`를 생략하면 `this`가 `kim`이 되어 instance의 `age`를 사용한다.

### 프로토타입 체인

`prototype`도 객체이므로 `Object.prototype`과 연결된다. 배열은 `Array.prototype`의 메서드와 `Object.prototype`의 메서드를 모두 사용할 수 있으며, 이 연결 구조를 프로토타입 체인(Prototype Chain)이라 한다.

```mermaid
flowchart BT
  A["배열 [1, 2, 3]"] -.->|"[[Prototype]]"| AP["Array.prototype<br/>filter(), forEach(), map(), toString()"]
  AP -.->|"[[Prototype]]"| OP["Object.prototype<br/>hasOwnProperty(), toString(), valueOf(), isPrototypeOf()"]
```

속성은 자신, 가까운 프로토타입, 먼 프로토타입의 순서로 검색한다. 먼저 찾은 속성을 사용하고 검색을 멈추는 점은 스코프 체인과 유사하다. `[1, 2, 3].toString()`은 배열 자신에게 `toString`이 없으므로 `Array.prototype`에서 찾은 메서드를 호출하고 검색을 마친다.

```js
var numbers = [1, 2, 3];
console.log(numbers.toString()); // 1,2,3

numbers.toString = function () {
  return this.join("_");
};
console.log(numbers.toString()); // 1_2_3
console.log(Array.prototype.toString.call(numbers)); // 1,2,3
console.log(Object.prototype.toString.call(numbers)); // [object Array]
```

다음은 가까운 메서드를 제거하여 검색 순서를 확인하는 예시이다. 내장 프로토타입의 변경은 같은 환경의 모든 코드에 영향을 주므로 동작 확인 용도로만 사용한다.

```js
delete Array.prototype.toString;
console.log([1, 2, 3].toString()); // [object Array]

delete Object.prototype.toString;
try {
  [1, 2, 3].toString();
} catch (error) {
  console.log(error.name); // TypeError
}
```

### 기본형의 메서드 호출

Number, String, Boolean 등의 기본형 데이터는 객체가 아니다. 기본형의 메서드를 호출하면 JavaScript가 해당 생성자 함수의 instance를 임시로 생성하고, 프로토타입의 메서드를 실행한 뒤 제거한다. `null`과 `undefined`는 대응하는 생성자 함수가 없어 메서드를 호출할 수 없다.

### 객체 전용 메서드

`Object.prototype`의 메서드는 프로토타입 체인을 통해 다른 데이터 타입에서도 호출된다. 객체에만 적용할 메서드는 `Object` 생성자 함수에 직접 정의되어 있다.

| **정의 위치**      | **메서드**                                                                   | **호출 방법**         |
| :----------------- | :--------------------------------------------------------------------------- | :-------------------- |
| `Object`           | `assign()`, `create()`, `freeze()`, `getPrototypeOf()`, `keys()`, `values()` | `Object.keys(target)` |
| `Object.prototype` | `hasOwnProperty()`, `isPrototypeOf()`, `toString()`, `valueOf()`             | `target.toString()`   |

## 클래스

클래스(Class)는 instance의 공통 속성과 기능을 정의한 추상적 개념이고, instance는 클래스의 속성을 지닌 구체적인 객체이다. 배열 리터럴로 생성한 배열은 `Array`의 instance이며, `Array`는 배열의 기능을 정의하는 클래스 역할을 한다.

### 클래스의 구성

```text
Array
├── static methods: from(), isArray(), of()
├── static properties: length, name
└── prototype
    └── (prototype) methods: concat(), filter(), forEach(), map(), push(), pop()
```

- static methods, static properties: 생성자 함수에 직접 할당된 메서드와 속성
  instance의 개별 동작보다 소속 여부의 확인, instance 생성 등 클래스 단위의 작업에 사용한다.
- (prototype) methods: `prototype`에 정의된 메서드
  보통 prototype을 생략하고 메서드라 부른다.

### instance의 접근 범위

```mermaid
flowchart BT
  I["instance"] -->|"접근 가능"| M["prototype methods"]
  I -.-x|"직접 접근 불가"| S["static methods<br/>static properties"]
```

prototype methods는 프로토타입 체인으로 연결되어 instance에서 호출할 수 있다. static methods는 연결되어 있지 않으므로 생성자 함수에서 직접 호출한다.

```js
function Person(name, age) {
  this._name = name;
  this._age = age;
}
Person.getInformation = function (instance) {
  return instance._name + ", " + instance._age;
};
Person.prototype.getName = function () {
  return this._name;
};

var kim = new Person("Kim", 30);
console.log(kim.getName()); // Kim
console.log(Person.getInformation(kim)); // Kim, 30
console.log(typeof kim.getInformation); // undefined
```

### 프로토타입 기반 상속

하위 클래스의 `prototype`에 상위 클래스의 instance를 할당하면 상위 클래스의 메서드를 상속한다.

```js
function Person(name, age) {
  this.name = name || "이름 없음";
  this.age = age || "나이 모름";
}
Person.prototype.getName = function () {
  return this.name;
};

function Employee(name, age, position) {
  this.name = name || "이름 없음";
  this.age = age || "나이 모름";
  this.position = position || "직책 모름";
}
Employee.prototype = new Person();
Employee.prototype.constructor = Employee;
Employee.prototype.getPosition = function () {
  return this.position;
};

var kim = new Employee("Kim", 30, "CEO");
console.log(kim.getName(), kim.getPosition()); // Kim CEO

delete kim.name;
console.log(kim.getName()); // 이름 없음
```

- `Employee.prototype`을 새 객체로 교체하면 기존 `constructor` 정보가 사라지므로 `Employee`를 다시 할당한다.
- `getPosition`은 `prototype`을 교체한 뒤에 정의해야 유지된다.
- `Employee.prototype`에 `Person` instance의 `name`과 `age`가 남는다.
  `kim`의 `name`을 삭제하면 프로토타입 체인에서 `"이름 없음"`이 조회된다.

### Bridge 방식

Douglas Crockford가 고안한 방식으로, 빈 생성자 함수 `Bridge`를 매개로 사용하여 상위 클래스의 메서드만 상속하고 불필요한 속성을 제거한다.

```mermaid
flowchart BT
  I["Employee instance<br/>name, age, position"] -.->|"[[Prototype]]"| EP["Employee.prototype<br/>new Bridge()로 생성한 객체"]
  EP -.->|"[[Prototype]]"| PP["Person.prototype<br/>Bridge.prototype과 같은 객체"]
```

1. `Bridge.prototype`에 `Person.prototype`을 할당한다.
2. `Employee.prototype`에 `new Bridge()`를 할당한다.
3. `Employee.prototype.constructor`에 `Employee`를 할당한다.

```js
var extendClass = (function () {
  function Bridge() {}
  return function (Parent, Child) {
    Bridge.prototype = Parent.prototype;
    Child.prototype = new Bridge();
    Child.prototype.constructor = Child;
    Child.prototype.superClass = Parent;
  };
})();

function Person(name, age) {
  this.name = name || "이름 없음";
  this.age = age || "나이 모름";
}
Person.prototype.getName = function () {
  return this.name;
};

function Employee(name, age, position) {
  this.superClass(name, age);
  this.position = position || "직책 모름";
}
extendClass(Person, Employee);
Employee.prototype.getPosition = function () {
  return this.position;
};

var kim = new Employee("Kim", 30, "CEO");
console.log(kim.getName(), kim.getPosition()); // Kim CEO

delete kim.name;
console.log(kim.getName()); // undefined
```

즉시 실행 함수와 클로저로 `Bridge`를 한 번만 생성하여 메모리 사용량을 줄인다.

`Employee` 내부의 `this`는 instance인 `kim`이다. `this.superClass`는 프로토타입 체인을 통해 `Employee.prototype.superClass`, 즉 `Person`을 찾는다. `Person`은 메서드로 호출되므로 내부의 `this`도 `kim`이 되어 `name`과 `age`가 instance에 할당된다.

### ES6 상속

```js
class Person {
  constructor(name, age) {
    this.name = name || "이름 없음";
    this.age = age || "나이 모름";
  }
  getName() {
    return this.name;
  }
  getAge() {
    return this.age;
  }
}

class Employee extends Person {
  constructor(name, age, position) {
    super(name, age);
    this.position = position || "직책 모름";
  }
  getPosition() {
    return this.position;
  }
}

const kim = new Employee("Kim", 30, "CEO");
console.log(kim.getName(), kim.getAge(), kim.getPosition()); // Kim 30 CEO
```

## 함수 정의와 스코프

### 함수 선언문과 함수 표현식

|     **구분**     | **예시**                    | **호이스팅** |
| :--------------: | :-------------------------- | :----------- |
|   함수 선언문    | `function a() {}`           | 함수 전체    |
| 기명 함수 표현식 | `var b = function bb() {};` | 변수 선언만  |
| 익명 함수 표현식 | `var c = function () {};`   | 변수 선언만  |

브라우저가 익명 함수 표현식의 `name` 속성에 변수명을 할당하므로, 디버깅을 위해 기명 함수 표현식을 사용하는 경우는 드물다.

같은 이름의 함수 선언문이 두 개 있으면 모두 호이스팅되고, 나중에 선언된 함수가 이전 함수를 대체한다. 여러 사람이 협업할 때 의도하지 않은 대체가 발생할 수 있어, Douglas Crockford는 함수 표현식의 사용을 권장한다.

### 스코프와 실행 컨텍스트의 차이

|   **구분**    | **정의**                                             |  **결정 시점**   |
| :-----------: | :--------------------------------------------------- | :--------------: |
|    스코프     | 변수와 함수의 유효 범위                              | 함수가 정의될 때 |
| 실행 컨텍스트 | 호이스팅, `this` 바인딩 등의 정보가 담기는 실행 단위 | 함수가 실행될 때 |

[^ecma262-execution-contexts]: [ECMAScript Execution Contexts](https://tc39.es/ecma262/#sec-execution-contexts)
