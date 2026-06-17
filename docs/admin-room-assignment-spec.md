# 객실 배정 관리 화면 개발 스펙

> **작성 기준**: Figma `8546:21537` (메인 화면), `8712:24534` (수동 배정 팝업), `8574:75149` (객실 정보 불러오기 팝업)  
> **라우트**: `/event/room/list`  
> **Figma 파일**: EF_디자인 (`nAkmE607jA6z6ONQUFMyRt`)  
> **작성일**: 2026-04-09

---

## 1. 기능 개요

행사별 객실을 배정하는 화면이다. 관리자는 행사를 선택한 후 등록된 객실 목록과 행사 참여 인원 목록을 보며, 수동 또는 자동으로 인원을 객실에 배정하고 배정을 확정한다.

**전체 흐름**

```
행사 선택 → 객실 등록 (이미 구현) → 객실 배정 (본 문서 대상)
```

---

## 2. 운영 목적

- 행사 참가자를 숙박 객실에 효율적으로 배정
- 성별·정원 등 객실 조건에 맞는 배정 관리
- 임시배정/배정 확정 단계를 통한 검토 후 최종 확정 프로세스 지원
- 타 행사에서 사용한 객실 정보 재활용(불러오기) 지원

---

## 3. 사용자 시나리오

### 시나리오 A – 자동 배정

1. 행사를 선택한다.
2. 객실 현황(전체/완료/잔여)과 인원 배정 현황(전체/미배정/임시배정/배정완료)을 확인한다.
3. **자동 배정** 버튼을 클릭하면 시스템이 조건에 맞게 인원을 임시 배정한다.
4. 행사 인원 리스트에서 배정 결과를 검토한다.
5. 이상 없으면 **배정 확정** 버튼을 클릭해 배정을 확정한다.

### 시나리오 B – 수동 배정

1. 행사 인원 리스트에서 미배정 인원을 선택(체크박스)한다.
2. **객실 수동 배정** 버튼을 클릭해 수동 배정 팝업을 연다.
3. 팝업에서 선택된 인원 목록을 확인하고, 잔여 객실 목록에서 배정할 객실을 선택(체크박스)한다.
4. **등록** 버튼을 클릭해 임시 배정 상태로 등록한다.
5. 이후 **배정 확정**으로 최종 확정한다.

### 시나리오 C – 객실 정보 불러오기

1. 아직 객실이 등록되지 않은 경우, 다른 행사의 객실 정보를 불러온다.
2. **등록된 객실 정보 불러오기** 팝업에서 일정을 선택한다.
3. **가져오기** 버튼을 클릭하면 해당 일정의 객실 정보(명칭, 타입, 번호, 정원, 배정 인원)가 복사된다. 이후 수정 내용은 해당 행사에만 적용되며, 원본과 동기화되지 않는다.

---

## 4. 페이지 구성

```
/event/room/list
└── RoomAssignmentPage (features/event/room/ui/RoomAssignmentPage.tsx)
    ├── [상단 툴바]          날짜 선택, 객실 재등록, 자동 배정, 배정 확정
    ├── [좌측 패널 416px]    객실 현황 + 객실 리스트
    └── [우측 패널 flex-1]   인원 배정 현황 + 행사 인원 리스트 테이블
        └── [팝업들]
            ├── RoomInfoLoadModal      등록된 객실 정보 불러오기
            └── RoomManualAssignModal  객실 수동 배정
```

---

## 5. 객실 배정 메인 화면 요구사항

### 5-1. 상단 툴바

| UI 요소 | 설명 |
|---------|------|
| 날짜 레이블 (연/월) | `YYYY년 M월` 형식으로 현재 선택 기간 표시 |
| 날짜 입력 (DatePicker) | 날짜 선택 시 해당 날짜 기준으로 객실·인원 정보 필터 |
| **객실 재등록** 버튼 | 아웃라인 버튼 (h-56, gray border). 확인 필요: 클릭 시 이동하는 화면 또는 팝업 |
| **자동 배정** 버튼 | Primary 버튼 (h-56, green). 미배정 인원을 자동으로 임시 배정 처리 |
| **배정 확정** 버튼 | 비활성(gray bg) / 활성 상태 구분 필요. 임시 배정 → 배정완료 상태 전환 확정 필요 |

> **확인 필요**: 배정 확정 버튼의 활성화 조건 (임시 배정 인원이 1명 이상인 경우?)

