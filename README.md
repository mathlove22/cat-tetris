# 냥이 테트리스 (Cat Tetris)

고양이 얼굴 하나가 블록 한 칸인 큐트 테트리스. 모든 냥이는 코드로 그린 SVG이며, 한 줄이 지워지면 냥이들이 눈을 동그랗게 뜨고 놀라다가 별눈이 되어 **"펑!"** 하고 사라집니다.

- **플레이:** https://mathlove22.github.io/cat-tetris/
- **냥이 조각 도감:** https://mathlove22.github.io/cat-tetris/cats.html

## 특징

- **냥이 조각 7종**: 치즈냥(I)·모찌(O)·루나(T)·라떼(S)·구름(Z)·보리(J)·삼색이(L) — 품종마다 다른 귀·무늬·눈 색
- **표정 6종**: 평온 / 깜빡 / 행복(^ ^) / 놀람!(눈 동그랗게) / 반짝(별눈) / 어지럼(X_X)
- **줄 클리어 연출**: 놀람 표정(약 0.4초) → 별눈으로 부풀며 미니 냥이·별·하트 파티클과 함께 펑 → 사람 목소리 **"냥~"** 재생 (여러 줄이면 줄마다 60ms 간격으로 음정을 올려 "냥냥냥냥!")
- **게임성**: 7-bag, SRS 회전·벽킥, 홀드, 고스트 피스, 소프트/하드 드롭, 콤보 보너스, 10줄마다 레벨 업, 베스트 기록(localStorage)
- **사운드**: WebAudio 합성 효과음 + CC0 사람 목소리 냥 클립 5개(임베드), 사운드 on/off
- **반응형**: 데스크톱 3단 레이아웃 + 모바일 터치 버튼(2줄 그리드), 모바일에서는 보드가 한눈에 들어오도록 자동 스크롤

## 조작

| 키 | 동작 |
|---|---|
| `←` `→` | 좌우 이동 (길게 누르면 연속 이동) |
| `↓` | 소프트 드롭 (+1점/칸) |
| `↑` / `X` / `D` | 시계 방향 회전 |
| `Z` / `A` | 반시계 방향 회전 |
| `Space` | 하드 드롭 (+2점/칸) |
| `C` / `Shift` | 홀드 (락마다 1회) |
| `P` / `Esc` | 일시정지 / 계속 |
| `M` | 사운드 on/off |
| `Enter` / `R` | 시작 · 게임 오버 후 재시작 (R은 일시정지 중에도) |

점수: 1줄 100 · 2줄 300 · 3줄 500 · 4줄 800 × 레벨, 연속 콤보 시 +50 × 콤보 × 레벨.

## 파일 구성

| 파일 | 설명 |
|---|---|
| `index.html`, `game.css`, `game.js` | 게임 본체 (캔버스 렌더링, 연출, 입력, 사운드) |
| `game-core.js` | 순수 게임 로직 (보드, 7-bag, SRS 킥, 점수, 콤보) |
| `cats.js` | 냥이 SVG 생성기 (7품종 × 6표정) + 조각 미리보기 |
| `cats.html`, `cats.css`, `gallery.js` | 냥이 조각 도감 페이지 |
| `meow-clips.js` | 냥 소리 클립 5개 (base64 data URI 임베드, `file://`에서도 재생) |
| `sounds/` | 원본 클립(`meow-1..5.mp3`)과 출처·가공 기록(`CREDITS.md`) |
| `tests/core.test.js` | 로직·SVG·냥 클립 검증 테스트 27개 |

빌드 도구 없이 정적 파일만으로 동작합니다. `index.html`을 브라우저로 열거나 아무 정적 서버에나 올리면 됩니다.

## 테스트

```bash
node tests/core.test.js
```

## 크레딧

- **냥 소리(사람 목소리, CC0 1.0)**
  - OpenGameArt — *Kitten Mew* by AntumDeluge (https://opengameart.org/content/kitten-mew)
  - BigSoundBank — *Cat Meow Made with Mouth* by Joseph Sardin (https://bigsoundbank.com/cat-meow-made-with-mouth-s0926.html)
  - 가공: 트리밍·페이드·−17 LUFS 정규화, 아기 톤 피치 보정(+6반음, 포먼트 시프트). 자세한 내용은 [`sounds/CREDITS.md`](sounds/CREDITS.md)
- **폰트**: Jua, Gowun Dodum (Google Fonts, SIL Open Font License)
- 나머지 효과음과 모든 그래픽(SVG)은 이 프로젝트에서 직접 제작했습니다.
