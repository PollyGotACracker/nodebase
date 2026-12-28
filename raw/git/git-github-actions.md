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
  - id: vercel-github-actions
    resource: https://vercel.com/kb/guide/how-can-i-use-github-actions-with-vercel
    title: Vercel GitHub Actions 배포 안내
  - id: vercel-project-linking
    resource: https://vercel.com/docs/cli/project-linking
    title: Vercel 프로젝트 연결 문서
  - id: vercel-cli-env
    resource: https://vercel.com/docs/cli/env
    title: Vercel 환경변수 CLI 문서
  - id: vercel-git-settings
    resource: https://vercel.com/docs/project-configuration/git-settings
    title: Vercel Git 설정 문서
  - id: vercel-authentication
    resource: https://vercel.com/docs/deployment-protection/methods-to-protect-deployments/vercel-authentication
    title: Vercel Authentication 문서
  - id: vercel-generated-urls
    resource: https://vercel.com/docs/deployments/generated-urls
    title: Vercel 배포 주소 문서
  - id: github-rulesets
    resource: https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/creating-rulesets-for-a-repository
    title: GitHub ruleset 생성 문서
  - id: github-required-checks
    resource: https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/defining-the-mergeability-of-pull-requests/troubleshooting-required-status-checks
    title: GitHub 필수 상태 검사 문서
  - id: github-branch-deletion
    resource: https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/configuring-pull-request-merges/managing-the-automatic-deletion-of-branches
    title: GitHub 브랜치 자동 삭제 문서
  - id: github-oidc-aws
    resource: https://docs.github.com/en/actions/how-tos/secure-your-work/security-harden-deployments/oidc-in-aws
    title: GitHub Actions AWS OIDC 문서
created: 2026-12-23
modified: 2026-12-29
verified: 2026-12-23
---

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
| AWS OIDC 인증             | `id-token: write`                 |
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

### Vercel 배포 준비

Vercel 배포 workflow를 실행하기 전에 프로젝트 연결, 토큰, 환경변수, 접근 권한을 설정한다.

1. Vercel CLI를 설치하고 저장소 루트에서 프로젝트를 연결한다.[^vercel-project-linking]

   ```bash
   # CLI 설치
   npm install -g vercel

   # 로그인
   vercel login

   # Vercel 프로젝트 연결
   vercel link
   ```

2. 생성된 `.vercel/project.json`에서 `orgId`와 `projectId`를 확인한다.
   Git 저장소로 찾은 프로젝트를 연결하면 저장소 루트의 `.vercel/repo.json`에 저장된다.[^vercel-project-linking]

   ```json
   {
     "projectId": "prj_xxxxxxxxxxxx",
     "orgId": "org_xxxxxxxxxxxx",
     "projectName": "<프로젝트 이름>"
   }
   ```