### 5-2. 좌측 패널 – 객실 현황 & 리스트

#### 객실 현황 카드 (상단)

- 배경: `#effaf9` (primary/green-10), 아이콘: KeyTag2
- 표시 항목: **전체** | **완료** | **잔여** (수치)
- 구분선으로 분리

#### 객실 리스트 헤더 (검색/필터)

| 요소 | 상세 |
|------|------|
| 객실 번호 셀렉트 (140px) | 검색 기준 선택 (예: 객실 번호, 객실명 등) |
| 텍스트 검색 인풋 (flex) | 플레이스홀더: "검색어를 입력해 주세요." |

#### 객실 리스트 테이블 헤더

| 요소 | 상세 |
|------|------|
| **선택 삭제** 버튼 | Btn_32 스타일. 선택된 객실 삭제 |
| 조회 결과 N건 | 그린 강조 수 + "건" 텍스트 |
| **잔여 객실만 보기** 토글 | ToggleSwitch (44x24). 토글 ON 시 잔여 있는 객실만 표시 |

#### 객실 카드 리스트 (스크롤)

각 아이템 구성:

```
[호텔명(18px Medium)] + [객실명 (14px Regular, #666)]
                                            [성별 태그] [배정/정원 수]
```

- 성별 태그: `Outline/Gray` 스타일 Pill (남성 / 여성 / 혼합 / 확인 필요)
- 배정 수: `<배정수> / <정원>` – 배정 수는 green 색상, 정원은 일반 색상
- 클릭 시 동작: **확인 필요** (객실 상세 진입? 아래 인원 리스트 필터링?)

### 5-3. 우측 패널 – 인원 배정 현황 & 리스트

#### 인원 배정 현황 카드 (상단)

- 배경: `#effaf9` (primary/green-10), 아이콘: UserAll
- 표시 항목: **전체** | **미배정** | **임시배정** | **배정완료** (수치)

#### 행사 인원 리스트 상단 컨트롤

| 요소 | 위치 | 상세 |
|------|------|------|
| **필터** 버튼 | 좌측 | 부서, 성별 등 드롭다운 필터. 확인 필요: 필터 항목 |
| 참여자 이름 셀렉트 (120px) | 우측 | 검색 기준 |
| 텍스트 검색 인풋 (240px) | 우측 | 플레이스홀더: "검색어를 입력해 주세요." |

#### 행사 인원 리스트 테이블 상단 바

| 요소 | 상세 |
|------|------|
| 조회 결과 N건 | 그린 강조 |
| **객실 수동 배정** 버튼 | 아웃라인 (gray border). 선택된 인원을 수동 배정 팝업으로 연결 |
| **엑셀 다운로드** 버튼 | 아이콘 + 텍스트. 현재 목록 엑셀 다운로드 |
| 30개씩 보기 셀렉트 | 페이지 크기 변경 |

#### 행사 인원 리스트 테이블 컬럼

| 컬럼명 | 너비 | 정렬 | 정렬 가능 | 비고 |
|--------|------|------|-----------|------|
| 체크박스 | 52px | center | - | 다중 선택 |
| 구성원 코드 | 100px | center | - | |
| 참여자 이름 | flex | center | ▲▼ | |
| 객실명 | 100px | center | ▲▼ | 미배정 시 `-` 표시 |
| 객실 정보 | 120px | center | ▲▼ | 타입/번호 형식 (예: `스위트/1504`). 미배정 시 `-` |
| 행사 권한 | 100px | center | - | 예: 행사 운영자, 참가자 |
| 성별 | 60px | center | - | 남 / 여 |
| 부서 | 80px | center | ▲▼ | |
| 배정 상태 | flex | center | - | 미배정 / 임시배정 / 배정완료 |

---

## 6. 팝업 목록 및 상세 요구사항

### 팝업 A. 등록된 객실 정보 불러오기 (`RoomInfoLoadModal`)

**Figma**: `8574:75149`  
**트리거**: 객실이 등록되지 않은 빈 상태에서 "불러오기" 버튼 클릭 (확인 필요: 정확한 트리거 위치)

#### 기본 정보

| 항목 | 내용 |
|------|------|
| 팝업 크기 | 800 × 497px |
| 타이틀 | 등록된 객실 정보 불러오기 |
| 닫기 | X 버튼 |

#### 컨텐츠 – 일정 선택 테이블 (라디오 단일 선택)

