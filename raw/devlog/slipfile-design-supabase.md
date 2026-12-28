---
title: 실시간 서비스의 Supabase Realtime 적용
description: "실시간 서비스에서 Supabase Realtime의 Presence로 입장 전 방을 확인하고 방 개설과 입장을 판정하는 방식, Broadcast로 WebRTC 연결 정보와 채팅을 전달하는 방식, 끊긴 연결의 복구와 수신 메시지 검증의 설계와 채택 근거를 정리한 문서이다."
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
modified: 2026-12-29
---

## 구현 목적

같은 방의 참여자를 확인하고, 브라우저 간 화면과 파일 공유를 시작하는 데 필요한 연결 정보를 교환하는 기능을 추가하고자 한다.
해당 기능의 원활한 구현을 위해 Supabase Realtime의 Presence, Broadcast를 적용한다.
Supabase Realtime은 같은 이름의 Realtime 채널을 구독한 클라이언트끼리 메시지와 상태를 주고받게 하는 Supabase 기능이다.

Presence는 접속자들의 최신 상태를 취합해 새 참여자에게도 현재 목록을 동기화한다.[^supabase-com-presence]
상태 변경마다 모든 구독자에게 알리므로, 갱신 빈도와 구독자 수가 늘면 동기화 부하가 증가한다.
Broadcast는 같은 Realtime 채널의 구독자에게 이벤트 메시지를 전달한다.
Broadcast의 메시지 사용량은 클라이언트가 보낸 건수와 구독자들이 받은 건수를 합산한다.[^supabase-com-realtime-messages]

이 특성에 따라 현재 목록을 공유해야 하는 참여자 상태에는 Presence를, 연결을 시작할 때 교환하는 정보에는 Broadcast를 사용하였다.
영상과 커서 위치, 파일 본문은 WebRTC로 직접 전송해 Supabase가 중계하는 데이터의 양을 줄였다.

## 요구사항

- 호스트가 새 방을 만들고 게스트가 호스트가 있는 방에 입장한다.
- 이미 사용 중인 방 코드로 새 방을 만들 수 없다.
- 게스트는 닉네임을 입력하기 전에 방의 존재 여부와 방 제목을 확인한다.
- 참여자 목록에서 호스트와 모바일 접속 여부를 구분한다.
- 호스트가 나가면 게스트에게 방 종료를 알린다.
- 화면 공유와 파일 공유의 연결 정보는 대상 참여자만 처리한다.
- 참여자 채팅은 Supabase로 전송한다.
- 연결이 일시적으로 끊기면 상태를 표시하고 자동으로 다시 참여한다.

## 환경

- Next.js 16.3.4, React 19.2.8, TypeScript ^5
- `@supabase/supabase-js` ^2.116.0, `@supabase/ssr` ^0.12.7
- 브라우저 클라이언트는 환경변수 `NEXT_PUBLIC_SUPABASE_URL`과 `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`로 생성한다.

## 기능 흐름

1. 호스트가 방을 만들면 UUID 앞 8자리를 대문자로 바꾼 방 코드가 생성되고, 닉네임과 방 제목이 `sessionStorage`에 저장된다.
2. 게스트가 메인 화면에서 방 코드를 입력하면 호스트가 있는지 조회하고, 있을 때만 입장 화면으로 이동한다.
   입장 화면은 닉네임을 입력하는 동안 호스트가 정한 방 제목을 표시한다.
3. 방 화면이 방 연결 함수를 호출하면 방 코드와 참여자 정보를 검사하고 `channel:<방 코드>`를 구독한다.
4. 구독이 끝나면 첫 `sync`에서 Presence의 호스트 목록을 읽어 입장 가능 여부를 판정한다.
5. 판정을 통과하면 `track()`으로 참여자 정보를 등록한다. Presence 목록에 본인이 있고 기준 호스트가 유효하면 입장을 확정한다.
6. 입장을 확정한 뒤 화면 공유 모듈은 `screen:`, 파일 공유 모듈은 `files:` Realtime 채널을 구독한다.
7. 호스트 쪽 모듈이 Presence에서 게스트를 찾아 offer를 Broadcast로 보내고, 게스트가 answer를 돌려보낸다.
8. 채팅 메시지는 방 상태용 Realtime 채널의 Broadcast로 전송한다.
9. 화면 이동이나 퇴장으로 컴포넌트가 해제되면 각 모듈이 구독을 해제한다.
   호스트는 구독을 해제하기 전에 게스트에게 방 종료를 알린다.

