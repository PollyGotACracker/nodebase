---
title: 웹앱 인터페이스 패턴 참고 자료
description: "웹앱의 제품 화면을 설계하고 상호작용 방식을 결정할 때 참조할 패턴과 검색 키워드를 정리한다."
type: raw
tags:
  - design
  - ui
  - web-app
  - interface
  - references
status: draft
sources:
  - id: ui-style-guide
    resource: https://www.uistyleguide.com
    title: "UI Style Guide"
  - id: bubble-trends
    resource: https://bubble.io/blog/web-design-trends/
    title: "Bubble - Web Design Trends 2026"
  - id: figma-trends
    resource: https://www.figma.com/resource-library/web-design-trends/
    title: "Figma - Top Web Design Trends for 2026"
  - id: opendesigner-ux-patterns
    resource: https://opendesigner.dev/docs/ux-patterns/
    title: "OpenDesigner - UX patterns, compared"
  - id: opendesigner-states
    resource: https://opendesigner.dev/docs/states/
    title: "OpenDesigner - Empty, loading and error states"
  - id: w3c-apg
    resource: https://www.w3.org/WAI/ARIA/apg/patterns/
    title: "W3C WAI - ARIA Authoring Practices Guide Patterns"
  - id: w3c-forms
    resource: https://www.w3.org/WAI/tutorials/forms/
    title: "W3C WAI - Forms Tutorial"
  - id: material-design
    resource: https://m3.material.io/components/
    title: "Material Design 3 - Components"
  - id: android-layouts
    resource: https://developer.android.com/develop/adaptive-apps/guides/canonical-layouts
    title: "Android Developers - Canonical layouts"
created: 2027-01-02
modified: 2027-01-03
---

## 애플리케이션 화면 구성 및 탐색

### App Shell / Sidebar Navigation (앱 셸·사이드바)

공통 내비게이션과 콘텐츠 영역을 구분하여 앱 전반에서 화면 이동과 현재 위치를 일관되게 제공한다.

- 용도: 웹앱, 업무 도구, 설정 화면
- 키워드: `app shell`, `sidebar`, `navigation rail`, `navigation drawer`, `active destination`

### List–Detail / Split View (목록·상세 분할 화면)

항목 목록과 선택 항목의 세부 정보를 나란히 배치하고, 좁은 화면에서는 목록과 상세 화면을 전환한다.

- 용도: 메시지, 문서, 파일, 관리 도구
- 키워드: `list detail`, `master detail`, `split pane`, `responsive layout`, `selection`

### Feed / Card Grid (피드·카드 그리드)

동일 유형의 콘텐츠 항목을 목록이나 카드로 반복 배치해 탐색과 선택을 쉽게 한다.

- 용도: 카탈로그, 게시물, 파일·프로젝트 목록
- 키워드: `content feed`, `card grid`, `adaptive columns`, `item cards`, `list view`

### Bento Grid (벤토 그리드)

크기가 다른 카드나 타일을 공통 격자에 배치하고 중요한 콘텐츠에 넓은 영역을 할당한다. 화면 너비에 따라 열 수와 카드 배치를 조정하면서 콘텐츠의 읽기 순서를 유지한다.

- 용도: 기능 소개, 서비스 개요, 요약 대시보드
- 키워드: `modular layout`, `asymmetric grid`, `grid span`, `responsive grid`, `content hierarchy`

### Tabs / Section Navigation (탭·내부 탐색)

동일 화면에 속한 관련 콘텐츠를 탭으로 구분하고 현재 선택 상태를 표시한다.

- 용도: 설정, 상세 화면, 여러 데이터 뷰
- 키워드: `tabs`, `tab panel`, `secondary navigation`, `active indicator`, `content switching`

## 콘텐츠 탐색 및 입력

### Search / Filter (검색·필터)

검색어와 적용된 조건을 명확하게 표시하고 결과의 범위를 좁히거나 조건을 해제할 수 있게 한다.

- 용도: 콘텐츠 검색, 상품 목록, 데이터 탐색
- 키워드: `search bar`, `filter chips`, `search suggestions`, `faceted search`, `results list`

