(() => {
  const root = document.getElementById("form-grid");
  if (!root) return;
  const el = s => root.querySelector(s);
  const mode = el("#fg-mode");
  const board = el(".fg-cells");
  const rules = {
    sum: {
      text: "2x² + 3y²",
      at: (x, y) => 2 * x * x + 3 * y * y,
      work: (x, y) => (2 * x * x) + " + " + (3 * y * y),
    },
    gap: {
      text: "(x − y)²",
      at: (x, y) => (x - y) ** 2,
      work: (x, y) => "(" + str(x - y) + ")²",
    },
    saddle: {
      text: "x² − y²",
      at: (x, y) => x * x - y * y,
      work: (x, y) => (x * x) + " − " + (y * y),
    }
  };
  const str = n => String(n).replace("-", "−");
  function make(parent, tag, role, text) {
    const node = document.createElement(tag);
    if (role) node.setAttribute("role", role);
    if (text !== undefined) node.textContent = text;
    parent.appendChild(node);
    return node;
  }
  const cells = [];
  let current = 8;  // x=1, y=1
  const keyRow = make(board, "div", "row");
  make(keyRow, "span", "columnheader", "y∖x");
  for (let x = -2; x <= 2; x++) make(keyRow, "span", "columnheader", str(x));
  for (let y = 2; y >= -2; y--) {
    const row = make(board, "div", "row");
    make(row, "span", "rowheader", str(y));
    for (let x = -2; x <= 2; x++) {
      const index = cells.length;
      const cell = make(row, "div", "gridcell");
      const btn = make(cell, "button");
      btn.type = "button";
      btn.addEventListener("click", () => choose(index, false));
      btn.addEventListener("keydown", event => {
        let next;
        const col = index % 5;
        switch (event.key) {
          case "ArrowLeft": next = col > 0 ? index - 1 : index; break;
          case "ArrowRight": next = col < 4 ? index + 1 : index; break;
          case "ArrowUp": next = index >= 5 ? index - 5 : index; break;
          case "ArrowDown": next = index < 20 ? index + 5 : index; break;
          case "Home": next = event.ctrlKey ? 0 : index - col; break;
          case "End": next = event.ctrlKey ? 24 : index + 4 - col; break;
          default: return;
        }
        event.preventDefault();
        choose(next, true);
      });
      cells.push({x, y, btn, cell});
    }
  }
  function choose(index, move) {
    const rule = rules[mode.value];
    let zeros = 0;
    let negatives = 0;
    current = index;
    cells.forEach(({x, y, btn, cell}, at) => {
      const value = rule.at(x, y);
      if (!value) zeros++;
      if (value < 0) negatives++;
      const here = at === index;
      btn.tabIndex = here ? 0 : -1;
      cell.setAttribute("aria-selected", String(here));
      btn.textContent = str(value);
      btn.dataset.sign = Math.sign(value);
      btn.setAttribute("aria-label", "x " + str(x) + ", y " + str(y) + ", 값 " + str(value));
    });
    const {x, y, btn} = cells[index];
    const result = rule.at(x, y);
    el("[data-location]").textContent = "선택한 좌표 (" + str(x) + ", " + str(y) + ")";
    el("[data-formula]").textContent = rule.text;
    el("[data-step]").textContent = rule.work(x, y) + " = " + str(result);
    let note = "두 성분이 모두 0입니다. 다른 칸도 골라 보세요.";
    if (x || y) {
      if (result < 0) note = "y의 제곱이 더 커서 결과가 음수입니다.";
      else if (!result && mode.value === "gap") note = "두 좌표가 같아 차이가 0입니다.";
      else if (!result) note = "두 수의 크기가 같아서 제곱한 값도 같습니다.";
      else note = "이 좌표에서는 양수입니다. 다른 칸도 양수일까요?";
    }
    el("[data-result]").textContent = note;
    el("[data-count]").textContent = "25칸 중 0인 칸 " + zeros + "개, 음수인 칸 " + negatives + "개";
    if (move) btn.focus();
  }
  mode.addEventListener("change", () => choose(current, false));
  choose(current, false);
  el("[data-controls]").hidden = false;
  el("[data-fallback]").hidden = true;
})();
