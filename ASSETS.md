# 외부 자산

모두 Poly Haven(https://polyhaven.com/license)의 CC0 재질이다. 1K JPG를 WebP로 바꿔 줄였고, 잡음이 많아 잘 줄지 않는 `asphalt_n`만 JPG로 다시 저장했다.

| 파일 (`assets/tex/`) | 원본 |
|---|---|
| `wall_*` | https://polyhaven.com/a/concrete_wall_008 |
| `floor_*` | https://polyhaven.com/a/concrete_floor_worn_001 |
| `asphalt_*` | https://polyhaven.com/a/asphalt_02 |
| `planks_*` | https://polyhaven.com/a/weathered_planks |
| `bark_*` | https://polyhaven.com/a/bark_willow |

## 글꼴

간판과 안내문을 그릴 때 쓴다. 실제로 쓰는 글자만 남긴 부분 글꼴이며 둘 다 SIL Open Font License 1.1이다. 라이선스 전문은 `public/licenses/`에 있어 함께 배포된다.

| 파일 (`assets/font/`) | 원본 | 받은 곳 |
|---|---|---|
| `noto-kr-700`, `noto-latin-700` | Noto Sans KR | npm `@fontsource/noto-sans-kr` |
| `blackhan-kr`, `blackhan-latin` | Black Han Sans | npm `@fontsource/black-han-sans` |

## 소리

| 파일 (`assets/sound/`) | 원본 | 라이선스 |
|---|---|---|
| `step1`~`step6` | TinyWorlds, "Different steps on wood, stone, leaves, gravel and mud", https://opengameart.org/content/different-steps-on-wood-stone-leaves-gravel-and-mud | CC0 |

원본의 자갈 소리(`gravel.ogg`)를 조금씩 다른 빠르기로 느리게 틀어 음을 낮추고, 높은 소리를 깎아 여섯 벌을 만들었다.

## 직접 만든 것

그 밖의 형태, 무늬, 간판 그림은 모두 코드로 만든다. 배경 음악과 강물, 전동차 소리도 음원 파일 없이 브라우저에서 만들어 낸다(`src/sound/music.ts`, `src/sound/around.ts`). 3D 모델은 외부에서 가져오지 않았다.
