---
title: JavaScript 객체 깊은 비교
description: "두 객체의 속성을 재귀적으로 비교하는 함수의 구현과 null 처리, 적용 범위를 정리한 문서이다."
type: raw
tags:
  - javascript
  - object
status: draft
sources:
  - id: mdn-typeof
    resource: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/typeof#typeof_null
    title: MDN typeof null
created: 2023-08-04
modified: 2026-12-23
---

# JavaScript 객체 깊은 비교

`===`는 두 객체가 같은 참조인지 비교한다. 내용이 같은 서로 다른 객체를 비교하려면 속성을 재귀적으로 비교한다.

## 구현

```js
const isObject = (value) => typeof value === "object" && value !== null;

const checkEquality = (value1, value2) => {
  if (!isObject(value1) || !isObject(value2)) {
    return value1 === value2;
  }

  const keys1 = Object.keys(value1);
  const keys2 = Object.keys(value2);
  if (keys1.length !== keys2.length) {
    return false;
  }

  return keys1.every(
    (key) => keys2.includes(key) && checkEquality(value1[key], value2[key]),
  );
};

console.log(checkEquality({ a: { b: 1 } }, { a: { b: 1 } })); // true
console.log(checkEquality({ a: { b: 1 } }, { a: { b: 2 } })); // false
console.log(checkEquality({ a: undefined }, { b: undefined })); // false
console.log(checkEquality({ a: null }, { a: null })); // true
console.log(checkEquality(null, {})); // false
```

1. 둘 중 하나라도 객체가 아니면 `===`로 비교한다.
2. 속성의 개수가 다르면 `false`를 반환한다.
3. 모든 속성의 이름과 값을 재귀적으로 비교한다.

## null 처리

`typeof null`의 결과는 `"object"`이다.[^mdn-typeof] `typeof`만으로 객체를 구분하면 `null`이 `Object.keys`에 전달되어 `TypeError`가 발생하므로 `null`을 별도로 제외한다.

## 적용 범위

일반 객체, 배열과 기본형으로 구성된 데이터의 비교에 사용한다. 다음 값은 의도와 다른 결과가 나온다.

| **비교 대상**            |   **결과**   | **원인**                       |
| :----------------------- | :----------: | :----------------------------- |
| `[]`와 `{}`              |    `true`    | 배열과 객체를 구분하지 않는다. |
| 서로 다른 날짜의 `Date`  |    `true`    | 열거 가능한 자체 속성이 없다.  |
| 내용이 다른 `Map`, `Set` |    `true`    | 열거 가능한 자체 속성이 없다.  |
| `NaN`과 `NaN`            |   `false`    | `===`로 비교한다.              |
| 순환 참조가 있는 객체    | `RangeError` | 재귀 호출이 끝나지 않는다.     |

[^mdn-typeof]: [MDN typeof null](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/typeof#typeof_null)
