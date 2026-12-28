---
title: 화면과 파일 공유에 WebRTC 적용
description: "실시간 서비스에서 호스트의 화면, 카메라 영상과 오디오의 단방향 전송, RTCDataChannel 기반 커서 공유와 파일 전송을 위한 연결 생성, SDP 교환, 데이터 채널 구성, 송신 버퍼 흐름 제어의 설계와 채택 근거를 정리한 문서이다."
type: raw
tags:
  - design
  - javascript
  - webRTC
status: draft
repo: https://github.com/PollyGotACracker/project-slipfile
sources:
  - id: developer-mozilla-org-rtcpeerconnection
    resource: https://developer.mozilla.org/en-US/docs/Web/API/RTCPeerConnection
    title: "MDN: RTCPeerConnection"
  - id: developer-mozilla-org-getdisplaymedia
    resource: https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getDisplayMedia
    title: "MDN: getDisplayMedia()"
  - id: developer-mozilla-org-getusermedia
    resource: https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia
    title: "MDN: getUserMedia()"
  - id: developer-mozilla-org-facingmode
    resource: https://developer.mozilla.org/en-US/docs/Web/API/MediaTrackConstraints/facingMode
    title: "MDN: facingMode"
  - id: developer-mozilla-org-replacetrack
    resource: https://developer.mozilla.org/en-US/docs/Web/API/RTCRtpSender/replaceTrack
    title: "MDN: replaceTrack()"
  - id: developer-mozilla-org-signaling-and-video-calling
    resource: https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API/Signaling_and_video_calling
    title: "MDN: Signaling and video calling"
  - id: developer-mozilla-org-protocols
    resource: https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API/Protocols
    title: "MDN: WebRTC protocols"
  - id: developer-mozilla-org-rtcdatachannel
    resource: https://developer.mozilla.org/en-US/docs/Web/API/RTCDataChannel
    title: "MDN: RTCDataChannel"
  - id: developer-mozilla-org-bufferedamount
    resource: https://developer.mozilla.org/en-US/docs/Web/API/RTCDataChannel/bufferedAmount
    title: "MDN: bufferedAmount"
created: 2026-11-29
modified: 2026-12-28
---

## 구현 목적

호스트의 화면과 파일을 게스트에게 공유하는 개인 프로젝트에서 비용 절감을 위해 서버의 역할을 최소화하도록 구상하였다.
따라서 화면은 실시간 영상으로 전달하고, 파일은 게스트가 수락하면 다운로드하는 기능의 구현에 WebRTC 기술을 적용하였다.

## 요구사항

- 호스트의 기기 화면 또는 카메라 영상과 오디오를 모든 게스트에게 실시간으로 전송한다.
- 호스트가 올린 파일을 게스트가 수락한 뒤 직접 전송받아 다운로드한다.
- 공유 화면을 가리키는 참여자의 커서와 닉네임을 다른 모든 참여자에게 실시간으로 표시한다.
- 영상, 커서 위치와 파일 본문은 Supabase Broadcast, Storage, 서버를 거치지 않는다.
- 연결이 끊기거나 시간이 초과되면 해당 연결과 전송만 실패 처리하고 나머지 참여자의 연결은 유지한다.

> 게스트끼리는 직접 연결하지 않으며, 게스트 간 파일 전송은 현재 고려되지 않은 상태이다.

## 환경

- Next.js 16.3.4, React 19.2.8, TypeScript ^5
- 모든 WebRTC 코드는 브라우저에서 실행되는 클라이언트 모듈이다.

## 데이터 흐름

호스트 화면 영상은 아래 순서로 전달된다.

1. 호스트가 화면 또는 카메라 공유를 시작하면 해당 영상과 오디오를 캡처하고, 새 연결 id를 Presence에 등록한다.
2. 호스트는 게스트마다 연결을 만들어 캡처한 트랙을 보내기 전용으로 추가하고 offer를 보낸다.
3. 게스트는 연결 id가 Presence의 값과 같은 offer만 받아 answer를 돌려보낸다.
4. 게스트는 수신한 영상 스트림을 `<video>`에 표시한다.
5. 호스트가 공유를 중지하거나 캡처가 끝나면 모든 영상 연결을 닫고 연결 id를 `null`로 갱신한다.

