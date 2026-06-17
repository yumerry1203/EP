# 행사 일정 관리 화면 개발 스펙 (고도화)

> **작성 기준**  
> - UI: Figma `EF_디자인` — 메인 `WEB_EM_030101_P` (`2699:25997`) 및 하위 팝업 노드  
> - 기획: Figma `EF` (`0jeRDPYk2lGOm3Wq5MY5Pt`) — 일정/참가자 관련 기획 프레임  
> **구현 위치**: `fe/webAdmin/src/features/event/schedule` (기존 폴더 확장)  
> **라우트**: `/event/schedule/list` (`fe/webAdmin/src/routes/_authenticated/event/schedule/list.tsx`)  
> **작성일**: 2026-04-17

---

## 1. 기능 개요

행사관리 메뉴의 **일정 관리** 화면이다. 선택한 행사의 **행사 기간에 맞춘 날짜별 아코디언**으로 세부 일정을 보여 주고, **일반 일정**과 **옵션 일정**(동시간대 다중 선택 구조)을 등록·관리한다. 각 일정에 대해 **참가자(일반)** 또는 **옵션 일정 대상자**를 등록·수정할 수 있으며, 일정 상태 요약·공유·공지 등 운영 기능을 제공한다.

**전체 흐름**

```
행사 선택(GNB/스토어) → 일정상태 요약 확인 → 날짜별 아코디언에서 일정 CRUD
→ 참가자/대상자 등록·조회 팝업 → (옵션) 미응답자 자동 배정 정책 반영
```

---

## 2. 디자인·기획 참조 (Figma)

### 2-1. UI (EF_디자인, fileKey `nAkmE607jA6z6ONQUFMyRt`)

| 구분 | node-id (URL 파라미터) | Figma nodeId | 설명 |
|------|-------------------------|--------------|------|
| 메인 화면 | `2699-25997` | `2699:25997` | 행사명, 일정상태 박스, 세부일정 아코디언, 일반/옵션 일정 리스트, GNB/헤더 |
| 일정 추가 팝업 (1) | `2676-34384` | `2676:34384` | 일정 추가 UI 변형 1 |
| 일정 추가 팝업 (2) | `2676-34668` | `2676:34668` | 일정 추가 UI 변형 2 (타입/상태별; 구현 시 두 프레임 diff로 필드·버튼 매핑) |
| 참가자 등록 팝업 | `9083-148869` | `9083:148869` | 일반 일정 참가자 등록 |
| 참가자 정보 팝업 | `9056-145838` | `9056:145838` | 참가자 상세/목록 조회 |
| 미응답자 자동 배정 | `9199-125658` | `9199:125658` | 미응답 시 자동 배정 흐름 전용 화면/모달 (기존 옵션 세트 모달 내 필드와 중복 여부는 구현 전 디자인·기획과 정합 필요) |

**대표 URL**

