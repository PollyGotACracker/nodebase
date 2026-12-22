---
title: GitHub Actions workflow 설정
description: "GitHub Actions workflow의 YAML 파일 작성법과 테스트, 배포, 알림 용도별 설정 예시를 정리한 문서이다."
type: raw
tags:
  - git
  - github-actions
  - ci-cd
status: draft
sources:
  - id: workflow-syntax
    resource: https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax
    title: GitHub Actions workflow 문법 문서
  - id: workflow-events
    resource: https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows
    title: GitHub Actions 이벤트 문서
  - id: actions-secrets
    resource: https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets
    title: GitHub Actions secrets 문서
  - id: actions-secure-use
    resource: https://docs.github.com/en/actions/reference/security/secure-use
    title: GitHub Actions 보안 문서
  - id: pages-custom-workflows
    resource: https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages
    title: GitHub Pages workflow 문서
  - id: node20-deprecation
    resource: https://github.blog/changelog/2025-09-19-deprecation-of-node-20-on-github-actions-runners/
    title: GitHub Actions Node.js 20 지원 중단 공지
created: 2026-12-23
modified: 2026-12-23
verified: 2026-12-23
---

# GitHub Actions workflow 설정

- GitHub Actions는 push나 PR 같은 저장소 이벤트가 발생하면 테스트, 빌드, 배포 등을 자동으로 실행하는 GitHub의 기능이다.
- workflow는 실행 조건과 작업을 정의한 YAML 파일이며, 저장소의 `.github/workflows/`에 `.yml` 또는 `.yaml` 확장자로 저장한다.[^workflow-syntax]

```text
<저장소>/
└── .github/
    └── workflows/
        ├── preview.yml
        └── production.yml
```

## 기본 구조

workflow는 하나 이상의 job으로, job은 순서대로 실행되는 step으로 구성된다.
여러 job은 기본적으로 동시에 실행되며, 순서가 필요하면 `needs`로 지정한다.[^workflow-syntax]

```yaml
name: Test

# 실행 조건
on:
  push:
    branches: [master]

# GITHUB_TOKEN 권한
permissions:
  contents: read

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      # uses: 공개된 action 실행
      - name: Checkout
        uses: actions/checkout@v7

      - name: Setup Node.js
        uses: actions/setup-node@v7
        with:
          node-version: 24
          cache: npm

      # run: 셸 커맨드 실행
      - name: Install dependencies
        run: npm ci

      - name: Run tests
        run: npm test
```

| **키**        | **설명**                                                 |
| :------------ | :------------------------------------------------------- |
| `name`        | Actions 탭에 표시되는 이름                               |
| `on`          | workflow를 실행할 이벤트                                 |
| `permissions` | 자동 발급되는 인증 토큰 `GITHUB_TOKEN`의 권한            |
| `env`         | 환경 변수                                                |
| `defaults`    | 모든 `run`에 적용할 셸과 작업 디렉터리                   |
| `concurrency` | 동시에 하나만 실행할 workflow 또는 job의 그룹            |
| `jobs`        | 실행할 job의 목록                                        |
| `runs-on`     | job을 실행할 가상 머신(runner)                           |
| `needs`       | 먼저 성공해야 하는 job                                   |
| `steps`       | job 안에서 순서대로 실행할 작업                          |
| `with`        | action에 전달할 입력값                                   |
| `id`          | 다른 step에서 `steps.<id>.outputs`로 참조할 때 쓰는 이름 |

## 실행 조건

| **이벤트**          | **실행 시점**                                             |
| :------------------ | :-------------------------------------------------------- |
| `push`              | 커밋이나 태그를 push할 때 실행하며, PR 병합도 포함한다    |
| `pull_request`      | PR을 생성하거나, 커밋을 추가하거나, 다시 열 때 실행한다   |
| `workflow_dispatch` | Actions 탭이나 GitHub CLI에서 수동으로 실행한다           |
| `schedule`          | cron 식으로 지정한 시각에 실행하며, 기본 시간대는 UTC이다 |

- `push`의 `branches`는 push된 브랜치, `pull_request`의 `branches`는 PR이 병합될 대상 브랜치를 가리킨다.
- `workflow_dispatch`와 `schedule`은 workflow 파일이 기본 브랜치에 있어야 실행된다.[^workflow-events]
- PR에 병합 충돌이 있으면 `pull_request` workflow는 실행되지 않는다.[^workflow-events]

여러 이벤트를 함께 지정할 수 있다.

```yaml
on:
  push:
    branches: [master]
    # 해당 경로의 파일이 바뀐 경우에만 실행
    paths:
      - "src/**"
  pull_request:
    branches: [develop]
  workflow_dispatch:
```

## Secrets 등록과 사용

토큰, 비밀번호, Webhook URL은 YAML에 직접 쓰지 않고 저장소의 **Settings → Secrets and variables → Actions**에 등록한다.[^actions-secrets]
GitHub CLI로도 등록할 수 있으며, 값은 실행 후 표시되는 입력란에 붙여 넣는다.