파일은 아래 순서로 전달된다.

1. 호스트는 게스트가 Presence에 나타나면 `file-control` 데이터 채널을 만들고 offer를 보낸다.
2. 제어 채널이 열리면 호스트는 보관 중인 파일마다 `offer` 메시지를 보내고, 마지막에 `files-ready`를 보낸다.
3. 게스트가 다운로드를 누르면 `accept`를 보내고, 호스트는 `file:<파일 id>` 데이터 채널로 청크를 보낸다.
4. 게스트는 청크 크기와 누적 바이트를 검증하고 진행 바이트를 제어 채널로 응답한다.
5. 게스트가 `eof`를 받고 누적 바이트가 제안 크기와 같으면 파일을 만들고 `complete`를 응답한다.
6. 파일 연결이 끊겨도 게스트가 Presence에 남아 있으면, 호스트는 3초 뒤 새 연결을 만들어 1번과 2번을 다시 진행한다.

## 설계 흐름

### 호스트에서 게스트로 향하는 단방향 영상 연결

- **`RTCPeerConnection`**: 두 브라우저 사이의 WebRTC 연결이며, 연결 생성, 유지, 종료를 담당한다.
- **Presence**: Supabase Realtime에서 참여자 상태를 공유하는 기능이다.
  이 문서에서는 호스트 여부와 연결 id(`connectionId`)를 공유하는 데 사용한다.
- **`getDisplayMedia()`**: 화면, 창 또는 일부 영역의 공유 권한을 묻고 그 내용을 `MediaStream`으로 반환한다.
  호출마다 사용자 동작과 권한 허용이 필요하고 HTTPS 환경에서만 동작한다.
  Android용 Chrome처럼 지원하지 않는 모바일 브라우저가 있으므로, 함수가 있는 브라우저에서만 화면 공유를 제공한다.
- **`getUserMedia()`**: 카메라와 마이크의 사용 권한을 묻고 영상과 음성을 `MediaStream`으로 반환한다.

WebRTC는 브라우저끼리 서버를 거치지 않고 영상, 음성, 임의의 데이터를 주고받는 표준 기술이다.

호스트는 화면이나 카메라를 한 번 캡처하고, 게스트마다 별도 연결을 만들어 같은 영상과 오디오 트랙을 보내기 전용(`sendonly`)으로 연결한다.
화면 캡처는 초당 15프레임을 희망값으로 지정하고 브라우저가 제공하는 화면 오디오를 함께 요청한다.
카메라 캡처는 마이크 음성을 함께 요청하며, 마이크가 없으면 영상만 요청한다.
브라우저의 공유 중지 버튼 등으로 캡처가 끝나면 모든 영상 연결을 닫는다.

호스트는 공유를 시작할 때마다 새 연결 id를 Presence에 등록하고, 게스트는 이 값과 같은 offer만 처리한다.
따라서 이전 공유에서 늦게 도착한 offer는 거부된다.
게스트는 offer에 answer로 응답하고 영상을 받으며, 역할이 같은 참여자의 신호는 무시한다.
Presence가 갱신될 때마다 사라진 참여자의 연결은 닫고, 새로 나타난 게스트에게는 연결을 만든다.

```ts
// 호스트: Presence에 나타난 게스트마다 영상 연결 생성
for (const [id, participant] of participants) {
  if (id === participantId || participant.isHost || peers.has(id)) continue;
  const peer = createPeer(id, connectionId);
  for (const track of stream.getTracks()) {
    peer.pc.addTransceiver(track, {
      direction: "sendonly",
      streams: [stream],
    });
  }
  void sendDescription(id, peer);
}

// 게스트: 수신한 스트림을 화면 콜백에 전달
peer.pc.ontrack = ({ track, streams }) => {
  onStream(streams[0] ?? new MediaStream([track]));
};
```

호스트 중심 구조는 호스트 한 명의 화면을 공유한다는 요구사항과, 영상이 서버를 거치지 않는다는 원칙에 따른 것이다.
게스트 수가 G, 영상 비트레이트가 R이면 호스트의 업로드 양은 `G × R`이다.
연결이 실패하면 그 연결만 닫고 오류를 표시하며, 다시 연결하지 않는다.
호스트가 공유를 중지하면 게스트의 영상 화면도 비워진다.

