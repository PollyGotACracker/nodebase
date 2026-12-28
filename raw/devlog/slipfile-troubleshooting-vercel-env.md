---
title: Vercel 배포의 환경변수 누락 이슈 해결
description: "GitHub Actions에서 vercel pull과 vercel build로 배포한 Next.js 서비스의 번들에 환경변수 값 대신 대체 문구가 포함된 문제의 원인과 해결 과정을 정리한 문서이다."
type: raw
tags:
  - troubleshooting
  - nextjs
  - vercel
  - github-actions
status: draft
repo: https://github.com/PollyGotACracker/project-slipfile
sources:
  - id: vercel-com-sensitive-environment-variables
    resource: https://vercel.com/docs/environment-variables/sensitive-environment-variables
    title: "Vercel: Sensitive environment variables"
  - id: vercel-com-cli-env
    resource: https://vercel.com/docs/cli/env
    title: "Vercel: vercel env"
created: 2026-12-27
modified: 2026-12-27
---

## 증상

- 의도한 동작: 배포된 주소에서 방을 만들면 Supabase에 연결된다.
- 실제 동작: 방에 접속하면 브라우저에 다음 오류가 표시된다.

```text
Invalid supabaseUrl: Must be a valid HTTP or HTTPS URL.
```

로컬 환경에서는 같은 코드가 정상적으로 연결되었다.
GitHub Actions의 빌드와 배포는 preview와 production 모두 성공으로 표시되었다.

공유 URL과 QR 코드의 기준 주소가 `http://localhost:3000`으로 지정되는 문제도 배포된 번들에서 함께 확인되었다.

## 재현

1. Vercel에 `NEXT_PUBLIC_SUPABASE_URL`과 `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`를 Secret 유형으로 저장한다.
2. GitHub Actions에서 `vercel pull`, `vercel build`, `vercel deploy --prebuilt`를 차례로 실행한다.
3. 배포된 주소에서 방에 접속한다.

## 환경

- Next.js 16.3.4, `@supabase/supabase-js` 2.116.0, `@supabase/ssr` 0.12.7
- GitHub Actions `ubuntu-latest`, Node.js 22, `vercel@latest`

## 원인

### 읽을 수 없는 유형으로 저장된 환경변수

두 환경변수가 값을 다시 읽을 수 없는 Secret 유형으로 저장되어 있었다.
Vercel의 Secret은 이전 이름이 Sensitive이며, 저장한 뒤에는 새 값으로 교체할 수만 있다.[^vercel-com-sensitive-environment-variables]
`vercel env pull`은 Secret 값을 받을 수 없고 로컬에 기존 값도 없으면 대체 문구를 기록한다.[^vercel-com-cli-env]

`NEXT_PUBLIC_` 환경변수는 빌드할 때 값이 JavaScript 번들에 그대로 포함된다.
GitHub Actions에서 받은 값이 대체 문구였으므로, 배포된 번들의 Supabase 클라이언트 생성 코드에는 다음 값이 포함되었다.

```js
createBrowserClient("[SENSITIVE]", "[SENSITIVE]", { isSingleton });
```

URL 형식은 브라우저에서 클라이언트를 생성할 때 검사하므로 빌드 단계에서는 오류가 발생하지 않았다.
`[SENSITIVE]`라는 문구는 확인한 Vercel 문서에 명시되어 있지 않으며, 배포된 번들에서 확인하였다.

### 배포 환경에 없는 기준 주소

공유 URL은 `NEXT_PUBLIC_SITE_URL`을 기준으로 만들고, 값이 없으면 `http://localhost:3000`을 사용하였다.
Vercel에는 이 환경변수가 없어 배포된 서비스에서도 기본값이 사용되었다.

## 해결 흐름

### 읽을 수 있는 유형으로 환경변수 재등록

두 환경변수를 삭제하고 값을 다시 읽을 수 있는 Config 유형으로 등록하였다.
Secret은 Config로 바로 변환할 수 없으므로 삭제한 뒤 다시 추가해야 한다.[^vercel-com-cli-env]
기존 값은 다시 읽을 수 없어, 새로 등록할 값을 Supabase에서 확보하고 유효성을 확인한 뒤 삭제하였다.

```bash
# 기존 환경변수 삭제
vercel env rm <변수명> --yes

# production에 읽을 수 있는 유형으로 추가
vercel env add <변수명> production --value <값> --no-sensitive --yes

# 모든 preview 브랜치에 추가
vercel env add <변수명> preview "" --value <값> --no-sensitive --yes
```

- `--no-sensitive`: 값을 나중에 다시 읽을 수 있는 유형으로 저장한다.
- `preview ""`: 브랜치를 빈 값으로 지정하여 모든 preview에 적용한다.
  Vercel CLI 54.2.0에서 입력 없이 실행할 때 브랜치 인자를 생략하면 추가에 실패하였다.

두 값은 브라우저에 공개되는 URL과 publishable key이므로 유형을 바꾸어도 공개 범위가 달라지지 않는다.
Supabase의 secret key처럼 서버에서만 사용하는 값에는 이 방법을 적용할 수 없다.
`NEXT_PUBLIC_`을 붙인 값은 저장 유형과 관계없이 번들에 공개되므로, 이 접두어는 공개해도 되는 값에만 사용한다.

환경변수는 빌드할 때 번들에 포함되므로, 등록한 뒤 다시 빌드한 배포부터 새 값이 적용된다.
이전에 배포된 preview 주소에는 대체 문구가 남아 있어 새로고침해도 같은 오류가 발생한다.

### 접속한 주소 기준의 공유 URL 생성

`NEXT_PUBLIC_SITE_URL`이 없으면 현재 접속한 주소를 공유 URL의 기준으로 사용하도록 변경하였다.

```ts
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? window.location.origin;
const shareUrl = `${siteUrl}${getChannelPath(channelId)}`;
```

preview는 배포마다 주소가 바뀌므로 환경변수에 고정된 주소를 등록해도 올바른 공유 URL을 만들 수 없다.
이 코드는 브라우저의 `sessionStorage`에서 참여자 세션을 읽은 뒤에 실행되므로 `window`를 사용할 수 있다.

### 배포된 주소의 동작 확인

두 워크플로는 `vercel pull`, `vercel build`, `vercel deploy`를 실행하고 테스트 단계가 없어 성공 표시는 빌드와 배포의 완료를 나타낸다.
이 문제는 배포된 주소에서 방에 접속했을 때 발견되었다.
따라서 다음 두 단계로 배포 결과를 확인하였다.

1. 배포된 JavaScript 파일에서 Supabase URL과 `[SENSITIVE]` 포함 여부를 검색한다.
2. 브라우저에서 배포된 주소를 열어 방 생성과 입장을 실행한다.

수정 후 확인한 범위는 다음과 같다.

| **환경**   | **참여자**             | **확인한 동작**                                                           |
| :--------- | :--------------------- | :------------------------------------------------------------------------ |
| preview    | 호스트 1명, 게스트 2명 | 방 생성, 입장, 공유 URL, QR 코드, 채팅, 파일 다운로드, 카메라 공유, 퇴장 |
| production | 호스트 1명, 게스트 1명 | 방 생성, 입장                                                             |

[^vercel-com-sensitive-environment-variables]: [Vercel: Sensitive environment variables](https://vercel.com/docs/environment-variables/sensitive-environment-variables)
[^vercel-com-cli-env]: [Vercel: vercel env](https://vercel.com/docs/cli/env)
