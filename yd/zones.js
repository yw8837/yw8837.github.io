(() => {
  const demo = document.getElementById('zones');
  if (!demo) return;
  const view = demo.querySelector('[data-active]');
  const select = demo.querySelector('select');
  const nodes = Array.from(demo.querySelectorAll('.zones-node'));
  const closed = Array.from(demo.querySelectorAll('input[name="outage"]'));
  const ticket = (parent, items) => {
    const row = parent.querySelector('.zones-tally');
    row.replaceChildren();
    for (const number of items) {
      const n = document.createElement('span');
      n.textContent = number;
      row.append(n);
    }
    if (!items.length) row.textContent = '없음';
  };
  function show() {
    const split = select.value === 'split';
    const positions = split ? [0, 1] : [0, 0];
    const running = positions.filter(i => !closed[i].checked);
    const completed = [[], []], waiting = [];
    for (let order = 1; order <= 6; order++) {
      if (order > running.length * 4) waiting.push(order);
      else completed[running[(order - 1) % running.length]].push(order);
    }
    const totals = nodes.map((node, i) => {
      const count = positions.filter(x => x === i).length;
      const off = closed[i].checked;
      const info = count ? count + '대' + (off ? ' 중단' : ' 가동') : (off ? '중단 · 서버 없음' : '서버 없음');
      node.querySelector('span').textContent = info;
      node.classList.toggle('is-off', off);
      ticket(node, completed[i]);
      return node.dataset.name + ' 구역(' + info + ') ' + completed[i].length + '건';
    });
    ticket(demo.querySelector('.zones-queue'), waiting);
    demo.querySelector('.zones-report').textContent =
      '첫 1초에 ' + (6 - waiting.length) + '건 처리, ' + waiting.length +
      '건 대기. ' + totals.join(', ') + '.';
  }
  view.addEventListener('change', show);
  show();
  demo.querySelector('[data-paper]').hidden = true;
  view.hidden = false;
})();

