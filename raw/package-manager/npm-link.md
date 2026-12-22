---
title: npm link
description: "npm link로 개발 중인 패키지를 다른 프로젝트에 심볼릭 링크로 연결하는 방법을 정리한 문서이다."
type: raw
tags:
  - npm
status: draft
created: 2025-08-07
modified: 2026-12-22
---

# npm link

패키지 라이브러리를 개발할 때, 배포하지 않은 패키지를 사용할 프로젝트에 심볼릭 링크로 연결한다.

## 연결

1. 패키지 프로젝트의 root 경로에서 전역 링크를 만든다.

```bash
npm link
```

2. 패키지를 사용할 프로젝트의 root 경로에서 연결한다. 패키지 이름은 `package.json`의 `name`이다.

```bash
npm link <패키지 이름>
```

3. 사용하는 프로젝트의 `node_modules`에서 심볼릭 링크 표시를 확인한다.

패키지의 진입점이 빌드 결과물을 가리키면 소스 변경 후 다시 빌드해야 반영된다.

## 해제

사용하는 프로젝트에서 링크를 해제한다.

```bash
npm unlink <패키지 이름>
```
