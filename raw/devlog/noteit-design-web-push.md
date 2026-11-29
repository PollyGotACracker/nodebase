---
title: 사용자 지정 시각의 알림 Web Push 적용
description: "사용자가 지정한 시각에 서버가 Web Push로 학습 알림을 발송하기 위한 구독 저장, 시간별 발송, 서비스 워커 알림 표시의 설계와 채택 근거를 정리한 문서이다."
type: raw
tags:
  - design
  - javascript
  - webpush
status: draft
repo: https://github.com/PollyGotACracker/project-noteit
sources:
  - id: noteit-design-pwa
    resource: noteit-design-pwa.md
    title: 학습 서비스의 설치형 웹 앱 전환
  - id: developer-mozilla-org-push-api
    resource: https://developer.mozilla.org/en-US/docs/Web/API/Push_API
    title: "MDN: Push API"
  - id: www-rfc-editor-org-rfc8292
    resource: https://www.rfc-editor.org/rfc/rfc8292
    title: "RFC 8292"
  - id: webkit-org-web-push-for-web-apps-on-ios-and-ipados
    resource: https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/
    title: "WebKit: Web Push for Web Apps on iOS and iPadOS"
  - id: github-com-web-push
    resource: https://github.com/web-push-libs/web-push
    title: "web-push"
  - id: developer-mozilla-org-shownotification
    resource: https://developer.mozilla.org/en-US/docs/Web/API/ServiceWorkerRegistration/showNotification
    title: "MDN: showNotification"
created: 2024-05-24
modified: 2026-11-29
---

# 사용자 지정 시각의 알림 Web Push 적용

## 구현 목적

웹으로 구현된 학습 서비스는 접근성이 앱보다 상대적으로 낮기 때문에 주기적으로 접속하여 반복 학습이 어렵다는 단점이 있었다.
따라서 접속하지 않은 시간에도 정해 둔 시각에 학습을 알릴 수단이 필요했다. 해당 기능은 PWA와 함께 구현이 진행되었다.

## 요구사항

- 사용자가 알림 시각을 0~23의 정수로 지정하고 변경한다.
- 서버가 지정 시각에 해당하는 구독에만 알림을 발송한다.
- 구독은 로그인한 사용자와 브라우저 단위로 저장한다.
- 설정 화면에 현재 브라우저의 구독 상태와 설정된 시각을 표시한다.
- 구독 해제 시 브라우저의 구독과 서버에 저장한 구독을 함께 제거한다.
- Push API를 지원하지 않는 브라우저에서는 설정 입력을 비활성화하고 안내 문구를 표시한다.
- 알림을 클릭하면 서비스 주소를 연다.

## 환경

- 클라이언트: React `^18.2.0`, Vite `^4.4.5`, JavaScript
- 서버: Node.js(ES Module), Express `^4.18.2`
- 저장소: MySQL(`mysql2 ^2.3.3`), Sequelize `^6.28.0`
- 발송 라이브러리: `web-push ^3.6.6`
- 스케줄러: `node-schedule ^2.1.1`
- 서비스 워커와 Push API는 HTTPS 환경을 전제로 한다.

## 데이터 흐름

구독 생성과 알림 발송은 별개의 두 경로로 진행한다.

```text
[구독 생성]
설정 화면 열림
  → 브라우저 구독 조회(권한 허용 여부 포함)
  → POST /notification/get : 저장된 구독 조회 + VAPID 공개키 수신
  → 사용자가 설정 버튼 클릭
  → pushManager.subscribe(공개키)
  → POST /notification/set : 구독(endpoint, 키 2종) + 시각 저장

[알림 발송]
매시 정각 스케줄
  → 현재 시(hour)가 같은 구독 행 조회
  → 행에서 구독 객체 복원 + 사용자 닉네임 조회
  → webpush.sendNotification(구독, JSON 페이로드)
  → 푸시 서비스 → 브라우저
  → 서비스 워커 push 이벤트 → showNotification
  → 알림 클릭 → 서비스 주소 열기
```

## 설계 흐름

### 사용자와 endpoint 단위 구독 저장

- Push API와 `PushSubscription`: 브라우저가 구독을 만들고, 서비스 워커가 `push` 이벤트로 메시지를 받는다.
  구독은 메시지를 보낼 `endpoint`와 암호화 키를 포함한다.
  `endpoint`를 아는 것만으로 메시지를 보낼 수 있으므로 비밀로 유지해야 한다.
- VAPID: 애플리케이션 서버가 자신을 식별하는 방식이다.
  서버는 P-256 곡선의 ECDSA 키 쌍을 유지하고 요청마다 비공개키로 서명한 JWT를 보낸다.
  구독 생성 시 공개키를 전달하면 구독을 해당 서버로 제한할 수 있다.

