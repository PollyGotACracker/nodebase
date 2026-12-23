---
title: Husky와 GitHub Actions 워크플로 자동화
description: "커밋 메시지와 코드 스타일 검사, 린트, 테스트, 병합 이후 배포까지 Husky와 GitHub Actions로 자동화한 구조와 채택 근거, 폐기한 대안과 한계를 정리한 문서이다."
type: raw
tags:
  - design
  - husky
  - github-actions
  - ci-cd
status: draft
repo: https://github.com/Re-bootWorks/Reboot
sources:
  - id: github-actions-events
    resource: https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows
    title: "GitHub Docs: Events that trigger workflows"
  - id: husky-how-to
    resource: https://typicode.github.io/husky/how-to.html
    title: "Husky: How To"
  - id: commitlint-local-setup
    resource: https://commitlint.js.org/guides/local-setup.html
    title: "commitlint: Local setup"
  - id: lint-staged
    resource: https://github.com/lint-staged/lint-staged
    title: lint-staged README
  - id: jest-cli
    resource: https://jestjs.io/docs/cli
    title: "Jest: CLI options"
  - id: nextjs-15-eslint
    resource: https://nextjs.org/docs/15/app/api-reference/config/eslint
    title: "Next.js 15: ESLint"
created: 2026-05-08
modified: 2026-11-29
---

## 구현 목적

팀이 합의한 커밋 컨벤션을 커밋 시점에 강제하고, 테스트와 배포를 수동 작업 없이 실행하기 위해 CI/CD(코드 변경의 검증과 배포를 자동으로 실행하는 방식)를 구성했다.
로컬에서는 Husky(Git hook에 스크립트를 연결해 커밋이나 push 시점에 린트, 커밋 메시지 검사, 테스트를 자동 실행하는 도구)를 사용한다.
원격에서는 GitHub Actions(저장소 이벤트가 발생하면 정의된 워크플로를 실행하는 GitHub의 자동화 기능)를 사용한다.

매 push마다 전체 테스트를 실행하면 시간이 소요되고 작업 중 검증을 기다려야 하므로, 팀은 전체 테스트의 실행 시점을 PR로 옮기기로 합의했다.
Git Flow의 브랜치 역할(develop은 통합 개발 브랜치, main은 운영 배포 브랜치)에 맞춰 워크플로를 나눈다.
develop 대상 PR은 테스트와 Preview 배포(확인용 임시 주소에 올리는 배포)를 담당한다.
main 병합은 Production 배포(사용자가 접속하는 운영 환경에 올리는 배포)를 담당한다.

## 요구사항

- 커밋 메시지가 합의한 컨벤션과 허용 타입을 따르는지 로컬 커밋 단계에서 검사한다.
- 스테이징한 코드에 린트 자동 수정과 포맷팅을 적용한다.
- push 직전의 전체 테스트 실행을 제거하고, 전체 테스트는 PR에서 실행한다.
- develop 대상 PR에서 테스트가 통과하면 Preview를 빌드하고 배포한다.
- main에 병합되면 Production을 빌드하고 배포한다.
- 배포 결과를 PR에서 확인할 수 있도록 댓글로 남긴다.

## 환경

- CI 실행 환경: GitHub Actions `ubuntu-latest`, Node.js 22, pnpm 10
- 로컬 Node.js: `.nvmrc` 기준 `v22.22.1`
- 프레임워크: Next.js `15.5.12`
- 로컬 hook과 검사: Husky `^9.1.7`, commitlint `^20.4.3`, lint-staged `^16.3.3`, ESLint `^9`, Prettier `^3.8.1`
- 커밋 작성 도구: commitizen `^4.3.1`, cz-customizable `^7.5.1`
- 테스트: Jest `^30.2.0`
- 배포: Vercel CLI(`latest`), Vercel Preview와 Production
- 인증: GitHub Actions secrets(Vercel 조직, 프로젝트, 토큰)

## 자동화 구조

```text
[로컬 커밋]
git commit
  → pre-commit: lint-staged(ESLint --fix → Prettier --write, 스테이징 파일만)
              → jest --onlyChanged --passWithNoTests
  → commit-msg: commitlint(type-enum, conventional 규칙)

[develop 대상 PR 생성 / 커밋 추가 / 재개방]
Deploy Preview workflow
  → checkout → pnpm 10 → Node 22(pnpm 캐시) → pnpm install --frozen-lockfile
  → pnpm test(실패 시 중단)
  → vercel pull(preview) → vercel build → vercel deploy --prebuilt
  → 배포 URL을 step 출력에 저장, KST 시각 생성 → PR 댓글

[main push(PR 병합 포함)]
Deploy Production workflow
  → checkout → pnpm 10 → Node 22 → Vercel CLI
  → vercel pull(production) → vercel build --prod → vercel deploy --prebuilt --prod
  → 커밋에 연결된 PR 조회 → 첫 번째 PR에 KST 배포 시각 댓글
```