- 메인: [EF 디자인 — 일정 관리 메인](https://www.figma.com/design/nAkmE607jA6z6ONQUFMyRt/EF_%EB%94%94%EC%9E%90%EC%9D%B8?node-id=2699-25997)
- 일정 추가: [2676-34384](https://www.figma.com/design/nAkmE607jA6z6ONQUFMyRt/EF_%EB%94%94%EC%9E%90%EC%9D%B8?node-id=2676-34384), [2676-34668](https://www.figma.com/design/nAkmE607jA6z6ONQUFMyRt/EF_%EB%94%94%EC%9E%90%EC%9D%B8?node-id=2676-34668)
- 참가자 등록: [9083-148869](https://www.figma.com/design/nAkmE607jA6z6ONQUFMyRt/EF_%EB%94%94%EC%9E%90%EC%9D%B8?node-id=9083-148869)
- 참가자 정보: [9056-145838](https://www.figma.com/design/nAkmE607jA6z6ONQUFMyRt/EF_%EB%94%94%EC%9E%90%EC%9D%B8?node-id=9056-145838)
- 미응답자 자동 배정: [9199-125658](https://www.figma.com/design/nAkmE607jA6z6ONQUFMyRt/EF_%EB%94%94%EC%9E%90%EC%9D%B8?node-id=9199-125658)

### 2-2. 기획 (EF, fileKey `0jeRDPYk2lGOm3Wq5MY5Pt`)

| node-id | URL |
|---------|-----|
| `5120-40090` | [기획 프레임 1](https://www.figma.com/design/0jeRDPYk2lGOm3Wq5MY5Pt/EF?node-id=5120-40090) |
| `5120-39585` | [기획 프레임 2](https://www.figma.com/design/0jeRDPYk2lGOm3Wq5MY5Pt/EF?node-id=5120-39585) |
| `5120-43559` | [기획 프레임 3](https://www.figma.com/design/0jeRDPYk2lGOm3Wq5MY5Pt/EF?node-id=5120-43559) |

> 구현 시 UI 프레임과 기획 프레임의 **용어·상태 정의·예외 케이스**를 대조하고, 불일치는 기획 쪽을 우선해 PO/디자인에 확인한다.

---

## 3. 운영 목적

- 행사 일자 단위로 세부 일정을 한눈에 보고 편집
- 일반 일정(단일 일정)과 옵션 일정(세트·다중 택일)을 구분해 운영
- 참가자·옵션 대상자 등록 현황을 상단 지표로 파악
- 공지·공유·취소 일정 표시 정책으로 커뮤니케이션과 데이터 정합성 유지

---

## 4. 사용자 시나리오

### 시나리오 A – 날짜별 일정 확인 및 추가

1. 행사를 선택한다. (행사 미선택 시 선택 가이드만 표시 — 현행과 동일)
2. **일정상태** 영역에서 전체/대기/완료/공유 후 취소 건수를 확인한다.
3. **세부일정**에서 날짜 아코디언을 펼친다. (Figma: `11월 02일 일요일` 등 요일·일정 건수 태그)
4. 해당 날짜 행에서 **일정 추가** 등 액션으로 일정 추가 팝업을 연다.
5. 일반/옵션에 맞는 입력을 마치고 저장한다.

### 시나리오 B – 일반 일정 참가자 등록·조회

1. 일반 일정 카드에서 참가자 등록/정보 버튼을 누른다.
2. **참가자 등록** 팝업에서 대상자를 선택·저장한다.
3. **참가자 정보** 팝업에서 등록된 명단을 확인·수정한다.

### 시나리오 C – 옵션 일정 세트 및 대상자

1. 옵션 일정 그룹 헤더에서 **옵션 일정 세트** 등록/편집을 연다. (`OptionScheduleSetModal` 등)
2. 세트명, 접수 대상, 마감일, 포함 일정, 비고 등을 설정한다.
3. 옵션 일정별 **대상자 등록**·**대상자 정보**는 일반 일정과 대응되는 별도 진입점으로 처리한다. (`RecipientRegisterModal`, `OptionScheduleRecipientInfoModal`)
4. **미응답자 자동 배정**은 (1) 옵션 세트 편집 내 per-schedule 스위치, (2) Figma `9199:125658` 별도 플로우 중 실제 서비스 기준이 무엇인지 확정 후 단일 UX로 통일한다.

### 시나리오 D – 운영 보조

1. **취소일정 함께 보기** 토글로 취소된 일정 표시 여부를 전환한다.
2. 운영자 공지/참가자 공지 모달로 일정별 공지를 관리한다.
3. 일정 공유 상태 영역에서 공유 동작을 수행한다. (현행 `ScheduleShareStatus`)

---

## 5. 페이지 구성 (정보 구조)

Figma 메인 프레임(`2699:25997`)과의 대응 관계.

```
/event/schedule/list
└── ScheduleList (features/event/schedule/ui/ScheduleList.tsx)
    ├── [행사명 + 변경]              ← Title 영역 (행사 선택 연동)
    ├── ScheduleShareStatus          ← 공유 배너/상태 (현행)
    ├── ScheduleStatusSummary        ← "일정상태" 4분할 카드
    └── [세부일정]
        ├── 제목 + 툴팁("일정관리 이렇게 해보세요!" 등 디자인 문구 반영)
        ├── 취소일정 토글 + 옵션일정 세트 등록 등 상단 버튼
        └── Accordion (날짜별)
            ├── Trigger: "M월 D일 요일" + "일정 N건" 태그 + 펼침 아이콘
            └── Content:
                ├── (펼친 날짜) 전체 선택 체크 + 일괄 액션 버튼 영역
                ├── 타임라인 번호(1, 2, 3…) + 세로 라인
                ├── 일반일정 카드(컴포넌트 인스턴스 `일반일정`)
                ├── 옵션일정 블록(컴포넌트 인스턴스 `옵션일정`, 복수 가능)
                └── 하단 "+ 일정 추가" 등 CTA
```

---

## 6. 기능 요구사항 상세

### 6-1. 일정상태 (`일정상태` / `ScheduleStatusSummary`)

| 지표 | Figma 라벨 | 현행 코드 키 (`useScheduleDashboard`) | 비고 |
|------|------------|----------------------------------------|------|
| 전체일정 | 전체일정 | `totalScheduleCount` | |
| 참가자 등록 대기 | 참가자 등록 대기 | `participantPendingCount` | |
| 참가자 등록 완료 | 참가자 등록 완료 | `participantCompletedCount` | |
| 공유 후 취소 | 공유 후 취소 | `cancelledAfterShareCount` | |

- 레이아웃·타이포·아이콘은 Figma `2699:26005` 구간에 맞춰 조정한다.
- **확인 필요**: 지표 정의가 기획서(`5120-*`)와 100% 일치하는지(예: “대기” 판정 조건).

### 6-2. 세부일정 아코디언

- 날짜 단위는 **행사 일정 가능 일자**와 동기화되어야 한다. (데이터 소스: `@ef/api` 일정/행사 API — 기존 `useScheduleListByDate` 패턴 유지·확장)
- 접힘 기본값·다중 펼침 여부: **디자인/UX 기준 확정** (현행 Accordion 동작과 diff 시 명시적으로 변경)
- 각 날짜 헤더: **요일 문구**, **해당 일자 일정 건수** 배지
- 펼친 상태: Figma와 같이 **체크박스 + 일괄 액션**, **번호 있는 타임라인**, 일반/옵션 블록 구분

### 6-3. 일반 일정 vs 옵션 일정

| 유형 | 설명 | UI 컴포넌트 (코드) |
|------|------|---------------------|
| 일반 일정 | 단일 슬롯 일정 | `ScheduleItem` (일반 카드) |
| 옵션 일정 | 동시간대 다중 일정·세트 | `OptionScheduleHeader` + 하위 `ScheduleItem` 트리 (`children`) |

- 옵션 세트 생성/편집: `OptionScheduleSetModal`, 일정 추가 보조: `AddOptionSchedulePopup`
- **확인 필요**: Figma의 `일반일정` / `옵션일정` 인스턴스와 1:1 매핑할 때 누락된 필드(배지, 버튼 라벨, 상태 칩) 목록화

### 6-4. 팝업·모달 매핑

| Figma | 목적 | 현행 구현 파일 (우선 매핑) |
|-------|------|---------------------------|
| 일정 추가 `2676:34384`, `2676:34668` | 일정 생성/수정 | `ui/popup/AddScheduleModal.tsx` |
| 참가자 등록 `9083:148869` | 일반 일정 참가자 등록 | `ui/popup/ParticipantRegisterModal.tsx` |
| 참가자 정보 `9056:145838` | 참가자 목록/상세 | `ui/popup/ParticipantInfoModal.tsx` |
| (옵션) 대상자 등록/정보 | 옵션 일정 대상 | `RecipientRegisterModal.tsx`, `OptionScheduleRecipientInfoModal.tsx` |
| 미응답자 자동 배정 `9199:125658` | 마감 후 미선택자 배정 UX | `OptionScheduleSetModal` 내 `autoAssign` 외 **별도 모달 필요 여부** 확정 |
| 공지 | 운영/참가자 공지 | `AdminNoticeModal.tsx`, `PublicNoticeModal.tsx` |

모달 단일 상태 관리: `useScheduleListModals` + `ScheduleModalState` (`types.ts`) — 신규 모달 추가 시 타입 확장.

### 6-5. 미응답자 자동 배정 (정합성)

- 현재 데이터 모델: `OptionScheduleItem.autoAssign` (옵션 세트 내 일정별 스위치)
- Figma `9199:125658`이 **독립 팝업**이면: 엔트리 포인트(옵션 헤더 vs 일정 카드 vs 일괄 설정), API, 기존 필드와의 관계를 기획과 합의 후 스펙에 단일 문서로 고정한다.

---

## 7. 프론트엔드 구현 원칙 (webAdmin)

`fe/webAdmin/docs/*` 및 `.cursor/agents/travel-platform-fe-senior.md` 준수.

- **레이어**: `routes`는 `ScheduleList` 조합만. 데이터 패칭/뮤테이션/모달 상태는 `features/event/schedule` 훅·model에 유지.
- **import**: barrel 금지 — 기존처럼 원본 경로에서 직접 import.
- **API**: `api/` 폴더 신설 금지 — `@ef/api/*`만 사용. 스키마 미확인 필드는 추측하지 말고 백엔드/스펙 확인.
- **UI**: `@/shared/ui`, Tailwind 토큰, arrow function + `displayName`.
- **에러/토스트**: UI에 직접 try-catch 지양 — 기존 저장/액션 훅 패턴(`useSaveSchedule`, `useScheduleActions` 등)에 맞출 것.

---

## 8. 기존 코드 인벤토리 (개발 시스템)

고도화 시 수정·대체 가능한 주요 파일:

| 파일 | 역할 |
|------|------|
| `ui/ScheduleList.tsx` | 페이지 본체, 아코디언·툴바 |
| `ui/ScheduleItem.tsx`, `OptionScheduleHeader.tsx` | 일정 카드·옵션 헤더 |
| `ui/ScheduleStatusSummary.tsx`, `useScheduleDashboard.ts` | 상단 지표 |
| `useScheduleListByDate.ts` | 날짜별 목록 |
| `useScheduleListModals.ts` | 모달 오케스트레이션 |
| `types.ts`, `constants.ts` | 타입·상수 |
| `ui/popup/*.tsx` | 각종 모달 |

---

## 9. 백엔드·기획 확인 사항 (체크리스트)

구현 착수 전 담당자 확인 권장:

- [ ] 일정상태 4개 지표의 **비즈니스 정의**와 집계 시점(실시간 vs 캐시)
- [ ] 일정 추가 팝업 두 프레임(`34384` vs `34668`)의 **조건 분기**(신규/수정, 일반/옵션, 필수 필드)
- [ ] 참가자 등록/정보 팝업의 **최대 인원**, **중복 등록**, **권한**
- [ ] 미응답 자동 배정: **단일 UI**로 통일 여부 및 API 계약
- [ ] 기획 파일 `5120-*` 세 프레임과 **상태 다이어그램**·에러 메시지 동기화

---

## 10. 검증

- 행사 미선택 / 선택 후 목록 empty / 일반·옵션 혼합 / 취소 일정 on·off
- 모달 동시 오픈 방지(`ScheduleModalState` 단일 모달)
- 타입체크·린트·(존재 시) 관련 단위/스토리 테스트

---

## 11. 변경 이력

| 날짜 | 내용 |
|------|------|
| 2026-04-17 | 초안 작성 — Figma 메인/팝업/기획 URL, 현행 코드 경로 반영 |
