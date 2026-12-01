# 에르핀의 모험 · 한글 폰트 후보

캐릭터 이미지를 쓰지 않는 웹 체험 데모의 타이포그래피 후보. 원작 UI나 원작 폰트를 재현하지 않는다.

| 후보 | 역할 | 원본 및 라이선스 |
| --- | --- | --- |
| **주아 (Jua)** | 채택. 화면 제목과 주요 행동 버튼. 둥근 획으로 가벼운 게임 인상을 준다. | [미리보기](https://fonts.google.com/specimen/Jua) · [SIL OFL 1.1](https://github.com/google/fonts/blob/main/ofl/jua/OFL.txt) |
| **Pretendard Variable** | 채택. 사도 이름, 체력 수치, 스킬 설명, 히스토리, 일반 버튼. | [공식 저장소 및 SIL OFL 1.1](https://github.com/orioncactus/pretendard#라이선스) · [v1.3.9](https://github.com/orioncactus/pretendard/releases/tag/v1.3.9) |
| **Galmuri 11** | 대안. 픽셀풍을 더 강조하려는 경우 큰 제목에서만 비교. 작은 UI 본문에는 쓰지 않는다. | [제작자 미리보기](https://quiple.dev/font/galmuri) · [SIL OFL 1.1](https://github.com/quiple/galmuri) |

## 웹 적용

- 주아는 Google Fonts, Pretendard Variable 1.3.9는 jsDelivr의 동적 서브셋을 불러온다. 웹폰트를 받지 못해도 시스템 한글 글꼴로 표시된다.
- 현 수정은 글꼴과 제목·주요 버튼의 글자 크기에 한정한다. 전투와 데이터는 변경하지 않는다.
- 후보 폰트 바이너리는 저장소에 넣지 않는다. 나중에 파일을 번들로 배포할 경우 각 출처의 저작권 고지와 OFL 원문을 함께 보존한다.
