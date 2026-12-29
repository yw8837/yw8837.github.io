'use strict';
// 입력과 규칙을 인자로 받고, 계산 결과만 돌려줍니다.
function receipt(a, b, sum, rule) {
  const n = sum === 'number' ? Number(a) + Number(b) : a + b;
  const count = Number(n);
  const free = rule === 'multiple' ? Math.floor(count / 4)
             : rule === 'single' && count >= 4 ? 1 : 0;
  return { n, count, free, total: (count - free) * 800 };
}

const form = document.querySelector('#form');
const field = form.elements;
const show = (id, value) => { document.getElementById(id).textContent = value; };
const valid = s => /^(?:[0-9]|1[0-2])$/.test(s);
const won = n => n.toLocaleString('ko-KR') + '원';

function refresh() {
  document.querySelector('#tests').replaceChildren();
  const a = field.a.value.trim(), b = field.b.value.trim();
  const numeric = field.sum.value === 'number';
  show('formula', numeric ? 'Number(a) + Number(b)' : 'a + b');
  field.a.setAttribute('aria-invalid', String(!valid(a)));
  field.b.setAttribute('aria-invalid', String(!valid(b)));
  if (!valid(a) || !valid(b)) {
    for (const id of ['qty', 'price', 'free', 'amount']) show(id, '—');
    show('mini', '수량 확인');
    show('outcome', '봉지마다 0부터 12까지 숫자로 적으세요. 빈 봉지는 0입니다. 02 대신 2를 씁니다.');
    return;
  }
  const { n, count, free, total } = receipt(a, b, field.sum.value, field.rule.value);
  show('qty', n + '개');
  show('price', won(count * 800));
  show('free', free ? '−' + won(free * 800) + ' (' + free + '개)' : '0원');
  show('amount', won(total));
  show('mini', n + '개 · ' + won(total));
  if (!numeric) {
    show('outcome', '입력칸에서 나온 두 값은 글자입니다. “' + a + '” 뒤에 “' + b + '”가 붙어 “' + n + '”이 됐습니다.');
  } else if (free !== Math.floor(count / 4)) {
    show('outcome', count + '개면 네 개들이 묶음이 ' + Math.floor(count / 4) + '개입니다. 할인 개수를 다시 보세요.');
  } else if (field.rule.value !== 'multiple') {
    show('outcome', '이 주문의 금액은 맞습니다. 8개 주문도 맞을지 아래에서 검사해 보세요.');
  } else {
    show('outcome', '담은 빵 ' + count + '개에서 무료 ' + free + '개를 빼고 ' + (count - free) + '개 값만 받습니다.');
  }
}
form.addEventListener('input', refresh);
form.addEventListener('submit', e => e.preventDefault());
form.addEventListener('reset', event => {
  // 브라우저가 기본값을 적용하기 전 발생하는 이벤트입니다.
  event.preventDefault();
  for (const control of form.querySelectorAll('input')) {
    if (control.type === 'radio') control.checked = control.defaultChecked;
    else control.value = control.defaultValue;
  }
  refresh();
});
document.querySelector('#test').addEventListener('click', () => {
  const rows = document.querySelector('#tests');
  rows.replaceChildren();
  for (const [a, b, want] of [['1','2',2400],['2','2',2400],['2','3',3200],['4','4',4800]]) {
    const { total } = receipt(a, b, field.sum.value, field.rule.value);
    const li = document.createElement('li');
    const pass = total === want;
    li.className = pass ? 'pass' : 'miss';
    li.textContent = (pass ? '통과' : '다시 확인') + ' · ' + a + '개와 ' + b + '개 → ' + won(total) +
      (pass ? '' : ' (기대값 ' + won(want) + ')');
    rows.append(li);
  }
});
window.addEventListener('pageshow', refresh);
refresh();
