---
title: journalctl 로그 확인
description: "systemd 서비스의 로그를 journalctl로 조회하고 필터링하는 커맨드를 정리한 문서이다."
type: raw
tags:
  - linux
  - systemd
  - troubleshooting
status: draft
sources:
  - id: journalctl
    resource: https://www.freedesktop.org/software/systemd/man/latest/journalctl.html
    title: journalctl 공식 문서
  - id: systemd-time
    resource: https://www.freedesktop.org/software/systemd/man/latest/systemd.time.html
    title: systemd.time 공식 문서
created: 2026-12-22
modified: 2026-12-22
---

# journalctl 로그 확인

- systemd 서비스의 로그를 `journalctl`로 확인하는 커맨드 모음이다.
- 서비스가 실행되는 서버에 SSH로 접속해 실행한다.

## 실시간 로그

- 새 로그 줄이 생기는 대로 출력한다.
- `Ctrl+C`를 누르면 출력을 끝낸다.

```bash
journalctl -u <SERVICE_NAME> -f
```

## 기간 지정

- `--since`로 조회 시작 시점을 정한다.
- `--no-pager`는 결과를 페이저 없이 터미널에 바로 출력한다.

```bash
journalctl -u <SERVICE_NAME> --since "10 min ago" --no-pager
journalctl -u <SERVICE_NAME> --since "1 hour ago" --no-pager
journalctl -u <SERVICE_NAME> --since "-3 days"
```

## 키워드 필터

- `grep -E`로 여러 키워드 중 하나가 포함된 줄만 출력한다.
- `grep -iE`는 대소문자를 구분하지 않는다.
- 줄의 로그 수준(`ERROR`, `WARNING`, `INFO`)으로 심각도를 구분한다.

```bash
journalctl -u <SERVICE_NAME> --since "10 min ago" --no-pager | grep -E "<KEYWORD_1>|<KEYWORD_2>"
journalctl -u <SERVICE_NAME> --since "-3 days" | grep -iE "error|exception"
```

## Traceback 확인

- `grep -A <N>`은 일치한 줄 뒤의 N줄을 함께 출력한다.
- 오류 로그 줄 뒤에 예외 traceback이 이어진다.
- traceback의 마지막 줄이 예외 종류와 메시지이다.
- traceback이 N줄보다 길면 `-A` 값을 늘린다.

```bash
journalctl -u <SERVICE_NAME> --since "1 hour ago" --no-pager | grep -A 20 "<ERROR_MESSAGE>"
```

## 서비스 이름 찾기

- `-u` 값이 맞지 않을 때 실제 서비스 이름을 찾는다.
- `<이름>.service` 형식의 값이 서비스 이름이다.

```bash
systemctl list-units --type=service | grep -i <KEYWORD>
```

## 시간대 차이

- `journalctl`은 서버의 로컬 시간대로 시각을 표시한다.
- GCP VM처럼 서버 시간대가 UTC이면 KST 시각에서 9시간을 뺀 시각으로 조회한다.
