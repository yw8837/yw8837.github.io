(() => {
  const root = document.getElementById("week-order");
  if (!root) return;
  const previous = [10, 12, 14, 40, 12, 36, 25];
  const actual = [11, 12, 13, 14, 10, 38, 24];
  const day = [..."월화수목금토일"];
  const select = (name) => root.querySelector(".week-" + name);
  let chosen = 5;
  let daily = false;
  let seasonal = false;

  function cell(parent, tag, text) {
    const el = document.createElement(tag);
    el.textContent = text;
    parent.append(el);
    return el;
  }

  const lines = day.map((name, i) => {
    const line = cell(select("rows"), "button", "");
    line.type = "button";
    line.className = "week-grid";
    const weekday = cell(line, "span", name);
    cell(weekday, "span", "요일").className = "sr-only";
    const track = cell(line, "span", "");
    track.setAttribute("aria-hidden", "true");
    const mark = cell(track, "i", "");
    cell(track, "i", "").style.width = actual[i] * 2.5 + "%";
    const order = cell(line, "span", "");
    cell(order, "span", "발주 ").className = "sr-only";
    const number = cell(order, "span", "");
    cell(order, "span", "개, ").className = "sr-only";
    const demand = cell(line, "span", "");
    cell(demand, "span", "실제 주문 ").className = "sr-only";
    cell(demand, "span", actual[i]);
    cell(demand, "span", "개").className = "sr-only";
    line.addEventListener("click", () => {
      chosen = i;
      refresh();
    });
    return { line, mark, number };
  });

  function refresh() {
    const forecast = seasonal ? previous : daily
      ? [previous[6], ...actual.slice(0, -1)]
      : day.map(() => previous[6]);
    let total = 0;
    lines.forEach(({ line, mark, number }, i) => {
      total += Math.abs(forecast[i] - actual[i]);
      line.setAttribute("aria-pressed", String(chosen === i));
      const value = String(forecast[i]);
      if (number.textContent !== value) number.textContent = value;
      mark.style.width = forecast[i] * 2.5 + "%";
    });
    const origin = seasonal ? "지난주 " + day[chosen] + "요일" :
      !daily || chosen === 0 ? "지난주 일요일" : "이번 주 " + day[chosen - 1] + "요일";
    const diff = forecast[chosen] - actual[chosen];
    const result = diff === 0 ? "딱 맞습니다" : Math.abs(diff) + "개 " + (diff > 0 ? "남습니다" : "모자랍니다");
    select("day").textContent = day[chosen] + "요일에는 " + result + ".";
    select("from").textContent = (daily ? "매일 아침" : "일요일 밤에") + " 발주합니다. " + origin +
      "에 팔린 " + forecast[chosen] + "개를 준비했고, 실제로는 " + actual[chosen] + "개가 필요했습니다.";
    select("score").textContent = "7일간 하루 평균 " + Number((total / 7).toFixed(2)) + "개 차이";
    root.querySelectorAll("[data-time]").forEach(b => b.setAttribute("aria-pressed", String((b.dataset.time === "day") === daily)));
    root.querySelectorAll("[data-method]").forEach(b => b.setAttribute("aria-pressed", String((b.dataset.method === "season") === seasonal)));
  }

  select("controls").addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.time) daily = b.dataset.time === "day";
    if (b.dataset.method) seasonal = b.dataset.method === "season";
    refresh();
  });
  refresh();
  select("demo").hidden = false;
  select("fallback").hidden = true;
})();
