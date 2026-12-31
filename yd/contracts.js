'use strict';
for (const fig of document.querySelectorAll('figure.contracts')) {
  const controls = fig.querySelector('.contract-controls');
  const groups = [
    [[50, 36000], [60, 42000], [75, 48000], [60, 90000, true]],
    [[80, 40000], [80, 44000], [100, 48000]]
  ];
  const bars = fig.querySelectorAll('.contract-row');
  let cut = false, unit = 'house';
  const format = x => x.toLocaleString('ko-KR');

  function draw() {
    const byArea = unit === 'area';
    const max = byArea ? 800 : 50000;
    const label = byArea ? '1㎡당' : '한 채당';
    fig.querySelector('.contract-scale span:last-child').textContent = label + ' · ' + format(max) + '만 원';
    const medians = groups.map((group, idx) => {
      const values = group.filter(row => !cut || !row[2]).map(([m, cost]) => byArea ? cost / m : cost).sort((a, b) => a - b);
      const n = values.length, mid = (values[Math.floor((n - 1) / 2)] + values[Math.floor(n / 2)]) / 2;
      bars[idx].querySelector('strong').textContent = format(mid);
      bars[idx].querySelector('i').style.width = (mid / max * 100) + '%';
      return mid;
    });
    const [a, b] = medians;
    const relation = a === b ? '두 값이 같습니다.' :
      (a > b ? '가' : '나') + ' 동네가 ' + format(Math.abs(a - b)) + '만 원 높습니다.';
    fig.querySelector('output').textContent = '해제된 계약을 ' + (cut ? '빼면 ' : '포함하면 ') +
      label + ' 중앙값은 가(' + (cut ? 3 : 4) + '건) ' + format(a) + '만 원, 나(3건) ' +
      format(b) + '만 원입니다. ' + relation;
    for (const button of controls.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button.dataset.cut ?
        (button.dataset.cut === 'yes') === cut : button.dataset.unit === unit));
    }
  }
  controls.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || !controls.contains(b)) return;
    if (b.dataset.cut) cut = b.dataset.cut === 'yes';
    if (b.dataset.unit) unit = b.dataset.unit;
    draw();
  });
  draw();
  controls.hidden = false;
}
