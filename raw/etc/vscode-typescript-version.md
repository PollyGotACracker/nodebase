---
title: VS Code TypeScript 버전 충돌
description: "VS Code와 Grok Build(구 Cursor)에서 에디터와 프로젝트의 TypeScript 버전이 달라 리팩터링 메뉴가 동작하지 않을 때 해결하는 방법을 정리한 문서이다."
type: raw
tags:
  - vscode
  - cursor
  - typescript
  - troubleshooting
status: draft
sources:
  - id: vscode-typescript-version
    resource: https://code.visualstudio.com/docs/typescript/typescript-compiling
    title: VS Code TypeScript 컴파일 공식 문서
created: 2026-10-09
modified: 2026-12-29
verified: 2026-12-29
---

## 증상

컨텍스트 메뉴에서 리팩터링 항목을 선택해도 동작하지 않고, 화면 오른쪽 아래에 다음 오류가 표시된다.

```text
<semantic> TypeScript Server Error
Debug Failure. False expression: Expected symbol to be a module
```

## 원인

VS Code는 자체 포함된 TypeScript를 기본으로 사용하며, 이 버전은 프로젝트에 설치된 버전과 다를 수 있다.[^vscode-typescript-version]
두 버전이 충돌하면 TypeScript 서버 오류가 발생할 수 있다.

## 해결 방법

1. `Ctrl+Shift+P`를 누르고 `Developer: Reload Window`를 실행한다.
2. 오류가 계속되면 TypeScript 파일을 연 상태에서 `Ctrl+Shift+P`를 누르고 `TypeScript: Select TypeScript Version`을 실행한다.[^vscode-typescript-version]
3. `Use Workspace Version`을 선택한다. 선택한 버전은 프로젝트의 `.vscode/settings.json`에 저장된다.
4. 버전이 바뀌면 새로운 타입 오류가 표시될 수 있으므로 프로젝트의 타입 오류를 확인한다.

[^vscode-typescript-version]: [VS Code: Compiling TypeScript](https://code.visualstudio.com/docs/typescript/typescript-compiling)
