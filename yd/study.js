'use strict';
const one = selector => document.querySelector(selector);
const all = selector => Array.from(document.querySelectorAll(selector));
const text = (tag, content) => {
  const el = document.createElement(tag);
  el.textContent = content;
  return el;
};

function initMap() {
  const tracks = all('.tracks a');
  if (!tracks.length) return;
  function update() {
    const step = Math.max(0, tracks.findIndex(a => a.hash === location.hash));
    tracks.forEach((link, i) => {
      if (i === step) link.setAttribute('aria-current','step');
      else link.removeAttribute('aria-current');
      one(link.hash).hidden = step !== i;
    });
  }
  tracks.forEach(link => link.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (location.hash !== link.hash) history.pushState(null,'',link.hash);
    update();
    if (matchMedia('(max-width:760px)').matches) one(link.hash).scrollIntoView();
  }));
  window.addEventListener('hashchange', update);
  window.addEventListener('pageshow', update);
  update();
}

function choose(selector, react) {
  const buttons = all(selector);
  buttons.forEach((btn,i) => btn.addEventListener('click', () => {
    buttons.forEach(other => other.setAttribute('aria-pressed', String(other===btn)));
    react(btn.textContent,i);
  }));
}
choose('.switch button', (_,i) => {
  one('.demo').classList.toggle('evening',i===1);
  one('figcaption strong').textContent = i ? '18–19시, 승차가 몰리는 시간' : '08–09시, 하차가 몰리는 시간';
});
choose('.filters button', kind => {
  all('.archive .row').forEach(row => row.hidden = kind !== '전체' && row.dataset.kind !== kind);
});
initMap();

const modal = one('dialog');
const input = one('dialog input');
const hits = one('#hits');
const statusLine = one('.status');
const normalize = s => s.toLowerCase().normalize('NFC').replace(/[\s·_-]/g,'');
let index;
function showHits() {
  if (!index) return;
  const q = normalize(input.value);
  const results = index.filter(d => d.search.includes(q)).sort((a,b) =>
    Number(normalize(b.title).includes(q)) - Number(normalize(a.title).includes(q)));
  statusLine.textContent = results.length ? results.length+'개 글' : '일치하는 글이 없습니다. 더 짧은 단어로 찾아보세요.';
  hits.replaceChildren();
  for (const item of results) {
    const a = document.createElement('a');
    a.className='row';
    a.href = item.permalink;
    a.append(text('span',item.group),text('strong',item.title));
    hits.append(a);
  }
  modal.scrollTop=0;
}
async function openSearch() {
  modal.showModal();
  input.focus();
  input.select();
  if (!index) {
    statusLine.textContent='글을 불러오는 중…';
    try {
      const res=await fetch('/index.json');
      if (!res.ok) throw Error('search');
      index=(await res.json()).map(d=>({...d,search:normalize([d.title,d.group,d.content,...(d.tags||[])].join(' '))}));
    } catch {
      statusLine.textContent='목록을 불러오지 못했습니다. 검색을 다시 열어 주세요.';
      const link=text('a','전체 글로 이동 →');
      link.href='/posts/';
      hits.replaceChildren(link);
      return;
    }
  }
  showHits();
}
one('.search').addEventListener('click',openSearch);
input.addEventListener('input',showHits);
modal.addEventListener('click',e=>{ if (e.target.closest('a')) modal.close(); });
input.addEventListener('keydown',e=>{
  if (e.key==='Escape' && !e.isComposing) { e.preventDefault(); modal.close(); return; }
  if (e.key==='Enter' && !e.isComposing) { e.preventDefault();hits.firstElementChild?.click(); }
});
document.addEventListener('keydown',e=>{
  if (e.key==='/' && !modal.open && !e.ctrlKey && !e.altKey && !e.metaKey && !e.target.matches('input,textarea,[contenteditable]')) {
    e.preventDefault();
    openSearch();
  }
});

const saved = key => {
  try { return localStorage.getItem('yd6:'+key)==='1'; } catch { return false; }
};
function markRows(){
  all('[data-note]').forEach(row=>row.classList.toggle('done',saved(row.dataset.note)));
}
window.addEventListener('pageshow',markRows);
const saveButton=one('#save');
if (saveButton) {
  const key=document.body.dataset.key;
  function paint(){
    saveButton.setAttribute('aria-pressed',String(saved(key)));
    saveButton.textContent=saved(key)?'완료 ✓':'복습 완료';
  }
  saveButton.onclick=()=>{
    try {
      localStorage.setItem('yd6:'+key,saved(key)?'0':'1');
      paint();
    } catch { saveButton.textContent='저장 불가'; }
  };
  paint();
}
async function copy(btn,value) {
  const label=btn.dataset.label || btn.textContent;
  btn.dataset.label=label;
  try { await navigator.clipboard.writeText(value); btn.textContent='복사됨 ✓'; }
  catch { btn.textContent='직접 선택해 주세요'; }
  setTimeout(()=>btn.textContent=label,1800);
}
one('#share')?.addEventListener('click',e=>copy(e.currentTarget,location.href));
all('.prose pre, .prose table').forEach(node=>{
  const box=document.createElement('div');
  node.before(box);
  if (node.tagName==='PRE') {
    box.className='codebox';
    const btn=text('button','코드 복사');
    btn.onclick=()=>copy(btn,node.textContent);
    box.append(btn);
    node.tabIndex=0;
  } else {
    box.className='scrolltable';
    box.tabIndex=0;
    box.setAttribute('role','region');
    box.setAttribute('aria-label','가로로 읽는 표');
  }
  box.append(node);
});
all('.exercise').forEach(box=>{
  const range=box.querySelector('input');
  const out=box.querySelector('output');
  function calculate(){
    const n=Number(range.value);
    if (range.id==='riders') out.textContent='승차 '+n+'명 + 하차 32명 = '+(n+32)+'건';
    if (range.id==='threshold') {
      const selected=[.9,.7,.55,.3,.1].filter(p=>p>=n/100);
      const tp=selected.filter(p=>p===.9||p===.55).length;
      out.textContent='기준 '+(n/100).toFixed(2)+' · 양성 예측 '+selected.length+'건 · 정밀도 '+(selected.length?Math.round(100*tp/selected.length)+'%':'계산 불가')+' · 재현율 '+(tp*50)+'%';
    }
  }
  range.addEventListener('input',calculate);
  calculate();
});

