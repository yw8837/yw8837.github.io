// The existing editor owns execution and cancellation. Only switch between
// the two reviewed variants, keeping a learner's own edits intact.
(() => {
  function showSelected() {
    const key = location.hash.slice(1);
    if (!/^change-[a-z-]+$/.test(key)) return;
    const item = document.getElementById(key);
    if (!item?.matches('details.change')) return;
    item.open = true;
    item.querySelector('summary')?.focus({preventScroll:true});
    item.scrollIntoView({block:'start',behavior:'instant'});
  }
  document.querySelectorAll('.changes .change').forEach(item => {
    const link = item.querySelector('.change-link');
    if (link && navigator.clipboard?.writeText) {
      const share = document.createElement('button');
      const message = document.createElement('span');
      share.className = 'change-link';
      share.type = 'button';
      share.textContent = '연습 링크 복사';
      message.className = 'change-copied';
      message.setAttribute('role','status');
      link.after(share, message);
      link.hidden = true;
      share.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(link.href);
          message.textContent = '복사했습니다.';
        } catch {
          link.hidden = false;
          share.hidden = true;
          link.focus({preventScroll:true});
          message.textContent = '링크 주소를 직접 복사하세요.';
        }
      });
    }
    const field = item.querySelector('.editor textarea');
    const row = item.querySelector('.run-actions');
    if (!field || !row) return;
    const original = field.value;
    const from = item.querySelector('code.before').textContent;
    const to = item.querySelector('code.after').textContent;
    if (!from || original.split(from).length !== 2 || from===to) return;
    const variation = original.replace(from, () => to);
    const button = document.createElement('button');
    const note = document.createElement('span');
    button.className = 'change-it';
    button.type = 'button';
    button.textContent = '한 줄 바꾸기';
    note.className = 'change-state';
    note.setAttribute('role','status');
    note.id = item.id + '-state';
    button.setAttribute('aria-describedby',note.id);
    row.insertBefore(button,row.querySelector('button:last-child'));
    row.after(note);
    const editor = field.closest('.editor');
    function fit() {
      if (editor.hidden || !item.open || field.readOnly) return;
      const pos = field.scrollTop;
      field.style.height = '1px';
      field.style.height = Math.max(126,field.scrollHeight + 3) + 'px';
      field.scrollTop = pos;
    }
    item.addEventListener('toggle',fit);
    new MutationObserver(fit).observe(editor,{attributes:true,attributeFilter:['hidden']});
    window.addEventListener('resize',fit);
    document.fonts?.ready.then(fit);
    function update() {
      const custom = field.value !== original && field.value !== variation;
      const alternate = field.value === variation;
      button.disabled = custom || alternate || field.readOnly;
      const done = !editor.querySelector('output').hidden;
      note.textContent = field.readOnly ? '' : done ?
        (alternate ? '수정한 코드의 결과입니다.' : custom ? '직접 고친 코드의 결과입니다.' : '처음 코드의 결과입니다. 한 줄 바꾸기를 눌러 보세요.') : custom ? '직접 고친 코드입니다. 바꾼 내용을 남기려면 코드 복사를 누르세요.' :
        alternate ? '한 줄을 바꿨습니다. 실행을 눌러 결과를 비교하세요.' :
        '처음 코드입니다. 실행한 뒤 한 줄 바꾸기를 눌러 보세요.';
    }
    button.addEventListener('click', () => {
      if (field.readOnly || field.value !== original) return;
      field.value = variation;
      field.scrollTop = 0;
      field.dispatchEvent(new Event('input',{bubbles:true}));
    });
    field.addEventListener('input', update);
    field.addEventListener('input', fit);
    row.lastElementChild?.addEventListener('click',() => {update(); fit()});
    new MutationObserver(update).observe(field,{attributes:true,attributeFilter:['readonly']});
    update();
  });
  window.addEventListener('hashchange',showSelected);
  if (document.readyState === 'complete') showSelected();
  else window.addEventListener('load',showSelected,{once:true});
})();
