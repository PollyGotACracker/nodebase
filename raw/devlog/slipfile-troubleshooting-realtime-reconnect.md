---
title: Supabase Realtime 단절 시 방 종료 이슈 해결
description: "Supabase Realtime 연결이 잠시 끊겼을 때 게스트가 방에서 종료되고 입장 거절과 채팅 유실이 발생한 문제의 원인과 해결 과정을 정리한 문서이다."
type: raw
tags:
  - troubleshooting
  - supabase
  - realtime
status: draft
repo: https://github.com/PollyGotACracker/project-slipfile
created: 2026-12-27
modified: 2026-12-29
---

## 증상

의도한 동작은 연결이 잠시 끊겨도 방 화면을 유지하고, 복구되면 다시 참여하는 것이다.
개발 중 테스트에서 다음 네 가지 문제가 확인되었다.

- **게스트 종료**: 호스트의 연결이 1초만 끊겨도 모든 게스트에게 방 종료 화면이 표시되었다.
- **복귀 실패**: 모든 참여자의 연결이 5초 동안 끊긴 뒤 복구되면 게스트의 입장이 거절되었다.
- **입장 거절**: 호스트가 방을 만든 직후 입장한 게스트가 15회 중 8회 거절되었다.
- **채팅 유실**: 게스트가 복구된 직후 보낸 메시지가 3회 중 2회에서 16건 중 3건과 6건 유실되었다.
  보낸 사람의 화면에는 모두 표시되었다.

## 재현

1. 호스트 1명과 게스트 2명이 각각 별도의 브라우저로 방에 입장한다.
2. 참여자별 중계 프록시에서 Supabase WebSocket 연결을 끊고 새 연결을 거부한다.
3. 1초, 5초, 15초 뒤 연결을 허용하고 각 화면의 상태와 채팅을 확인한다.

## 환경

- Next.js 16.3.4, React 19.2.8
- `@supabase/supabase-js` 2.116.0
- Windows 11, Chrome

## 원인

### 단절과 퇴장을 구분하지 않은 판정

게스트는 호스트가 Presence에서 사라지면 즉시 방 종료로 판정하였다.
Presence는 Supabase Realtime에서 접속 중인 참여자의 상태를 공유하는 기능이다.
호스트가 나갔을 때와 연결이 잠시 끊겼을 때 모두 Presence에서 사라지므로 두 상황이 구분되지 않았다.

### 첫 동기화만 사용한 입장 판정

게스트는 첫 `sync`에 호스트가 없으면 바로 입장에 실패하였다.
호스트가 방을 만든 직후에는 첫 `sync`에 호스트가 포함되지 않는 경우가 있었다.
다시 연결된 게스트도 같은 판정을 거쳐, 호스트보다 먼저 복구되면 거절되었다.

### Presence에 의존한 채팅 표시

수신 측은 메시지를 보낸 사람을 Presence에서 찾아 닉네임과 아바타를 표시하였다.
복구 직후에는 메시지가 Presence 갱신보다 먼저 도착할 수 있다.
이때 보낸 사람을 찾지 못한 메시지는 표시되지 않았다.

## 해결 흐름

### 종료 신호와 대기 시간으로 퇴장 구분

호스트가 나가기를 선택하면 방 종료를 Broadcast로 알리고, 신호 없이 사라진 호스트는 30초 동안 복귀를 기다리도록 변경하였다.
Broadcast는 같은 Realtime 채널의 구독자에게 메시지를 보내는 기능이다.
의도한 퇴장은 신호로 바로 전달되고, 신호를 보낼 수 없는 단절과 브라우저 종료는 대기 시간으로 판정된다.

```ts
async function disconnectChannel() {
  if (isClosed) return;
  isClosed = true;
  clearTimeout(timer);
  if (session.isHost && isTracked) {
    await channel
      .send({ type: "broadcast", event: "channel-ended", payload: {} })
      .catch(console.error);
  }
  const result = await supabase.removeChannel(channel);
  supabase.auth.dispose();
  if (result !== "ok") throw new Error("채널 연결 해제에 실패했습니다.");
}

function waitForHost() {
  if (isWaitingForHost || !lastState) return;
  isWaitingForHost = true;
  clearTimeout(timer);
  lastState = { ...lastState, connection: "degraded" };
  onStateChange(lastState);
  timer = setTimeout(
    () => fail(new Error("호스트가 채널을 나갔습니다."), true),
    30000,
  );
}
```