```bash
# 등록
gh secret set VERCEL_TOKEN

# 이름 목록 확인
gh secret list
```

등록한 값은 `secrets.<이름>`으로 참조하고, `env`를 거쳐 커맨드에 전달한다.

```yaml
- name: Deploy
  env:
    VERCEL_TOKEN: ${{ secrets.VERCEL_TOKEN }}
  run: vercel deploy --prebuilt --token="$VERCEL_TOKEN"
```

fork한 저장소에서 보낸 PR의 `pull_request` workflow에는 `GITHUB_TOKEN`을 제외한 secrets가 전달되지 않는다.[^workflow-events]

## 권한 설정

`permissions`에 필요한 권한만 지정하면 지정하지 않은 권한은 모두 `none`이 된다.[^workflow-syntax]
비공개 저장소에서 `actions/checkout`을 사용하는 job에는 `contents: read`를 함께 지정해야 한다.

| **작업**                  | **필요한 권한**                   |
| :------------------------ | :-------------------------------- |
| 코드 체크아웃             | `contents: read`                  |
| PR 댓글 작성              | `pull-requests: write`            |
| GitHub Pages 배포         | `pages: write`, `id-token: write` |
| `GITHUB_TOKEN` 사용 안 함 | `permissions: {}`                 |

## 용도별 설정 예시

### GitHub Pages 배포

정적 사이트를 빌드하는 job과 배포하는 job을 나누고 `needs`로 순서를 지정한다.[^pages-custom-workflows]
첫 배포 전에 저장소의 **Settings → Pages → Source**를 **GitHub Actions**로 바꾼다.

```yaml
name: Deploy to GitHub Pages

on:
  push:
    branches: [master]

permissions:
  contents: read
  pages: write
  id-token: write

# 진행 중인 배포를 끝낸 뒤 다음 배포 실행
concurrency:
  group: pages
  cancel-in-progress: false

jobs:
  build:
    runs-on: ubuntu-latest
    # package.json이 하위 폴더에 있는 경우
    defaults:
      run:
        working-directory: ./site
    steps:
      - uses: actions/checkout@v7

      - uses: actions/setup-node@v7
        with:
          node-version: 24
          cache: npm
          cache-dependency-path: site/package-lock.json

      - run: npm ci
      - run: npm run build

      - uses: actions/upload-pages-artifact@v5
        with:
          path: site/public

  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v5
```

- `working-directory`는 `run`에만 적용되므로 `cache-dependency-path`와 `path`는 저장소 루트를 기준으로 쓴다.
- Git 이력으로 문서의 작성일이나 수정일을 계산하는 사이트는 `actions/checkout`에 `fetch-depth: 0`을 지정해 전체 이력을 받는다.

### Vercel Preview 배포

`develop` 대상 PR에서 테스트를 통과하면 확인용 주소에 배포하고, 그 주소를 PR 댓글로 남긴다.
`VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`, `VERCEL_TOKEN`을 secrets에 먼저 등록한다.

```yaml
name: Deploy Preview

on:
  pull_request:
    branches: [develop]

env:
  VERCEL_ORG_ID: ${{ secrets.VERCEL_ORG_ID }}
  VERCEL_PROJECT_ID: ${{ secrets.VERCEL_PROJECT_ID }}
  VERCEL_TOKEN: ${{ secrets.VERCEL_TOKEN }}

jobs:
  test-and-deploy:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      pull-requests: write
    steps:
      - uses: actions/checkout@v7

      # package.json에 packageManager가 있으면 version 생략
      - uses: pnpm/action-setup@v6
        with:
          version: 10

      - uses: actions/setup-node@v7
        with:
          node-version: 24
          cache: pnpm

      - run: pnpm install --frozen-lockfile
      - run: pnpm test
      - run: pnpm install -g vercel@latest

      - name: Build
        run: |
          vercel pull --yes --environment=preview --token="$VERCEL_TOKEN"
          vercel build --token="$VERCEL_TOKEN"

      # 배포 주소를 다음 step에서 쓸 출력으로 저장
      - name: Deploy
        id: deploy
        run: |
          url=$(vercel deploy --prebuilt --token="$VERCEL_TOKEN")
          echo "url=$url" >> "$GITHUB_OUTPUT"

      - name: Comment PR
        uses: actions/github-script@v9
        env:
          PREVIEW_URL: ${{ steps.deploy.outputs.url }}
        with:
          script: |
            await github.rest.issues.createComment({
              ...context.repo,
              issue_number: context.issue.number,
              body: `Preview: ${process.env.PREVIEW_URL}`,
            });
```

### Vercel Production 배포

Preview 설정에서 다음 항목을 바꾸고, 프로젝트 의존성 설치, 테스트, PR 댓글 step을 제거한다.
운영 브랜치에 직접 push하는 경우가 있으면 의존성 설치와 테스트 step은 유지한다.

