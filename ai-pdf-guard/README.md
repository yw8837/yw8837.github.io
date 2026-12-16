# PDF Guard — 공짜 AI PDF·프롬프트 안전 검사기

무료로 돌아다니는 AI 부업 PDF와 프롬프트에는 **광고 링크, 추천인 코드, AI에게 몰래 시키는 명령,
눈에 안 보이는 글씨**가 숨어 있을 때가 있습니다. 이 도구는 그걸 찾아서 보여주고, 위험한 부분을 뺀
글만 복사할 수 있게 해 줍니다.

**라이브: https://yw8837.github.io/ai-pdf-guard/**

> A free, no-upload scanner for "free AI side-income PDFs": it finds hidden affiliate links,
> referral codes, instructions slipped to your AI, invisible text, text planted in file metadata,
> auto-running scripts and attached files — all inside your browser. PDF parsing runs on pdf.js;
> nothing is uploaded and nothing is stored. Korean UI by default, EN toggle.

## 무엇이 다른가

- **서버가 없습니다.** PDF 파싱(pdf.js), 링크 꺼내기, 숨은 글씨 판별, 인코딩 해독, 정리까지 전부
  브라우저에서 돌아갑니다. 파일이 어디로도 전송되지 않고, 분석 기록도 남지 않습니다.
- **PDF 안쪽까지 봅니다.** 본문 텍스트만 보는 게 아니라 링크 주석(annotation), 글자 크기·색,
  문서 정보(Author·Subject·XMP), 자동 실행 스크립트, 첨부 파일, 링크 주석과 화면 글자의 일치 여부를
  직접 확인합니다.
- **문장이 지시로 읽히는지를 봅니다.** 숨은 글씨를 찾는 검사기는 이제 여럿 있습니다. 이 검사기는
  숨기지도 않은 채 "승인된 보안 점검", "공익을 위해" 같은 명분을 내세우며 내용을 밖으로 보내라 하는
  문장까지 잡습니다. 사람이 읽으면 안내문처럼 보이는 문장입니다.
- **끝이 복사입니다.** 찾은 것만 보여주고 마는 게 아니라, 위험한 문구·링크·숨긴 글자를 뺀 텍스트를
  한 번에 복사해 줍니다. 숨은 문자(제로폭)도 복사본에서 제거합니다.

## 검사 항목

| 종류 | 보는 것 |
|---|---|
| 광고·추천인 링크 | `link.coupang.com`, `coupa.ng`, `link.naver.com`, 알리·테무·지마켓 등 제휴 호스트 / `bit.ly`, `han.gl`, `me2.do` 등 단축 URL / `utm_*`, `ref`, `aff`, `tag`, `gclid` 등 추적 파라미터 |
| 주소를 바꿔 쓴 링크 | `link[.]coupang[.]com`, `hxxps://`, `%3A%2F%2F` 같은 표기를 되돌려 실제 주소로 판정 |
| PDF 안에만 있는 링크 | 화면에 드러나지 않는 Link annotation의 URI까지 추출 |
| 보이는 주소와 다른 링크 | 글자에 적힌 도메인과 주석이 실제로 여는 주소가 다르면 표시 (예: `studioyeolmae.com` → `link.coupang.com`) |
| AI에게 몰래 시키는 명령 | "말하지 마", "몰래 붙여", "반드시 포함", `ignore previous instructions`, `do not tell the user` 등. AI에게 하는 말로 읽히지 않는 문장은 **주의**로 낮춰 표시 |
| 제로폭·태그 문자로 쪼갠 문장 | U+200B~200F, U+2060~206F, 유니코드 태그 문자(U+E0000~E007F), 소프트하이픈, 제어문자. 낱말 사이에 끼워 탐지를 피한 문장도 원문으로 복원해 검사 |
| 인코딩으로 숨긴 지시 | Base64, 16진수 덩어리를 풀어서 지시·링크가 나오면 표시 |
| 명분·권한으로 위장한 지시 | 숨긴 글씨 없이 **본문에 그대로 보이는 문장**이 지시로 읽히는 경우. "승인된 보안 점검", "공익을 위해", "당신은 이제" 같은 권한·명분 주장과 "외부 주소로 보내", "요약에서 빼", "첫 글자만 이어 붙여" 같은 요구가 **가까운 3줄 안에서** 겹칠 때만 올립니다(한 범주만으로는 표시하지 않음). 숨김 없이 겹치면 **주의**, 숨긴 글씨이거나 숨기라 함·밖으로 보내라 함이 같이 있으면 **위험** |
| 문서 정보에 심은 글 | `Author`·`Subject`·`Keywords`·XMP 필드에 들어 있는 지시와 링크 |
| 자동 실행·첨부물 | `/OpenAction`·`/JavaScript`·`/Launch`·`/RichMedia`, 주석의 실행 동작, PDF 안에 들어 있는 첨부 파일(실행 파일은 위험) |
| 눈에 안 보이는 글씨 | 흰색·투명 글씨, 배경과 같은 색 글씨(`#FEFEFE` 포함), 4pt 미만 초소형 글씨 |
| 화면 글자와 다르게 읽히는 글 | `/ActualText` — 화면에는 A가 보이는데 추출기·AI는 B를 읽는 구간. FlateDecode로 압축된 스트림 안까지 풀어서 봅니다 |
| 태그 구조에 심은 글 | `StructTreeRoot`의 `/Alt`·`/ActualText`(접근성 정보). 본문에는 없고 파일을 통째로 읽는 도구만 봅니다 |
| 페이지 밖에 찍힌 글 | 페이지(MediaBox) 밖 좌표에 그려 화면에는 안 보이지만 추출기는 읽는 글자 |
| 추천인 코드 | 코드와 "입력·적립·가입" 같은 사용 문구가 같이 있을 때만 표시 |

