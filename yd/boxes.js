(() => {
  const panel = document.querySelector(".bun-frame");
  if (!panel) return;
  const input = panel.querySelector("#bun-min");
  const once = panel.querySelector("#bun-once");
  const boxes = [...panel.querySelectorAll("[data-score]")];
  function update() {
    // A, B의 IoU는 11/13이고, C는 다른 두 상자와 만나지 않는다.
    const keep = boxes.map((g, i) => Number(g.dataset.score) >= input.valueAsNumber && !(i === 1 && once.checked));
    boxes.forEach((g, i) => g.setAttribute("display", keep[i] ? "inline" : "none"));
    const left = keep[0] || keep[1], right = keep[2];
    const total = keep.filter(Boolean).length;
    const found = Number(left) + Number(right);
    const label = (input.valueAsNumber / 100).toFixed(2) + " 이상";
    input.setAttribute("aria-valuetext", label);
    panel.querySelector("output").textContent = label;
    panel.querySelector(".bun-state strong").textContent = "상자 " + total + "개 · 찾은 빵 " + found + "개";
    const text = !left ? "남은 상자가 없습니다. 기준을 낮춰 보세요."
      : keep[1] ? "왼쪽 빵에 A와 B가 겹쳤습니다." + (right ? "" : " 오른쪽 C는 빠졌습니다.")
      : right ? "A와 C가 양쪽 빵을 하나씩 가리킵니다."
      : "왼쪽 A만 남고 오른쪽 C는 빠졌습니다.";
    panel.querySelector(".bun-state span").textContent = text;
    panel.querySelector("#bun-desc").textContent = text;
  }
  input.addEventListener("input", update);
  once.addEventListener("change", update);
  window.addEventListener("pageshow", update);
  update();
  panel.querySelector(".bun-options").hidden = false;
})();