## 설계 흐름

### Presence 동기화 기반의 방 개설과 입장 판정

- **방과 Realtime 채널**: 이 문서에서 서비스의 방은 "방"(저장소는 채널로 표기하였음), Supabase의 통신 단위는 "Realtime 채널"로 구분한다.
- **Presence**: 구독자는 `track()`으로 상태를 등록하고, 전체 상태가 갱신되면 `sync` 이벤트가 발생한다.
  클라이언트마다 Presence 키로 상태를 구분한다.
- 방 코드: 메인 화면은 공백과 하이픈을 제거하고 대문자로 변환한 영문과 숫자 8자리를 검사한다. 입장 및 방 화면의 URL과 `connectChannel()`은 4~8자리(`^[A-Z0-9]{4,8}$`)를 허용한다.

방 개설과 입장은 서버 로직 없이 `channel:<방 코드>`의 Presence 상태만으로 판정한다.
구독이 끝난 뒤 첫 `sync`에서 Presence에 호스트가 있는지 읽는다.
호스트가 새 방을 개설할 때 다른 호스트가 있으면 개설을 거절한다.
단, 같은 `participantId`를 가진 호스트의 이전 접속 정보가 남아 있으면 등록을 보류하고 다음 `sync`에서 다시 검사한다.
처음 입장하는 게스트가 호스트를 찾지 못하면 기존 타이머를 해제하고 5초 뒤에 입장을 거절하도록 예약한다.
그 사이에 호스트가 없는 상태로 다시 동기화되면 해당 시점부터 5초를 다시 계산한다.

판정을 통과한 참여자는 `track()`으로 자신을 등록한다.
등록 직후와 이후의 `sync`마다 본인이 목록에 있는지 확인한 뒤, Presence 키 순으로 정렬한 첫 호스트를 기준 호스트로 삼는다.
방을 개설한 호스트가 기준 호스트와 다르면 개설에 실패한다.

```ts
async function handlePresenceSync() {
  if (isClosed || !isSubscribed || isTracking) return;
  const participants = getParticipants();
  const hosts = participants
    .filter((participant) => participant.isHost)
    .sort((first, second) => first.id.localeCompare(second.id));

  if (!isTracked) {
    const otherHosts = hosts.filter((host) => !host.isSelf);
    if (
      session.isHost &&
      otherHosts.some((host) => host.participantId === session.participantId)
    ) {
      return;
    }
    if (session.isHost && otherHosts.length > 0) {
      fail(
        new Error("이미 사용 중인 채널 코드입니다. 새 채널을 만들어 주세요."),
      );
      return;
    }
    if (!session.isHost && !hasJoined && hosts.length === 0) {
      clearTimeout(timer);
      timer = setTimeout(
        () => fail(new Error("호스트가 없는 채널에는 입장할 수 없습니다.")),
        5000,
      );
      return;
    }
    isTracking = true;
    try {
      const result = await channel.track(metadata);
      if (isClosed || !isSubscribed) return;
      if (result !== "ok") throw new Error("참여자 등록에 실패했습니다.");
      isTracked = true;
    } catch (error) {
      fail(error);
    } finally {
      isTracking = false;
    }
    if (!isClosed) void handlePresenceSync();
    return;
  }

  if (!participants.some((participant) => participant.isSelf)) return;
  const host = hosts[0];
  if (!host && hasJoined) {
    waitForHost();
    return;
  }
  if (!host || (session.isHost && !host.isSelf)) {
    fail(
      new Error(
        session.isHost
          ? "이미 사용 중인 채널 코드입니다. 새 채널을 만들어 주세요."
          : "호스트가 채널을 나갔습니다.",
      ),
    );
    return;
  }
  clearTimeout(timer);
  isWaitingForHost = false;
  hasJoined = true;
  lastState = {
    connection: "connected",
    participants,
    title: host.channelTitle || undefined,
    isEnded: false,
    error: null,
  };
  onStateChange(lastState);
}
```

