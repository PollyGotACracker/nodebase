---
title: Node.js 버전 확인과 관리
description: "Node.js의 설치 버전을 확인하고 nvm으로 버전을 관리하는 방법을 정리한 문서이다."
type: raw
tags:
  - nodejs
  - nvm
status: draft
created: 2026-12-22
modified: 2026-12-22
---

# Node.js 버전 확인과 관리

## 버전 확인

설치 여부와 버전은 버전 출력 커맨드로 확인한다.

```bash
node -v
```

```bash
npm -v
```

## nvm 버전 관리

설치할 수 있는 버전을 조회한다. nvm-windows에서 사용한다.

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

`.nvmrc`가 있는 위치에서 해당 버전을 적용한다.

```bash
nvm use
```

nvm-windows는 `.nvmrc`를 읽지 않으므로 `nvm use <버전>`처럼 버전을 지정한다.
