(() => {
  const root = document.getElementById('survey');
  if (!root) return;
  const el = selector => root.querySelector(selector);
  const control = el('#town-count');
  function seats(area, count, yes) {
    const fragment = document.createDocumentFragment();
    for (let i = 0; i < count; i++) {
      const seat = document.createElement('i');
      if (i % 10 < yes) seat.className = 'filled';
      fragment.appendChild(seat);
    }
    area.replaceChildren(fragment);
  }
  function show() {
    const other = Number(control.value);
    const users = 100 - other;
    const fromUsers = users / 10 * 8;
    const fromOthers = other / 10 * 2;
    const percent = fromUsers + fromOthers;
    const diff = percent - 50;
    control.setAttribute('aria-valuetext', '비이용자 ' + other + '명, 이용자 ' + users + '명');
    el('[data-amount]').textContent = other + '명';
    const describe = (n, yes) => n ? n + '명 중 ' + yes + '명 만족' : '응답자 없음';
    el('[data-readers]').textContent = describe(users, fromUsers);
    el('[data-others]').textContent = describe(other, fromOthers);
    seats(el('[data-only="in"]'), users, 8);
    seats(el('[data-only="out"]'), other, 2);
    el('[data-percent]').textContent = percent + '%';
    el('[data-text]').textContent = diff === 0 ? '마을 전체의 만족률과 같습니다.' :
      '마을 전체 50%보다 ' + Math.abs(diff) + '%포인트 ' + (diff > 0 ? '높습니다.' : '낮습니다.');
    el('[data-equation]').textContent = fromUsers + '명 + ' + fromOthers + '명 = ' + percent + '명';
  }
  control.addEventListener('input', show);
  root.querySelectorAll('button[data-set]').forEach(button => {
    button.addEventListener('click', () => {
      control.value = button.dataset.set;
      show();
    });
  });
  show();
  el('.town-input').hidden = false;
  el('.town-shortcuts').hidden = false;
})();
