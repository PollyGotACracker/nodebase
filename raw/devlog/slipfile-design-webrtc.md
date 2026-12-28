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
modified: 2026-12-29
---

## 구현 목적

호스트 한 명이 자신의 화면을 여러 게스트에게 보여주고 파일을 나누어 주는 개인 프로젝트이다.
서버 비용을 줄이기 위해 영상, 커서 위치, 파일은 **WebRTC**로 브라우저끼리 직접 주고받는다.

## 요구사항

- 호스트의 화면 또는 카메라 영상과 소리를 모든 게스트에게 실시간으로 보낸다.
- 게스트는 호스트가 올린 파일을 수락한 뒤 내려받는다.
- 공유 화면을 가리키는 참여자의 커서와 닉네임을 다른 참여자에게 보여준다.
- 영상, 커서 위치, 파일 내용은 서버와 저장소를 거치지 않는다.
- 한 참여자의 연결이 실패해도 다른 참여자의 연결은 유지한다.

게스트끼리는 직접 연결하지 않으며, 게스트 사이의 파일 전송은 지원하지 않는다.

## 환경

- Next.js 16.3.4, React 19.2.8, TypeScript ^5
- WebRTC 코드는 모두 브라우저에서 실행한다.

## 용어

| **용어**              | **뜻**                                                                                          |
| :-------------------- | :---------------------------------------------------------------------------------------------- |
| `RTCPeerConnection`   | 두 브라우저 사이의 WebRTC 연결[^developer-mozilla-org-rtcpeerconnection]                        |
| 데이터 채널           | 연결 안에서 임의의 데이터를 양방향으로 주고받는 통로[^developer-mozilla-org-rtcdatachannel]     |
| SDP                   | 코덱, 암호화 등 연결 조건을 적은 데이터. 제안하는 쪽이 offer, 응답하는 쪽이 answer를 보낸다.    |
| 시그널링              | 연결하기 전에 SDP를 상대에게 전달하는 과정[^developer-mozilla-org-signaling-and-video-calling]  |
| ICE 후보              | 상대와 연결할 수 있는 네트워크 경로                                                             |
| STUN 서버             | 공유기 뒤의 기기에 공개 주소를 알려주는 서버[^developer-mozilla-org-protocols]                  |
| Presence              | Supabase Realtime의 접속자 상태 공유 기능                                                       |
| Broadcast             | Supabase Realtime의 메시지 전달 기능                                                            |

## 연결 구조

호스트는 게스트 한 명마다 연결 두 개를 만든다.

```mermaid
flowchart LR
  H[호스트]
  G[게스트]
  H -- "영상 연결: 영상, 소리" --> G
  H <-- "파일 연결: 커서, 파일" --> G
```

- **영상 연결**: 호스트에서 게스트로만 보낸다. 화면 공유를 시작할 때 만든다.
- **파일 연결**: 양방향으로 주고받는다. 게스트가 입장하면 바로 만든다.

게스트가 G명이고 영상 비트레이트가 R이면 호스트의 업로드 양은 `G × R`이므로, 게스트가 늘수록 네트워크 부담이 커진다.

## 데이터 흐름

### 화면 영상

1. 호스트가 공유를 시작하면 영상과 소리를 캡처하고, 새 연결 id를 Presence에 등록한다.
2. 호스트가 게스트마다 offer를 보낸다.
3. 게스트는 연결 id가 Presence의 값과 같은 offer에만 answer를 보낸다.
4. 게스트 화면에 영상이 표시된다.
5. 호스트가 공유를 중지하면 모든 영상 연결을 닫는다.

### 커서

1. 게스트가 공유 영상 위에서 커서를 움직이면 위치를 호스트에게 보낸다.
2. 호스트는 받은 위치를 다른 게스트에게 전달하고, 자신의 커서 위치도 게스트에게 보낸다.

### 파일

1. 호스트가 보관 중인 파일 목록을 게스트에게 보낸다.
2. 게스트가 다운로드를 누르면 수락 메시지를 보낸다.
3. 호스트가 파일을 작은 조각(청크)으로 나누어 보낸다.
4. 게스트는 받은 크기를 확인하면서 진행 상황을 알린다.
5. 전체를 받으면 파일을 만들고 완료를 알린다.

