# 07. Buy vs Build — Manifest(manyfast.io) & 자체 구현

> 용어 주의: **매니페스트(개념)** = 레포 내 구조화 SoT 파일(`unit-registry.yaml`). **Manifest(제품, manyfast.io)** = AI 제품기획 SaaS. 동음이의.

## manyfast.io(Manifest)가 하는 일
요구사항 → PRD·기능명세·유저플로우·와이어프레임 AI 생성 + AI 챗봇 + **Claude Code/Cursor MCP 연동** + MD/Excel 내보내기 + 진행률% . 구독 $0/$20/$80.

→ 본 문서 "기획 AX"의 **구조화·생성·챗봇 레이어를 그대로 구현**한 도구.

## Buy vs Build 분담
| 레이어 | 결정 | 이유 |
|--------|------|------|
| 기획 구조화·PRD·챗봇 | **Buy(Manifest)** | 성숙·빌드 절약 |
| 와이어프레임 | 택1 | Figma와 충돌 → 디자인 SoT 하나만 |
| 작업 SoT·진행률 집계 | **Build(소유)** | 결정적·단일 SoT라야 드리프트 0 |
| 정합검증·커버리지·as-built | **Build(소유)** | 제품이 안 함 + 계약과 결합 |
| 개발 연동(codegen) | 이미 보유 | openapi-sync |

## 자체 구현(DIY) — 짓기 / 안 짓기
**비싼 건 AI가 아니라 비개발자가 만지는 surface**(캔버스·실시간협업). Manifest가 파는 게 그 surface.
| 짓기 ✅ (싸고 통합) | 안 짓기 ❌ (비싸고 중복) |
|---|---|
| PRD·스펙 구조화 생성(Claude 스킬) | 와이어프레임 캔버스 (Figma) |
| AI 챗봇(매니페스트 위) | 실시간 협업 편집 (CRDT — Figma/Docs) |
| 결정적 진행률 집계 | |
| MCP 연동(이미 보유) | |

→ 진짜 결정지점 = **"기획자용 저작 화면이 따로 필요한가?"** Figma+얇은 대시보드로 충분하면 자체 우위. 풍부한 PRD 캔버스가 꼭 필요하면 그 surface만 Notion/Manifest.

## 권장
기획 구조화·챗봇 front-end는 사고(빌드 절약), **SoT·정합검증·진행률·연동은 하네스 소유**. 도입 전: ① 출력이 파이프라인에 흘러드나 ② 데이터 경계 OK ③ Figma vs 와이어프레임 정리. **경쟁 아니라 역할 분담.**

> 시각 버전: [index.html](./index.html) §14·15