Push API는 앱이 포그라운드에 있지 않거나 로드되어 있지 않아도 서버가 보낸 메시지를 받게 한다.

구독은 로그인 사용자와 브라우저 구독의 `endpoint` 조합을 한 행으로 저장한다.
설정 화면이 열리면 클라이언트는 브라우저의 구독 존재 여부와 알림 권한을 확인한다.
구독이 있고 권한이 `granted`이면 구독 객체를, 아니면 `null`을 서버에 보낸다.
서버는 토큰의 사용자 식별자와 `endpoint`로 저장 행을 조회하고, 행의 유무와 관계없이 VAPID 공개키를 응답에 포함한다.
클라이언트는 이 공개키로 구독을 만들기 때문에, 구독 생성에 필요한 키를 응답 한 곳에서 얻는다.

구독 생성은 사용자가 설정 버튼을 누르는 핸들러에서 수행한다.
공개키는 URL-safe Base64 문자열이므로 `Uint8Array`로 변환해 `applicationServerKey`에 전달한다.
iOS의 웹 푸시는 권한 요청이 구독 버튼 탭 같은 사용자의 직접 조작에 대한 응답이어야 한다.
버튼 핸들러에서 구독을 만드는 구성은 이 조건과 일치한다.

서버의 `/set`은 사용자와 `endpoint`가 같은 행이 없으면 새로 만들고, 있으면 시각만 갱신한다.
따라서 이미 구독한 브라우저에서 시각을 바꾸고 설정 버튼을 다시 누르면 같은 행의 시각만 바뀐다.
해제는 브라우저 구독을 먼저 제거한 다음 `/delete`로 같은 `endpoint`의 행을 삭제한다.

```javascript
// 클라이언트: 설정 버튼 핸들러
const subscribe = async (vapidPublicKey, hour) => {
  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
  });
  await post("/notification/set", { subscription, hour });
};

// 서버: 사용자 + endpoint 기준 저장
router.post("/set", verifyToken, async (req, res, next) => {
  const userId = req.payload.userId;
  const {
    subscription: {
      endpoint,
      keys: { p256dh, auth },
    },
    hour,
  } = req.body;
  const where = { user_id: userId, endpoint };
  const existed = await Notification.findAll({ where });
  if (existed.length === 0) {
    await Notification.create({
      ...where,
      p256dh_key: p256dh,
      auth_key: auth,
      hour: Number(hour),
    });
  } else {
    await Notification.update({ hour: Number(hour) }, { where });
  }
  return res.json({ message: "정상적으로 알림 설정되었습니다." });
});
```

한 사용자가 여러 기기에서 구독할 수 있고 구독은 서비스 워커마다 고유하므로, 행은 `endpoint` 단위로 구분한다.
이 단위에서는 기기마다 시각을 다르게 지정할 수 있고, 한 기기의 해제가 다른 기기의 구독에 영향을 주지 않는다.

| **구성 요소**       | **책임**                                                        |
| ------------------- | --------------------------------------------------------------- |
| 알림 설정 화면      | 구독 존재와 권한 확인, 공개키 수신, 구독 생성과 해제, 시각 입력 |
| 구독 API(`/get`)    | 사용자와 `endpoint`로 저장 행 조회, VAPID 공개키 응답           |
| 구독 API(`/set`)    | 행이 없으면 생성, 있으면 시각만 갱신                            |
| 구독 API(`/delete`) | 사용자와 `endpoint`가 같은 행 삭제                              |
| 구독 테이블         | 사용자, 시각, `endpoint`, `auth` 키, `p256dh` 키 저장           |
| VAPID 설정 모듈     | 환경변수의 공개키와 비공개키를 읽어 서버 설정에 제공            |

구독 테이블의 정의는 다음과 같다.
기본 키 외에 인덱스는 지정하지 않았다.

```javascript
sequelize.define(
  "notifications",
  {
    id: { type: BIGINT, autoIncrement: true, primaryKey: true },
    user_id: { type: STRING(225), allowNull: false },
    hour: { type: INTEGER, allowNull: false }, // 값 검증: 0 미만 또는 24 초과 시 오류
    endpoint: { type: TEXT, allowNull: false },
    auth_key: { type: STRING(225), allowNull: false },
    p256dh_key: { type: STRING(225), allowNull: false },
  },
  { timestamps: false },
);
```

### 매시 정각 단일 스케줄러 발송