두 호스트가 거의 동시에 같은 코드로 방을 만들면, 둘 다 첫 `sync`를 통과하지만 등록 뒤 정렬에서 뒤쪽 호스트가 실패한다.
판정은 `join`과 `leave` 이벤트를 쓰지 않고 `sync`의 전체 상태만 사용한다.
`join`과 `leave`는 실제 입퇴장이 없어도 상태를 동기화하는 과정에서 발생할 수 있기 때문이다.[^supabase-com-presence]
연결을 시작할 때 설정한 10초 타이머는 입장을 확정하면 해제한다.
처음 입장하는 게스트가 호스트를 찾지 못하면 앞서 설명한 5초 타이머가 이 타이머를 대체한다.

| **구성 요소**               | **책임**                                                                                                                             |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `createClient()` (브라우저) | `@supabase/ssr`의 `createBrowserClient`로 클라이언트를 생성하고 싱글턴 사용 여부를 인자로 받는다                                     |
| `connectChannel()`          | `channel:<방 코드>` 구독, Presence로 방 개설과 입장 판정, 참여자 목록과 방 제목 전달, 채팅 전송과 수신, 단절 복구와 호스트 퇴장 감지 |
| `generateChannelCode()`     | UUID 앞 8자리를 대문자로 바꾼 방 코드 생성                                                                                           |
| `ChannelView`               | `connectChannel()` 호출과 결과 보관, 입장이 확정된 뒤 영상과 파일 모듈 활성화, 단절 중에도 유지                                      |

브라우저 클라이언트는 기본적으로 싱글턴이다.
방 연결과 입장 전 조회는 호출마다 별도 클라이언트를 만들어 수명을 다른 모듈과 분리한다.

### 참여자 목록의 모바일 표시

`connectChannel()`은 연결을 시작할 때 `matchMedia("(pointer: coarse)").matches`의 결과를 `isMobile`에 기록한다.
기기 종류를 직접 식별하지 않고 기본 포인터의 정밀도를 기준으로 모바일 접속 여부를 추정한다.
`getParticipants()`는 Presence에서 읽은 값을 참여자 목록에 전달하고, `ParticipantRow`는 값이 `true`일 때 닉네임 옆에 스마트폰 아이콘을 표시한다.

`isMobile`은 선택 속성이다. 이 속성이 없는 참여자 정보도 허용하며, 속성이 있으면 값이 불리언인지 검사한다.
채팅 메시지도 같은 메타데이터를 전송하므로 수신할 때 동일한 검사 기준을 적용한다.

### 참여자 등록 없는 입장 전 조회

- **조회용 구독**: `track()`을 호출하지 않고 `channel:<방 코드>`를 구독하여 Presence 상태만 읽는 연결이다.
  다른 참여자의 목록에는 표시되지 않는다.

게스트의 방 확인은 입장 화면으로 이동하기 전에 조회용 구독으로 처리한다.
입장 판정만 사용하던 방식은 게스트가 닉네임과 아바타를 정한 뒤에야 없는 방임을 알 수 있어 메인 화면의 확인 단계로 보완되었다.
방 정보를 DB에 저장하지 않으므로, 방의 존재 여부는 Presence에 호스트가 있는지로 판단한다.

첫 `sync`에 호스트가 있으면 바로 입장 화면으로 이동한다.
호스트가 없으면 마지막 `sync`부터 1.5초 동안 다음 동기화를 기다린 뒤 존재하지 않는 방으로 안내한다.
구독에 실패하거나 10초 안에 첫 `sync`가 발생하지 않으면 조회 오류로 안내한다.

```ts
async function hasChannelHost(channelId: string): Promise<boolean> {
  const supabase = createClient(false);
  const channel = supabase.channel(`channel:${channelId}`);
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await new Promise<boolean>((resolve, reject) => {
      timer = setTimeout(
        () => reject(new Error("채널 연결 시간이 초과되었습니다.")),
        10000,
      );
      channel
        .on("presence", { event: "sync" }, () => {
          clearTimeout(timer);
          if (findHostTitle(channel) !== null) resolve(true);
          else timer = setTimeout(() => resolve(false), 1500);
        })
        .subscribe((status) => {
          if (status !== "SUBSCRIBED")
            reject(new Error(`채널 연결에 실패했습니다: ${status}`));
        });
    });
  } finally {
    clearTimeout(timer);
    closeClient(supabase, channel);
  }
}
```

