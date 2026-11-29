---
title: 실시간 서비스의 Supabase Realtime 적용
description: "실시간 서비스에서 Supabase Realtime의 Presence로 방 개설과 입장을 판정하고 Broadcast로 WebRTC 연결 정보를 전달하며 수신 메시지를 검증하는 설계와 채택 근거를 정리한 문서이다."
type: raw
tags:
  - design
  - supabase
status: draft
repo: https://github.com/PollyGotACracker/project-slipfile
sources:
  - id: supabase-com-presence
    resource: https://supabase.com/docs/guides/realtime/presence
    title: "Supabase: Presence"
  - id: supabase-com-realtime-messages
    resource: https://supabase.com/docs/guides/platform/manage-your-usage/realtime-messages
    title: "Supabase: Realtime 메시지 사용량"
  - id: supabase-com-broadcast
    resource: https://supabase.com/docs/guides/realtime/broadcast
    title: "Supabase: Broadcast"
  - id: developer-mozilla-org-signaling-and-video-calling
    resource: https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API/Signaling_and_video_calling
    title: "MDN: Signaling and video calling"
created: 2026-11-29
modified: 2026-11-29
---

# 실시간 서비스의 Supabase Realtime 적용

## 구현 목적

같은 방의 참여자를 확인하고, 브라우저 간 화면과 파일 공유를 시작하는 데 필요한 연결 정보를 교환하는 기능을 추가하고자 한다.
해당 기능의 원활한 구현을 위해 Supabase Realtime의 Presence, Broadcast를 적용한다.
Supabase Realtime은 같은 이름의 Realtime 채널을 구독한 클라이언트끼리 메시지와 상태를 주고받게 하는 Supabase 기능이다.

Presence는 접속자들의 최신 상태를 취합해 새 참여자에게도 현재 목록을 동기화한다.
상태 변경마다 모든 구독자에게 알리므로, 갱신 빈도와 구독자 수가 늘면 동기화 부하가 증가한다.
Broadcast는 같은 Realtime 채널의 구독자에게 이벤트 메시지를 전달한다.
서버의 메시지 중계량은 전송 빈도와 수신자 수에 따라 증가한다.

이 특성에 따라 현재 목록을 공유해야 하는 참여자 상태에는 Presence를, 연결을 시작할 때 교환하는 정보에는 Broadcast를 사용하였다.
영상과 파일 본문은 WebRTC로 직접 전송해 Supabase가 중계하는 데이터의 양을 줄이도록 했다.

## 요구사항

- 호스트가 새 방을 만들고 게스트가 호스트가 있는 방에 입장한다.
- 이미 사용 중인 방 코드로 새 방을 만들 수 없다.
- 호스트가 나가면 게스트에게 방 종료를 알린다.
- 화면 공유와 파일 공유의 연결 정보는 대상 참여자만 처리한다.
- 참여자 채팅은 Supabase로 전송한다.

> 채팅 입력의 Supabase 전송 코드는 아직 구현되지 않았다.

## 환경

- Next.js 16.3.4, React 19.2.8, TypeScript ^5
- `@supabase/supabase-js` ^2.116.0, `@supabase/ssr` ^0.12.7
- 브라우저 클라이언트는 환경변수 `NEXT_PUBLIC_SUPABASE_URL`과 `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`로 생성한다.

## 기능 흐름

1. 호스트가 방을 만들면 UUID 앞 8자리를 대문자로 바꾼 방 코드가 생성되고, 닉네임과 방 제목이 `sessionStorage`에 저장된다.
2. 방 화면이 방 연결 함수를 호출하면 방 코드와 참여자 정보를 검사하고 `channel:<방 코드>`를 구독한다.
3. 구독이 끝나면 첫 `sync`에서 Presence의 호스트 목록을 읽어 입장 가능 여부를 판정한다.
4. 판정을 통과하면 `track()`으로 참여자 정보를 등록하고, 다음 `sync`에서 본인이 목록에 있으면 입장을 확정한다.
5. 입장이 확정되면 화면 공유 모듈과 파일 공유 모듈이 `screen:`, `files:` Realtime 채널을 구독한다.
6. 호스트 쪽 모듈이 Presence에서 게스트를 찾아 offer를 Broadcast로 보내고, 게스트가 answer를 돌려보낸다.
7. 화면 이동이나 퇴장으로 컴포넌트가 해제되면 각 모듈이 구독을 해제한다.

## 설계 흐름

### Presence 동기화 기반의 방 개설과 입장 판정

