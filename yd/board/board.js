'use strict';

// 화면과 테스트에서 같은 함수를 사용합니다. 숫자는 모두 가상입니다.
const rows = [
  {id:1, name:'가역', out:{8:80, 18:30}},
  {id:2, name:'나역', out:{8:25, 18:85}},
  {id:3, name:'다역', out:{8:40, 18:0}},
  {id:4, name:'라역', out:{}}
];

function rank(stations, hour) {
  return stations.map(({id,name,out}) => ({id, name, count:out[hour] ?? null}))
    .sort((a,b) => (b.count ?? -1) - (a.count ?? -1) || a.id - b.id);
}

function label(n) {
  return n == null ? '기록 없음' : n + '명';
}

function hourFromHash(hash) {
  return hash === '#18' ? 18 : 8;
}

function render(hour) {
  const list = rank(rows, hour);
  const peak = list[0]?.count;
  document.querySelector('#summary').textContent = peak == null ?
    '이 시간대의 기록이 없습니다.' :
    hour + '시부터 한 시간 동안 ' + list[0].name + '에서 가장 많이 내렸습니다.';
  const stations = document.querySelector('#stations');
  stations.replaceChildren();
  for (const row of list) {
    const li = document.createElement('li');
    const name = document.createElement('b');
    name.textContent = row.name;
    const bar = document.createElement('div');
    bar.className = 'bar';
    bar.setAttribute('aria-hidden','true');
    const fill = document.createElement('i');
    fill.style.width = (peak ? 100 * (row.count ?? 0) / peak : 0) + '%';
    bar.append(fill);
    const count = document.createElement('strong');
    count.textContent = label(row.count);
    if (row.count === null) li.dataset.missing = '';
    li.append(name,bar,count);
    stations.append(li);
  }
  for (const button of document.querySelectorAll('[data-hour]')) {
    button.setAttribute('aria-pressed',String(Number(button.dataset.hour) === hour));
  }
}

function start() {
  for (const row of rows) {
    const tr = document.createElement('tr');
    for (const value of [row.name,label(row.out[8]),label(row.out[18])]) {
      const cell = document.createElement(tr.children.length ? 'td' : 'th');
      if (cell.tagName === 'TH') cell.scope='row';
      cell.textContent = value;
      tr.append(cell);
    }
    document.querySelector('tbody').append(tr);
  }
  // 버튼을 한 번만 연결합니다. 뒤로 가기를 눌러도 같은 규칙으로 다시 그립니다.
  for (const button of document.querySelectorAll('[data-hour]')) {
    button.addEventListener('click', () => { location.hash = button.dataset.hour; });
  }
  window.addEventListener('hashchange', () => render(hourFromHash(location.hash)));
  render(hourFromHash(location.hash));
}

if (typeof document !== 'undefined') start();
if (typeof module !== 'undefined') module.exports = {rows, rank, label, hourFromHash};