입장 화면은 같은 방식으로 구독을 유지하며 `sync`마다 방 제목을 갱신한다.
호스트가 제목을 정하지 않았으면 제목 없이 입장 안내만 표시한다.

조회가 끝나면 Realtime 채널을 해제하고 `auth.dispose()`로 클라이언트를 정리한다.
`removeChannel()`만 호출하면 인증 모듈의 자동 갱신 타이머와 이벤트 리스너가 남아, 조회할 때마다 누적되기 때문이다.

조회 결과는 조회한 시점의 상태이다.
조회와 입장 사이에 호스트가 나갈 수 있으므로 입장할 때의 판정은 그대로 유지한다.
공유 링크로 입장 화면을 바로 연 게스트는 메인 화면의 확인을 거치지 않아, 없는 방이면 입장할 때 실패한다.

| **구성 요소**             | **책임**                                                     |
| ------------------------- | ------------------------------------------------------------ |
| `hasChannelHost()`        | 메인 화면에서 입력한 방 코드에 호스트가 있는지 조회          |
| `subscribeChannelTitle()` | 입장 화면에서 호스트가 정한 방 제목 구독                     |
| `findHostTitle()`         | Presence 메타데이터 검사, 키 순으로 첫 호스트의 방 제목 반환 |
| `closeClient()`           | Realtime 채널 해제와 인증 타이머, 이벤트 리스너 정리         |

### 기능별 Realtime 채널 3개와 대상 지정 Broadcast 시그널링

- **Broadcast**: 기본값에서는 보낸 클라이언트가 자기 메시지를 받지 않고(`self: false`), `send()`가 서버 응답 없이 완료된다.
  `ack: true`를 지정하면 `send()`가 서버의 수신 확인 뒤에 완료된다.[^supabase-com-broadcast]
- **시그널링**: 브라우저끼리 연결하기 위한 정보(SDP)를 주고받는 중계 과정이다.
  이 프로젝트에서는 Broadcast가 이 역할을 한다.

WebRTC는 연결 정보를 주고받는 경로를 규격에 정하지 않으므로 별도의 중계 경로가 있어야 한다.[^developer-mozilla-org-signaling-and-video-calling]

참여자 한 명은 접속할 때마다 방 상태용 `channel:`, 영상용 `screen:`, 파일용 `files:` Realtime 채널 3개를 구독한다.
Realtime 채널마다 모듈이 만든 UUID를 Presence 키로 사용한다.
영상과 파일 Realtime 채널은 `ack: true`, `self: false`로 구성하고, Presence에 호스트 여부와 연결 id를 등록한다.
연결 정보는 Broadcast payload에 보낸 사람(`from`), 받는 사람(`to`), 연결 id, SDP를 담아 보낸다.
영상과 파일 Realtime 채널은 입장이 확정된 뒤에만 열린다.
커서 위치는 파일 전송용 WebRTC 연결의 `cursor` 데이터 채널로 전송하므로 커서용 Realtime 채널을 별도로 구독하지 않는다.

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

### 방 연결을 재사용하는 채팅 Broadcast

채팅은 방 상태용 `channel:<방 코드>`의 Broadcast로 전송한다.
입장한 참여자가 이미 구독하는 Realtime 채널이므로 채팅용 구독을 추가하지 않는다.
`ack: true`로 서버의 수신 확인을 받은 뒤 보낸 사람의 화면에 메시지를 표시한다.
확인에 실패하면 안내 문구를 표시하고 입력한 내용을 복원한다.

```ts
async function sendMessage(body: string) {
  const message: ChatBroadcast = { ...metadata, from: presenceKey, body };
  const result = isTracked
    ? await channel.send({ type: "broadcast", event: "chat", payload: message })
    : "error";
  if (result !== "ok") throw new Error("메시지 전송에 실패했습니다.");
  receiveMessage(message);
}
```