| 컬럼명 | 너비 | 비고 |
|--------|------|------|
| (라디오) | 52px | 단일 선택 |
| 일정 | 172px | |
| 전체 객실 수 | 120px | |
| 잔여 객실 | 120px | |
| (임시)배정인원 | 120px | |
| 미배정인원 | 212px | |

#### 컨텐츠 – 안내 문구 (bullet points)

- 선택한 일정의 객실 정보(명칭, 타입, 번호, 정원)와 배정 인원을 가져옵니다.
- 가져온 후 수정하는 내용은 동기화되지 않고, 해당 일정에만 개별 적용됩니다.

#### 푸터 버튼

| 버튼 | 스타일 | 동작 |
|------|--------|------|
| 취소 | 아웃라인 | 팝업 닫기 |
| **가져오기** | Primary (green) | 선택한 일정의 객실 정보 복사 후 닫기 |

---

### 팝업 B. 객실 수동 배정 (`RoomManualAssignModal`)

**Figma**: `8712:24534`  
**트리거**: 행사 인원 리스트에서 인원 선택 후 "객실 수동 배정" 버튼 클릭

#### 기본 정보

| 항목 | 내용 |
|------|------|
| 팝업 크기 | 800px (높이 가변) |
| 타이틀 | 객실 수동 배정 |
| 닫기 | X 버튼 (우측 상단) |

#### 상단 섹션 – 선택 행사 인원

- 섹션 타이틀: "선택 행사 인원"
- 상단 바: 총 N명 표시
- **스크롤 가능** (최대 높이 312px)

| 컬럼명 | 너비 | 비고 |
|--------|------|------|
| 구성원 코드 | 100px | |
| 참여자 이름 | 100px | |
| 성별 | 60px | 남자 / 여자 |
| 행사권한 | 80px | 참가자, 운영자 등 |
| 부서 | 80px | |
| 직급 / 직책 | flex | |
| 배정 상태 | 100px | 미배정 / 임시배정 / 배정완료 |
| 기능 | 80px | **삭제** 버튼 (Btn_32) – 해당 행 제거 |

#### 하단 섹션 – 잔여 객실 목록

- 섹션 타이틀: "잔여 객실 목록" + 정보(i) 아이콘
  - > **확인 필요**: 정보 아이콘 툴팁 내용
- 상단 바: 총 N건 + 객실 번호 검색 입력 (플레이스홀더: "객실 번호 검색")
- **스크롤 가능** (최대 높이 312px)

| 컬럼명 | 너비 | 비고 |
|--------|------|------|
| 체크박스 | ~52px | 다중 선택 |
| 객실명 | flex | |
| 객실타입 | 120px | 예: 스위트 |
| 객실번호 | 80px | |
| 배정/인원 | 120px | 예: `0/2` |
| 성별 | 80px | 여성 / 남성 / 혼합 |
| 기배정 인원 | 120px | |
| 기능 | — | **보기** 버튼 (Btn_32) |

> **확인 필요**: 기배정 인원 "보기" 버튼 클릭 시 동작 (상세 팝업? 드로어?)

#### 푸터 버튼

| 버튼 | 스타일 | 동작 |
|------|--------|------|
| 취소 | 아웃라인 (gray border, w-206) | 팝업 닫기 |
| **등록** | Gradient (green→blue, w-200) | 선택된 인원들을 선택 객실에 임시 배정 처리 |

---

## 7. 검색/필터 조건

### 객실 리스트 (좌측 패널)

| 조건 | UI | 비고 |
|------|----|------|
| 검색 기준 | 셀렉트 (예: 객실 번호, 객실명) | 확인 필요: 선택 옵션 목록 |
| 검색어 | 텍스트 인풋 | |
| 잔여 객실만 보기 | 토글 스위치 | |

### 행사 인원 리스트 (우측 패널)

| 조건 | UI | 비고 |
|------|----|------|
| 필터 | 버튼 (드롭다운 펼침) | 확인 필요: 필터 항목 (성별, 부서, 행사권한 등?) |
| 검색 기준 | 셀렉트 (예: 참여자 이름) | 확인 필요: 선택 옵션 목록 |
| 검색어 | 텍스트 인풋 | |

---

## 8. 테이블 컬럼 정의

### 행사 인원 리스트 (`EventParticipantRoomRow`)