## 설계 흐름

### 게스트별 단방향 영상 연결

호스트는 화면이나 카메라를 한 번만 캡처하고, 같은 영상을 게스트별 연결에 **보내기 전용**(`sendonly`)으로 추가한다.
호스트 한 명의 화면만 공유하면 되므로 게스트가 영상을 보내는 경로는 만들지 않았다.

```ts
for (const track of stream.getTracks()) {
  peer.pc.addTransceiver(track, {
    direction: "sendonly",
    streams: [stream],
  });
}
```

캡처 방식은 다음과 같다.

- **화면**: `getDisplayMedia()`를 사용한다.[^developer-mozilla-org-getdisplaymedia] 초당 15프레임을 희망값으로 지정하고 화면 소리를 함께 요청한다. 브라우저가 이 기능을 제공할 때만 버튼을 표시한다.
- **카메라**: `getUserMedia()`를 사용한다.[^developer-mozilla-org-getusermedia] 마이크 소리를 함께 요청하며, 마이크가 없으면 영상만 요청한다.

연결 id는 공유를 시작할 때마다 새로 만든다.
게스트가 이 값을 비교하므로, 이전 공유에서 늦게 도착한 offer는 무시된다.

재생과 실패 처리는 다음과 같다.

- 호스트 화면은 음소거로, 게스트 화면은 소리와 함께 재생한다.
- 브라우저가 소리 있는 자동 재생을 막으면 음소거로 재생하고, 게스트가 직접 소리를 켠다.
- 영상 연결이 실패하면 오류를 표시하고 그 연결만 닫는다. 게스트가 접속 중이면 다음 Presence 갱신 때 다시 연결한다.
- 호스트의 Realtime 연결이 끊기면 캡처가 중지된다. 연결이 복구된 뒤 호스트가 공유를 다시 시작해야 한다.

### 모바일의 전면과 후면 카메라 선택

휴대폰과 태블릿에서는 공유를 시작하기 전에 전면 또는 후면 카메라를 고른다.
처음에는 방향을 지정하지 않았는데, 모바일에서 전면 카메라만 열려 후면 카메라를 쓸 수 없었다.
전면으로 시작한 뒤 전환하는 방식은 폐기했다. 후면만 보여주려는 호스트의 전면 영상이 게스트에게 먼저 전송되었기 때문이다.

방향은 `facingMode` 값으로 지정한다. `user`는 전면, `environment`는 후면이다.[^developer-mozilla-org-facingmode]
희망값이므로 해당 방향의 카메라가 없는 기기에서는 다른 카메라가 열린다.

공유 중에 방향을 바꾸면 연결은 유지하고 영상 트랙만 `replaceTrack()`으로 교체한다.[^developer-mozilla-org-replacetrack]

```ts
previousTrack.stop(); // 새 카메라를 열기 전에 기존 카메라 해제
const captured = await navigator.mediaDevices.getUserMedia({
  video: { facingMode: facingMode === "user" ? "environment" : "user" },
});
const [track] = captured.getVideoTracks();

for (const { pc } of peers.values()) {
  const sender = pc.getSenders().find((item) => item.track?.kind === "video");
  await sender?.replaceTrack(track);
}
```

카메라를 동시에 하나만 열 수 있는 기기가 있어 기존 카메라를 먼저 끈다.
이 때문에 새 카메라를 열지 못하면 이전 영상으로 돌아가지 못하고 공유가 중지된다.
데스크톱 웹캠처럼 방향 정보가 없는 카메라에는 전환 버튼이 없다.

### 호스트를 거치는 커서 공유

커서 위치는 파일 연결의 `cursor` 데이터 채널로 보낸다.
게스트끼리는 연결이 없으므로 호스트가 받아서 나머지 게스트에게 전달한다.

Supabase Broadcast로 보내는 방식은 메시지 사용량 때문에 제외했다.
참여자 N명이 초당 20번씩 보내면 서버가 전달하는 메시지가 초당 `20 × N × (N - 1)`건이 된다.