- **방과 Realtime 채널**: 이 문서에서 서비스의 방은 "방"(저장소는 채널로 표기하였음), Supabase의 통신 단위는 "Realtime 채널"로 구분한다.
- **Presence**: 구독자는 `track()`으로 상태를 등록하고, 전체 상태가 갱신되면 `sync` 이벤트가 발생한다.
  클라이언트마다 Presence 키로 상태를 구분한다.
- 방 코드: 영문 대문자와 숫자 4~8자리(`^[A-Z0-9]{4,8}$`)

방 개설과 입장은 서버 로직 없이 `channel:<방 코드>`의 Presence 상태만으로 판정한다.
구독이 끝난 뒤 첫 `sync`에서 Presence에 호스트가 있는지 읽는다.
호스트가 방을 만들 때 이미 호스트가 있으면 실패하고, 게스트가 입장할 때 호스트가 없으면 실패한다.
통과한 참여자는 `track()`으로 자신의 정보를 등록한다.
등록 뒤 `sync`에서는 호스트 목록을 Presence 키 순으로 정렬해 첫 호스트를 기준 호스트로 삼고, 방을 만든 호스트가 기준 호스트가 아니면 실패한다.

```ts
async function handlePresenceSync() {
  if (isClosed || !isSubscribed || isTracking) return;
  const participants = getParticipants();
  const hosts = participants
    .filter((participant) => participant.isHost)
    .sort((first, second) => first.id.localeCompare(second.id));

  if (!isTracked) {
    if (session.isHost ? hosts.length > 0 : hosts.length === 0) {
      fail(
        new Error(
          session.isHost
            ? "이미 사용 중인 채널 코드입니다."
            : "호스트가 없는 채널에는 입장할 수 없습니다.",
        ),
      );
      return;
    }
    isTracking = true;
    const result = await channel.track(metadata);
    if (result !== "ok") throw new Error("참여자 등록에 실패했습니다.");
    isTracked = true;
    void handlePresenceSync();
    return;
  }
  const host = hosts[0];
  if (!host || (session.isHost && !host.isSelf)) {
    fail(
      new Error(
        session.isHost
          ? "이미 사용 중인 채널 코드입니다."
          : "호스트가 채널을 나갔습니다.",
      ),
      hasJoined && !session.isHost,
    );
    return;
  }
  onStateChange({
    connection: "connected",
    participants,
    title: host.channelTitle || undefined,
    isEnded: false,
    error: null,
  });
}
```

두 호스트가 거의 동시에 같은 코드로 방을 만들면, 둘 다 첫 `sync`를 통과하지만 등록 뒤 정렬에서 뒤쪽 호스트가 실패한다.
판정은 `join`과 `leave` 이벤트를 쓰지 않고 `sync`의 전체 상태만 사용한다.
`join`과 `leave`는 실제 입퇴장이 없어도 발생할 수 있기 때문이다.
구독 후 10초 안에 입장이 확정되지 않으면 연결 시간 초과로 실패한다.

| **구성 요소**               | **책임**                                                                                               |
| --------------------------- | ------------------------------------------------------------------------------------------------------ |
| `createClient()` (브라우저) | `@supabase/ssr`의 `createBrowserClient`로 클라이언트를 생성하고 싱글턴 사용 여부를 인자로 받는다       |
| `connectChannel()`          | `channel:<방 코드>` 구독, Presence로 방 개설과 입장 판정, 참여자 목록과 방 제목 전달, 호스트 퇴장 감지 |
| `generateChannelCode()`     | UUID 앞 8자리를 대문자로 바꾼 방 코드 생성                                                             |
| `ChannelView`               | `connectChannel()` 호출과 결과 보관, 연결 상태가 `connected`일 때만 영상과 파일 모듈 활성화            |

브라우저 클라이언트는 기본적으로 싱글턴이며, 방 연결만 별도 클라이언트를 만들어 수명을 다른 모듈과 분리한다.

### 기능별 Realtime 채널 3개와 대상 지정 Broadcast 시그널링

- **Broadcast**: 기본값에서는 보낸 클라이언트가 자기 메시지를 받지 않고(`self: false`), `send()`가 서버 응답 없이 완료된다.
  `ack: true`를 지정하면 `send()`가 서버의 수신 확인 뒤에 완료된다.
- **시그널링**: 브라우저끼리 연결하기 위한 정보(SDP)를 주고받는 중계 과정이다.
  이 프로젝트에서는 Broadcast가 이 역할을 한다.

WebRTC는 연결 정보를 주고받는 경로를 규격에 정하지 않으므로 별도의 중계 경로가 있어야 한다.