```typescript
interface EventParticipantRoomRow {
  memberCode: string;      // 구성원 코드
  participantName: string; // 참여자 이름
  roomName: string | null; // 객실명 (미배정 시 null → '-')
  roomInfo: string | null; // 객실 정보 (타입/번호, 미배정 시 null → '-')
  eventRole: string;       // 행사 권한
  gender: 'M' | 'F';      // 성별
  department: string;      // 부서
  assignStatus: RoomAssignStatus; // 배정 상태
}
```

### 객실 리스트 카드 (`EventRoomItem`)

```typescript
interface EventRoomItem {
  roomId: string;          // 객실 ID (key)
  roomName: string;        // 호텔명 (예: 삿포로 뷰 호텔)
  roomDetail: string;      // 객실 상세명 (예: 스위트룸 (1054호))
  genderType: 'M' | 'F' | 'MIXED'; // 성별 유형
  assignedCount: number;   // 배정 인원 수
  capacity: number;        // 정원
}
```

### 잔여 객실 목록 (`AvailableRoomItem`)

```typescript
interface AvailableRoomItem {
  roomId: string;          // 객실 ID
  roomName: string;        // 객실명
  roomType: string;        // 객실타입
  roomNumber: string;      // 객실번호
  assignedCount: number;   // 배정 인원
  capacity: number;        // 정원
  gender: 'M' | 'F' | 'MIXED'; // 성별
  preAssignedCount: number; // 기배정 인원
}
```

---

## 9. 상태값 정의

### 배정 상태 (`RoomAssignStatus`)

| 값 | 표시명 | 설명 |
|----|--------|------|
| `UNASSIGNED` | 미배정 | 아직 객실 미배정 |
| `TEMP_ASSIGNED` | 임시배정 | 자동/수동 배정 완료, 확정 전 |
| `CONFIRMED` | 배정완료 | 배정 확정 완료 |

> **확인 필요**: 실제 API enum/코드값 (백엔드 스펙 확정 후 교체)

### 성별 유형 (객실)

| 값 | 표시명 | 설명 |
|----|--------|------|
| `M` | 남성 | 남성 전용 객실 |
| `F` | 여성 | 여성 전용 객실 |
| `MIXED` | 혼합 | 성별 혼합 가능 |

> **확인 필요**: 혼합 객실에 이성 배정 시 경고 정책

---

## 10. 액션 버튼 및 동작

| 버튼 | 위치 | 동작 | 조건 |
|------|------|------|------|
| 객실 재등록 | 상단 툴바 | 확인 필요 | 항상 활성 |
| 자동 배정 | 상단 툴바 | 미배정 인원 전원 임시 배정 | 미배정 인원 > 0 |
| 배정 확정 | 상단 툴바 | 임시배정 → 배정완료 | 확인 필요 (임시배정 > 0?) |
| 선택 삭제 | 객실 리스트 | 선택 객실 삭제 | 선택 > 0 |
| 객실 수동 배정 | 인원 리스트 테이블 바 | 수동 배정 팝업 열기 | 인원 선택 > 0 |
| 엑셀 다운로드 | 인원 리스트 테이블 바 | 현재 목록 엑셀 다운로드 | 항상 |
| 가져오기 | RoomInfoLoadModal | 선택 일정 객실 정보 복사 | 일정 선택됨 |
| 등록 | RoomManualAssignModal | 선택 인원→객실 임시 배정 | 객실 선택됨 |
| 삭제 | RoomManualAssignModal 인원행 | 해당 인원을 배정 대상에서 제거 | - |
| 보기 | RoomManualAssignModal 객실행 | 기배정 인원 상세 확인 | - |

---

## 11. 예외 케이스

| 상황 | 처리 방식 |
|------|----------|
| 행사 미선택 | 행사 선택 가이드 (기존 빈 상태 컴포넌트) |
| 객실 미등록 | 객실 등록 안내 + "불러오기" 버튼 제공 |
| 미배정 인원 0명에서 자동 배정 | 확인 필요: 비활성 or 토스트 안내 |
| 정원 초과 배정 시 | 확인 필요: 오류 토스트? 경고 확인 다이얼로그? |
| 성별 불일치 배정 시 | 확인 필요: 경고 or 차단 정책 |
| 배정 확정 후 재변경 | 확인 필요: 재변경 가능 여부 및 흐름 |
| 자동 배정 중 정원 부족 | 확인 필요: 일부만 임시배정 후 미배정 남김? |
| 수동 배정 팝업에서 "삭제" 후 0명 | 확인 필요: 등록 버튼 비활성 처리? |

---

## 12. API 연동 필요사항

