---
title: 화면과 파일 공유에 WebRTC 적용
description: "실시간 서비스에서 호스트 화면 영상의 단방향 전송과 RTCDataChannel 기반 파일 전송을 위한 연결 생성, SDP 교환, 데이터 채널 구성, 송신 버퍼 흐름 제어의 설계와 채택 근거를 정리한 문서이다."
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
modified: 2026-12-23
---

## 구현 목적

호스트의 화면과 파일을 게스트에게 공유하는 개인 프로젝트에서 비용 절감을 위해 서버의 역할을 최소화하도록 구상하였다.
따라서 화면은 실시간 영상으로 전달하고, 파일은 게스트가 수락하면 다운로드하는 기능의 구현에 WebRTC 기술을 적용하였다.

## 요구사항

- 호스트 기기 화면을 모든 게스트에게 실시간으로 전송한다.
- 호스트가 올린 파일을 게스트가 수락한 뒤 직접 전송받아 다운로드한다.
- 영상과 파일 본문은 Supabase Broadcast, Storage, 서버를 거치지 않는다.
- 연결이 끊기거나 시간이 초과되면 해당 연결과 전송만 실패 처리하고 나머지 참여자의 연결은 유지한다.

> 호스트의 카메라(`getUserMedia`) 화면 공유는 아직 구현되지 않았다.
> 게스트 간 전송은 현재 고려되지 않은 상태이다.

## 환경

- Next.js 16.3.4, React 19.2.8, TypeScript ^5
- 모든 WebRTC 코드는 브라우저에서 실행되는 클라이언트 모듈이다.

## 데이터 흐름

호스트 화면 영상은 아래 순서로 전달된다.

1. 호스트가 공유 시작 버튼을 누르면 화면을 캡처하고, 새 연결 id를 Presence에 등록한다.
2. 호스트는 게스트마다 연결을 만들어 영상 트랙을 보내기 전용으로 추가하고 offer를 보낸다.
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

WebRTC는 브라우저끼리 서버를 거치지 않고 영상, 음성, 임의의 데이터를 주고받는 표준 기술이다.

호스트는 화면을 한 번 캡처하고, 게스트마다 별도 연결을 만들어 같은 영상 트랙을 보내기 전용(`sendonly`)으로 연결한다.
캡처는 초당 15프레임을 희망값으로 지정하고 오디오는 포함하지 않는다.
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
  peer.pc.addTransceiver(stream.getVideoTracks()[0], {
    direction: "sendonly",
    streams: [stream],
  });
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

| **구성 요소**         | **책임**                                                                                             |
| --------------------- | ---------------------------------------------------------------------------------------------------- |
| `createScreenShare()` | 호스트 화면 캡처의 시작, 중지, 종료, Presence 변화에 맞춘 게스트별 영상 연결 생성과 정리, 영상 수신 콜백 |
| `createPeer()`        | STUN 서버를 지정한 `RTCPeerConnection` 생성, 수신 영상과 연결 실패 이벤트 처리                       |
| `HostScreenPanel`     | `createScreenShare()` 생명주기 관리, `<video>` 렌더링, 공유 시작과 중지 버튼, 오류 표시              |

### ICE 후보를 포함한 SDP 단일 교환

- **시그널링**: 두 브라우저가 연결 방식을 합의하기 위해 연결 정보를 주고받는 과정이다.
  WebRTC는 전달 방법을 정하지 않으며, 이 프로젝트는 Supabase Realtime Broadcast를 사용한다.
- **SDP**: 해상도, 코덱, 암호화 같은 연결 내용을 기술하는 데이터 형식이다.
  연결을 제안하는 쪽의 SDP를 offer, 응답하는 쪽의 SDP를 answer라 한다.
- **ICE와 STUN**: ICE는 상대와 연결할 경로를 찾는 프레임워크이고, 찾은 경로를 ICE 후보라 한다.
  STUN은 공유기 뒤의 기기가 자신의 공개 주소를 알아내는 프로토콜이다.
  이 프로젝트는 공개 STUN 서버 `stun:stun.l.google.com:19302`를 사용한다.

모든 연결은 ICE 후보 수집이 끝날 때까지 기다린 뒤, 후보가 담긴 SDP를 Broadcast 메시지 한 번으로 보낸다.
ICE 후보를 따로 보내는 메시지는 없으며, 영상 연결과 파일 연결이 같은 방식을 따른다.
수집 대기가 10초를 넘으면 연결 생성이 실패한다.

```ts
async function sendDescription(id: string, peer: ScreenPeer) {
  await peer.pc.setLocalDescription();
  await waitForIce(peer); // iceGatheringState === "complete"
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
| `waitForIce()`      | `iceGatheringState` 완료 대기, 10초 시간 초과와 연결 종료 처리                    |
| `enqueueSignal()`   | 수신 SDP를 `signalQueue`에 넣어 순차 처리, 역할과 `connectionId` 검사 후 SDP 적용 |
| `isScreenSignal()`  | 수신 메시지의 형식과 길이 검사                                                    |

### 제어 채널과 파일별 데이터 채널의 분리

- **데이터 채널(`RTCDataChannel`)**: 연결 위에서 임의의 데이터를 양방향으로 주고받는 통로이다.
  생성할 때 순서 보장 여부, 재전송 최대 횟수, 전송 허용 시간을 지정한다.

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
