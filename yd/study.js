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
  if (node.tagName==="PRE") enablePlayground(box,node,box.querySelector("button"));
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


// The editor is limited to complete, self-contained examples. Other snippets
// still have copy support, including notes that need external data or packages.
function enablePlayground(box,node,copyButton) {
  if (!('Worker' in window && 'MessageChannel' in window)) return;
  const lang = node.querySelector('code')?.dataset.lang;
  const names = {python:'Python',javascript:'JavaScript',sql:'SQL'};
  if (!(lang in names)) return;
  const card = document.body.dataset.key;
  if (lang === 'sql' && card !== 'station') return;
  if (!(card==='first' || card==='errors' || /^\/(lab|use)\//.test(location.pathname))) return;
  const original = node.textContent;
  const bar = text('div','');
  bar.className = 'example-head';
  const edit = text('button','직접 실습');
  const badge = text('span',names[lang]);
  bar.append(badge,copyButton,edit);
  box.prepend(bar);
  const pad = text('div','');
  pad.className='editor';
  const field = document.createElement('textarea');
  field.setAttribute('aria-label',names[lang]+' 예제 코드 편집');
  field.setAttribute('autocomplete','off');
  field.setAttribute('autocorrect','off');
  field.setAttribute('autocapitalize','off');
  field.spellcheck=false;
  field.wrap='soft';
  field.maxLength=16000;
  field.rows=Math.max(4,Math.min(15,original.trimEnd().split('\n').length+1));
  field.value=original;
  const actions=text('div','');
  actions.className='run-actions';
  const run=text('button','실행');
  run.className='run';
  const reset=text('button','원래 코드로');
  actions.append(run,reset);
  const hint=text('p',lang==='javascript' ? '코드를 바꿔 보세요. 이 예제는 브라우저에서 실행됩니다.' :
    '첫 실행 때 약 13MB를 받습니다. 수정한 코드는 이 창에만 남습니다.');
  hint.className='run-hint';
  const result=text('output','');
  result.setAttribute('aria-live','polite');
  result.setAttribute('aria-label','실행 결과');
  result.className='run-result';
  result.hidden=true;
  pad.append(field,actions,hint,result);
  box.append(pad);
  let cancel=null;
  let busy=false;
  let generation=0;
  const stop=()=>{
    generation++;
    if (cancel) cancel();
    else if (busy) render('stop','실행을 멈췄습니다.');
    cancel=null;
  };
  function toggle(active) {
    stop();
    node.hidden=active;
    pad.hidden=!active;
    edit.textContent=active?'예제 보기':'직접 실습';
    edit.setAttribute('aria-expanded',String(active));
    box.classList.toggle('editing',active);
  }
  edit.onclick=()=>toggle(pad.hidden);
  copyButton.onclick=()=>copy(copyButton, pad.hidden ? original : field.value);
  function render(state,value) {
    busy=state==='busy';
    if (!busy) cancel=null;
    run.textContent=busy?'중지':'실행';
    run.classList.toggle('busy',busy);
    field.readOnly=busy;
    result.hidden=false;
    result.dataset.state=state;
    result.textContent=value;
    hint.hidden=true;
  }
  function clearResult() {
    if (busy) return;
    result.hidden=true;
    hint.hidden=false;
  }
  reset.onclick=()=>{
    stop();
    field.value=original;
    field.scrollTop=field.scrollLeft=0;
    clearResult();
    field.focus({preventScroll:true});
  };
  field.addEventListener('input',clearResult);
  run.onclick=async()=>{
    if (busy) { stop();return; }
    if (!field.value.trim()) { render('error','먼저 코드를 적어 주세요. 원래 코드로 돌아가도 됩니다.'); return; }
    const token=++generation;
    render('busy','실행을 준비하고 있습니다.');
    try {
      const {execute}=await import('/yd/run.mjs');
      if (token===generation) cancel=execute(lang,field.value,render);
    } catch { render('error','실행 도구를 불러오지 못했습니다. 네트워크 연결을 확인해 주세요.'); }
  };
  field.addEventListener('keydown',event=>{
    if (event.key==='Enter' && (event.metaKey || event.ctrlKey) && !event.isComposing) {
      event.preventDefault();
      if (!busy) run.click();
    }
  });
  toggle(card==='first' && box===one('.prose .codebox'));
}


const formulaList=all('.prose .katex');
function enableFormulaScroll() {
  for(const formula of formulaList){
    if(formula.scrollWidth>formula.clientWidth+1){
      formula.tabIndex=0;
      formula.setAttribute('role','region');
      formula.setAttribute('aria-label','가로로 읽는 수식');
    }else{
      formula.removeAttribute('tabindex');
      formula.removeAttribute('role');
      formula.removeAttribute('aria-label');
    }
  }
}
if (formulaList.length){
  document.fonts.ready.then(enableFormulaScroll);
  window.addEventListener('resize',enableFormulaScroll);
}

const evidence=document.querySelector('.evidence-run');
if(evidence) {
  const cutoff=one('#cutoff'), alias=one('#aliases');
  const rows=all('.scores [data-before]');
  function grade(){
    const minimum=Number(cutoff.value)/100;
    const labels=['맞힘','잘못 답함','적절한 보류','놓침'];
    const counts=[0,0,0,0];
    for (const row of rows) {
      const gold=row.dataset.gold==='true';
      const score=Number(alias.checked?row.dataset.after:row.dataset.before);
      const index=score>=minimum?(gold?0:1):(gold?3:2);
      counts[index]++;
      row.children[1].textContent=score.toFixed(2);
      row.children[2].textContent=labels[index];
      row.dataset.grade=String(index);
    }
    one('#cut-num').textContent=minimum.toFixed(2);
    cutoff.setAttribute('aria-valuetext',minimum.toFixed(2));
    one('#evidence-stats').textContent=labels.map((name,i)=>name+' '+counts[i]).join(' · ');
  }
  cutoff.addEventListener('input',grade);
  alias.addEventListener('change',grade);
  window.addEventListener('pageshow',grade);
  grade();
}