파일 연결은 입장할 때부터 유지되므로, 화면 공유를 껐다 켜도 커서 채널을 다시 만들지 않는다.
채널은 양쪽에서 같은 번호(`200`)로 직접 만든다.

```ts
const channel = pc.createDataChannel("cursor", {
  negotiated: true,
  id: 200,
});
```

**위치 표현**

위치는 공유 영상의 가로와 세로에 대한 0~1 비율로 보낸다.
기기마다 화면 크기가 달라 영상 주변 여백이 다르기 때문이다.
받는 쪽은 여백을 뺀 영상 영역을 기준으로 표시하므로 같은 지점을 가리킨다.

**전송 빈도**

- 내 커서는 바로 표시하고, 다른 참여자에게는 50ms 간격으로 마지막 위치만 보낸다.
- 보내지 못한 데이터가 4096바이트를 넘으면 전송을 미루고, 줄어들면 현재 커서 목록을 다시 보낸다.
- 새로 입장한 게스트에게도 현재 커서 목록을 보낸다.

**표시 규칙**

- 커서는 채널 화면의 공유 영상 위에서만 추적한다.
- 마우스가 영상을 벗어나거나 화면이 숨겨지면 커서를 지운다.
- 터치 기기에서는 손을 뗀 뒤 3초 후에 지운다.
- 참여자마다 색상이 다르며, 8명을 넘으면 색상이 반복된다.
- 본인 화면에서는 기본 마우스 모양을 유지하고 닉네임만 따라다닌다.
- 전체 화면에서도 커서가 영상 위에 표시된다.

### ICE 후보를 포함한 SDP 전송

SDP와 ICE 후보를 **한 메시지에 담아** Supabase Broadcast로 보낸다.
후보를 따로 보내는 메시지와 대기 목록이 필요 없어 교환 절차가 단순해진다.
영상 연결과 파일 연결이 같은 방식을 사용한다.

```ts
await peer.pc.setLocalDescription();
await waitForIce(peer); // 후보 수집 완료 또는 3초 경과
await channel.send({
  type: "broadcast",
  event: "screen-signal",
  payload: { from, to, connectionId, description: peer.pc.localDescription },
});
```

후보 수집은 최대 3초만 기다린다.
처음에는 10초 안에 수집이 끝나지 않으면 실패로 처리했으나, 가상 네트워크 어댑터가 있는 PC에서 연결되지 않았다.
이 PC에서는 STUN 후보가 0.1~0.2초에 나왔지만 수집 완료까지 약 40초가 걸렸다.

받는 쪽은 SDP의 형식과 길이를 검사한 뒤 하나씩 순서대로 처리한다.
STUN 서버는 공개 서버 `stun:stun.l.google.com:19302`를 사용한다.
중계 서버(TURN)는 설정하지 않았으므로 직접 경로가 없는 네트워크에서는 연결되지 않을 수 있다.

### 파일별 데이터 채널 분리

파일 연결 안에서 용도별로 데이터 채널을 나눈다.

| **채널**         | **용도**                                     |
| :--------------- | :------------------------------------------- |
| `cursor`         | 커서 위치                                    |
| `file-control`   | 파일 제안, 수락, 진행, 완료, 취소 메시지     |
| `file:<파일 id>` | 수락한 파일 한 개의 내용                     |

파일마다 채널을 따로 만들면 다음 이점이 있다.

- 제어 메시지와 파일 내용이 섞이지 않는다.
- 채널을 닫으면 그 파일만 취소된다.
- 청크에 파일 구분 정보를 넣지 않아도 된다.

게스트는 수락한 파일의 채널이 아니거나 순서 보장, 재전송 설정이 다른 채널은 바로 닫는다.

**재연결**

- 30초 안에 `file-control` 채널이 열리지 않으면 연결을 닫고 오류를 표시한다.
- 연결이 끊겨도 게스트가 접속 중이면 호스트가 3초 뒤 다시 연결한다. 횟수 제한은 없다.
- 실패한 파일은 다시 제안하고, 이미 받은 파일은 목록에 남긴다.
- 호스트가 새로고침하면 게스트 목록에서 받지 않은 이전 파일을 지운다.

