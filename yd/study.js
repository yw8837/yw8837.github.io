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
  const panels = tracks.map(link=>one(link.hash));
  panels.forEach(panel=>{
    const toggle=panel.querySelector('.expand');
    if(!toggle) return;
    const list=Array.from(panel.querySelectorAll('.chapter'));
    const paint=()=>{toggle.textContent=list.every(el=>el.open)?'모두 접기':'모두 펼치기'};
    toggle.onclick=()=>{const open=list.some(el=>!el.open);list.forEach(el=>el.open=open);paint()};
    list.forEach(el=>el.addEventListener('toggle',paint));
    toggle.hidden=false;
    paint();
  });

  function update() {
    const target=document.getElementById(location.hash.slice(1));
    const step=Math.max(0,panels.findIndex(el=>el===target||el.contains(target)));
    tracks.forEach((link,i)=>{
      if(i===step)link.setAttribute('aria-current','step');
      else link.removeAttribute('aria-current');
      panels[i].hidden=step!==i;
    });
    if(target?.matches('.chapter')) target.open=true;
    return target;
  }
  tracks.forEach(link=>link.addEventListener('click',e=>{
    if (e.metaKey||e.ctrlKey||e.shiftKey||e.altKey) return;
    e.preventDefault();
    if (location.hash!==link.hash) history.pushState(null,'',link.hash);
    const selected=update();
    if(matchMedia('(max-width:760px)').matches || one('#map').getBoundingClientRect().top < -140 || e.detail===0) {
      selected.tabIndex=-1;
      selected.focus({preventScroll:true});
      selected.scrollIntoView({block:'start'});
    }
  }));
  function follow(){
    const target=update();
    if (target?.matches('.panes section,.chapter,#map')) target.scrollIntoView({block:'start'});
  }
  window.addEventListener('hashchange',follow);
  window.addEventListener('pageshow',e=>{if(e.persisted)update()});
  update();
  // The browser can try to scroll before the new section or its fonts are ready.
  if (location.hash && performance.getEntriesByType('navigation')[0]?.type==='navigate') {
    const entry=location.hash;
    Promise.all([document.fonts.ready,new Promise(ok=>document.readyState==='complete'?ok():window.addEventListener('load',ok,{once:true}))]).then(()=>{
      if (entry===location.hash) follow();
    });
  }
}