## 설계 흐름

### pre-commit 검사 구성

Husky 문서는 `package.json`의 `prepare` 스크립트에 `husky`를 등록해 설치 후 자동 실행하도록 권장하며, hook은 `.husky` 폴더에 파일을 만드는 것으로 추가한다.

```js
// .lintstagedrc.js
// lint-staged: 스테이징된 파일에만 명령을 실행
// 배열의 명령은 순서대로 실행되며 앞 명령이 종료 코드 0이어야 다음 명령 실행
// 오류 없이 끝나면 수정 결과를 커밋에 다시 추가
import path from "path";

const buildEslintCommand = (filenames) =>
  `eslint --fix ${filenames.map((f) => `"${path.relative(process.cwd(), f)}"`).join(" ")}`;

const buildPrettierCommand = (filenames) =>
  `prettier --write ${filenames.map((f) => `"${path.relative(process.cwd(), f)}"`).join(" ")}`;

export default {
  "*.{js,jsx,ts,tsx}": [buildEslintCommand, buildPrettierCommand],
};
```

```sh
# .husky/pre-commit
pnpm lint-staged
# --onlyChanged: git 변경 파일과 정적 의존 관계가 있는 테스트만 실행
# --passWithNoTests: 실행할 테스트가 없어도 통과(문서·설정만 변경한 커밋 허용)
pnpm test --onlyChanged --passWithNoTests
```

push 직전에 전체 테스트를 실행하는 `pre-push`는 push마다 실행 시간이 소요되고 작업 중 검증을 기다려야 하므로 폐기했다.
커밋 단계에서는 변경 파일과 의존 관계가 있는 테스트만 실행해 시간을 줄인다.
다만 이 방식은 `--onlyChanged`가 변경 파일과 정적 의존 관계가 있는 테스트만 선택하므로, 의존 그래프에 나타나지 않는 연결(동적 `require` 등)의 회귀를 커밋 단계에서 검출하지 못한다.
이 경우의 회귀는 PR 워크플로의 전체 테스트가 검출한다.

### commitlint 커밋 메시지 검사

```ts
// commitlint.config.ts
export default {
  extends: ["@commitlint/config-conventional"],
  rules: {
    "type-enum": [
      2,
      "always",
      ["feat", "fix", "refactor", "chore", "test", "docs", "config", "design"],
    ],
  },
};
```

```sh
# .husky/commit-msg
# commitlint: 커밋 메시지가 설정한 규칙을 따르는지 검사
# hook 파일 이름은 commit-msg여야 함, $1은 커밋 메시지 파일 경로
pnpm dlx commitlint --edit $1
```

커밋 메시지 작성 도구(`cz-customizable`)의 타입 목록과 commitlint의 `type-enum`이 같으므로 작성 도구에서 선택한 타입이 검사 규칙에서 거부되지 않는다.

```js
// .cz-config.js
module.exports = {
  types: [
    { value: "feat", name: "feat:     새로운 기능 추가" },
    { value: "fix", name: "fix:      버그 수정" },
    // refactor, chore, test, docs, config, design
  ],
  allowCustomScopes: true,
  skipQuestions: ["breaking"],
  subjectLimit: 40,
};
```

다만 로컬 hook만으로는 모든 커밋을 검사할 수 없다. hook은 `git commit --no-verify`로 생략할 수 있고, 웹 편집기로 만든 커밋에는 적용되지 않는다. 생략한 커밋의 테스트는 PR 워크플로가 실행한다.

### 린트의 실행 위치

린트는 pre-commit의 lint-staged가 스테이징한 파일에 `eslint --fix`로 실행하고, 워크플로에서는 린트 전용 단계 없이 빌드 단계에 맡긴다.
Next.js 15 문서는 `next build` 중 ESLint 실행을 끄는 옵션(`eslint.ignoreDuringBuilds`)을 별도로 설명하며, 이 옵션이 없으면 프로덕션 빌드에서 ESLint가 실행되는 것을 전제로 한다.
`next.config.ts`에서 이 옵션을 지정하지 않으므로, `vercel build`가 빌드 스크립트를 실행하면 빌드 단계에서도 린트가 실행된다.

```ts
// next.config.ts: eslint 옵션 없음(ignoreDuringBuilds 미지정)
const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      /* ... */
    ],
  },
};
export default withSentryConfig(nextConfig, {
  /* ... */
});
```

빌드 단계에서 린트가 실행되면 린트 실패는 테스트 이후에 드러나고, 이후 배포 단계는 실행되지 않는다.