3. Vercel의 [Account Tokens](https://vercel.com/account/tokens) 페이지에서 토큰을 발급한다.
4. `orgId`는 `VERCEL_ORG_ID`, `projectId`는 `VERCEL_PROJECT_ID`, 토큰은 `VERCEL_TOKEN`으로 GitHub secrets에 등록한다.[^vercel-github-actions]
5. 배포에 필요한 환경변수를 Vercel 프로젝트에 등록한다.[^vercel-cli-env]

   ```bash
   # 등록할 환경을 지정하고, 값은 실행 후 표시되는 입력란에 입력
   vercel env add DATABASE_URL --environment production,preview

   # 목록 확인
   vercel env ls

   # Development 환경변수를 로컬 파일로 받기
   vercel env pull
   ```

6. Vercel의 Git 연동으로도 배포되지 않도록 프로젝트의 **Settings → Git → Connected Git Repository**에서 **Disconnect**를 선택한다.[^vercel-git-settings]
7. Vercel 프로젝트에 접근 권한이 없는 팀원도 Preview 주소를 열어야 하면 프로젝트의 **Deployment Protection**에서 **Vercel Authentication**을 끈다.
   새 프로젝트에는 기본으로 켜져 있으며, 끄면 기존 배포를 포함한 모든 배포가 주소를 아는 사람에게 공개된다.[^vercel-authentication]

Preview 주소에는 계정이나 팀의 slug가 포함된다.[^vercel-generated-urls]
개인 이름이 표시되지 않게 하려면 팀 설정의 **General**에서 Team URL을 바꾼다.

### Vercel Preview 배포

`develop` 대상 PR에서 테스트를 통과하면 확인용 주소에 배포하고, 그 주소를 PR 댓글로 남긴다.
[Vercel 배포 준비](#vercel-배포-준비)의 설정을 먼저 마친다.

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
버킷 설정과 업로드 권한은 [AWS S3 정적 웹사이트 배포](../cloud/aws-s3-static-hosting.md)를 참고한다.

OIDC(OpenID Connect)를 사용하면 AWS 액세스 키를 secrets에 저장하지 않고 임시 자격 증명으로 배포할 수 있다.[^github-oidc-aws]

1. IAM에 GitHub의 OIDC 공급자를 추가한다. 공급자 URL은 `https://token.actions.githubusercontent.com`, 대상은 `sts.amazonaws.com`이다.
2. 업로드 권한이 있는 IAM 역할을 생성하고, 신뢰 정책의 `sub` 조건을 배포할 저장소와 브랜치로 제한한다.
3. 역할의 ARN은 `AWS_ROLE_ARN`, 버킷 이름은 `AWS_S3_BUCKET`으로 GitHub secrets에 등록한다.
4. 배포 job에 권한을 지정한다.

```yaml
permissions:
  contents: read
  # AWS에 전달할 OIDC 토큰 발급
  id-token: write
```

5. 아래 step을 `npm run build` 다음에 추가한다.

```yaml
- name: Configure AWS credentials
  uses: aws-actions/configure-aws-credentials@v6
  with:
    role-to-assume: ${{ secrets.AWS_ROLE_ARN }}
    aws-region: ap-northeast-2

- name: Deploy to S3
  env:
    AWS_S3_BUCKET: ${{ secrets.AWS_S3_BUCKET }}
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

## PR 병합 조건

브랜치 ruleset을 설정하면 PR에서 지정한 job이 성공해야 병합할 수 있다.
비공개 저장소의 ruleset은 GitHub Pro 이상의 요금제에서 사용할 수 있다.[^github-rulesets]

1. 저장소 **Settings**의 왼쪽 메뉴에서 **Rulesets**를 열고 **New ruleset → New branch ruleset**을 선택한다.
2. **Ruleset name**을 입력하고 **Enforcement status**를 **Active**로 바꾼다.
3. **Target branches → Add target**에서 적용할 브랜치를 지정한다. e.g. `develop`
4. **Require a pull request before merging**을 선택한다.
5. **Require status checks to pass**를 선택하고 **Add checks**에 필수 job의 이름을 추가한다.
   job에 `name`이 있으면 그 값을, 없으면 job ID를 입력한다. e.g. `test-and-deploy`
6. 병합 전에 대상 브랜치의 최신 커밋을 반영하게 하려면 **Require branches to be up to date before merging**을 선택한다.

필수 job은 해당 브랜치로 보내는 PR에서 항상 실행되는 것만 지정한다.
브랜치나 경로 조건 때문에 실행되지 않은 workflow의 job은 대기 상태로 남아 병합을 막는다.[^github-required-checks]
e.g. `main`에 push할 때만 실행되는 Production 배포 job

병합한 PR의 브랜치를 자동으로 삭제하려면 저장소의 **Settings → General → Pull Requests**에서 **Automatically delete head branches**를 선택한다.[^github-branch-deletion]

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

[^vercel-github-actions]: [Vercel GitHub Actions 배포](https://vercel.com/kb/guide/how-can-i-use-github-actions-with-vercel)

[^vercel-project-linking]: [Vercel 프로젝트 연결](https://vercel.com/docs/cli/project-linking)

[^vercel-cli-env]: [Vercel 환경변수 CLI](https://vercel.com/docs/cli/env)

[^vercel-git-settings]: [Vercel Git 설정](https://vercel.com/docs/project-configuration/git-settings)

[^vercel-authentication]: [Vercel Authentication](https://vercel.com/docs/deployment-protection/methods-to-protect-deployments/vercel-authentication)

[^vercel-generated-urls]: [Vercel 배포 주소](https://vercel.com/docs/deployments/generated-urls)

[^github-rulesets]: [GitHub ruleset 생성](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/creating-rulesets-for-a-repository)

[^github-required-checks]: [GitHub 필수 상태 검사](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/defining-the-mergeability-of-pull-requests/troubleshooting-required-status-checks)

[^github-branch-deletion]: [GitHub 브랜치 자동 삭제](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/configuring-pull-request-merges/managing-the-automatic-deletion-of-branches)

[^github-oidc-aws]: [GitHub Actions AWS OIDC](https://docs.github.com/en/actions/how-tos/secure-your-work/security-harden-deployments/oidc-in-aws)