대기 중에 `sync`가 여러 번 발생해도 `isWaitingForHost`로 타이머를 한 번만 시작한다.
호스트가 새로고침하면 `sessionStorage`에 남은 세션으로 다시 접속하므로, 게스트는 방에서 나가지 않고 호스트와 다시 연결된다.

### 마지막 상태를 유지하는 재연결 대기

입장한 뒤 연결 오류나 시간 초과가 발생하면 실패로 처리하지 않고, 마지막 참여자 목록과 방 화면을 유지한다.
Supabase 클라이언트는 연결이 끊기면 구독을 자동으로 다시 시도하고, 성공하면 같은 콜백에 `SUBSCRIBED`를 전달한다.
따라서 재시도 로직을 추가하지 않고 등록 상태만 초기화하여, 다음 `sync`에서 참여자 정보를 다시 등록한다.

```ts
channel.subscribe((status) => {
  if (isClosed) return;
  if (hasJoined && (status === "CHANNEL_ERROR" || status === "TIMED_OUT")) {
    waitForReconnect();
    return;
  }
  if (status !== "SUBSCRIBED") {
    fail(new Error(`채널 연결에 실패했습니다: ${status}`));
    return;
  }
  isSubscribed = true;
});
```

끊긴 직후에는 연결 불안정 상태를, 10초 안에 복구되지 않으면 연결 끊김 상태를 표시한다.
호스트가 다시 등록할 때는 서버에 남아 있는 자신의 이전 정보를 다른 호스트로 판정하지 않도록 제외한다.

### 입장 판정의 대기 시간 추가

처음 입장하는 게스트가 호스트를 찾지 못하면 다음 `sync`를 기다리도록 5초 타이머를 설정하였다.
호스트가 없는 상태로 다시 동기화되면 그 시점부터 5초를 다시 계산한다.
이미 입장했던 게스트는 호스트가 없어도 먼저 자신을 등록하고, 이후 호스트 복귀를 기다리는 판정을 따른다.

수정 당시에는 메인 화면에서 코드 형식만 검사한 뒤 입장 화면으로 이동했다.
당시 존재하지 않는 방에 입장을 시도했을 때 거절 안내가 표시되기까지 약 5.9초가 걸렸다.
이후 메인 화면에 호스트 조회를 추가하면서 코드 입력 단계와 실제 입장 단계의 대기 시간이 달라졌다.

- 메인 화면에서 코드 입력: `hasChannelHost()`가 마지막 `sync` 이후 1.5초 동안 호스트를 찾지 못하면 입장 화면으로 이동하기 전에 안내한다.
- 공유 링크로 직접 접속하거나 조회 후 호스트가 퇴장한 경우: 실제 입장을 시도할 때 `connectChannel()`이 호스트의 Presence를 다시 검사하고, 호스트가 없으면 5초 타이머를 적용한다.

### 보낸 사람 정보를 포함한 채팅 메시지

메시지에 보낸 사람의 닉네임과 아바타 번호를 함께 담아, 수신 측이 메시지에 담긴 정보로 바로 표시하도록 변경하였다.
복구 직후처럼 Presence에 보낸 사람이 아직 없는 시점에 도착한 메시지도 표시된다.
수신한 정보는 Presence와 같은 기준으로 형식과 길이를 검사한다.

### 수정 결과와 한계

| **항목**                   | **수정 전**                      | **수정 후**                           |
| :------------------------- | :------------------------------- | :------------------------------------ |
| 호스트 1초, 5초, 15초 단절 | 게스트의 방 종료                 | 복구 후 3.9~5.6초에 모두 참여 중 표시 |
| 방 생성 직후 입장 15회     | 8회 거절                         | 0회 거절                              |
| 게스트 복구 직후 채팅      | 3회 중 2회에서 메시지 유실       | 5회 69건 중 유실 없음                 |
| 호스트의 나가기 선택       | 약 0.9초 뒤 방 종료              | 0.6~1.0초 뒤 방 종료                  |

- 호스트의 단절이 30초를 넘으면 게스트의 방은 종료된다.
- 호스트의 연결이 끊기면 화면과 카메라 공유가 중지되고, 복구된 뒤 호스트가 다시 시작해야 한다.
- 서버의 응답만 없는 상태에서는 단절 감지가 늦어진다. 채팅과 입장 판정을 수정하기 전 측정에서 연결 불안정 상태가 41.9초 뒤에 표시되었다.
- 인증이 없는 공개 Realtime 채널을 사용하므로, 방 코드를 아는 클라이언트가 방 종료 신호를 보낼 수 있다.
