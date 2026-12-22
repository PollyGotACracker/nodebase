---
title: Rocky Linux 데스크톱 설정
description: "Rocky Linux GNOME 환경에서 모든 계정에 한글 입력기를 적용하는 방법과 계정 설명 추가, 가상머신 입력 해제 방법을 정리한 문서이다."
type: raw
tags:
  - linux
  - rocky-linux
  - gnome
  - ibus
status: draft
sources:
  - id: dconf
    resource: https://man.archlinux.org/man/dconf.7.en
    title: dconf 매뉴얼
  - id: gnome-input-sources
    resource: https://github.com/GNOME/gsettings-desktop-schemas/blob/master/schemas/org.gnome.desktop.input-sources.gschema.xml.in
    title: GNOME 입력 소스 스키마
  - id: usermod
    resource: https://man.archlinux.org/man/usermod.8.en
    title: usermod 매뉴얼
created: 2026-10-05
modified: 2026-12-23
---

# Rocky Linux 데스크톱 설정

Rocky Linux 10.2의 GNOME 데스크톱을 기준으로 한다.

## 한글 입력 설정

GNOME은 사용할 키보드 배열과 입력기를 입력 소스 목록으로 관리한다.
한글을 조합해 입력하려면 이 목록에 IBus의 한글 입력 엔진 `hangul`이 있어야 하며, 이 엔진은 `ibus-hangul` 패키지로 설치한다.

### 현재 상태 확인

한글이 입력되지 않는 계정에서 입력 소스 목록을 조회한다.

```bash
gsettings get org.gnome.desktop.input-sources sources
```

출력에 포함된 항목으로 상태를 구분한다.[^gnome-input-sources]

| **항목**             | **상태**                         |
| :------------------- | :------------------------------- |
| `('ibus', 'hangul')` | 한글 입력 엔진이 등록된 상태     |
| `('xkb', 'kr')`      | 한국어 키보드 배열이 등록된 상태 |

`('xkb', 'kr')`만 있으면 한글 입력 엔진을 추가해야 한다.

### 전체 계정 적용

GNOME 설정 저장소인 dconf의 시스템 데이터베이스에 입력 소스를 지정하고 해당 키를 잠근다.
잠긴 키는 계정별 설정보다 시스템 설정이 우선하므로 기존 계정에도 같은 값이 적용된다.[^dconf]

**적용 후에는 모든 계정에서 입력 소스 목록을 직접 변경할 수 없다.**
다른 입력 소스도 필요하면 3단계의 `sources` 목록에 함께 추가한다.

`nano`로 연 파일은 `Ctrl+O`, `Enter`로 저장하고 `Ctrl+X`로 닫는다.

1. 관리자 계정으로 전환하고 `ibus-hangul`을 설치한다. 설치 확인 메시지에는 `y`를 입력한다.

   ```bash
   su -
   dnf install ibus-hangul
   # 설치 여부 확인
   rpm -q ibus-hangul
   ```

2. dconf 프로필을 연다.

   ```bash
   nano /etc/dconf/profile/user
   ```

   기존 내용을 유지하고 다음 두 줄이 없으면 추가한다. `user-db:user`는 첫 줄에 둔다.

   ```text
   user-db:user
   system-db:local
   ```

3. 설정 폴더를 생성하고 입력 소스 설정 파일을 연다. 폴더가 이미 있으면 그대로 유지된다.

   ```bash
   mkdir -p /etc/dconf/db/local.d/locks
   nano /etc/dconf/db/local.d/90-hangul
   ```

   기존 파일이 있으면 `sources` 항목만 수정하고, 없으면 다음 내용을 작성한다.

   ```ini
   [org/gnome/desktop/input-sources]
   sources=[('ibus', 'hangul')]
   ```

4. 잠금 파일을 연다.

   ```bash
   nano /etc/dconf/db/local.d/locks/90-hangul
   ```

   기존 내용을 유지하고 다음 줄을 추가한다.

   ```text
   /org/gnome/desktop/input-sources/sources
   ```

5. 작성한 내용을 확인한다.

   ```bash
   cat /etc/dconf/profile/user
   cat /etc/dconf/db/local.d/90-hangul
   cat /etc/dconf/db/local.d/locks/90-hangul
   ```

6. 변경 사항을 데이터베이스에 반영하고 관리자 계정에서 나온다.

   ```bash
   dconf update
   exit
   ```

7. 모든 사용자가 로그아웃한 뒤 다시 로그인한다.

### 적용 결과 확인

각 계정에서 입력 소스 목록을 조회한다.

```bash
gsettings get org.gnome.desktop.input-sources sources
```

3단계에서 지정한 `sources` 값이 다음과 같이 출력되면 텍스트 입력란에서 한글이 입력되는지 확인한다.

```text
[('ibus', 'hangul')]
```

### 한글 입력기 설정

일반 사용자 계정에서 한글 입력기 설정 창을 연다.

```bash
/usr/libexec/ibus-setup-hangul
```

## 계정 설명 추가

관리자 계정으로 전환해 사용자 계정의 설명을 변경한다.
설명은 `/etc/passwd`의 주석 필드에 저장되며, 기존 설명이 있으면 새 값으로 바뀐다.[^usermod]

```bash
su -
usermod -c "<계정 설명>" <사용자 이름>
exit
```

해당 사용자 계정에서 변경한 계정 설명을 확인한다.

```bash
getent passwd <사용자 이름>
```

## 가상머신 입력 해제

가상머신이 마우스와 키보드 입력을 잡고 있을 때 `Ctrl+Alt`를 누르면 호스트로 돌아온다.

[^dconf]: [dconf 매뉴얼](https://man.archlinux.org/man/dconf.7.en)
[^gnome-input-sources]: [GNOME 입력 소스 스키마](https://github.com/GNOME/gsettings-desktop-schemas/blob/master/schemas/org.gnome.desktop.input-sources.gschema.xml.in)
[^usermod]: [usermod 매뉴얼](https://man.archlinux.org/man/usermod.8.en)
