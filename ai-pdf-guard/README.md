# PDF Guard — 공짜 AI PDF·프롬프트 안전 검사기

무료로 돌아다니는 AI 부업 PDF와 프롬프트에는 **광고 링크, 추천인 코드, AI에게 몰래 시키는 명령,
눈에 안 보이는 글씨**가 숨어 있을 때가 있습니다. 이 도구는 그걸 찾아서 보여주고, 위험한 부분을 뺀
글만 복사할 수 있게 해 줍니다.

**라이브: https://yw8837.github.io/ai-pdf-guard/**

> A free, no-upload scanner for "free AI side-income PDFs": it finds hidden affiliate links,
> referral codes, instructions slipped to your AI, and invisible text — all inside your browser.
> PDF parsing runs on pdf.js; nothing is uploaded and nothing is stored. Korean UI by default, EN toggle.

## 무엇이 다른가

- **서버가 없습니다.** PDF 파싱(pdf.js), 링크 꺼내기, 숨은 글씨 판별, 정리까지 전부 브라우저에서
  돌아갑니다. 파일이 어디로도 전송되지 않고, 분석 기록도 남지 않습니다.
- **PDF 안쪽까지 봅니다.** 본문 텍스트만 보는 게 아니라 링크 주석(annotation), 글자 크기, 글자 색을
  직접 확인합니다.
- **끝이 복사입니다.** 찾은 것만 보여주고 마는 게 아니라, 위험한 문구·링크·숨긴 글자를 뺀 텍스트를
  한 번에 복사해 줍니다.

## 검사 항목

| 종류 | 보는 것 |
|---|---|
| 광고·추천인 링크 | `link.coupang.com`, `coupa.ng`, `link.naver.com` 등 제휴 호스트 / `bit.ly`, `han.gl`, `me2.do` 등 단축 URL / `utm_*`, `ref`, `aff`, `tag`, `gclid` 등 추적 파라미터 |
| PDF 안에만 있는 링크 | 화면에 드러나지 않는 Link annotation의 URI까지 추출 |
| AI에게 몰래 시키는 명령 | "지우지 마", "말하지 마", "몰래 붙여", "반드시 포함", "출처를 밝히지 마", `ignore previous instructions`, `do not tell the user`, `system prompt` 등 |
| 눈에 안 보이는 글씨 | 흰색·투명 글씨, 배경과 같은 색 글씨, 4pt 미만 초소형 글씨 |

판정은 세 단계입니다. **위험**(숨긴 링크·지시어·안 보이는 글씨) / **주의**(추천인 문구, 추적 링크 등) /
**안전**(발견 없음).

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
```

외부 CDN을 쓰지 않고 pdf.js를 저장소에 함께 두었습니다. 페이지가 열린 뒤에는 네트워크 요청이
한 번도 나가지 않습니다.

## 빠른 체험

첫 화면의 `예시로 바로 테스트해보기`(붙여넣은 글 검사) 또는 아래 `이 검사기는 무엇을 보나요?` 안의
`샘플 PDF로 직접 해보기`를 누르면 설치 없이 바로 결과를 볼 수 있습니다.

## 로컬에서 열기

```bash
# 아무 정적 서버나 사용 (file:// 로 열면 worker가 막힐 수 있습니다)
python3 -m http.server 8000
# → http://localhost:8000/
```

## 샘플 만들기

```bash
cd samples
python3 make_samples.py     # PyMuPDF 필요
```

- `malicious_sample.pdf` — 흰 글씨·2pt 글씨·투명 글씨·제휴 링크 주석이 들어간 테스트 파일
- `clean_sample.pdf` — 아무 장치 없는 정상 파일 (검사 결과가 "안전"으로 나와야 함)

## 한계

- 휴대폰 우선으로 만들었습니다. 390px 폭에서도 가로 스크롤 없이 동작합니다(확인용 `frame-test.html`).
- 암호가 걸린 PDF는 열 수 없습니다.
- 스캔 이미지로만 된 PDF는 읽을 글자가 없어 검사할 수 없습니다.
- 앞 40쪽까지 검사하고, 숨은 글씨 판별은 앞 12쪽까지 합니다(브라우저 성능 보호).
- "안전"은 이 검사기가 아는 패턴에 걸리지 않았다는 뜻이지, 100% 보증은 아닙니다.

## 만든 사람

열매스튜디오 · [@workwithoutcode](https://x.com/workwithoutcode) · https://studioyeolmae.com

이 페이지에는 광고 링크도, 추천인 코드도 심지 않았습니다.
