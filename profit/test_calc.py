# 실수령 계산기 회귀 테스트 — 실제 렌더된 화면에서 숫자를 확인한다
# 실행: python3 site/profit/test_calc.py
import sys, threading, functools, http.server, socketserver, pathlib
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent  # site/
PORT = 8791

disps = []  # (설명, 판매가, 건수, 판매처, 기대값 dict)

def won(n):
    neg = n < 0
    s = f"{abs(round(n)):,}"
    return ("−" if neg else "") + s + "원"

# 기대값은 손으로 계산한 값 (요율 × 판매가 + 부가세 10%)
cases = []

def case(name, price, count, plan, net1, fee, netm=None, sub=0):
    cases.append(dict(name=name, price=price, count=count, plan=plan, net1=net1, fee=fee,
                      netm=price * count - fee * count - sub))

# 래피드 Free 4.95% : 29,000 → 464+841+131=1,436
case("래피드 Free 29,000", 29000, 10, "rap_free", 27564, 1436)
# 990 → 16+29+4=49
case("래피드 Free 990", 990, 100, "rap_free", 941, 49)
# 10,000 → 160+290+45=495 (래피드 안내 예시와 같은 값)
case("래피드 Free 10,000", 10000, 1, "rap_free", 9505, 495)
# Lite 8.25% : 29,000 → 1334+841+218=2,393
case("래피드 Lite 29,000", 29000, 5, "rap_lite", 26607, 2393)
# Pro 월 4.95% + 30,000 : 29,000 10건 → 275,640 − 30,000
case("래피드 Pro 월 29,000", 29000, 10, "rap_pro_m", 27564, 1436, sub=30000)
case("래피드 Pro 연 29,000", 29000, 10, "rap_pro_y", 27564, 1436, sub=24000)
# 크몽: 공식 예시 3,500,000 → 3,039,650 / 5,000,000 → 4,412,600
case("크몽 공식예시 350만", 3500000, 1, "kmong", 3039650, 460350)
case("크몽 공식예시 500만", 5000000, 1, "kmong", 4412600, 587400)
# 크몽 39,000 → 6,396+1,287+768 = 8,451 → 30,549 (공개 계산 사례와 대조)
case("크몽 39,000", 39000, 1, "kmong", 30549, 8451)