```yaml
name: Deploy Production

on:
  push:
    branches: [main]

# env는 Preview와 동일
jobs:
  deploy:
    runs-on: ubuntu-latest
    permissions:
      contents: read
    steps:
      # checkout, pnpm, Node.js, Vercel CLI 설치 step은 Preview와 동일
      - name: Build
        run: |
          vercel pull --yes --environment=production --token="$VERCEL_TOKEN"
          vercel build --prod --token="$VERCEL_TOKEN"

      - name: Deploy
        run: vercel deploy --prebuilt --prod --token="$VERCEL_TOKEN"
```

### AWS S3 배포

`ubuntu-latest`에 설치된 AWS CLI로 빌드 결과를 S3 버킷에 동기화한다.
아래 step을 `npm run build` 다음에 추가한다.

```yaml
- name: Deploy to S3
  env:
    AWS_S3_BUCKET: ${{ secrets.AWS_S3_BUCKET }}
    AWS_ACCESS_KEY_ID: ${{ secrets.AWS_ACCESS_KEY_ID }}
    AWS_SECRET_ACCESS_KEY: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
    AWS_REGION: ap-northeast-2
  # --delete: 빌드 결과에 없는 파일을 버킷에서 삭제
  run: aws s3 sync build "s3://$AWS_S3_BUCKET" --delete
```

### Discord 알림

push가 발생하면 Discord 채널의 Webhook URL로 메시지를 보낸다.
Webhook URL을 `DISCORD_WEBHOOK_URL`로 secrets에 등록한다.

```yaml
name: Discord Push Notification

on:
  push:
    # 모든 브랜치에서 실행하고 태그 push는 제외
    branches: ["**"]

permissions: {}

jobs:
  notify:
    runs-on: ubuntu-latest
    steps:
      - name: Send Discord notification
        env:
          DISCORD_WEBHOOK_URL: ${{ secrets.DISCORD_WEBHOOK_URL }}
          MESSAGE: "${{ github.repository }}의 ${{ github.ref_name }} 브랜치에 push되었습니다."
        run: |
          jq -n --arg content "$MESSAGE" '{content: $content}' |
            curl -fsS -H "Content-Type: application/json" -d @- "$DISCORD_WEBHOOK_URL"
```

커밋 메시지 등 이벤트의 상세 데이터는 `$GITHUB_EVENT_PATH`가 가리키는 JSON 파일에서 `jq`로 읽는다.

## Action 버전 관리

`uses`의 `@` 뒤에는 action의 버전을 지정한다.
GitHub는 Node.js 20의 지원을 중단했으므로, Node.js 24로 실행되는 버전을 사용한다.[^node20-deprecation]

| **Action**              | **사용 중인 Node.js 20 이하 버전** | **2026-12-23 최신 버전** |
| :---------------------- | :--------------------------------: | :----------------------: |
| `actions/checkout`      |             `v3`, `v4`             |           `v7`           |
| `actions/setup-node`    |                `v4`                |           `v7`           |
| `actions/github-script` |                `v7`                |           `v9`           |
| `actions/deploy-pages`  |                `v4`                |           `v5`           |

- `@master` 같은 브랜치 지정은 action의 코드가 바뀌면 실행 내용도 바뀌므로 피한다.
- 외부 제작자의 action은 전체 커밋 SHA로 고정하면 이후 태그가 변경되어도 같은 코드가 실행된다.[^actions-secure-use]

```yaml
- uses: <소유자>/<action>@<전체 커밋 SHA> # v1.2.3
```

## 실행과 문제 확인

GitHub CLI로 workflow를 수동 실행하고 결과를 확인한다.

```bash
# workflow_dispatch가 있는 workflow 실행
gh workflow run <파일명>.yml

# 최근 실행 목록
gh run list --workflow <파일명>.yml

# 실패한 step의 로그
gh run view <실행 ID> --log-failed
```

| **증상**                       | **확인 항목**                                                     |
| :----------------------------- | :---------------------------------------------------------------- |
| workflow가 실행되지 않음       | `branches`에 지정한 브랜치가 저장소에 실제로 있는지 확인한다      |
| 수동 실행 버튼이 없음          | `workflow_dispatch`가 있는 파일이 기본 브랜치에 있는지 확인한다   |
| `Resource not accessible` 오류 | `permissions`에 해당 작업의 권한이 있는지 확인한다                |
| secrets 값이 비어 있음         | 등록한 이름과 참조한 이름이 같은지, fork에서 보낸 PR인지 확인한다 |
| `npm ci` 또는 pnpm 설치 실패   | 락 파일이 커밋되어 있고 `package.json`과 일치하는지 확인한다      |

[^workflow-syntax]: [GitHub Actions workflow 문법](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax)

[^workflow-events]: [GitHub Actions 이벤트](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows)

[^actions-secrets]: [GitHub Actions secrets](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets)

[^pages-custom-workflows]: [GitHub Pages workflow](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)

[^actions-secure-use]: [GitHub Actions 보안](https://docs.github.com/en/actions/reference/security/secure-use)

[^node20-deprecation]: [Node.js 20 지원 중단 공지](https://github.blog/changelog/2025-09-19-deprecation-of-node-20-on-github-actions-runners/)