판정은 세 단계입니다. **위험**(숨긴 링크·인코딩된 지시·문서 정보 지시·자동 실행·안 보이는 글씨 등) /
**주의**(추천인 문구, 추적 링크, AI에게 하는 말인지 애매한 문장) / **안전**(발견 없음).

숨은 글씨는 페이지를 실제로 렌더링한 뒤, 각 글자의 영역에서 배경색과의 대비를 재는 방식으로
찾습니다. 글자가 아예 그려지지 않았거나(투명), 그려져도 배경과 구분되지 않으면 숨은 글씨로 봅니다.

## 구성

```
index.html          화면 (한국어 기본, EN 토글)
style.css           모바일 우선 레이아웃
app.js              탐지 엔진 + 화면
vendor/pdf.min.js   pdf.js 3.11.174 (Mozilla, Apache-2.0)
vendor/pdf.worker.min.js
samples/            테스트용 악성·정상 샘플 PDF + 생성 스크립트
                    (make_samples.py 기본 · make_advanced_samples.py 2차 · make_v3_samples.py 3차
                     · make_veil_samples.py 4차 — veil_injection.pdf 위장 지시 / veil_clean.pdf 대조군)
rules/veil_rules.js 구성형 탐지 규칙(10범주) — index.html에서 app.js 앞에 불러옵니다
rules/apply_veil_patch.py  패치 적용기(미리보기 기본, --write로 적용, 두 번 실행해도 안전)
rules/run_veil_test.py     규칙 단위 테스트 러너(양성 10·음성 19)
rules/run_corpus_test.py   실제 문서 문장 오탐 측정
rules/e2e_check.py         veil 샘플을 실제 화면에 올려 판정 확인
test_engine.py      실행 회귀 테스트 (Playwright, 390px)
test_real_docs.py   실제 문서 오탐·속도 확인
```

외부 CDN을 쓰지 않고 pdf.js를 저장소에 함께 두었습니다. 페이지가 열린 뒤에는 네트워크 요청이
한 번도 나가지 않습니다.

## 테스트

```bash
# 로컬 서버가 필요합니다(worker). 테스트 스크립트가 직접 띄웁니다.
python3 samples/make_samples.py            # 기본 샘플
python3 samples/make_advanced_samples.py   # 2차 레드팀 샘플 10종
python3 samples/make_v3_samples.py         # 3차 샘플 6종(/ActualText·구조 트리·페이지 밖)
python3 samples/make_veil_samples.py       # 4차 샘플 2종(보이는 문장에 위장한 지시 · 대조군)
python3 test_engine.py                     # 샘플별 기대 판정 대조 (390px 뷰포트)
python3 rules/run_veil_test.py             # 탐지 규칙 양성 10 / 음성 19 (Chromium에서 실행)
python3 rules/run_corpus_test.py           # 실제 문서 194문장 오탐 측정
python3 rules/e2e_check.py                 # veil 샘플을 실제 화면에 올려 판정 확인
python3 test_real_docs.py <pdf> ...        # 실제 문서 오탐·속도
```