- `web-push`: VAPID 서명과 페이로드 암호화를 처리하는 Node.js 라이브러리이다.
  `setVapidDetails()`로 전역 VAPID 정보를 지정하고 `sendNotification()`으로 발송한다.

발송은 서버 프로세스 하나에 등록한 반복 작업이 담당한다.
서버가 포트를 열 때 `node-schedule`의 `scheduleJob("0 0 */1 * * *")`로 매시 0분 0초에 `sendWebPush()`를 호출한다.
이 표현식은 초 단위 필드를 포함한 6필드 cron이다.

`sendWebPush()`는 현재 시각의 시와 같은 `hour`를 가진 행을 한 번 조회하고, 결과가 없으면 즉시 반환한다.
각 행에서는 `endpoint`와 두 키로 구독 객체를 복원한다.
사용자 행에서 닉네임을 조회해 제목, 본문, 이동 주소를 JSON 문자열로 만든다.
이동 주소는 운영 환경에서는 환경변수의 서비스 도메인, 개발 환경에서는 로컬 개발 서버 주소이다.

VAPID 정보는 모듈이 로드될 때 `setVapidDetails()`로 한 번만 지정하며, 연락처 `subject`에는 `mailto:` 주소를 사용한다.
RFC 8292는 `subject`를 푸시 서비스 운영자가 애플리케이션 서버 운영자에게 연락하기 위한 값으로 정의한다.

```javascript
webpush.setVapidDetails(
  `mailto:${process.env.CONTACT_EMAIL}`,
  VAPID.public,
  VAPID.private,
);

export const sendWebPush = async () => {
  const currentHour = new Date().getHours();
  const rows = await Notification.findAll({ where: { hour: currentHour } });
  if (rows.length === 0) return;

  for (const row of rows) {
    const subscription = {
      endpoint: row.endpoint,
      keys: { auth: row.auth_key, p256dh: row.p256dh_key },
    };
    const user = await User.findByPk(row.user_id);
    const payload = JSON.stringify({
      title: "공부할 시간이에요!",
      body: `${user.nickname} 님!\n이 알림을 클릭해 오늘 공부를 시작해보세요!`,
      url: SERVICE_URL,
    });
    webpush.sendNotification(subscription, payload);
  }
};

// 서버 시작 시 등록
scheduleJob("0 0 */1 * * *", async () => {
  await sendWebPush();
});
```

알림 시각의 단위가 시(hour)이므로 매시 정각에 한 번 조회하면 모든 대상을 포함한다.
이 구성은 사용자별 예약을 만들지 않으므로, 구독이 생성, 변경, 삭제될 때 예약을 등록하거나 취소하는 코드가 없다.
서버가 재시작되어도 예약을 복원할 필요가 없다.
구독 정보가 모두 데이터베이스 행에 있어 스케줄러가 별도의 상태를 갖지 않는다.

| **구성 요소**  | **책임**                                                  |
| -------------- | --------------------------------------------------------- |
| 반복 작업 등록 | 서버 시작 시 매시 정각에 `sendWebPush()` 호출             |
| 발송 모듈      | 현재 시 기준 행 조회, 구독 복원, 페이로드 생성, 발송 호출 |
| VAPID 설정     | 서버 식별용 키 쌍과 연락처 지정                           |
| 푸시 서비스    | 구독의 `endpoint`로 전달된 메시지를 브라우저에 중계       |

### 서비스 워커 push 이벤트 알림 표시

브라우저에서는 서비스 워커가 필요할 때 시작되어 `push` 이벤트를 받고 알림을 표시한다.
`push` 핸들러는 페이로드를 JSON으로 파싱해 알림의 제목과 본문으로 사용하고, 원본 페이로드를 알림의 `data`에 보관한다.
`notificationclick` 핸들러는 알림을 닫고 `data`의 `url`로 새 창을 연다.

```javascript
self.addEventListener("push", (e) => {
  const data = e.data.json();
  e.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: "/logo512.png",
      data,
      requireInteraction: true,
    }),
  );
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(clients.openWindow(e.notification.data.url));
});
```

`requireInteraction: true`는 사용자가 클릭하거나 닫을 때까지 알림이 자동으로 사라지지 않게 한다.
알림의 이동 주소는 페이로드에 담겨 있어, 서버가 환경별 주소를 결정하고 서비스 워커는 주소를 알 필요가 없다.
`e.waitUntil()`은 알림 표시와 창 열기가 끝날 때까지 서비스 워커의 종료를 늦춘다.

| **구성 요소**       | **책임**                           |
| ------------------- | ---------------------------------- |
| `push` 핸들러       | 페이로드 파싱, 알림 표시           |
| `notificationclick` | 알림 닫기, `data.url`로 새 창 열기 |
