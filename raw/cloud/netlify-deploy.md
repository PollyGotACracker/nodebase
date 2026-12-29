---
title: Netlify 배포
description: "서브모듈을 포함한 저장소를 Netlify로 배포하는 설정 절차를 정리한 문서이다."
type: raw
tags:
  - netlify
  - deploy
status: draft
created: 2025-06-27
modified: 2026-12-29
---

## 저장소 권한

비공개 서브모듈을 사용하면 Netlify의 Deploy key를 main 저장소와 서브모듈 저장소에 모두 등록한다.

1. Netlify의 `Project configuration > Developer settings > Continuous deployment > Deploy key`에서 Deploy key를 다시 생성한다.
2. 서브모듈 저장소의 `Settings > Repository > Deploy keys > Privately accessible deploy keys`에서 해당 키를 `Enable`한다. 이 키에는 write 권한을 부여하지 않아도 되며, 빌드 커맨드를 실행하는 경우도 같다.
3. main 저장소를 포함한 나머지 저장소에서도 같은 키를 `Enable`한다. 키를 서브모듈 저장소에만 등록하면 main 저장소 권한이 없어진다.

## 서브모듈 URL

배포 저장소의 `.gitmodules`에서 URL을 SSH 형식으로 수정한다.

```text
git@<호스트>:<그룹>/<저장소>
```

수정한 URL을 로컬 설정에 반영한다.

```bash
git submodule sync
```

## 배포 전 수정

- mock 서버를 활성화하는 코드를 주석 처리한다.
- 새로고침 시 404가 발생하는 SPA는 `public/_redirects` 파일에 다음 규칙을 작성한다.

```text
/*    /index.html   200
```

## 빌드 설정

`Project configuration > Developer settings > Continuous deployment > Build settings`에서 설정한다.

|     **항목**      | **값**                                                        |
| :---------------: | :------------------------------------------------------------ |
|  Base directory   | 프로젝트 경로                                                 |
| Package directory | Base directory와 다를 때만 지정                               |
|   Build command   | 빌드 커맨드(e.g. `yarn run build`)                            |
| Publish directory | Base directory 기준 경로(e.g. Base가 `frontend`이면 `dist`)   |

환경 변수는 `Environment variables > Add a variable`에서 추가한다.