메시지에는 본문과 함께 보낸 사람의 닉네임, 아바타 번호, 호스트 여부를 담는다.
호스트 여부는 채팅에서 호스트의 아바타에 왕관을 표시하는 데 사용한다.
수신 측이 Presence에서 보낸 사람을 찾는 방식은 Presence 갱신보다 먼저 도착한 메시지를 표시하지 못해 폐기되었다.
메시지는 저장하지 않으므로 입장하기 전의 대화는 표시되지 않는다.

| **구성 요소**       | **책임**                                              |
| ------------------- | ----------------------------------------------------- |
| `sendMessage()`     | 채팅 Broadcast 전송, 서버 수신 확인, 본인 메시지 표시 |
| `isChatBroadcast()` | 보낸 사람 정보와 본문의 형식, 길이 검사               |
| `ChatComposer`      | 메시지 입력, 공백 메시지 제외, 전송 실패 안내와 복원  |

### 일시 단절과 호스트 퇴장의 구분

입장한 뒤 연결이 끊기면 방 화면을 유지하고 Realtime의 자동 재연결을 기다린다.
복구되면 `track()`으로 참여자 정보를 다시 등록한다.

게스트는 호스트가 Presence에서 사라지면 30초 동안 복귀를 기다린 뒤 방 종료로 판정한다.
호스트가 나가기를 선택하면 `channel-ended` Broadcast를 보내므로 게스트에게 종료가 바로 표시된다.

| **상황**             | **게스트에게 표시되는 결과**   |
| -------------------- | ------------------------------ |
| 게스트 연결 단절     | 연결 불안정, 10초 뒤 연결 끊김 |
| 호스트 연결 단절     | 연결 불안정, 30초 뒤 방 종료   |
| 호스트의 나가기 선택 | 즉시 방 종료                   |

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
    typeof value.avatarIndex === "number" &&
    Number.isInteger(value.avatarIndex) &&
    value.avatarIndex >= 0 &&
    value.avatarIndex <= 1000 &&
    "isHost" in value &&
    typeof value.isHost === "boolean" &&
    "channelTitle" in value &&
    typeof value.channelTitle === "string" &&
    value.channelTitle.length <= 30 &&
    (!("isMobile" in value) || typeof value.isMobile === "boolean")
  );
}
```

검사 기준은 다음과 같다.

- 참여자 정보: 공백만으로 구성되지 않은 닉네임 1~20자, 방 제목 30자 이하, 참여자 ID 1~128자, 아바타 번호 0~1000의 정수, 선택 속성 `isMobile`은 불리언
- 연결 정보: 유형은 `offer` 또는 `answer`, SDP는 1~131072자, 발신자와 수신자 및 연결 ID는 각각 128자 이하
- 채팅: 보낸 사람 정보가 참여자 정보의 기준을 충족하고, 본문이 공백만 있지 않으며 500자 이하
- 방 코드: URL과 연결 함수에서 형식을 검사하며, 형식이 맞지 않으면 페이지는 `notFound()`를 호출하고 `connectChannel()`은 구독 전에 예외를 발생시킨다.

| **구성 요소**         | **책임**                                                |
| --------------------- | ------------------------------------------------------- |
| `isChannelPresence()` | Presence 메타데이터의 형식, 문자열 길이, 정수 범위 검사 |
| `isScreenSignal()`    | 영상 연결 메시지의 형식과 SDP 길이 검사                 |
| `isFileSignal()`      | 파일 연결 메시지의 형식과 SDP 길이 검사                 |

[^supabase-com-presence]: [Supabase: Presence](https://supabase.com/docs/guides/realtime/presence)

[^supabase-com-realtime-messages]: [Supabase: Realtime 메시지 사용량](https://supabase.com/docs/guides/platform/manage-your-usage/realtime-messages)

[^supabase-com-broadcast]: [Supabase: Broadcast](https://supabase.com/docs/guides/realtime/broadcast)

[^developer-mozilla-org-signaling-and-video-calling]: [MDN: Signaling and video calling](https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API/Signaling_and_video_calling)