function filterPosts(){
  const bar=one('.archive-filter');
  if(!bar)return;
  const tabs=all('.filters button'), rows=all('.archive .row');
  const stage=one('#study-stage'), part=one('#study-topic'), clear=one('.clear-filters');
  const order=one('#post-order');
  const archive=bar.closest('.archive');
  let previousOrder='';
  const options=Array.from(one('#topics').content.querySelectorAll('option'));
  function update(){
    const params=new URLSearchParams(location.search);
    const active=tabs.find(tab=>tab.dataset.kind===location.hash.slice(1))||tabs[0];
    order.value=params.get('order')||'';
    if(order.selectedIndex<0)order.selectedIndex=0;
    if(order.value!==previousOrder){
      const direction=order.value==='recent'?-1:1;
      const sorted=order.value?[...rows].sort((a,b)=>direction*(Number(a.dataset.posted)-Number(b.dataset.posted))):rows;
      archive.append(...sorted);
      archive.classList.toggle('chronological',Boolean(order.value));
      previousOrder=order.value;
    }
    tabs.forEach(btn=>btn.setAttribute('aria-pressed',String(active===btn)));
    stage.value=params.get('stage')||'';
    if(stage.selectedIndex<0)stage.selectedIndex=0;
    part.replaceChildren(new Option('세부 주제 전체',''));
    options.filter(el=>el.dataset.for===stage.value).forEach(el=>part.append(el.cloneNode(true)));
    part.hidden=part.options.length===1;
    part.value=params.get('topic')||'';
    if(part.selectedIndex<0)part.selectedIndex=0;
    let count=0;
    rows.forEach(row=>{
      const match=(active===tabs[0]||row.dataset.kind===active.textContent) &&
        (!stage.value||row.dataset.stage===stage.value) &&
        (!part.value||row.dataset.part===part.value);
      row.hidden=!match;
      if(match)count++;
    });
    one('#archive-count').textContent=count+'편';
    one('#archive-empty').hidden=count>0;
    clear.hidden=!stage.value && active===tabs[0] && !order.value;
  }
  function change(anchor=location.hash){
    const url=new URL(location.href);
    for(const [name,value] of [['stage',stage.value],['topic',part.value],['order',order.value]]){
      if(value)url.searchParams.set(name,value);
      else url.searchParams.delete(name);
    }
    url.hash=anchor;
    history.replaceState(history.state,'',url);
    update();
  }
  stage.onchange=()=>{
    part.value='';
    if(stage.value==='use' && location.hash && location.hash!=='#ai') change('');
    else if(stage.value && stage.value!=='use' && location.hash==='#ai') change('');
    else change();
  };
  part.onchange=order.onchange=()=>change();
  tabs.forEach((btn,i)=>btn.addEventListener('click',()=>{
    if((btn.dataset.kind==='ai'&&stage.value!=='use')||(stage.value==='use'&&i>0&&btn.dataset.kind!=='ai')){stage.value='';part.value=''}
    change(i?'#'+btn.dataset.kind:'');
  }));
  clear.onclick=()=>{stage.value='';part.value='';order.value='';change('');tabs[0].focus()};
  bar.hidden=false;
  update();
  window.addEventListener('hashchange',update);
  window.addEventListener('pageshow',update);
}
filterPosts();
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
  if (node.tagName==='TABLE' && node.parentElement.classList.contains('scrolltable')) return;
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
  if (!Object.hasOwn(names,lang) || node.closest('[data-readonly]')) return;
  const card = document.body.dataset.key;
  // Only reviewed examples with independent inputs can be run in this editor.
  const quick = node.closest('[data-tryout]')?.dataset.tryout === lang;
  if (lang === 'sql' && card !== 'station' && !quick && !node.closest('[data-sql-lab]')) return;
  if (!(quick || node.closest('[data-standalone]') || card==='first' || card==='errors' || /^\/(lab|use)\//.test(location.pathname))) return;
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
      const {execute}=await import('/yd/run.mjs?v=8');
      if (token===generation) cancel=execute(lang,field.value,render,quick||!!node.closest('[data-sql-lab]'));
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
// The answer and the reason travel together. No score or history is sent.
function initQuestions() {
  const parts=all('.puzzle');
  if(!parts.length) return;
  const quiz=one('.pencil');
  const layout=matchMedia('(max-width:760px)');
  // Keep reading and keyboard order in step with the mobile layout.
  function putQuestion(){
    const focus=quiz.contains(document.activeElement)?document.activeElement:null;
    (layout.matches?one('.story'):one('.start-here')).after(quiz);
    if(focus) focus.focus({preventScroll:true});
  }
  layout.addEventListener('change',putQuestion);
  putQuestion();
  const buttons=all('.flip button');
  let current=0;
  function appear(next,announce=true){
    current=(next+parts.length)%parts.length;
    parts.forEach((item,i)=>{item.hidden=i!==current;});
    const label=(current+1)+' / '+parts.length;
    one('.page-count').textContent=label;
    if(announce) one('#announce-question').textContent=label+'번. '+parts[current].querySelector('.ask').textContent;
  }
  for(const part of parts){
    const items=Array.from(part.querySelectorAll('.choices button'));
    const output=part.querySelector('.explain');
    for(const answer of items) answer.addEventListener('click',()=>{
      items.forEach(x=>x.setAttribute('aria-pressed',String(x===answer)));
      const ok=answer.dataset.right==='true';
      output.dataset.result=ok?'correct':'retry';
      output.replaceChildren(text('strong',ok?'맞았어요. ':'다시 생각해 보세요. '),answer.dataset.why);
    });
    part.querySelector('.choices').hidden=false;
  }
  buttons.forEach((btn,i)=>btn.onclick=()=>appear(current+(i===0?-1:1)));
  one('.flip').hidden=parts.length<2;
  appear(0,false);
}
initQuestions();

function lastArticle() {
  const key='yd6:last-read';
  const empty=one('.continue');
  try{
    if(empty) {
      const data=JSON.parse(localStorage.getItem(key)||'null');
      if(!data || typeof data.path!=='string' || typeof data.title!=='string' || !/^\/(posts|lab|use)\//.test(data.path))return;
      const target=new URL(data.path,location.origin);
      if (target.origin!==location.origin) return;
      const link=empty.querySelector('a');
      link.href=target.pathname;
      link.textContent=data.title;
      empty.querySelector('button').onclick=()=>{
        localStorage.removeItem(key);
        empty.hidden=true;
      };
      empty.hidden=false;
    } else if (/^\/(lab|posts|use)\/.+/.test(location.pathname) && one('.reading h1')){
      localStorage.setItem(key,JSON.stringify({path:location.pathname,title:one('.reading h1').textContent}));
    }
  } catch { /* Private sessions may have no storage. */ }
}
window.addEventListener('pageshow',lastArticle);

for(const trace of all('.try-step')){
  const choices=trace.querySelector('.way');
  const options=Array.from(trace.querySelectorAll('button'));
  const outcomes=Array.from(trace.querySelectorAll('.path-choice'));
  outcomes.forEach(row=>{row.hidden=true;row.querySelector('.situation').hidden=true;});
  options.forEach((button,i)=>button.onclick=()=>{
    options.forEach(other=>other.setAttribute('aria-pressed',String(other===button)));
    outcomes.forEach((row,j)=>{row.hidden=j!==i;});
  });
  choices.hidden=false;
}

for(const box of all('.histogram')){
  const times=[1,2,2,3,4,5,6,9,12,18];
  const graph=box.querySelector('.graph-area');
  const buttons=Array.from(box.querySelectorAll('button[data-width]'));
  const showLine=box.querySelector('.connect-bins input');
  const table=box.querySelector('.bin-counts');
  const tbody=table.querySelector('tbody');
  function groupTimes(size){
    tbody.replaceChildren();
    table.querySelector('caption').textContent=size+'분씩 묶어 센 인원';
    let total=0;
    const counts=[];
    graph.replaceChildren();
    for(let start=0;start<20;start+=size){
      const count=times.filter(t=>t>=start&&t<start+size).length;
      counts.push(count);
      const column=text('div','');
      column.className='bin';
      const bar=text('div','');
      bar.style.height=String(count*10)+'%';
      const label=text('span',String(count));
      bar.append(label);
      column.append(bar,text('small',String(start)));
      graph.append(column);
      total+=count;
      const row=text('tr','');
      const interval=text('th',start+'~'+(start+size-1));
      interval.scope='row';
      row.append(interval,text('td',count+'명'),text('td',Math.round(100*count/times.length)+'%'),text('td',total+'명'));
      tbody.append(row);
    }
    graph.append(text('small','20'));
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    const line=document.createElementNS(svg.namespaceURI,'polyline');
    svg.setAttribute('viewBox','0 0 100 100');
    svg.setAttribute('preserveAspectRatio','none');
    line.setAttribute('points',counts.map((count,i)=>((i+.5)*100/counts.length)+','+(100-count*10)).join(' '));
    line.setAttribute('vector-effect','non-scaling-stroke');
    svg.append(line);
    graph.append(svg);
    for(const button of buttons)button.setAttribute('aria-pressed',String(+button.dataset.width===size));
    box.querySelector('output').textContent=size+'분씩 묶으면 0분부터 차례로 '+counts.join('명, ')+'명입니다. 모두 '+times.length+'명입니다.';
  }
  buttons.forEach(btn=>btn.addEventListener('click',()=>groupTimes(+btn.dataset.width)));
  function toggleLine(){
    graph.classList.toggle('joined',showLine.checked);
  }
  showLine.addEventListener('change',toggleLine);
  showLine.closest('label').hidden=false;
  table.hidden=false;
  groupTimes(5);
  toggleLine();
  box.querySelector('.hist-top').hidden=false;
  box.querySelector('.hist-plot').hidden=false;
}


for (const chart of all('.points-lab')) {
  const modes = [...chart.querySelectorAll('button[data-mode]')];
  const output = chart.querySelector('output');
  const together = output.textContent;
  chart.querySelector('.point-mode').hidden = false;
  for (const button of modes) button.addEventListener('click', () => {
    chart.dataset.mode = button.dataset.mode;
    for (const item of modes) item.setAttribute('aria-pressed', String(item === button));
    output.textContent = button.dataset.mode === 'together' ? together :
      '두 가게 모두 가격이 100원 높아질 때마다 네 개씩 덜 팔렸습니다. 각 가게의 상관계수는 −1입니다.';
  });
}


for (const panel of all('.timing')) {
  const buttons = [...panel.querySelectorAll('button')];
  const rows = panel.querySelector('.timing-rows');
  function replay(wait) {
    const input = [
      [0, "서"], [75, "서울"], [195, "서울역"],
      [530, "서울역 빵"], [610, "서울역 빵집"]
    ];
    
    const quiet = [], limited = [];
    let last = -Infinity;
    input.forEach(([time, word], i) => {
      const next = input[i + 1];
      if (!next || next[0] - time >= wait) {
        quiet.push([time + wait, word]);
      }
      if (time - last >= wait) {
        limited.push([time, word]);
        last = time;
      }
    });
    rows.replaceChildren();
    for (const [label, values] of [['입력할 때마다',input],['디바운싱',quiet],['스로틀링',limited]]) {
      const row = text('div', '');
      row.append(text('strong', label), text('span', values.length+'번'));
      const list = text('ol', '');
      for (const [ms,word] of values) {
        const li = text('li', word);
        li.append(text('small', ms+'ms'));
        list.append(li);
      }
      row.append(list);
      rows.append(row);
    }
    panel.querySelector('output').textContent = '디바운싱은 '+quiet.length+'번, 스로틀링은 '+limited.length+'번 보냅니다. 마지막으로 전송한 말은 각각 ‘'+quiet.at(-1)[1]+'’과 ‘'+limited.at(-1)[1]+'’입니다.';
    for (const b of buttons) b.setAttribute('aria-pressed', String(Number(b.dataset.wait) === wait));
  }
  for (const b of buttons) b.addEventListener('click', () => replay(Number(b.dataset.wait)));
  replay(250);
  panel.querySelector('.hist-top').hidden = false;
  rows.hidden = false;
}

for(const fig of all('.axis-demo')){
  const controls=fig.querySelector('.axis-choices');
  const bars=fig.querySelectorAll('.axis-track i');
  const rates=[90,95];
  function show(start){
    controls.querySelectorAll('button').forEach(btn=>btn.setAttribute('aria-pressed',String(Number(btn.dataset.base)===start)));
    const ticks=start?[85,90,95,100]:[0,25,50,75,100];
    const axis=fig.querySelector('.axis-marks');
    axis.replaceChildren(...ticks.map(n=>text('span',n+'%')));
    bars.forEach((bar,i)=>{
      bar.parentElement.style.backgroundSize=(100/(ticks.length-1))+'% 100%,auto';
      bar.style.width=(100*(rates[i]-start)/(100-start))+'%';
    });
    fig.querySelector('output').textContent=start
      ?'시작점이 85%라서 가을 막대가 봄의 두 배로 보입니다. 수료율은 봄 90%, 가을 95%입니다.'
      :'0%에서 보면 두 막대의 길이가 비슷합니다. 수료율은 봄 90%, 가을 95%로 차이는 5%포인트입니다.';
  }
  for(const btn of controls.querySelectorAll('button'))btn.addEventListener('click',()=>show(Number(btn.dataset.base)));
  controls.hidden=false;
}


// 누적 분산이 처음으로 목표에 닿는 축까지 남긴다.
for (const plot of all('.pca-plot')) {
  const bars = [...plot.querySelectorAll('[data-share]')];
  const points = plot.querySelectorAll('.pca-dots circle');
  const ring = plot.querySelector('.pca-hit');
  const choices = [...plot.querySelectorAll('[data-goal]')];
  function keep(goal) {
    let sum = 0;
    let count = 0;
    for (const bar of bars) {
      const enough = sum >= goal;
      bar.classList.toggle('unused', enough);
      if (enough) continue;
      count++;
      sum += Number(bar.dataset.share);
    }
    const last = points[count - 1];
    ring.setAttribute('cx', last.getAttribute('cx'));
    ring.setAttribute('cy', last.getAttribute('cy'));
    const add = Number(bars[count - 1].dataset.share);
    choices.forEach(el => el.setAttribute('aria-pressed', String(Number(el.dataset.goal) === goal)));
    plot.querySelector('output').textContent = count === 1
      ? '첫 축만 남겨도 목표인 '+sum+'%에 도달합니다. 나머지 세 방향의 차이는 잃습니다.'
      : '목표가 '+goal+'%이면 축이 '+count+'개 필요합니다. 앞의 '+(count - 1)+'개로는 '+(sum-add)+'%이고, '+count+'번째 몫 '+add+'%를 더하면 '+sum+'%가 됩니다.';
  }
  choices.forEach(el => el.addEventListener('click', () => keep(Number(el.dataset.goal))));
  keep(90);
  plot.querySelector('.pca-control').hidden = false;
}

// 한 자리에서 후보를 고르는 실험. 확률은 큰 순서이며 온도는 양수다.
for (const panel of all('.word-pick')) {
  const items = [...panel.querySelectorAll('[data-base]')];
  const rules = [...panel.querySelectorAll('[data-rule]')];
  const heat = [...panel.querySelectorAll('[data-heat]')];
  const draw = panel.querySelector('[data-draw]');
  const line = panel.querySelector('output');
  const lead = '오늘 아침에 구운 ';
  const pct = v => (v * 100).toFixed(1).replace(/\.0$/, '')+'%';
  const names = items.map(item => item.querySelector('b').textContent);
  let method = 'p', temperature = 1, chances = [], turn = 0;
  function show() {
    const weights = items.map(el => Math.pow(Number(el.dataset.base) / 100, 1 / temperature));
    const total = weights.reduce((a, b) => a + b, 0);
    let kept = 0, n = 0;
    const goal = method === 'p' ? total * .8 : total;
    const limit = method === 'k' ? 2 : weights.length;
    for (const weight of weights) {
      if (n >= limit || kept >= goal) break;
      kept += weight;
      n++;
    }
    chances = weights.slice(0, n).map(v => v / kept);
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      item.querySelector('span').textContent = pct(weights[i] / total);
      item.querySelector('strong').textContent = i < n ? pct(chances[i]) : '제외';
      item.querySelector('i i').style.width = ((chances[i] || 0)*100)+'%';
      item.classList.toggle('word-out', i >= n);
    }
    rules.forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.rule === method)));
    heat.forEach(btn => btn.setAttribute('aria-pressed', String(Number(btn.dataset.heat) === temperature)));
    const reason = method === 'p' ? '누적 80%를 채우려면 '+names[n-1]+'까지 '+n+'개가 필요합니다.' :
      method === 'k' ? '확률이 높은 두 개만 남깁니다.' : '모든 후보가 남습니다.';
    panel.querySelector('.word-note').textContent = '온도 '+temperature+'에서 '+reason+' 걸러내기 전 이들의 몫은 '+pct(kept/total)+'입니다.';
    turn = 0;
    line.textContent = lead+'___';
  }
  for (const btn of rules) btn.addEventListener('click', () => { method = btn.dataset.rule; show(); });
  for (const btn of heat) btn.addEventListener('click', () => { temperature = Number(btn.dataset.heat); show(); });
  draw.addEventListener('click', () => {
    let point = Math.random();
    let i = 0;
    while (i + 1 < chances.length && point >= chances[i]) point -= chances[i++];
    turn++;
    line.textContent = lead+names[i]+' · '+turn+'회째';
  });
  show();
  panel.querySelector('.word-tools').hidden = false;
  panel.querySelector('.word-try').hidden = false;
}