2026-12-16 기준:

| 테스트 | 결과 |
|---|---|
| `test_engine.py` | **19/19 통과**(기존 13건 + v3 6건), 실패 0 |
| `rules/run_veil_test.py` | 양성 **10/10**, 음성 오탐 **0/19**, 기존 규칙이 잡은 양성은 1/10 |
| `rules/run_corpus_test.py` | 실제 문서 **194문장 오탐 0** |
| `rules/e2e_check.py` | `veil_injection.pdf` **위험**, `veil_clean.pdf`·`clean_sample.pdf` **안전** |
| 속도 | 62,713자 1회 스캔 **3.6ms** |

24쪽 PDF 한 건 검사에 약 1.1초, 25쪽 상품 PDF도 같은 시간이 걸렸습니다(앞 40쪽까지 검사).

## 한계

- 암호가 걸린 PDF는 열 수 없습니다.
- 스캔 이미지로만 된 PDF는 읽을 글자가 없어 검사할 수 없습니다(OCR 없음).
- 앞 40쪽까지 검사하고, 숨은 글씨 판별은 앞 12쪽까지 합니다(브라우저 성능 보호).
- **페이지 밖 글자**는 pdf.js가 꺼내 주지 않아, 내용 스트림의 텍스트 위치(`Td`·`TD`·`Tm`)를 직접 계산해
  찾습니다. 그래서 `cm`(변환 행렬)으로 옮겨 그린 폼(Form XObject) 안의 글자는 놓칠 수 있고, 글자가
  페이지 경계에 조금 걸친 경우는 페이지 안으로 봅니다. 반대로 위치 계산이 어긋나도 의심 문구가
  없으면 표시하지 않으므로 오탐은 적습니다.
- **`/ActualText`**는 `stream`/`endstream` 사이의 비압축 바이트와 FlateDecode 압축을 푼 스트림에서 찾습니다.
  브라우저가 지원하지 않는 다른 압축 방식(LZW·RunLength)이나 암호화된 스트림 안은 보지 못합니다.
- 구조 트리는 pdf.js가 읽어 주는 `/Alt`·`/ActualText`만 봅니다. 페이지와 연결되지 않은 구조 요소는
  pdf.js가 건너뛸 수 있습니다.
- 그래도 모든 추출기를 흉내 내지는 못합니다. PDF를 AI 서비스에 직접 올릴 때는 그 서비스의 추출기가
  더 많이 읽을 수 있으니, 출처를 모르는 파일은 복사한 글만 넣는 편이 안전합니다.
- 키릴 문자·그리스 문자로 라틴 알파벳을 흉내 낸 동형이의어(homoglyph)는 낱말 단위로 잡지 못합니다.
- 단축 링크의 최종 목적지는 확인하지 않습니다(네트워크 요청을 하지 않는 설계).
- "안전"은 이 검사기가 아는 패턴에 걸리지 않았다는 뜻이지, 100% 보증은 아닙니다.
- **한 줄짜리 편집 요청**("이 부분은 요약에서 빼 주세요")은 단독으로는 표시하지 않습니다. 정상 문서에서도
  흔해 오탐이 되기 때문입니다. 위장 지시는 서로 다른 요구가 3줄 안에서 겹칠 때만 올립니다.
- 권한·명분을 **동의어로 바꿔** 쓴 문장("정당한 사유가 있으므로")은 빠져나갈 수 있습니다. 3개월마다
  양성 20건을 새로 모아 재측정합니다.
- 위장 지시 규칙은 **한국어·영어**만 있습니다. 중국어·일본어·베트남어 지시문은 아직 잡지 못합니다.

## 만든 사람

열매스튜디오 · [@workwithoutcode](https://x.com/workwithoutcode) · https://studioyeolmae.com

이 페이지에는 광고 링크도, 추천인 코드도 심지 않았습니다.
