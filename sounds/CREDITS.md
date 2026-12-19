# 냥 소리 출처 (Sound Credits)

"한 줄 클리어 – 펑!" 순간에 재생되는 **"냥~" 소리**는 진짜 고양이 울음이 아니라, **사람이 입으로 고양이 흉내를 낸 CC0(퍼블릭 도메인) 녹음**을 잘라내고 음량을 보정해 사용했습니다.

| 게임 파일 | 원본 | 저작자 | 라이선스 | 원본 페이지 |
|---|---|---|---|---|
| `meow-1.mp3` | Kitten Mew (`kitten_mew-1.wav` — "Me... imitating a kitten mewing") | AntumDeluge (OpenGameArt) | CC0 1.0 | https://opengameart.org/content/kitten-mew |
| `meow-2.mp3` | Cat Meow Made with Mouth (s0926) — 9.30–10.26초 구간 | Joseph Sardin (BigSoundBank) | CC0 1.0 | https://bigsoundbank.com/cat-meow-made-with-mouth-s0926.html |
| `meow-3.mp3` | Cat Meow Made with Mouth (s0926) — 12.79–13.75초 구간 | Joseph Sardin (BigSoundBank) | CC0 1.0 | https://bigsoundbank.com/cat-meow-made-with-mouth-s0926.html |
| `meow-4.mp3` | Cat Meow Made with Mouth (s0926) — 20.34–21.61초 구간 | Joseph Sardin (BigSoundBank) | CC0 1.0 | https://bigsoundbank.com/cat-meow-made-with-mouth-s0926.html |
| `meow-5.mp3` | Cat Meow Made with Mouth (s0926) — 26.02–27.33초 구간 | Joseph Sardin (BigSoundBank) | CC0 1.0 | https://bigsoundbank.com/cat-meow-made-with-mouth-s0926.html |

- **라이선스**: 모두 CC0 1.0 Universal (Public Domain Dedication). 출처 표기 의무는 없지만, 만든 분들께 감사하는 마음으로 게임 하단과 이 문서에 표기합니다.
  - BigSoundBank 각 페이지 License 항목: "CC0 (public domain): Free and royalty-free" (저작자 Joseph Sardin)
  - OpenGameArt "Kitten Mew": License(s) CC0, 설명 "Me... imitating a kitten mewing." (저작자 AntumDeluge)
- **가공 내용**:
  1. 입냥 모음(28초)에서 구간별로 잘라내고(앞뒤 여유 20–30ms 포함), 15ms 페이드 인 / 60–70ms 페이드 아웃, −17 LUFS 음량 정규화, 44.1kHz 모노 MP3 80kbps 인코딩.
  2. **더 애기애기한 톤 보정**(2026-12-19 추가 요청): `meow-2..5`(원본 약 480Hz의 남성 톤)에 ffmpeg `rubberband`로 피치 ×1.44–1.46(약 +6반음, 포먼트도 함께 이동) + 템포 ×1.18–1.38을 적용해 약 690–735Hz의 아기 목소리 톤, 0.81–0.94초 길이로 다듬음. `meow-1`은 원래부터 약 1050–1100Hz의 높은 새끼고양이 "뮤" 톤이라 피치 ×1.05, 템포 ×1.15만 적용(0.79초). 이후 다시 −17 LUFS로 정규화.
  3. 게임에서 여러 줄이 동시에 지워질 때는 줄마다 재생 속도를 조금씩 올리되(meow-2~5는 행당 +0.075, meow-1은 +0.05), 지나치게 쇳소리가 나지 않도록 조정.
- **게임 내 사용법**: `meow-clips.js`에 위 5개 클립을 base64 data URI로 넣어 `file://`에서도 바로 디코딩·재생되도록 했습니다. 줄이 지워질 때마다 5개 중 하나를 무작위로 골라 재생하고, 여러 줄이 동시에 지워지면 줄마다 60ms 간격으로 조금씩 높은 음정(playbackRate +0.1씩)으로 이어서 울립니다. 클립 디코딩 전이거나 클립이 없으면 합성 "야옹" 소리로 대체됩니다.
- **다른 효과음**(이동, 회전, 드롭, 놀람, 콤보, 레벨 업 등)은 모두 브라우저 WebAudio로 실시간 합성한 오리지널 사운드입니다.
- **변경 기록**: 처음에는 진짜 고양이 울음(Little meow of a cat, BigSoundBank s1475/1476/1479/1481)을 썼으나, 실제 고양이 소리라는 이질감 때문에 사용자 요청으로 사람이 입으로 낸 "냥~" 소리로 전부 교체했습니다.
