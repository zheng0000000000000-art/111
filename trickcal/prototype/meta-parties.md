# 메이저 파티 체험
첫 화면에서 **파티 골라보기**. 순수·활발·우울·냉정·광기의 6인 파티를 같은 몬스터전에서 플레이한다. 상위권 픽을 참고한 데모로 일부 파티는 역할이 잘 드러나도록 재구성했다. 파티는 이 단계에서는 직접 선택한다. 기존 조합 비교와 모험의 영입 풀은 그대로다.

| 성격 | 중심 사도 | 보는 것 |
| --- | --- | --- |
| 순수 | 에르핀(왕도) | 왕마력탄 첫 발사, 첫 처치, SP 환급과 연사 |
| 활발 | 네르(빡침) | 평타 유지와 빡침 중 추가타 |
| 우울 | 요미 | 장판 지속 피해, 포셔 변이 또는 아멜리아(R41) 감전으로 버는 시간 |
| 냉정 | 우이(기억) | 고학년 예열 1~3단계, 전열 생존과 회복 |
| 광기 | 스키아·티그(영웅) | 두 딜러를 돕는 시간 가속, 보호막 또는 회복 |

3학년 시작, 계정 성장·어사이드·아이템·단독 호스트 보정 없음. 공명은 파티 성격으로 선택한다. 시작 SP, 스탯과 피해 계수는 시연용. 예를 들어 모모 분신은 전열 보호막, 포셔 변이는 행동 중단으로 단순화했다. 본편 AI·타기팅이나 원작과 같은 피해량을 재현하는 빌드는 아니다. 사도별 단순화 내역은 units.js.

출처: [심해 대격돌 시즌 1 상위 300명 유저 집계](https://gall.dcinside.com/mgallery/board/view/?id=rollthechess&no=3958813) · [순수 해역 운용](https://gall.dcinside.com/mgallery/board/view/?id=rollthechess&no=3801273) · [활발 190m](https://www.youtube.com/watch?v=zNWJQhttAPQ) · [우울 해역 300m](https://gall.dcinside.com/mgallery/board/view/?id=rollthechess&no=3872161) · [광기 200m](https://www.youtube.com/watch?v=ZqLOaYqbqh8) · [한국판 사도 스킬 자료](../notes/research/kr-3star-skill-reference.md).

검증: `node verify-meta.cjs`, `node verify-pve.cjs`, `node verify-formula.cjs`.
