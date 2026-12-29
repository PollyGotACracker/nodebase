---
title: Node.js 버전 확인과 관리
description: "Node.js의 설치 버전을 확인하고 nvm으로 버전을 관리하는 방법을 정리한 문서이다."
type: raw
tags:
  - nodejs
  - nvm
status: draft
created: 2026-12-22
modified: 2026-12-29
---

## 버전 확인

설치 여부와 버전은 버전 출력 커맨드로 확인한다.

```bash
node -v
```

```bash
npm -v
```

## nvm 버전 관리

Windows용 nvm인 nvm-windows에서 설치할 수 있는 버전을 조회한다. 설치한 nvm-windows의 주 버전에 맞는 커맨드를 사용한다.

nvm-windows 2.x:

```bash
nvm list releases
```

nvm-windows 1.x:

```bash
nvm list available
```

버전을 설치한다.

```bash
nvm install <버전>
```

프로젝트 최상위의 `.nvmrc`에 버전을 작성한다.

```text
v<버전>
```

`.nvmrc`가 있는 위치에서 `nvm use`로 해당 버전을 적용한다.

```bash
nvm use
```

nvm-windows는 버전과 모드에 따라 다음과 같이 동작한다.

- 2.x의 shim 모드: 현재 폴더의 `.nvmrc`를 읽어 버전을 적용한다.
- 1.x와 2.x의 link 모드: `nvm use <버전>`처럼 버전을 지정한다.