> 현재 `useGetEventRoomList`, `useReusableRoomList` 모두 빈 stub 상태. API 스펙 확정 후 교체 필요.

### 조회 API

| 훅 (예정) | 설명 | Query Key |
|-----------|------|-----------|
| `useGetEventRoomList(eventCode)` | 행사별 객실 목록 조회 | `['event', 'room', 'list', eventCode]` |
| `useGetEventParticipantRoomList(eventCode, params)` | 행사 인원 + 배정 상태 목록 | `['event', 'room', 'participant', eventCode, params]` |
| `useGetAvailableRoomList(eventCode, params)` | 수동 배정 팝업 잔여 객실 목록 | `['event', 'room', 'available', eventCode]` |
| `useReusableRoomList()` | 불러올 수 있는 타 일정 목록 | `['event', 'room', 'reusable']` |
| `useGetRoomAssignSummary(eventCode)` | 객실 현황 + 인원 배정 현황 카운트 | `['event', 'room', 'summary', eventCode]` |

### 뮤테이션 API

| 훅 (예정) | 설명 |
|-----------|------|
| `useAutoAssignRooms(eventCode)` | 자동 배정 실행 |
| `useConfirmRoomAssignment(eventCode)` | 배정 확정 |
| `useManualAssignRoom(eventCode)` | 수동 배정 (인원 + 객실 지정) |
| `useDeleteRoomAssignment(eventCode, memberCodes)` | 배정 취소 |
| `useDeleteEventRoom(eventCode, roomIds)` | 객실 삭제 (선택 삭제) |
| `useImportRoomFromSchedule(eventCode, sourceScheduleCode)` | 타 일정 객실 불러오기 |

### 공통 패턴 (transport 참고)

```typescript
// 뮤테이션 성공 후 invalidateQueries 처리
onSuccess: () => {
  queryClient.invalidateQueries({ queryKey: EVENT_ROOM_LIST_QUERY_KEY })
  queryClient.invalidateQueries({ queryKey: EVENT_ROOM_PARTICIPANT_QUERY_KEY })
  useToast.getState().success('배정이 완료되었습니다.')
}

// 비즈니스 에러 처리
onError: (error) => {
  if (error.code === BIZ_ERROR_CODES.ROOM_ASSIGN_CAPACITY_EXCEEDED) {
    // 정원 초과 안내
  }
}
```

---

## 13. 프론트엔드 컴포넌트 구조 제안

```
features/event/room/
├── ui/
│   ├── RoomAssignmentPage.tsx          ← 이미 존재, 확장 필요
│   ├── RoomStatusCard.tsx              ← 객실 현황 카드 (좌측 상단)
│   ├── RoomCardList.tsx                ← 객실 카드 리스트 (좌측 스크롤)
│   ├── RoomCardItem.tsx                ← 개별 객실 카드
│   ├── ParticipantStatusCard.tsx       ← 인원 배정 현황 카드 (우측 상단)
│   ├── ParticipantRoomTable.tsx        ← 행사 인원 리스트 DataGrid
│   ├── participantRoomColumns.tsx      ← 컬럼 정의
│   └── popup/
│       ├── RoomInfoLoadModal.tsx       ← 이미 존재, 업데이트 필요
│       └── RoomManualAssignModal.tsx   ← 신규 생성
│
├── useRoomAssignmentModals.ts          ← 팝업 오픈 상태 관리 훅
├── useRoomAssignmentFilters.ts         ← 필터/검색 상태 관리 훅
├── useAutoAssignRooms.ts               ← 자동 배정 뮤테이션
├── useConfirmRoomAssignment.ts         ← 배정 확정 뮤테이션
├── useManualAssignRoom.ts              ← 수동 배정 뮤테이션
└── room.types.ts                       ← 타입 정의

entities/event/room/
├── useGetEventRoomList.ts              ← 이미 존재 (stub → 실제 API로 교체)
├── useGetEventParticipantRoomList.ts   ← 신규
├── useGetAvailableRoomList.ts          ← 신규
├── useGetRoomAssignSummary.ts          ← 신규
└── useReusableRoomList.ts              ← 이미 존재 (stub → 실제 API로 교체)
```

### 레이아웃 구조 (RoomAssignmentPage)