참여자 한 명은 접속할 때마다 방 상태용 `channel:`, 영상용 `screen:`, 파일용 `files:` Realtime 채널 3개를 구독한다.
Realtime 채널마다 모듈이 만든 UUID를 Presence 키로 사용한다.
영상과 파일 Realtime 채널은 `ack: true`, `self: false`로 구성하고, Presence에 호스트 여부와 연결 id를 등록한다.
연결 정보는 Broadcast payload에 보낸 사람(`from`), 받는 사람(`to`), 연결 id, SDP를 담아 보낸다.
영상과 파일 Realtime 채널은 입장이 확정된 뒤에만 열린다.

```ts
const channel = supabase.channel(`screen:${channelId}`, {
  config: {
    presence: { key: participantId },
    broadcast: { ack: true, self: false },
  },
});

channel
  .on("presence", { event: "sync" }, handlePresenceSync)
  .on("broadcast", { event: "screen-signal" }, ({ payload }) => {
    if (!isScreenSignal(payload) || payload.to !== participantId) return;
    // offer는 Presence 확인 후 처리하도록 보관, answer는 즉시 큐에 추가
  })
  .subscribe(async (status) => {
    if (status !== "SUBSCRIBED") return;
    await channel.track({ isHost: session.isHost, connectionId });
  });

const result = await channel.send({
  type: "broadcast",
  event: "screen-signal",
  payload: { from: participantId, to: id, connectionId, description },
});
if (result !== "ok") throw new Error("영상 연결 정보 전송에 실패했습니다.");
```

`ack: true`는 Supabase 서버의 수신 확인이며, 상대 브라우저의 처리 여부는 알리지 않는다.
그래서 게스트는 offer의 연결 id가 Presence의 값과 같을 때만 처리하고, 확인되지 않으면 보관했다가 다음 `sync`에서 다시 확인한다.
`to` 필드는 모든 구독자에게 전달된 메시지를 수신 측이 필터링하는 값이다.
수신 측은 `to`가 자신이 아니거나 상대의 호스트 여부가 자신과 같으면 메시지를 버린다.

| **구성 요소**         | **책임**                                                                                           |
| --------------------- | -------------------------------------------------------------------------------------------------- |
| `createScreenShare()` | `screen:<방 코드>` 구독, Presence로 호스트 여부와 영상 연결 id 공유, Broadcast로 연결 정보 전달    |
| `createFileShare()`   | `files:<방 코드>` 구독, Presence로 호스트 여부와 닉네임과 연결 id 공유, Broadcast로 연결 정보 전달 |

### 공개 채널 사용과 수신 메시지의 클라이언트 검증

- **공개 채널과 비공개 채널**: 공개 채널은 누구나 구독하고, 비공개 채널은 인증된 클라이언트만 구독한다.
  비공개 채널에는 `realtime.messages` 테이블의 RLS(행 수준 보안) 정책이 필요하다.

세 Realtime 채널은 모두 `private` 옵션 없는 공개 채널이므로, 방 코드를 아는 클라이언트는 누구나 구독한다.
로그인 없이 링크나 QR 코드로 입장하는 서비스이므로 인증이 필요한 비공개 채널을 쓰지 않았다.
수신한 외부 입력은 사용 전에 타입 가드로 형식과 길이를 검사한다.

```ts
function isChannelPresence(value: unknown): value is ChannelPresence {
  if (typeof value !== "object" || value === null) return false;
  return (
    "participantId" in value &&
    typeof value.participantId === "string" &&
    value.participantId.length > 0 &&
    value.participantId.length <= 128 &&
    "nickname" in value &&
    typeof value.nickname === "string" &&
    value.nickname.trim().length > 0 &&
    value.nickname.length <= 20 &&
    "avatarIndex" in value &&
    Number.isInteger(value.avatarIndex) &&
    "isHost" in value &&
    typeof value.isHost === "boolean" &&
    "channelTitle" in value &&
    typeof value.channelTitle === "string" &&
    value.channelTitle.length <= 30
  );
}
```

검사 기준은 다음과 같다.

- 참여자 정보: 닉네임 20자, 방 제목 30자, 참여자 id 128자 이하
- 연결 정보: 유형이 `offer` 또는 `answer`이고 SDP가 1자 이상 131072자 이하, 보낸 사람·받는 사람·연결 id가 128자 이하
- 방 코드: 형식이 맞지 않으면 연결 전에 예외 발생

| **구성 요소**         | **책임**                                                |
| --------------------- | ------------------------------------------------------- |
| `isChannelPresence()` | Presence 메타데이터의 형식, 문자열 길이, 정수 범위 검사 |
| `isScreenSignal()`    | 영상 연결 메시지의 형식과 SDP 길이 검사                 |
| `isFileSignal()`      | 파일 연결 메시지의 형식과 SDP 길이 검사                 |
