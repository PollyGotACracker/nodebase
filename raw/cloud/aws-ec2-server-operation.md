---
title: AWS EC2 서버 운영
description: "AWS EC2의 Linux 서버에서 Node.js 앱을 운영할 때 필요한 시간대, 포트, nginx, PM2, 인증서 설정과 문제 해결 방법을 정리한 문서이다."
type: raw
tags:
  - aws
  - ec2
  - linux
  - nginx
  - troubleshooting
status: draft
sources:
  - id: ec2-time-zone
    resource: https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/change-time-zone-of-instance.html
    title: EC2 시간대 변경 공식 문서
  - id: security-group-rules
    resource: https://docs.aws.amazon.com/vpc/latest/userguide/security-group-rules.html
    title: AWS 보안 그룹 규칙 공식 문서
  - id: linux-ip
    resource: https://man7.org/linux/man-pages/man7/ip.7.html
    title: Linux ip(7) 매뉴얼
  - id: linux-ss
    resource: https://man7.org/linux/man-pages/man8/ss.8.html
    title: Linux ss(8) 매뉴얼
  - id: iptables-extensions
    resource: https://ipset.netfilter.org/iptables-extensions.man.html
    title: iptables-extensions 매뉴얼
  - id: nginx-proxy
    resource: https://nginx.org/en/docs/http/ngx_http_proxy_module.html
    title: nginx proxy 모듈 공식 문서
  - id: nginx-switches
    resource: https://nginx.org/en/docs/switches.html
    title: nginx 커맨드 옵션 공식 문서
  - id: express-session
    resource: https://expressjs.com/en/resources/middleware/session.html
    title: express-session 공식 문서
  - id: express-proxy
    resource: https://expressjs.com/en/guide/behind-proxies.html
    title: Express 프록시 설정 공식 문서
  - id: letsencrypt-challenge
    resource: https://letsencrypt.org/docs/challenge-types/
    title: Let's Encrypt 인증 방식 공식 문서
  - id: pm2-process
    resource: https://pm2.keymetrics.io/docs/usage/process-management/
    title: PM2 프로세스 관리 공식 문서
  - id: pm2-log
    resource: https://pm2.keymetrics.io/docs/usage/log-management/
    title: PM2 로그 관리 공식 문서
  - id: node-cli
    resource: https://nodejs.org/api/cli.html
    title: Node.js CLI 공식 문서
  - id: mysql-host-cache
    resource: https://dev.mysql.com/doc/refman/8.4/en/host-cache.html
    title: MySQL 호스트 캐시 공식 문서
created: 2024-03-22
modified: 2026-12-29
verified: 2026-12-29
---

EC2의 Linux 서버에 SSH로 접속해 Node.js 앱을 운영할 때 사용하는 설정과 커맨드이다.

## 서버 시간대 변경

EC2 인스턴스의 기본 시간대는 UTC이다.[^ec2-time-zone]
한국 시간을 기준으로 작성한 스케줄러는 서버의 시간대가 다르면 의도하지 않은 시각에 실행된다.
AWS 콘솔의 설정과 별개로 서버에서 직접 변경한다.

```bash
# 현재 시간과 시간대 확인
timedatectl

# 한국 시간으로 변경
sudo timedatectl set-timezone Asia/Seoul
```

`timedatectl`이 없는 서버에서는 시간대 파일의 링크를 변경한다.

```bash
sudo ln -sf /usr/share/zoneinfo/Asia/Seoul /etc/localtime
date
```

일반적으로 서버를 재부팅할 필요는 없다. 실행 중인 앱은 재시작한 뒤 스케줄러의 실행 시각을 확인한다.

## 외부 접속 포트

새 보안 그룹에는 인바운드 규칙이 없어 외부에서 들어오는 연결이 모두 차단된다.[^security-group-rules]
80, 443 포트를 인바운드 규칙에 추가하고, 앱이 사용하는 3000, 8080 같은 포트는 nginx나 포트 포워딩으로 연결한다.

Linux에서 1024 미만의 포트는 권한이 있는 프로세스만 사용할 수 있다.[^linux-ip]
앱을 root 권한으로 80 포트에서 직접 실행하는 대신, 일반 사용자 권한으로 3000 포트에서 실행하고 아래 방법 중 하나로 연결한다.

### nginx 프록시

nginx가 80, 443 포트의 요청을 받아 앱의 주소로 전달한다.[^nginx-proxy]
빌드 파일을 서버에서 실행하는 앱도 같은 방법으로 연결한다.
인증서를 nginx에 적용하면 사용자는 `https://`로 접속하고, 같은 서버 안의 앱은 `http://`로 실행할 수 있다.

```bash
sudo vi /etc/nginx/sites-available/<설정 파일>
```

```nginx
location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $remote_addr;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```

설정을 변경한 뒤 문법을 검사하고 적용한다.[^nginx-switches]

```bash
# 설정 문법 검사
sudo nginx -t

# 실행을 유지하면서 설정 재적용
sudo nginx -s reload

# 중단 후 재시작
sudo service nginx restart
```

### iptables 포트 포워딩

nginx를 사용하지 않을 때는 80 포트로 들어온 연결을 3000 포트로 전달한다.[^iptables-extensions]

```bash
# 현재 NAT 규칙 확인
sudo iptables -t nat -L

# 80 포트를 3000 포트로 전달
sudo iptables -t nat -A PREROUTING -p tcp --dport 80 -j REDIRECT --to-port 3000

# 전달 규칙 삭제
sudo iptables -t nat -D PREROUTING -p tcp --dport 80 -j REDIRECT --to-port 3000
```