```tsx
// 전체 화면 flex 컨테이너 (overflow hidden, calc 높이)
<div className="flex flex-col gap-10 h-[calc(100dvh-13.75rem)] overflow-hidden">
  {/* 툴바 */}
  <div className="flex items-end justify-between shrink-0">
    <DateSection />
    <ActionButtons />  {/* 객실 재등록, 자동 배정, 배정 확정 */}
  </div>

  {/* 메인 컨텐츠 (좌/우 패널) */}
  <div className="flex gap-8 min-h-0 flex-1">
    {/* 좌측: 객실 */}
    <div className="w-[416px] flex flex-col gap-10 shrink-0">
      <RoomStatusCard />
      <RoomCardList />
    </div>

    {/* 우측: 인원 */}
    <div className="flex-1 min-w-0 flex flex-col gap-10">
      <ParticipantStatusCard />
      <ParticipantRoomTable />
    </div>
  </div>
</div>
```

---

## 14. 구현 우선순위

| 순위 | 항목 | 의존성 |
|------|------|--------|
| 1 | `RoomAssignmentPage` 레이아웃 확정 (좌/우 패널 구조) | - |
| 2 | `ParticipantRoomTable` – 컬럼/DataGrid 구현 (stub 데이터) | DataGrid single/multi select |
| 3 | `RoomCardList` + `RoomCardItem` UI 구현 | - |
| 4 | `RoomStatusCard` + `ParticipantStatusCard` 현황 카드 | - |
| 5 | `RoomManualAssignModal` UI 구현 (stub 데이터) | DataGrid checkbox select |
| 6 | `RoomInfoLoadModal` 업데이트 (Figma 8574:75149 기준) | DataGrid radio select |
| 7 | 필터/검색 상태 관리 (`useRoomAssignmentFilters`) | - |
| 8 | API 연동 – 조회 훅 교체 | 백엔드 스펙 |
| 9 | API 연동 – 뮤테이션 (자동 배정, 수동 배정, 확정) | 백엔드 스펙 |
| 10 | 예외 케이스 처리 (에러 토스트, 비즈니스 에러 코드) | 백엔드 스펙 |

---

## 15. 확인이 필요한 정책

| # | 항목 | 비고 |
|---|------|------|
| 1 | 배정 확정 버튼 활성화 조건 | 임시배정 인원 > 0? |
| 2 | 배정 확정 후 재변경 가능 여부 | 취소 후 재배정 플로우 |
| 3 | 자동 배정 알고리즘 기준 | 성별, 부서, 직급 순? |
| 4 | 정원 초과 배정 시 처리 | 차단 vs 경고 |
| 5 | 성별 불일치 배정 시 처리 | 차단 vs 경고 vs 허용 |
| 6 | 객실 재등록 버튼 동작 | 이동 화면/팝업? |
| 7 | 좌측 객실 카드 클릭 시 동작 | 상세 보기? 우측 필터링? |
| 8 | 수동 배정 팝업 "보기" 버튼 | 기배정 인원 상세 표시 방식 |
| 9 | 수동 배정 팝업 "잔여 객실 목록" (i) 아이콘 툴팁 내용 | |
| 10 | 객실 리스트 검색 기준 옵션 목록 | 객실 번호, 객실명 외 항목? |
| 11 | 행사 인원 필터 항목 | 성별, 부서, 행사권한, 배정상태? |
| 12 | 날짜 선택 시 범위 vs 단일 날짜 | DatePicker 타입 |
| 13 | 인원 배정 현황의 "임시배정" 개념 | 자동 배정만? 수동도 포함? |
| 14 | 혼합 객실 성별 배정 허용 범위 | |
| 15 | API 페이지네이션 파라미터 구조 | skip/limit vs page/size |
| 16 | 배정 가능한 인원 범위 | 행사 참가자만? 운영자 포함? |
| 17 | 수동 배정 후 자동 배정 재실행 가능 여부 | 기존 임시배정 덮어쓰기 여부 |

---

## 참고 – 유사 기능 레퍼런스

| 참고 기능 | 경로 | 활용 포인트 |
|-----------|------|-------------|
| 교통수단 배정 | `features/event/transport/` | 배정 뮤테이션 패턴, TransportAssignmentModal 구조 |
| 행사 인원 관리 | `features/event/member/` | DataGrid 다중 선택, 벌크 액션 패턴 |
| 회사 그룹 멤버 | `features/company/group/` | `useMemberListModals` 패턴, 팝업 상태 관리 |
| DataGrid | `shared/components/data-grid.tsx` | `selectable.mode: 'single'` (radio), `'multiple'` (checkbox) |
