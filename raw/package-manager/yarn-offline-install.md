---
title: Yarn 오프라인 설치
description: "Yarn 1의 offline mirror를 만들고 오프라인 환경에서 설치하는 방법을 정리한 문서이다."
type: raw
tags:
  - yarn
status: draft
created: 2024-10-04
modified: 2026-12-22
---

# Yarn 오프라인 설치

해당 문서는 Windows 기준이며 다음 버전을 사용하여 작성되었다.
Node.js v20.11.1
yarn v1.22.22

## 패키지 폴더 생성

1. 필요한 패키지를 모두 설치한다.

```bash
yarn add <패키지 이름>
```

2. 프로젝트 root 경로의 `.yarnrc`에 다음 설정을 작성한다.

```text
yarn-offline-mirror "./<생성할-폴더명>"
yarn-offline-mirror-pruning true
```

3. `node_modules`, `yarn.lock`, 기존 오프라인 패키지 폴더를 삭제한다.

4. 캐시를 비운다.

```bash
yarn cache clean
```

5. 다시 설치하면 오프라인 패키지 폴더가 생성된다.

```bash
yarn install
```

## 오프라인 설치

프로젝트와 오프라인 패키지 폴더를 옮긴 환경에서 실행한다.

```bash
yarn install --offline
```