def serve():
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT))
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(("127.0.0.1", PORT), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd

def main():
    httpd = serve()
    fails, checks = [], 0
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={"width": 390, "height": 844})
        errs = []
        pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.goto(f"http://127.0.0.1:{PORT}/profit/", wait_until="networkidle")

        def setv(price, count, plan):
            pg.fill("#price", str(price))
            pg.fill("#count", str(count))
            pg.check(f'input[name="plan"][value="{plan}"]')

        for c in cases:
            setv(c["price"], c["count"], c["plan"])
            got = {
                "net1": pg.inner_text("#net1"),
                "fee": pg.inner_text("#c_fee"),
                "netm": pg.inner_text("#m_net"),
            }
            checks += 1
            if got["net1"] != won(c["net1"]) or got["fee"] != "−" + won(c["fee"]) or got["netm"] != won(c["netm"]):
                fails.append((c["name"], "기대", won(c["net1"]), "−" + won(c["fee"]), won(c["netm"]), "실제", *got.values()))

        # 실효 수수료율 표기
        setv(29000, 10, "rap_free")
        checks += 1
        if "4.95%" not in pg.inner_text("#rate1"):
            fails.append(("실효 수수료율", pg.inner_text("#rate1")))

        # Lite↔Pro 갈아타는 지점: 30,000/0.033=909,091, 24,000/0.033=727,273
        checks += 1
        be = pg.inner_text("#beLine")
        if "909,091원" not in be or "727,273원" not in be:
            fails.append(("손익분기", be))

        # 래피드 한도: 990원 → 초기 101건
        setv(990, 100, "rap_free")
        checks += 1
        lt = pg.inner_text("#limitText")
        if "101건" not in lt:
            fails.append(("한도 990", lt))
        # 29,000원 → 초기 3건, 등록 34건
        setv(29000, 10, "rap_free")
        checks += 1
        lt = pg.inner_text("#limitText")
        if "3건" not in lt or "34건" not in lt:
            fails.append(("한도 29,000", lt))
        # 크몽이면 한도 박스 숨김
        setv(29000, 10, "kmong")
        checks += 1
        if not pg.is_hidden("#limitBox"):
            fails.append(("크몽 한도박스", "보임"))

        # 비교표 최적 행: Free와 Pro의 판매 요율이 같아(1.6%) 요율만 보면 Free가 최적
        setv(29000, 100, "rap_lite")
        checks += 1
        best_label = pg.inner_text("#cmpTable tbody tr.best td:first-child")
        if "Free" not in best_label:
            fails.append(("비교표 최적(월290만)", best_label))
        setv(29000, 10, "rap_pro_m")
        checks += 1
        best_label = pg.inner_text("#cmpTable tbody tr.best td:first-child")
        if "Free" not in best_label:
            fails.append(("비교표 최적(월29만)", best_label))
        # 크몽만 골랐을 때 차액이 나오는지
        setv(29000, 10, "kmong")
        checks += 1
        lead = pg.inner_text("#cmpLead")
        if "더 남습니다" not in lead:
            fails.append(("비교 안내문", lead))

        # 정적 표(자주 쓰는 가격)와 엔진 값 대조
        rows = pg.query_selector_all("#quick tbody tr")
        checks += 1
        if len(rows) != 6:
            fails.append(("정적표 행 수", len(rows)))
        for tr in rows:
            tds = tr.query_selector_all("td")
            p = int(tds[0].inner_text().replace("원", "").replace(",", ""))
            rap_txt, km_txt, diff_txt = (td.inner_text() for td in tds[1:])
            setv(p, 1, "rap_free")
            rap_net = pg.inner_text("#c_net")
            setv(p, 1, "kmong")
            km_net = pg.inner_text("#c_net")
            checks += 1
            if rap_txt != rap_net or km_txt != km_net:
                fails.append((f"정적표 {p}", rap_txt, rap_net, km_txt, km_net))
            d = int(rap_net.replace("원", "").replace(",", "")) - int(km_net.replace("원", "").replace(",", ""))
            checks += 1
            if diff_txt.replace("원", "").replace(",", "") != str(d):
                fails.append((f"정적표 차이 {p}", diff_txt, d))

        # 입력 오류 처리
        pg.fill("#price", "0")
        checks += 1
        if pg.is_hidden("#err"):
            fails.append(("0원 오류표시", "안 뜸"))
        pg.fill("#price", "29000")

        # 복사 버튼
        setv(990, 100, "rap_free")
        pg.click("#copyBtn")
        checks += 1
        txt = pg.inner_text("#copybox")
        if "실수령 941원" not in txt or "94,100원" not in txt:
            fails.append(("복사문", txt))

        # 가로 넘침 없음
        checks += 1
        ow = pg.evaluate("document.documentElement.scrollWidth")
        if ow > 390 + 1:
            fails.append(("가로넘침 390", ow))
        pg.screenshot(path=str(pathlib.Path(__file__).parent / "shot_390.png"), full_page=True)

        # 태블릿 폭
        pg.set_viewport_size({"width": 768, "height": 1000})
        checks += 1
        ow = pg.evaluate("document.documentElement.scrollWidth")
        if ow > 768 + 1:
            fails.append(("가로넘침 768", ow))

        checks += 1
        if errs:
            fails.append(("콘솔오류", errs))
        b.close()
    httpd.shutdown()

    print(f"검사 {checks}건 · 실패 {len(fails)}건")
    for f in fails:
        print("  ✗", *f)
    return 1 if fails else 0

if __name__ == "__main__":
    sys.exit(main())