### Form / Multi-step Wizard (입력 폼·단계형 흐름)

필요한 입력을 논리적으로 그룹화하고 긴 절차는 여러 단계로 나누어 현재 진행 상태를 표시한다.

- 용도: 설정, 가입, 주문, 데이터 등록
- 키워드: `form layout`, `wizard`, `stepper`, `field labels`, `validation`, `progress`

### Conversational UI / Chat (대화형 인터페이스)

메시지와 응답을 시간순으로 보여주고 입력창, 응답 상태, 관련 작업을 동일한 흐름에서 제공한다.

- 용도: 메신저, 고객 지원, 어시스턴트
- 키워드: `chat interface`, `message thread`, `message composer`, `streaming response`, `conversation history`

### Voice / Multimodal Input (음성 및 복합 입력)

음성 입력 상태와 처리 결과를 화면 요소 또는 다른 입력 수단으로 함께 전달한다.

- 용도: 음성 보조, 접근성 지원
- 키워드: `voice input`, `listening state`, `multimodal`, `transcript`, `feedback`

### 3D Product Preview (3D 제품 미리보기)

대상을 회전하거나 확대할 수 있는 입체 모델로 형태와 상세 정보를 탐색한다.

- 용도: 커머스, 제품 구성 도구
- 키워드: `interactive 3D`, `orbit controls`, `zoom`, `model viewer`, `product configurator`

### 3D Navigation (3D 공간 탐색)

3D 장면 안에서 시점을 이동하거나 회전하며 콘텐츠와 탐색 대상을 선택한다.

