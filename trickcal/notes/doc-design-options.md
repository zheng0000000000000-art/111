# 문서(덱) 폰트·디자인 선택지

> 2026-11-26 조사. **적용: 폰트 B안 + 디자인 1(배지 통일)·2(문서별 강조색)** (사용자 선택, 두 덱에 반영)
> 프로토타입 화면 폰트는 [font-candidates.md](font-candidates.md) (Jua + Pretendard).

## 조건

- 덱(Slides)은 Google Fonts 링크를 바로 쓰고, 그 밖의 폰트는 파일 업로드가 필요하다. Pretendard는 Google Fonts에 없음 → 업로드 (SIL OFL)
- 업로드 폰트는 PowerPoint 내보내기에서 빠질 수 있다
- 트릭컬 실제 UI 폰트에 대한 공개 자료는 찾지 못함. 원작 폰트를 재현하지 않는다

## 참고

- 일반 포트폴리오 조언: 튀는 디자인 폰트보다 산세리프 한 벌 + 굵기로 강약 ([코멘토](https://www.comento.kr/job-questions/모든회사/모든직무/이력서_프토플리오 글씨체-614809))
- 한글 Google Fonts: Gothic A1 (9 굵기), Hahmlet (가변), Gowun Dodum (손글씨 느낌의 인문주의 산세리프), 나눔고딕 (3 굵기) ([Google Fonts 한국어 지원](https://developers.googleblog.com/2018/04/google-fonts-launches-korean-support.html), [Hahmlet](https://fonts.google.com/specimen/Hahmlet), [Gowun Dodum](https://fonts.google.com/specimen/Gowun%2BDodum/about), [Gothic A1](https://fontsource.org/fonts/gothic-a1/about))

## 폰트 안

| 안 | 제목 | 본문 | 느낌 | 걸리는 점 |
| --- | --- | --- | --- | --- |
| A. 현재 | Jua | IBM Plex Sans KR | 트릭컬처럼 귀여움 | 분석 문서에서 제목까지 둥글면 가벼워 보일 수 있음 |
| **B. 절충 (Claude 권장)** | 표지·장 표지만 Jua, 슬라이드 제목은 IBM Plex Sans KR Bold | IBM Plex Sans KR | 첫인상은 트릭컬 톤, 본문은 업무 문서 | 역할 구분 필요 |
| C. 업무형 | Gothic A1 Black | Gothic A1 | 가장 읽기 쉬운 기획서 | 개성 적음 |
| D. 프로토타입과 통일 | Jua | Pretendard (업로드) | 프로토타입과 같은 글꼴 | PowerPoint 내보내기에서 빠질 수 있음 |

## 디자인 다듬을 것 (후보)

1. **표시 배지 통일:** 추정 · 확인 전 · 사용자 의견 · 기존 실험 · 가안을 같은 모양의 배지 + 색 구분으로
2. **문서별 강조색:** 역기획서 남색 / 제안서 로즈
3. **성격 5색은 정보 구분에만** (성격 표시, 파티 구성)
4. **장 번호 · 제목 위치 고정** (왼쪽 위)
5. **표 밀도:** 7줄이 넘는 표(H1~H8, R1~R11)는 나누거나 핵심만 본문에

## 적용한 내용 (11-26)

- **폰트 B:** 표지·장 표지의 큰 제목(h1)만 Jua. 슬라이드 제목·큰 숫자·단계 번호는 IBM Plex Sans KR Bold
- **배지:** 확인 전(노랑) · 추정·가설(남회색) · 사용자 의견·관찰(분홍) · 기존 실험(회색) · 자료 출처(초록). 장 머리말의 괄호 표기와 "설계 의도 (추정)" 상자를 배지로 바꿈. 역기획서 0장에 범례
- **강조색:** 역기획서 남색 #2B4C8C, 제안서 로즈 #B83A55