호스트 영상은 음소거로 재생하고, 게스트 영상은 소리와 함께 재생한다.
브라우저가 소리 있는 자동 재생을 차단하면 음소거로 재생하며, 게스트가 영상 컨트롤에서 해제한다.
호스트의 Realtime 연결이 끊기면 공유가 중지되고, 복구된 뒤 호스트가 다시 시작해야 한다.

| **구성 요소**         | **책임**                                                                                             |
| --------------------- | ---------------------------------------------------------------------------------------------------- |
| `createScreenShare()` | 호스트 화면과 카메라 캡처의 시작, 중지, 종료, 카메라 방향 전환, Presence 변화에 맞춘 게스트별 영상 연결 생성과 정리, 영상 수신 콜백 |
| `createPeer()`        | STUN 서버를 지정한 `RTCPeerConnection` 생성, 수신 영상과 연결 실패 이벤트 처리                       |
| `HostScreenPanel`     | `createScreenShare()` 생명주기 관리, `<video>` 렌더링, 공유 시작과 중지 버튼, 오류 표시              |

### 카메라 방향 선택과 전환

- **`facingMode`**: 카메라가 향하는 방향을 나타내는 값이다.
  `user`는 사용자를 향하는 전면 카메라, `environment`는 반대쪽을 향하는 후면 카메라를 가리킨다.
- **`replaceTrack()`**: 연결에서 전송 중인 트랙을 다른 트랙으로 교체하며, 대부분 SDP를 다시 교환하지 않는다.

초기 구현은 카메라를 요청할 때 방향을 지정하지 않아 어떤 카메라를 열지 브라우저가 결정하였다.
이 때문에 모바일에서는 전면 카메라만 열렸고 후면 카메라를 사용할 수 없었다.

모바일 호스트는 공유를 시작하기 전에 전면 또는 후면을 선택하고, 선택한 방향이 `getUserMedia()`의 `facingMode`로 전달된다.
전면으로 시작한 뒤 후면으로 전환하는 방식은 후면만 공유하려는 호스트의 전면 영상이 게스트에게 먼저 전송되어 폐기되었다.
`facingMode`는 필수가 아닌 희망값으로 지정하므로, 해당 방향의 카메라가 없는 기기에서는 다른 카메라가 열린다.

공유 중에 방향을 바꾸면 호스트의 영상 트랙만 새로 캡처하여 모든 게스트 연결의 트랙을 교체한다.
연결과 음성 트랙은 그대로 유지되며, 이후에 입장한 게스트도 전환된 영상을 받는다.

```ts
async function switchCamera() {
  const [previousTrack] = stream.getVideoTracks();
  const { facingMode } = previousTrack.getSettings();
  if (!facingMode) return;

  previousTrack.stop(); // 새 카메라를 열기 전에 기존 카메라 해제
  const captured = await navigator.mediaDevices.getUserMedia({
    video: { facingMode: facingMode === "user" ? "environment" : "user" },
  });
  const [track] = captured.getVideoTracks();
  stream = new MediaStream([track, ...stream.getAudioTracks()]);

  await Promise.all(
    Array.from(peers.values(), ({ pc }) =>
      pc
        .getSenders()
        .find((sender) => sender.track?.kind === "video")
        ?.replaceTrack(track),
    ),
  );
}
```

기존 카메라를 해제해야 다른 방향의 카메라를 열 수 있는 경우가 있어, 기존 트랙을 먼저 종료한 뒤 새 카메라를 요청한다.
따라서 새 카메라를 열지 못하면 이전 영상으로 돌아갈 수 없으며, 공유를 중지하고 오류를 표시한다.
트랙 설정에 방향 정보가 없는 데스크톱 웹캠과 화면 공유에서는 방향을 전환하지 않는다.

### 호스트를 거치는 커서 공유

- **데이터 채널(`RTCDataChannel`)**: 연결 위에서 임의의 데이터를 양방향으로 주고받는 통로이다.
  생성할 때 순서 보장 여부, 재전송 최대 횟수, 전송 허용 시간을 지정한다.