`eslint --fix`는 포맷을 자동으로 수정한다. 포맷 위반은 경고 수준이므로, 린트 단계에서 커밋이 중단되는 경우는 오류 수준 규칙을 위반했을 때뿐이다.

```js
// eslint.config.mjs
const eslintConfig = [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  ...storybook.configs["flat/recommended"],
  prettier,
  {
    plugins: { prettier: prettierPlugin },
    rules: { "prettier/prettier": "warn" },
  },
];
```

### PR 테스트와 Preview 배포

`branches` 필터는 PR의 대상(base) 브랜치에 적용되고, activity type을 지정하지 않으면 `opened`, `synchronize`, `reopened`에서 실행된다.
따라서 PR 생성과 재개방뿐 아니라 열린 PR에 커밋을 push할 때마다 테스트와 Preview 배포가 다시 실행된다.

```yaml
on:
  pull_request:
    branches: [develop]

jobs:
  test-and-deploy:
    runs-on: ubuntu-latest
    permissions:
      pull-requests: write
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v5
        with: { version: 10 }
      - uses: actions/setup-node@v4
        with: { node-version: 22, cache: "pnpm" }
      # 락 파일과 package.json이 어긋나면 설치 실패
      - run: pnpm install --frozen-lockfile
      - run: pnpm test
      - run: pnpm install -g vercel@latest
      - run: |
          vercel pull --yes --environment=preview --token=$TOKEN
          vercel build --token=$TOKEN
      - id: deploy
        run: |
          url=$(vercel deploy --prebuilt --token=$TOKEN)
          echo "url=$url" >> $GITHUB_OUTPUT
```

이 방식은 테스트를 통과한 같은 러너에서 빌드가 이어지므로 테스트와 배포의 코드가 같다.
이 구성은 테스트 이후 배포하는 순서를 워크플로에서 지정한다.
단, 여기서는 `vercel@latest`로 매번 설치하므로 CLI 버전이 실행 시점에 따라 달라질 수 있다.

### Production 배포와 PR 댓글

PR 병합 자체를 감지하는 이벤트(`pull_request`의 `closed`와 `merged == true` 조건)를 사용하지 않고 main 브랜치의 push를 실행 조건으로 한다.
develop을 main으로 올린 PR의 병합 커밋(Merge pull request #362 from develop)이 main에 존재하므로, PR 병합은 main에 새 커밋을 만들어 이 조건을 충족한다.

```yaml
on:
  push:
    branches: [main]

jobs:
  deploy-production:
    permissions:
      contents: read
      pull-requests: write
    steps:
      # checkout, pnpm, Node.js, Vercel CLI 설치는 Preview와 동일
      - run: |
          vercel pull --yes --environment=production --token=$TOKEN
          vercel build --prod --token=$TOKEN
      - run: vercel deploy --prebuilt --prod --token=$TOKEN
      - name: Comment PR
        uses: actions/github-script@v7
        with:
          script: |
            const { data: prs } = await github.rest.repos.listPullRequestsAssociatedWithCommit({
              owner: context.repo.owner,
              repo: context.repo.repo,
              commit_sha: context.sha,
            });
            if (prs.length > 0) {
              await github.rest.issues.createComment({
                issue_number: prs[0].number,
                /* owner, repo, body: 배포 시각 */
              });
            }
```

테스트는 develop 대상 PR에서 실행하므로 Production 워크플로는 빌드와 배포만 수행한다.
main 직접 push도 Production 배포 조건에 해당하고 이 경로에서는 테스트가 실행되지 않는다.

Production 댓글은 push 이벤트가 PR 컨텍스트를 갖지 않으므로 `listPullRequestsAssociatedWithCommit`으로 배포 커밋과 연결된 PR을 조회해 첫 번째 PR에 작성한다.

```yaml
- name: Get current Time
  uses: josStorer/get-current-time@v2
  id: current-time
  with:
    format: "YYYY년 MM월 DD일 HH시 mm분"
    utcOffset: "+09:00"

- name: Comment PR
  uses: actions/github-script@v7
  with:
    script: |
      github.rest.issues.createComment({
        issue_number: context.issue.number,
        owner: context.repo.owner,
        repo: context.repo.repo,
        body: `Preview: ${{ steps.deploy.outputs.url }}
        배포 시각: ${{ steps.current-time.outputs.formattedTime }}`
      })
```

이 구조는 리뷰어가 PR 화면 한 곳에서 변경 코드와 배포된 화면을 함께 확인하게 한다.

구조에서 발생하는 한계는 두 가지가 있다.
첫째, `createComment`는 매번 새 댓글을 작성하므로 열린 PR에 커밋을 push할 때마다 Preview 댓글이 누적되고 기존 댓글은 갱신되지 않는다.
둘째, 배포 결과의 성공 여부와 실패 원인은 댓글에 남지 않고 Actions 실행 기록에서 확인해야 한다.
