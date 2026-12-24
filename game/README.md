# 이세계 개표소

이세계로 넘어간 현대인들이 이끌어 낸 첫 선거에서 표를 세는 인크리멘탈 게임입니다. 책상 위 용지를 후보 상자에 넣고, 고블린과 골렘을 고용해 개표소를 키웁니다. 마왕의 뒷돈과 교회의 부탁에 어떻게 답하느냐에 따라 당선자가 달라집니다.

## 실행

Node.js 22.18 이상이 필요합니다.

```bash
npm install
```

```bash
npm run dev
```

## 확인

| 명령 | 하는 일 |
| --- | --- |
| `npm test` | 규칙, 저장, 밸런스 테스트 |
| `npm run sim` | 플레이 방식별로 첫 엔딩까지 걸리는 시간 출력 |
| `npm run build` | `dist/`에 배포 파일 만들기 |
| `npm run e2e` | 빌드한 게임을 실제 브라우저로 확인. 먼저 `npm run build`, 그리고 Playwright가 전역에 설치되어 있어야 합니다. 화면은 `e2e/shots/`에 남습니다 |

## itch.io에 올리기

1. `npm run package`로 `isekai-vote-count.zip`을 만듭니다.
2. itch.io에서 새 프로젝트를 만들고 종류를 **HTML**로 고릅니다.
3. zip을 올리고 **This file will be played in the browser**를 켭니다.
4. 화면 크기는 1200 × 760을 권합니다. **Mobile friendly**와 **Fullscreen button**도 켭니다.

## 고칠 때

- 수치는 모두 `src/core/balance.ts`, 글은 모두 `src/text/ko.ts`에 있습니다.
- `src/core`는 화면, 시계, 난수를 직접 쓰지 않습니다. 시간과 난수는 인자로 받습니다.
- 수치를 바꾸면 `npm run sim`으로 걸리는 시간을 확인하세요.
- 저장 형식을 바꾸면 `src/core/save.ts`에서 이전 저장도 읽을 수 있게 해야 합니다.

## 글꼴

[Galmuri](https://github.com/quiple/galmuri) (SIL Open Font License 1.1). 라이선스 전문은 배포 파일의 `Galmuri-LICENSE.txt`에 들어 있습니다.
