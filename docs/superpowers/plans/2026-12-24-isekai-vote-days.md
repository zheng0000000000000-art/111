# 이세계 개표소 하루 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 오늘 셀 표를 다 세면 끝나는 하루, 신문과 정산, 쌓였다 없어지는 상자와 용지를 넣는다.

**Architecture:** 며칠째인지는 단계와 센 표로 계산한다(`dayAt`). 저장에는 오늘의 정산과 이번 선거의 신문만 남긴다. `settle`이 `closeDays`를 불러 넘긴 날마다 신문을 한 장씩 만든다.

**Spec:** `docs/superpowers/specs/2026-12-24-isekai-vote-days-design.md`

## Global Constraints

- 기본 계획의 제약을 그대로 따른다. `src/core`는 화면, 시계, 난수를 직접 쓰지 않는다. 수치는 `balance.ts`, 글은 `text/ko.ts`.
- 13일: 마을 1, 영지 3, 왕국 9. 끝나는 지점은 설계서 2절의 값.
- 저장 버전은 1 그대로. 하루 정보는 없어도 읽는다.

## Review Focus

- 한 번에 여러 날을 넘기는 개표: 날마다 신문 한 장, 표의 합은 정확히 전체 표.
- 하루가 끝나는 순간의 실수, 편지 답, 저장: 어느 날 것인지 한 번만 기록한다.
- 하루 정보가 없거나 망가진 저장: 진행은 지키고 하루만 새로 만든다.
- 편지와 신문이 함께 있을 때 360, 720, 1200 폭: 용지를 가리지 않는다.
- 결과 창, 편지, 신문이 겹치는 순간: 창이 사라지거나 게임이 멈추지 않는다.

### Task 1: 하루 규칙과 저장

**Files:** Create `game/src/core/days.ts`, `game/tests/days.test.ts`; Modify `types.ts`, `balance.ts`, `engine.ts`, `events.ts`, `offline.ts`, `save.ts`

**Produces:** `DAYS = 13`, `dayAt(stage, votes): number`, `todayLeft(s): number`, `todayShare(s): number`(센 비율 0~1), `newDays(stage, votes): Days`, `closeDays(s): void`; `GameState.days: { today: Today; papers: Paper[] }`

- [ ] 실패하는 테스트: 날짜 경계, 여러 날 넘기기, 표와 금화의 합, 실수 없는 하루, 편지 답 기록, 예전 저장
- [ ] 구현, `npm test`, 커밋

### Task 2: 신문과 정산 화면

**Files:** Create `game/src/ui/news.ts`; Modify `ko.ts`, `dialogs.ts`, `info.ts`, `layout.ts`, `index.ts`, `style.css`, `e2e/play.mjs`

- [ ] 실패하는 화면 확인: 하루가 끝나면 신문 단추, 펼치기, 지난 신문, 결과 창의 정산, 자리 비움 안내
- [ ] 구현, 확인, 커밋

### Task 3: 상자, 용지 더미, 시간대

**Files:** Create `game/src/art/sky.ts`; Modify `hall.ts`, `booth.ts`, `pixel.ts`, `desk.ts`, `main.ts`, `sfx.ts`, `style.css`, `e2e/play.mjs`

- [ ] 실패하는 화면 확인: 더미의 종이 수, 폭별로 편지와 신문이 용지를 가리지 않음
- [ ] 구현, 폭별 네 시간대 화면을 직접 보고 고침, 커밋

### Task 4: 마무리

- [ ] 새 검토자의 전체 검토, 한 번의 수정, PR과 플레이 링크 갱신