- 용도: 가상 전시, 공간 탐색, 체험형 웹사이트
- 키워드: `3D navigation`, `spatial navigation`, `camera controls`, `drag to explore`, `interactive environment`
- 예시: [Unseen Studio](https://unseen.co/)

## 데이터 표시 및 업무 화면

### Data Table / Grid (데이터 표·그리드)

반복되는 항목과 속성을 행·열로 정렬하고 필요에 따라 정렬, 선택, 상세 열람을 제공한다.

- 용도: 관리 도구, 리포트, 기록 목록
- 키워드: `data table`, `data grid`, `sort`, `row selection`, `column headers`

### Overview / Summary Dashboard (요약 대시보드)

의사결정에 중요한 지표, 변화 방향과 주요 예외를 우선 배치한다.

- 용도: 서비스 개요, 경영 리포트, 업무 요약
- 키워드: `key metrics`, `KPI cards`, `trends`, `exception summary`, `at a glance`

### Data-dense Dashboard (고밀도 대시보드)

관련 지표와 표를 함께 비교할 수 있도록 화면 면적을 효율적으로 활용한다.

- 용도: 분석 업무, 운영 도구, 자산·매출 관리
- 키워드: `dense data`, `compact table`, `multi metrics`, `readable grid`, `information hierarchy`

### Real-time Monitoring (실시간 모니터링)

데이터 최신 시각과 상태 변화, 주의가 필요한 항목의 우선순위를 전달한다.

- 용도: 관제, 시스템 운영
- 키워드: `live metrics`, `timestamp`, `status indicator`, `alert priority`, `time series`

### Head-up Display / HUD (헤드업 디스플레이)

지도, 3D 장면 또는 작업 화면 위에 주요 상태, 수치와 조작 요소를 겹쳐 표시해 기존 화면의 맥락을 유지한다.

- 용도: 지도, 실시간 관제, 게임, 공간 인터페이스
- 키워드: `head-up display`, `technical overlay`, `telemetry`, `status indicator`, `contextual controls`
- 관련 검색어: `sci-fi FUI`, `fictional user interface`
- 예시: [Lines](https://lines.city/)

### Comparative Dashboard (비교 대시보드)

비교 대상의 단위와 기간을 맞추고 대조되는 수치를 같은 위치에 배치한다.

- 용도: 성과 분석, 실험 비교
- 키워드: `side by side`, `comparison`, `aligned scales`, `variance`, `shared baseline`

### Heatmap Dashboard (히트맵 대시보드)

색상 강도의 규칙적인 배치로 데이터의 집중 범위와 반복 패턴을 드러낸다.

- 용도: 활동, 지리, 사용량 분석
- 키워드: `heatmap`, `color scale`, `intensity legend`, `matrix`, `pattern detection`

### Drill-down Analytics (드릴다운 분석)

상위 지표에서 세부 데이터로 이동할 수 있는 단계별 탐색 구조를 제공한다.

- 용도: 업무 분석, 데이터 도구
- 키워드: `hierarchy`, `drill-down`, `filter`, `detail view`, `breadcrumb`

### Forecast & Uncertainty Visualization (예측 및 불확실성 시각화)

관측값과 예측값을 시각적으로 구분하고 예측 구간이나 가정을 명확하게 표시한다.

- 용도: 시계열 분석, 수요 예측, 계획 도구
- 키워드: `forecast chart`, `uncertainty band`, `scenario`, `projection`, `observed data`

### Funnel / Flow Visualization (퍼널·흐름 시각화)

단계별 진입, 이탈 및 완료 비율을 흐름이나 깔때기 형태로 표현한다.

- 용도: 서비스 분석, 가입 단계, 작업 흐름
- 키워드: `funnel chart`, `user flow`, `journey`, `step completion`, `drop-off`

### Pipeline / Stage View (단계별 진행 화면)

항목을 진행 단계에 따라 배열하여 현재 위치와 다음 단계, 완료 여부를 비교할 수 있게 한다.

- 용도: 작업 관리, 프로젝트, 주문 및 영업 진행
- 키워드: `pipeline view`, `stage columns`, `status grouping`, `progress tracking`, `Kanban`

## 오버레이 및 상태 피드백

### Dialog / Drawer (모달·드로어)

현재 화면 위에 중요한 확인 절차 또는 보조 내용을 표시하고 닫기·취소 등 복귀 경로를 제공한다.

- 용도: 확인·삭제, 필터, 설정, 상세 보조 정보
- 키워드: `modal dialog`, `drawer`, `side sheet`, `bottom sheet`, `focus management`

### Toast / Snackbar (토스트·스낵바)

작업 결과를 현재 흐름을 방해하지 않는 짧은 알림으로 전달하며 필요한 경우 실행 취소나 재시도를 제공한다.

- 용도: 저장, 복사, 삭제, 상태 변경
- 키워드: `toast`, `snackbar`, `action feedback`, `undo`, `notification`

### Empty / Loading / Error States (빈 화면·로딩·오류 상태)

콘텐츠가 없거나 처리 중이거나 실패한 상태를 구분하고 각각 적절한 안내와 다음 행동을 제시한다.

- 용도: 데이터 화면, 검색, 네트워크 요청
- 키워드: `empty state`, `skeleton`, `loading state`, `error state`, `retry`

### Micro-interactions (마이크로 인터랙션)

사용자 조작에 대한 작은 상태 변화로 입력 결과와 다음 행동을 전달한다.

- 용도: 폼, 토글, 버튼
- 키워드: `interaction feedback`, `hover state`, `press animation`, `success state`, `micro motion`

### Tactile Digital / Deformable UI (변형형 UI)

조작 요소에 눌림, 탄성, 복원 효과를 부여하여 물리적 피드백을 표현한다.

- 용도: 창작 도구, 미디어, 놀이형 서비스
- 키워드: `spring physics`, `squish effect`, `elastic response`, `deformable`, `tactile feedback`

## 랜딩 페이지 및 제품 소개

### Hero-centric Design (히어로 중심 구성)

첫 화면의 핵심 메시지와 시각 자료에 주요 행동을 결합한다.

- 용도: 제품 출시, 브랜드 소개
- 키워드: `hero section`, `primary CTA`, `focal point`, `headline`, `prominent visual`

### CTA-focused / Direct Landing (행동 중심 랜딩 페이지)

핵심 가치와 대표 행동을 간결하게 제시하고, 필요한 정보와 행동 경로를 순서대로 배치한다.

- 용도: 서비스 가입, 단일 목적 제품, 캠페인
- 키워드: `primary CTA`, `focused layout`, `value proposition`, `low friction`, `concise copy`

### Feature Showcase (기능 소개 구성)

제품 기능별 설명과 실제 사용 결과를 조합하여 주요 역량을 비교할 수 있게 한다.

- 용도: 복합 SaaS, 개발 도구
- 키워드: `feature sections`, `product examples`, `capability overview`, `modular content`, `feature grid`

### Social Proof / Trust (사회적 증거 및 신뢰)

확인 가능한 고객 사례와 제공 주체의 정보를 의사결정 단계에 배치한다.

- 용도: B2B, 전문 서비스, 제품 소개
- 키워드: `case studies`, `verified testimonials`, `credentials`, `customer logos`, `trust signals`

### Interactive Product Demo (체험형 데모)

사용자가 제한된 범위에서 제품 동작을 직접 탐색할 수 있도록 구성한다.

- 용도: 개발 도구, SaaS, 시각화 도구
- 키워드: `live demo`, `interactive preview`, `product tour`, `sandbox`, `try-before-use`

### Storytelling-driven Landing (스토리 중심 구성)

사용자의 문제에서 해결 과정과 결과까지 정보를 단계적으로 연결한다.

- 용도: 브랜드 소개, 프로젝트 사례
- 키워드: `narrative sequence`, `problem solution`, `visual pacing`, `case study`, `story arc`

## 모션 및 상호작용 연출

### Motion-driven Design (모션 중심 디자인)

콘텐츠의 변화와 조작 결과를 시간적 순서를 가진 애니메이션으로 설명한다.

- 용도: 온보딩, 제품 소개
- 키워드: `purposeful motion`, `transitions`, `easing`, `choreography`, `state change`

### Kinetic Typography (키네틱 타이포그래피)

글자의 위치, 크기와 형태를 시간에 따라 변화시켜 메시지를 강조한다.

- 용도: 브랜드 사이트, 인터랙티브 스토리
- 키워드: `animated text`, `type motion`, `text transitions`, `letter reveal`, `rhythmic type`

### Parallax Storytelling (패럴랙스 스토리텔링)

스크롤 위치와 서로 다른 이동 속도를 조합하여 콘텐츠의 서사 순서를 표현한다.

- 용도: 제품 소개, 인터랙티브 아티클
- 키워드: `scroll-driven`, `parallax layers`, `progressive reveal`, `narrative flow`, `scroll timeline`

### Interactive Cursor (인터랙티브 커서)

포인터 주변의 시각 효과와 형태 변경으로 탐색 대상과 상호작용 가능성을 강조한다.

- 용도: 포트폴리오, 실험적 사이트
- 키워드: `magnetic cursor`, `cursor trail`, `contextual pointer`, `hover effects`, `pointer feedback`

## 화면 표시 및 설정

### Theme Switching / Dark Mode (테마 전환 및 다크 모드)

사용자 설정이나 운영체제의 색상 테마를 반영하여 라이트·다크 모드를 전환한다. 디자인 스타일과 별개로 각 테마의 배경, 텍스트, 상태 표시 대비를 확보하며, OLED 환경에서는 완전한 검정 배경을 선택할 수 있다.

- 용도: 야간 사용 앱, 개발 도구, 표시 환경 설정
- 키워드: `theme switching`, `dark mode`, `system preference`, `prefers-color-scheme`, `theme tokens`, `OLED black`

## 참고 자료

- [UI Style Guide](https://www.uistyleguide.com)
- [Bubble](https://bubble.io/blog/web-design-trends/)
- [Figma](https://www.figma.com/resource-library/web-design-trends/)
- [OpenDesigner - UX patterns](https://opendesigner.dev/docs/ux-patterns/)
- [OpenDesigner - Empty, loading and error states](https://opendesigner.dev/docs/states/)
- [W3C WAI - ARIA patterns](https://www.w3.org/WAI/ARIA/apg/patterns/)
- [W3C WAI - Forms Tutorial](https://www.w3.org/WAI/tutorials/forms/)
- [Material Design 3 - Components](https://m3.material.io/components/)
- [Android Developers - Canonical layouts](https://developer.android.com/develop/adaptive-apps/guides/canonical-layouts)