커서는 화면 공유 연결에 추가한 데이터 채널로 전송하고, 게스트의 커서는 호스트가 다른 게스트에게 전달한다.
화면 공유가 시작되어야 커서를 표시할 수 있으므로, 연결의 생성과 종료를 화면 공유와 함께 처리한다.

이미 구독 중인 Supabase Broadcast로 전송하는 방식은 메시지 사용량 문제로 제외되었다.
참여자 N명이 초당 20회씩 커서를 보내면 서버가 전달하는 메시지는 초당 `20 × N × (N - 1)`건으로 증가한다.
데이터 채널은 서버를 거치지 않으므로 이 사용량이 발생하지 않는다.

데이터 채널은 양쪽에서 같은 id로 생성한다.
`negotiated: true`를 지정하면 채널을 알리는 별도 이벤트 없이 양쪽이 같은 채널을 사용한다.

```ts
const cursorChannel = pc.createDataChannel("cursor", {
  negotiated: true,
  id: 0,
});

// 게스트의 커서를 받은 호스트: 보낸 사람과 색상을 지정해 다른 게스트에게 전달
function receiveCursor(id: string, peer: ScreenPeer, data: unknown) {
  const received = parseCursor(data);
  if (!received || isClosed || peers.get(id) !== peer) return;
  if (!session.isHost) {
    onCursor(received);
    return;
  }
  const cursor = { ...received, id, colorIndex: peer.colorIndex };
  onCursor(cursor);
  sendCursor(cursor, id);
}
```

호스트는 게스트가 보낸 id를 사용하지 않고, 메시지를 받은 연결의 id로 바꿔 전달한다.
따라서 게스트는 다른 참여자의 커서를 움직일 수 없다.
색상 번호도 호스트가 사용 중이지 않은 값으로 지정하므로 모든 화면에서 같은 참여자가 같은 색으로 표시된다.
색상은 8가지이며, 참여자가 더 많으면 반복된다.

커서 위치는 픽셀 대신 공유 영상의 너비와 높이에 대한 0~1의 비율로 전송한다.
영상은 비율을 유지하며 표시되므로 화면 크기에 따라 위아래나 양옆에 여백이 생긴다.
수신 측은 여백을 제외한 영상 영역에 커서를 배치하여, 화면 크기가 다른 기기에서도 같은 위치를 가리킨다.

위치는 50ms 간격으로 마지막 값만 전송한다.
송신 버퍼가 4096바이트를 넘은 연결에는 위치 전송을 생략하여 느린 연결에서 지난 위치가 쌓이지 않게 한다.
커서가 영상 밖으로 나가면 위치를 `null`로 보내고, 참여자가 나가면 호스트가 대신 `null`을 보내 커서를 제거한다.
이 메시지가 유실되면 커서가 화면에 남으므로 재전송을 제한하지 않는 기본 설정을 사용한다.

브라우저는 다른 창 위의 커서 위치를 웹 페이지에 전달하지 않는다.
따라서 호스트의 커서는 채널 화면의 영상 위에 있을 때만 게스트에게 표시된다.
영상 컨트롤의 전체 화면은 영상만 확대하므로 커서가 표시되지 않으며, 채널 화면의 전체 화면 보기 버튼을 사용해야 한다.

| **구성 요소**     | **책임**                                                              |
| ----------------- | --------------------------------------------------------------------- |
| `moveCursor()`    | 본인의 커서 위치를 50ms 간격으로 전송                                 |
| `receiveCursor()` | 받은 커서를 화면에 전달, 호스트이면 다른 게스트에게 전달              |
| `parseCursor()`   | 커서 메시지의 id, 닉네임, 색상 번호, 위치 범위 검사                   |
| `SharedCursors`   | 영상 비율에 맞춘 영역에 참여자별 커서와 닉네임 표시                   |

### ICE 후보를 포함한 SDP 단일 교환

- **시그널링**: 두 브라우저가 연결 방식을 합의하기 위해 연결 정보를 주고받는 과정이다.
  WebRTC는 전달 방법을 정하지 않으며, 이 프로젝트는 Supabase Realtime Broadcast를 사용한다.
- **SDP**: 해상도, 코덱, 암호화 같은 연결 내용을 기술하는 데이터 형식이다.
  연결을 제안하는 쪽의 SDP를 offer, 응답하는 쪽의 SDP를 answer라 한다.