서버의 iptables가 들어오는 연결을 차단하고 있으면 전달된 뒤의 포트인 3000을 허용한다.

```bash
sudo iptables -I INPUT -p tcp --dport 3000 -j ACCEPT
```

## 와일드카드 인증서

`*.<도메인>`으로 발급한 인증서는 `www.<도메인>`, `api.<도메인>`에 함께 적용할 수 있다.
각 하위 도메인은 DNS에 서버 주소를 별도로 등록한다.
Let's Encrypt에서 발급하려면 도메인의 DNS에 TXT 레코드를 추가하는 DNS-01 방식을 사용한다.[^letsencrypt-challenge]

## PM2 앱 실행

PM2는 Node.js 앱을 백그라운드에서 실행하고 관리하는 도구이다.[^pm2-process]
환경변수 파일은 서버의 프로젝트 폴더에서 `vim`으로 작성하고, 저장소에는 커밋하지 않는다.

```bash
# 운영 환경으로 앱 실행
NODE_ENV=production pm2 start ./bin/www.js

# 모든 앱 재시작
pm2 restart all

# 모든 앱과 PM2 종료
pm2 kill
```

## 로그 확인

```bash
# 전체 로그
pm2 logs

# 에러 로그의 마지막 30줄부터 확인
pm2 logs --err --lines 30

# nginx 에러 로그
sudo tail -f /var/log/nginx/error.log
```

`--err`는 에러 로그만 표시하고 `--lines`는 표시할 줄 수를 지정한다.[^pm2-log]

## 문제 해결

### 사용 중인 포트 확인

포트가 사용 중이라는 오류가 발생하지만 프로세스가 보이지 않으면 root 권한으로 조회한다.
`-p`는 포트를 사용하는 프로세스를 표시한다.[^linux-ss]

```bash
sudo ss -ltnp

# root 권한으로 실행한 PM2 앱 확인
sudo pm2 list
```

root와 일반 사용자의 PM2 앱 목록은 서로 다르므로 한 사용자로 통일해 실행한다.

### 프록시 연결 후 세션 유실

`cookie.secure`를 사용하는 Express 앱은 앞단의 nginx가 HTTPS 요청을 받았다는 정보를 전달받아야 세션 쿠키를 설정한다.[^express-session]
이 설정이 없으면 다음 요청에서 `req.session`에 저장한 값을 가져올 수 없다.

1. nginx 설정에 `X-Forwarded-Proto` 헤더를 추가한다.
2. Express에서 첫 번째 프록시를 신뢰하도록 설정한다.[^express-proxy]

```js
app.set("trust proxy", 1);
```

### 빌드 메모리 부족

빌드 중 `JavaScript heap out of memory` 오류가 발생하면 Node.js가 사용할 메모리의 상한을 변경한다.[^node-cli]
단위는 MiB이며 서버의 실제 메모리보다 작은 값을 지정한다.

```bash
export NODE_OPTIONS=--max-old-space-size=1200
```

### MySQL 접속 차단

`-p` 옵션을 사용하면 비밀번호를 입력해도 화면에 표시되지 않는다.

연결 오류가 반복되어 접속하는 서버의 IP가 차단되면, 차단되지 않은 위치에서 MySQL에 접속해 호스트 캐시를 비운다.[^mysql-host-cache]

```bash
mysql -u <사용자명> -p -e 'TRUNCATE TABLE performance_schema.host_cache'
```

### 서버 코드와 원격 저장소 충돌

- 서버의 커밋을 유지하면서 원격의 최신 이력을 받는 방법은 [로컬 커밋 유지 동기화](../git/git-commands.md#로컬-커밋-유지-동기화)를 참고한다.
- 서버에서 직접 수정한 내용을 버리고 원격과 같은 상태로 변경하는 방법은 [로컬 저장소를 원격 저장소 상태로 강제 동기화](../git/git-commands.md#로컬-저장소를-원격-저장소-상태로-강제-동기화)를 참고한다.

[^ec2-time-zone]: [EC2: 시간대 변경](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/change-time-zone-of-instance.html)

[^security-group-rules]: [AWS: 보안 그룹 규칙](https://docs.aws.amazon.com/vpc/latest/userguide/security-group-rules.html)

[^linux-ip]: [Linux: ip(7)](https://man7.org/linux/man-pages/man7/ip.7.html)

[^linux-ss]: [Linux: ss(8)](https://man7.org/linux/man-pages/man8/ss.8.html)

[^iptables-extensions]: [iptables-extensions](https://ipset.netfilter.org/iptables-extensions.man.html)

[^nginx-proxy]: [nginx: proxy 모듈](https://nginx.org/en/docs/http/ngx_http_proxy_module.html)

[^nginx-switches]: [nginx: 커맨드 옵션](https://nginx.org/en/docs/switches.html)

[^express-session]: [express-session](https://expressjs.com/en/resources/middleware/session.html)

[^express-proxy]: [Express: 프록시 설정](https://expressjs.com/en/guide/behind-proxies.html)

[^letsencrypt-challenge]: [Let's Encrypt: 인증 방식](https://letsencrypt.org/docs/challenge-types/)

[^pm2-process]: [PM2: 프로세스 관리](https://pm2.keymetrics.io/docs/usage/process-management/)

[^pm2-log]: [PM2: 로그 관리](https://pm2.keymetrics.io/docs/usage/log-management/)

[^node-cli]: [Node.js: CLI](https://nodejs.org/api/cli.html)

[^mysql-host-cache]: [MySQL: 호스트 캐시](https://dev.mysql.com/doc/refman/8.4/en/host-cache.html)
