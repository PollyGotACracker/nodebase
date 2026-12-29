---
title: Git 작업 흐름
description: "Husky, Commitlint, Commitizen으로 커밋 메시지를 작성하고 검증하는 설정과 커맨드를 정리한 문서이다."
type: raw
tags:
  - git
  - husky
  - commitlint
status: draft
sources:
  - id: husky-get-started
    resource: https://typicode.github.io/husky/get-started.html
    title: Husky 공식 문서
  - id: commitlint-configuration
    resource: https://commitlint.js.org/reference/configuration.html
    title: commitlint 설정 문서
  - id: cz-customizable
    resource: https://github.com/leoforfree/cz-customizable
    title: leoforfree/cz-customizable
created: 2026-12-22
modified: 2026-12-29
---

- Husky v9로 Git hook을 설정하고, Commitlint로 커밋 메시지를 검증하며, Commitizen으로 메시지를 작성한다. 아래 순서대로 설정한다.

## 패키지 설치

```bash
npm install -D husky @commitlint/cli @commitlint/config-conventional commitizen cz-customizable
```

## Husky 초기화

- `husky init`은 `.husky/`를 만들고 `package.json`에 `prepare` script를 추가한다.

```bash
npx husky init
```

## Commitlint 설정

- 아래 내용을 프로젝트 루트의 `commitlint.config.cjs`에 저장한다.

```js
module.exports = {
  extends: ['@commitlint/config-conventional'],
};
```

## commit-msg hook

- 아래 커맨드는 커밋 메시지를 Commitlint로 검증하는 hook을 생성한다.

```bash
echo 'npx --no -- commitlint --edit "$1"' > .husky/commit-msg
```

## pre-commit hook

- `husky init`이 만든 `.husky/pre-commit`은 필요에 맞게 바꾸거나 제거한다.
- 스테이징한 파일만 검사하는 `lint-staged`를 사용하려면 패키지를 설치하고 대상 파일 규칙을 먼저 설정한다.

```bash
# lint-staged를 사용할 경우
echo 'npx lint-staged' > .husky/pre-commit

# pre-commit hook을 사용하지 않을 경우
rm .husky/pre-commit
```

## Commitizen 설정

- 아래 객체를 기존 `package.json`의 같은 이름 속성에 병합한다.

```json
{
  "scripts": {
    "commit": "cz"
  },
  "config": {
    "commitizen": {
      "path": "cz-customizable"
    }
  }
}
```

- 아래 내용을 프로젝트 루트의 `.cz-config.js`에 저장한다.

```js
module.exports = {
  types: [
    { value: 'feat', name: 'feat:     새로운 기능 추가' },
    { value: 'fix', name: 'fix:      버그 수정' },
    { value: 'refactor', name: 'refactor: 코드 리팩터링' },
    { value: 'chore', name: 'chore:    빌드 및 패키지 설정' },
    { value: 'test', name: 'test:     테스트 추가 또는 수정' },
    { value: 'docs', name: 'docs:     문서 수정' },
  ],
  messages: {
    type: '커밋 유형을 선택하세요:',
    customScope: '변경 범위를 입력하세요 (선택사항):',
    subject: '짧은 변경 설명을 입력하세요:\n',
    body: '자세한 변경 설명을 입력하세요 (선택사항):\n',
    confirmCommit: '위 내용으로 커밋하시겠습니까?',
  },
  allowCustomScopes: true,
  skipQuestions: ['footer', 'breaking'],
  subjectLimit: 100,
};
```

## 커밋 실행

변경 사항을 스테이징한 뒤 `npm run commit`을 실행하고, 표시되는 질문에 답해 커밋한다.

```bash
git add .
npm run commit
```

## 스테이징 취소

- 커밋이 있는 저장소에서는 작업 디렉터리의 파일을 유지하면서 지정 경로만 스테이징에서 제외한다.

```bash
git restore --staged <PATH>
```

### 첫 커밋 전

- 아직 커밋이 없어 `HEAD`가 없으면 인덱스에서 지정 경로를 제거한다.
- 폴더에는 `-r`을 사용한다.

```bash
git rm --cached -r <PATH>
```