- **ICE와 STUN**: ICE는 상대와 연결할 경로를 찾는 프레임워크이고, 찾은 경로를 ICE 후보라 한다.
  STUN은 공유기 뒤의 기기가 자신의 공개 주소를 알아내는 프로토콜이다.
  이 프로젝트는 공개 STUN 서버 `stun:stun.l.google.com:19302`를 사용한다.

모든 연결은 ICE 후보 수집을 최대 3초 동안 기다린 뒤, 후보가 담긴 SDP를 Broadcast 메시지 한 번으로 보낸다.
ICE 후보를 따로 보내는 메시지는 없으며, 영상 연결과 파일 연결이 같은 방식을 따른다.
3초 안에 수집이 끝나지 않으면 그때까지 수집한 후보만 보낸다.

수집 완료를 10초 동안 기다리고 초과하면 실패로 처리하는 방식은 가상 네트워크 어댑터가 있는 PC에서 연결되지 않아 폐기되었다.
해당 PC에서 STUN 후보는 0.1~0.2초에 나왔지만 수집 완료까지 약 40초가 걸렸다.
연결에 필요한 후보가 이미 있어도 완료를 기다리다 실패했으므로, 대기 시간이 지나면 수집한 후보로 연결하도록 하였다.

```ts
async function sendDescription(id: string, peer: ScreenPeer) {
  await peer.pc.setLocalDescription();
  await waitForIce(peer); // 수집 완료 또는 3초 경과
  if (isClosed || peers.get(id) !== peer || !isReady) return;
  const result = await channel.send({
    type: "broadcast",
    event: "screen-signal",
    payload: {
      from: participantId,
      to: id,
      connectionId: peer.connectionId,
      description: peer.pc.localDescription.toJSON(),
    },
  });
  if (result !== "ok") throw new Error("영상 연결 정보 전송에 실패했습니다.");
}
```

수신 측은 받은 SDP를 큐에 넣어 한 번에 하나씩 처리한다.
형식과 길이 검사를 통과한 offer와 answer만 처리한다.
게스트는 Presence 갱신 전에 도착한 offer를 보관했다가, 연결 id가 확인되면 처리한다.
offer와 answer가 같은 전송 함수를 사용하므로 양쪽의 교환 절차가 같다.

| **구성 요소**       | **책임**                                                                          |
| ------------------- | --------------------------------------------------------------------------------- |
| `sendDescription()` | 로컬 SDP 생성, ICE 수집 대기, Broadcast 전송                                      |
| `waitForIce()`      | `iceGatheringState` 완료를 최대 3초 대기, 연결 종료 처리                           |
| `enqueueSignal()`   | 수신 SDP를 `signalQueue`에 넣어 순차 처리, 역할과 `connectionId` 검사 후 SDP 적용 |
| `isScreenSignal()`  | 수신 메시지의 형식과 길이 검사                                                    |

### 제어 채널과 파일별 데이터 채널의 분리

파일 연결은 호스트와 게스트 사이의 연결 하나에 두 종류의 데이터 채널을 사용한다.
`file-control` 채널은 호스트가 연결 직후 만들고, 제안, 수락, 진행, 완료, 취소 같은 JSON 제어 메시지를 주고받는다.
게스트가 파일을 수락하면 호스트가 `file:<파일 id>` 채널을 새로 만들어 해당 파일의 청크만 보낸다.
수신 측은 라벨이나 전송 설정이 기대값과 다른 채널을 즉시 닫는다.

```ts
// 호스트: 게스트 Presence 감지 시 제어 채널 생성
attachControl(
  id,
  peer,
  peer.pc.createDataChannel("file-control", { ordered: true }),
);

// 호스트: accept 수신 후 파일 전용 채널로 전송
task.channel = peer.pc.createDataChannel(`file:${transfer.fileId}`, {
  ordered: true,
});
void sendFile(
  task.channel,
  file,
  peer.pc.sctp?.maxMessageSize ?? 16384,
  task.abort.signal,
);

// 게스트: 예상하지 않은 채널은 거부
if (
  !dataChannel.label.startsWith("file:") ||
  !transfer ||
  !task ||
  !dataChannel.ordered ||
  dataChannel.maxRetransmits !== null ||
  dataChannel.maxPacketLifeTime !== null
) {
  dataChannel.close();
  return;
}
```

