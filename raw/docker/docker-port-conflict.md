---
title: Docker 포트 충돌
description: "Windows에서 Docker 컨테이너의 포트를 사용할 수 없을 때 원인을 확인하고 해결하는 방법을 정리한 문서이다."
type: raw
tags:
  - docker
  - windows
  - supabase
  - troubleshooting
status: draft
sources:
  - id: docker-ps
    resource: https://docs.docker.com/reference/cli/docker/container/ls/
    title: docker container ls 공식 문서
  - id: docker-restart-policy
    resource: https://docs.docker.com/engine/containers/start-containers-automatically/
    title: Docker 컨테이너 자동 시작 공식 문서
  - id: netsh-excludedportrange
    resource: https://learn.microsoft.com/en-us/windows-server/networking/technologies/netsh/netsh-interface-portproxy
    title: netsh interface 공식 문서
  - id: winnat-port
    resource: https://medium.com/@mushti8/docker-windows-bind-an-attempt-was-made-to-access-a-socket-in-a-way-forbidden-by-its-access-fc43eca3929b
    title: Docker Windows 포트 접근 오류 해결 사례
  - id: supabase-stop
    resource: https://supabase.com/docs/reference/cli/supabase-stop
    title: supabase stop 공식 문서
created: 2026-10-09
modified: 2026-12-29
verified: 2026-12-29
---

컨테이너를 실행할 때 포트를 사용할 수 없다는 오류가 발생하면, 다른 컨테이너와 Windows 중 어느 쪽이 포트를 사용하는지 먼저 확인한다.
예시는 Supabase 로컬 DB의 기본 포트인 `54322`를 사용한다.

## 원인 확인

포트를 사용하는 컨테이너를 조회한다.[^docker-ps]

```bash
docker ps --filter "publish=54322"
```

- 컨테이너가 출력되면 [실행 중인 컨테이너 종료](#실행-중인-컨테이너-종료)를 진행한다.
- 컨테이너가 출력되지 않으면 Windows가 예약한 포트 범위를 조회한다.[^netsh-excludedportrange]

```powershell
netsh interface ipv4 show excludedportrange protocol=tcp
```

사용할 포트가 시작 포트와 끝 포트 사이에 있으면 [Windows 예약 포트 해제](#windows-예약-포트-해제)를 진행한다.
다음은 `54322`가 `54305`부터 `54404`까지의 범위에 포함된 예시이다.

```text
시작 포트    끝 포트
----------    --------
     50000       50059     *
     54205       54304
     54305       54404
```

`*`는 관리자가 직접 예약한 범위이다.

## 실행 중인 컨테이너 종료

재시작 정책이 `always`인 컨테이너는 직접 종료해도 Docker를 다시 시작하면 함께 실행된다.[^docker-restart-policy]
사용하지 않는 프로젝트의 컨테이너가 포트를 사용하고 있으면 프로젝트 단위로 종료한다.

Supabase 프로젝트는 `supabase/config.toml`의 `project_id`를 지정해 종료한다.[^supabase-stop]

```bash
npx supabase stop --project-id <project_id>
```

다른 프로젝트는 컨테이너 이름에 포함된 프로젝트명으로 조회해 종료한다.
`name` 필터는 이름의 일부만 일치해도 조회하므로 목록을 먼저 확인한다.[^docker-ps]

```bash
docker ps --filter "name=<프로젝트명>"
docker stop $(docker ps -q --filter "name=<프로젝트명>")
```

## Windows 예약 포트 해제

Hyper-V와 WinNAT은 포트 범위를 임의로 예약하며, 사용할 포트가 이 범위에 포함되면 컨테이너를 실행할 수 없다.[^winnat-port]
PowerShell을 관리자 권한으로 실행하고 WinNAT을 다시 시작하면 예약 범위가 바뀐다.

```powershell
net stop winnat
net start winnat
```

### 포트 고정

같은 문제가 반복되면 WinNAT이 중지된 동안 사용할 포트를 미리 예약한다.[^netsh-excludedportrange]
`numberofports`는 시작 포트부터 예약할 포트의 개수이다.

```powershell
net stop winnat
netsh interface ipv4 add excludedportrange protocol=tcp startport=54320 numberofports=5
net start winnat
```

예약을 해제할 때는 같은 범위를 지정한다.

```powershell
netsh interface ipv4 delete excludedportrange protocol=tcp startport=54320 numberofports=5
```

[^docker-ps]: [docker container ls](https://docs.docker.com/reference/cli/docker/container/ls/)

[^docker-restart-policy]: [Start containers automatically](https://docs.docker.com/engine/containers/start-containers-automatically/)

[^netsh-excludedportrange]: [netsh interface](https://learn.microsoft.com/en-us/windows-server/networking/technologies/netsh/netsh-interface-portproxy)

[^winnat-port]: [Docker Windows 포트 접근 오류](https://medium.com/@mushti8/docker-windows-bind-an-attempt-was-made-to-access-a-socket-in-a-way-forbidden-by-its-access-fc43eca3929b)

[^supabase-stop]: [supabase stop](https://supabase.com/docs/reference/cli/supabase-stop)