**제한**

| **대상**           | **제한**                                        |
| :----------------- | :---------------------------------------------- |
| 파일 한 개         | 50 MiB 이하                                     |
| 호스트 보관        | 총 100 MiB, 최대 32개                           |
| 게스트 보관        | 받은 파일과 받는 중인 파일을 합쳐 100 MiB       |
| 게스트 동시 수신   | 1개                                             |
| 게스트 수신 목록   | 64개                                            |

게스트는 파일 제안의 식별자, 이름, 크기 형식도 검사한다.

### 송신 버퍼 기준의 흐름 제어

파일을 한꺼번에 보내면 브라우저의 송신 대기열에 데이터가 쌓인다.
대기 중인 크기(`bufferedAmount`)가 256 KiB를 넘으면 줄어들 때까지 기다린 뒤 다음 청크를 보낸다.[^developer-mozilla-org-bufferedamount]

```ts
channel.bufferedAmountLowThreshold = 256 * 1024;

for (let offset = 0; offset < file.size; offset += chunkBytes) {
  if (channel.bufferedAmount > 256 * 1024) {
    await waitForChannel(channel, "bufferedamountlow", signal);
  }
  channel.send(await file.slice(offset, offset + chunkBytes).arrayBuffer());
}
channel.send("eof"); // 전송 끝 표시
```

- 청크는 16 KiB이며, 연결이 허용하는 메시지 크기가 더 작으면 그 크기를 사용한다.
- 게스트는 받은 크기가 예정 크기와 같을 때만 완료로 처리한다.
- 크기가 넘치거나 30초 동안 응답이 없으면 전송을 실패 처리한다.

## 코드 참조

| **대상**               | **심볼**              | **파일**                                |
| :--------------------- | :-------------------- | :-------------------------------------- |
| 영상 연결              | `createScreenShare()` | `lib/screen-share.ts`                   |
| 공유 버튼과 영상 표시  | `HostScreenPanel`     | `components/channel/HostScreenPanel.tsx`  |
| 커서 송수신            | `createCursorShare()` | `lib/cursor.ts`                         |
| 커서 표시              | `SharedCursors`       | `components/channel/SharedCursors.tsx`    |
| 파일 연결과 상태 관리  | `createFileShare()`   | `lib/file-share.ts`                     |
| 청크 송수신            | `sendFile()`, `receiveFile()` | `lib/file-transfer.ts`          |
| 파일 상태 제공         | `FileShareProvider`   | `components/channel/FileShareProvider.tsx` |

[^developer-mozilla-org-rtcpeerconnection]: [MDN: RTCPeerConnection](https://developer.mozilla.org/en-US/docs/Web/API/RTCPeerConnection)
[^developer-mozilla-org-getdisplaymedia]: [MDN: getDisplayMedia()](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getDisplayMedia)
[^developer-mozilla-org-getusermedia]: [MDN: getUserMedia()](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia)
[^developer-mozilla-org-facingmode]: [MDN: facingMode](https://developer.mozilla.org/en-US/docs/Web/API/MediaTrackConstraints/facingMode)
[^developer-mozilla-org-replacetrack]: [MDN: replaceTrack()](https://developer.mozilla.org/en-US/docs/Web/API/RTCRtpSender/replaceTrack)
[^developer-mozilla-org-signaling-and-video-calling]: [MDN: Signaling and video calling](https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API/Signaling_and_video_calling)
[^developer-mozilla-org-protocols]: [MDN: WebRTC protocols](https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API/Protocols)
[^developer-mozilla-org-rtcdatachannel]: [MDN: RTCDataChannel](https://developer.mozilla.org/en-US/docs/Web/API/RTCDataChannel)
[^developer-mozilla-org-bufferedamount]: [MDN: bufferedAmount](https://developer.mozilla.org/en-US/docs/Web/API/RTCDataChannel/bufferedAmount)