파일마다 데이터 채널을 나누면 제어 메시지와 본문이 섞이지 않고, 채널을 닫는 것으로 파일 단위 취소가 끝난다.
청크에 파일 구분 헤더를 둘 필요도 없다.
호스트는 나중에 접속한 게스트에게도 제어 채널이 열릴 때 같은 파일 목록을 보내고, 빈 목록과 수신 완료를 구분하도록 마지막에 `files-ready`를 보낸다.

파일 연결의 재연결에는 횟수 제한이 없다.
게스트는 연결 id가 같아도 SDP가 다른 offer를 받으면 기존 연결을 새 연결로 교체한다.
연결이 끊겨 실패한 전송은 새 제어 채널에서 다시 제안하며, 게스트가 이미 받은 파일은 목록에 유지한다.
호스트가 새로고침하면 새 접속 id로 돌아오므로, 게스트는 받지 않은 이전 항목을 목록에서 제거한다.

파일 수와 크기는 다음과 같이 제한한다.

- 수신하는 파일 제안: UUID 형식 식별자, 255자 이하 파일명, 50 MiB 이하 크기
- 동시 수신: 한 번에 한 파일
- 목록 수: 수신 목록 64개
- 호스트 보관: 파일당 50 MiB, 총합 100 MiB, 최대 32개

| **구성 요소**                         | **책임**                                                                                          |
| ------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `createFileShare()`                   | 참여자별 `RTCPeerConnection`과 제어 채널 관리, 전송 제안·수락·거절·취소 상태 관리, 전송 목록 발행 |
| `isFileOffer()`                       | 수신한 파일 제안의 식별자, 이름, 크기 검사                                                        |
| `FileShareProvider`, `useFileShare()` | 전송 목록과 동작을 React Context로 제공, 완료 파일 다운로드 실행                                  |
| `FileTransfer`                        | 상대별 전송 상태 모델(`offered`, `sending`, `receiving`, `complete`, `rejected`, `failed`)        |

영상 연결과 파일 연결은 서로 독립되어, 호스트는 게스트 한 명당 영상용과 파일용 연결을 하나씩 가진다.

### 송신 버퍼 기준의 청크 흐름 제어

파일은 16 KiB 청크로 잘라 보내며, 송신 버퍼가 256 KiB를 넘으면 버퍼가 줄어들 때까지 다음 청크를 기다린다.
`bufferedAmount`는 `send()`로 큐에 쌓였지만 아직 전송되지 않은 바이트 수이다.
`bufferedamountlow` 이벤트는 이 값이 기준 이하로 내려갈 때 발생한다.
마지막 청크 뒤에 `eof`를 보내고, 수신 측은 누적 바이트가 제안 크기와 같을 때만 완료로 처리한다.

```ts
channel.bufferedAmountLowThreshold = BUFFER_BYTES;
const chunkBytes = Math.min(CHUNK_BYTES, maxMessageSize || CHUNK_BYTES);
for (let offset = 0; offset < file.size; offset += chunkBytes) {
  if (channel.bufferedAmount > BUFFER_BYTES) {
    await waitForChannel(channel, "bufferedamountlow", signal);
  }
  const chunk = await file.slice(offset, offset + chunkBytes).arrayBuffer();
  if (signal.aborted || channel.readyState !== "open")
    throw new Error("파일 전송이 중단되었습니다.");
  channel.send(chunk);
}
channel.send("eof");
```

수신 측은 청크가 비어 있거나 16 KiB를 넘거나 누적 바이트가 제안 크기를 넘으면 전송을 실패 처리한다.
송신과 수신 양쪽에는 30초 무응답 타이머가 있다.

| **구성 요소**      | **책임**                                                                |
| ------------------ | ----------------------------------------------------------------------- |
| `sendFile()`       | 채널이 열릴 때까지 대기, 청크 분할 전송, 송신 버퍼 대기, `eof` 전송     |
| `waitForChannel()` | `open` 또는 `bufferedamountlow` 이벤트 대기, 30초 시간 초과와 중단 처리 |
| `receiveFile()`    | 청크 크기와 누적 바이트 검증, 진행 콜백, `eof` 시 Blob 생성             |
