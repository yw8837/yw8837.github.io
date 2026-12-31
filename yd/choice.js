(() => {
  const box = document.getElementById('compare-rows');
  if (!box) return;
  const items = [
    {id: 11, title: '파이썬에서 두 문자열을 더하면?'},
    {id: 24, title: 'SQL에서 NULL은 왜 빠질까?'},
    {id: 38, title: '표를 합치면 왜 행이 늘까?'}
  ];
  const input = box.querySelector('#item-query');
  const list = box.querySelector('.choice-matches');
  const panel = box.querySelector('.choice-compare');
  const message = box.querySelector('.choice-status');

  function compare(shown, position) {
    const current = shown[position];
    const previous = items[position];
    Array.from(list.children).forEach((b, i) => b.setAttribute('aria-pressed', String(i === position)));
    const selected = [previous, current];
    Array.from(panel.children).forEach((col, index) => {
      col.querySelector('code').textContent = (index ? 'shown' : 'items') + '[' + position + ']';
      col.querySelector('b').textContent = selected[index].id + '번 완료';
    });
    message.textContent = current.id === previous.id
      ? '두 목록의 ' + (position + 1) + '번째가 모두 ' + current.id + '번입니다. 검색어를 바꿔 볼까요?'
      : current.id + '번을 골랐습니다. 원래 목록의 같은 위치에는 ' + previous.id + '번이 있습니다.';
    panel.hidden = false;
  }

  function draw() {
    const query = input.value.trim().toLowerCase();
    const shown = items.filter(row => row.title.toLowerCase().includes(query));
    list.replaceChildren();
    panel.hidden = true;
    shown.forEach((item, position) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-pressed', 'false');
      const label = document.createElement('span');
      label.textContent = item.id + '. ' + item.title;
      const action = document.createElement('b');
      action.textContent = '완료';
      button.append(label, action);
      button.addEventListener('click', () => compare(shown, position));
      list.append(button);
    });
    message.textContent = shown.length
      ? shown.length + '개를 찾았습니다. 완료를 누르면 두 결과가 나옵니다.'
      : '찾은 질문이 없습니다. ‘sql’이나 ‘합치면’을 입력해 보세요.';
  }

  input.addEventListener('input', draw);
  box.querySelector('#choice-all').addEventListener('click', () => {
    input.value = '';
    draw();
    input.focus();
  });
  draw();
  box.querySelector('.choice-ui').hidden = false;
  box.classList.add('choice-live');
})();
