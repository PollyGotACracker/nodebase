---
title: TypeScript JSON 타입 생성 도구
description: "TypeScript 타입을 JSON에서 생성하는 도구인 quicktype과 MakeTypes를 정리한 문서이다."
type: raw
tags:
  - typescript
  - json
status: draft
sources:
  - id: quicktype-app
    resource: https://app.quicktype.io/?l=ts
    title: quicktype 웹 앱
  - id: quicktype-repo
    resource: https://github.com/glideapps/quicktype
    title: glideapps/quicktype
  - id: maketypes-app
    resource: https://jvilk.com/MakeTypes/
    title: MakeTypes 웹 앱
  - id: maketypes-repo
    resource: https://github.com/jvilk/MakeTypes
    title: jvilk/MakeTypes
created: 2023-08-07
modified: 2026-12-22
---

# TypeScript JSON 타입 생성 도구

API 응답 같은 샘플 JSON을 입력하면 TypeScript 타입 코드를 생성하는 도구이다.
생성한 타입은 입력한 샘플을 기준으로 추론하므로, 실제 데이터에 나타나는 경우를 샘플에 포함한다.

## 도구 비교

| **항목**  |                 **quicktype**                  |     **MakeTypes**      |
| :-------: | :--------------------------------------------: | :--------------------: |
|   입력    | JSON, JSON Schema, TypeScript, GraphQL 쿼리 등 |       샘플 JSON        |
| 출력 언어 |         TypeScript를 포함한 여러 언어          |       TypeScript       |
| 결과 형태 |                   타입 코드                    | interface, proxy class |

## quicktype

여러 언어의 타입 코드를 생성하며, [웹 앱](https://app.quicktype.io/?l=ts)과 CLI를 제공한다.[^quicktype-repo]
웹 앱은 샘플 데이터를 인터넷으로 전송하지 않는다고 안내한다.
CLI는 Node.js 20 이상이 필요하다.

```bash
npm install -g quicktype

# JSON 파일에서 TypeScript 타입을 생성한다
quicktype person.json -o Person.ts
```

## MakeTypes

[웹 앱](https://jvilk.com/MakeTypes/)과 `maketypes` 패키지의 CLI를 제공한다.[^maketypes-repo]
결과 형태는 다음 중에서 선택한다.

- interface: 컴파일 시점의 타입 검사에만 사용하며, 실행 중 검사는 없다.
- proxy class: JSON을 파싱할 때 예상 타입과 일치하는지 실행 중에 검사한다.

```bash
npm i -g maketypes

# samples.json을 읽어 최상위 타입 이름이 Person인 코드를 생성한다
make_types -i interfaces.ts -p proxies.ts samples.json Person
```

- `-i`는 interface, `-p`는 proxy class의 출력 파일이며 각각 생략할 수 있다.
- JavaScript의 숫자 타입에 맞춰 정수와 실수는 모두 `number`가 된다.

[^quicktype-repo]: [glideapps/quicktype](https://github.com/glideapps/quicktype)

[^maketypes-repo]: [jvilk/MakeTypes](https://github.com/jvilk/MakeTypes)
