// Search is local. Opening a result keeps the query in the URL fragment.
const one = (s,root=document) => root.querySelector(s);
const list = (s,root=document) => Array.from(root.querySelectorAll(s));
function make(tag, value='', cls='') {
  const el=document.createElement(tag);
  if (cls) el.className=cls;
  el.textContent=value;
  return el;
}
const modal=one('dialog');
const field=one('input',modal);
const statusLine=one('.status',modal);
const hits=one('#hits');
const scopes=list('[data-scope]',modal);
const contentRoot=one('article');
const spaces=/\s+/gu;
const compact = s => s.normalize('NFC').toLowerCase().replace(spaces,'');
const queryText = q => q.trim().normalize('NFC').slice(0,80);
const keywords = q => Array.from(new Set(queryText(q).toLowerCase().split(spaces).filter(Boolean)));
// A reader may omit the hyphen in an English term such as K-means.
// Explicit punctuation and the code filter always use the literal operators.
const joinedTerm = /([a-z])[-\u2010\u2011](?=[a-z]{2})/gi;
const wordsOnly = text => text.replace(joinedTerm, '$1');
const joinWords = (q,mode) => mode!=='code' && /[a-z]{3}/.test(q) && /^[a-z가-힣0-9]+$/.test(q);
function spans(value, terms, mode) {
  const source=value.toLowerCase();
  const blanks=joinWords(terms.join(''),mode)
    ? new Set(Array.from(source.matchAll(joinedTerm),m=>m.index+1)) : null;
  let joined='';
  const at=[];
  for (let i=0;i<source.length;i++) {
    if (/\s/u.test(source[i]) || blanks?.has(i)) continue;
    joined+=source[i];
    at.push(i);
  }
  const raw=[];
  for (const term of terms) {
    if (!term.length) continue;
    let pos=joined.indexOf(term);
    while (pos!==-1) {
      raw.push([at[pos],at[pos+term.length-1]+1]);
      pos=joined.indexOf(term,pos+term.length);
    }
  }
  raw.sort((a,b)=>a[0]-b[0] || b[1]-a[1]);
  const merged=[];
  for (const pair of raw) if (!merged.length || merged.at(-1)[1]<=pair[0]) merged.push(pair);
  return merged;
}
function emphasize(el,s,terms,short=false) {
  const found=spans(s,terms,scope);
  const first=found[0]?.[0]||0;
  const start=short?Math.max(0,first-33):0;
  const end=short?Math.min(s.length,Math.max(start+116,(found[0]?.[1]||0)+35)):s.length;
  let i=start;
  if (start) el.append('…');
  for (const [a,b] of found) {
    if (a<start) continue;
    if (b>end) break;
    el.append(s.slice(i,a),make('mark',s.slice(a,b)));
    i=b;
  }
  el.append(s.slice(i,end)+(end<s.length?'…':''));
}
const scopesText={all:'전체',title:'제목',body:'본문',code:'코드'};
let db=null,fetching=null,scope='all',waiting;
function scopeTo(next) {
  scope=Object.hasOwn(scopesText,next)?next:'all';
  scopes.forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.scope===scope)));
}
function rank(item,terms,q) {
  const useWords=joinWords(q,scope);
  const index=useWords?item.words:item.normal;
  const {title,body}=index;
  const section=index[scope];
  const exact=section.includes(q);
  if (!exact && !terms.every(s=>section.includes(s))) return null;
  const titleMatch=title.includes(q);
  const bodyMatch=body.includes(q);
  const codeMatch=item.normal.code.includes(q);
  let score=exact?24:0;
  if (scope!=='code' && scope!=='body') {
    score+=title===q?120:title.startsWith(q)?92:titleMatch?68:0;
    if (item.tax.some(tag=>tag===q)) score+=32;
  }
  // Scope decides eligibility. Title coverage breaks ties between a passing
  // reference to the query and a lesson devoted to those terms.
  if (scope==='body'||scope==='all') {
    const inTitle=terms.filter(t=>title.includes(t)).length;
    if (inTitle===terms.length) score+=terms.length>1?52:13;
    else if (inTitle) score+=Math.round(14*inTitle/terms.length);
    if (item.group==='안내'&&!inTitle) score-=9;
  }
  if (bodyMatch) score+=9;
  if (codeMatch && /[_.(){}\[\]=]/.test(q)) score+=16;
  if (scope==='body' || scope==='code') score+=terms.reduce((sum,t)=>sum+Math.min(10,section.split(t,11).length-1),0);
  const looksLikeCode=codeMatch && /[_.(){}\[\]=]|^(?:select|insert|where|update|groupby|orderby|console|leftjoin|innerjoin)$/.test(q);
  const target=scope!=='all'?scope:looksLikeCode?'code':bodyMatch?'body':titleMatch?'title':terms.every(t=>body.includes(t))?'body':terms.every(t=>title.includes(t))?'title':terms.every(t=>title.includes(t)||body.includes(t))?'all':'tag';
  return {item,score,target,terms:exact?[q]:terms};
}
function showResults() {
  clearTimeout(waiting);
  const query=queryText(field.value);
  hits.replaceChildren();
  hits.scrollTop=0;
  modal.scrollTop=0;
  if (!query) {
    statusLine.textContent=scope==='code'?'함수 이름이나 SQL 구문을 입력하세요.':'제목부터 본문과 코드까지 찾습니다. 여러 단어는 띄어 쓰세요.';
    const sample=make('div','','samples');
    sample.append(make('strong','이런 검색어로 시작해 보세요'));
    const options=scope==='code'?['print(', 'LEFT JOIN','setdefault','console.log']:['파일 확장자','승하차','정밀도 재현율','데이터 누수','캐글'];
    for (const t of options) {
      const a=make('button',t);
      a.onclick=()=>{field.value=t;field.focus();showResults();};
      sample.append(a);
    }
    hits.append(sample);
    return;
  }
  if (!db) {
    statusLine.textContent='글을 불러오는 중…';
    loadIndex();
    return;
  }
  const terms=keywords(query), q=compact(query);
  const found=db.map(item=>rank(item,terms,q)).filter(Boolean).sort((a,b)=>b.score-a.score);
  statusLine.textContent=found.length?found.length+'개 글 · '+scopesText[scope]:'일치하는 글이 없습니다. 더 짧은 단어로 찾아보세요.';
  const fragment=document.createDocumentFragment();
  for (const {item,target,terms:matches} of found) {
    const link=make('a','','result');
    const fragmentParams=new URLSearchParams({find:query,in:target});
    link.href=item.permalink+(target==='tag'?'':'#'+fragmentParams);
    const category=make('small',[item.stage,item.group].filter(Boolean).join(' · '));
    const where=make('span',target==='tag'?'분류':target==='all'?'제목과 본문':scopesText[target]);
    category.append(where);
    const title=make('strong');
    emphasize(title,item.title,matches);
    const snippet=make('p');
    const source=target==='code'?item.code:target==='tag'?item.labels:target==='title'?item.entry:item.content;
    emphasize(snippet,(source||item.entry||'').replace(spaces,' ').trim(),matches,true);
    link.append(category,title,snippet);
    fragment.append(link);
  }
  hits.append(fragment);
}
function loadIndex(){
  if (db||fetching) return fetching;
  fetching=fetch('/index.json',{cache:'no-cache'}).then(r=>{
    if (!r.ok) throw Error('index');
    return r.json();
  }).then(rows=>{
    db=rows.map(d=>{
      const labels=[d.group,d.stage,...(d.tags||[])].filter(Boolean);
      const normal={title:compact(d.title),body:compact(d.content||''),code:compact(d.code||'')};
      normal.all=[normal.title,normal.body,...labels.map(compact)].join('\n');
      const names=labels.map(compact);
      const words={title:compact(wordsOnly(d.title)),body:compact(wordsOnly(d.content||''))};
      words.all=[words.title,words.body,...labels.map(t=>compact(wordsOnly(t)))].join('\n');
      return {...d,labels:labels.join(' · '),tax:names,normal,words};
    });
    if(modal.open) showResults();
  }).catch(()=>{
    statusLine.textContent='검색 목록을 받지 못했습니다. 연결을 확인한 뒤 다시 열어 주세요.';
    const link=make('a','전체 글 보기 →');link.href='/posts/';hits.replaceChildren(link);
  }).finally(()=>{fetching=null});
}
function openSearch(){
  if (!modal.open) modal.showModal();
  field.focus();field.select();
  showResults();
  loadIndex();
}
one('.search').addEventListener('click',openSearch);
scopes.forEach(btn=>btn.addEventListener('click',()=>{scopeTo(btn.dataset.scope);showResults();field.focus();}));
modal.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!e.isComposing&&e.keyCode!==229){
    e.preventDefault();
    e.stopPropagation();
    modal.close();
  }
});
field.addEventListener('input',()=>{clearTimeout(waiting);waiting=setTimeout(showResults,95)});
field.addEventListener('keydown',e=>{
  if (e.isComposing || e.keyCode===229) return;
  if(e.key==='Enter'){e.preventDefault();showResults();one('a.result',hits)?.click();}
  if(e.key==='ArrowDown'){e.preventDefault();showResults();one('a.result',hits)?.focus();}
});
modal.addEventListener('click',e=>{
  const link=e.target.closest('a');
  if(!link||e.metaKey||e.ctrlKey||e.shiftKey) return;
  if (link.pathname!==location.pathname) {
    history.replaceState({...history.state,ydReturn:{q:field.value,scope,y:hits.scrollTop}},'');
  }
  modal.close();
  if (link.pathname===location.pathname && link.hash===location.hash) followResult();
});
hits.addEventListener('keydown',e=>{
  const a=e.target.closest('a.result');
  if (!a||!['ArrowDown','ArrowUp'].includes(e.key))return;
  e.preventDefault();
  if(e.key==='ArrowUp')(a.previousElementSibling||field).focus();
  else a.nextElementSibling?.focus();
});
document.addEventListener('keydown',e=>{
  if(e.key==='/'&&!modal.open&&!e.isComposing&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.target.matches('input,textarea,[contenteditable]')){e.preventDefault();openSearch()}
});
window.addEventListener('pageshow',()=>{
  const back=history.state?.ydReturn;
  if(!back)return;
  history.replaceState({...history.state,ydReturn:null},'');
  field.value=back.q;scopeTo(back.scope);openSearch();
  Promise.resolve(fetching).then(()=>{
    // The result list is scrollable only after it has been laid out.
    if(modal.open) hits.scrollTop=back.y;
  });
});


const findPanel=one('#find-panel');
const localField=one('#within');
let groups=[],current=-1;
// Browser scroll anchoring varies when Korean text wraps after a rotation.
// Keep the selected line only while the reader is looking at it.
let readingMatch=null;
function markInView(mark){
  const r=mark.getBoundingClientRect();
  return r.top>=findPanel.getBoundingClientRect().bottom+8 && r.bottom<=innerHeight-8;
}
function centerMatch(mark){
  mark.scrollIntoView({block:'center',inline:'center',behavior:'instant'});
  readingMatch={mark,width:innerWidth};
}
function dropOffscreenMatch(){
  if(readingMatch && readingMatch.width===innerWidth && !markInView(readingMatch.mark))
    readingMatch=null;
}
function followColumnWidth(){
  const previous=readingMatch;
  if(!previous || previous.width===innerWidth)return;
  requestAnimationFrame(()=>{
    if(readingMatch!==previous || previous.width===innerWidth)return;
    const {mark}=previous;
    if(findPanel.hidden || modal?.open || !mark.isConnected || !mark.getClientRects().length){
      readingMatch=null;
      return;
    }
    if(markInView(mark))previous.width=innerWidth;
    else centerMatch(mark);
  });
}
function removeMarks(){
  readingMatch=null;
  const touched=new Set();
  for(const mark of list('mark[data-match]',contentRoot)){
    touched.add(mark.parentNode);
    mark.replaceWith(document.createTextNode(mark.textContent));
  }
  touched.forEach(n=>n.normalize());
  groups=[];current=-1;
}
function readBlocks(mode){
  const blocks=new Map();
  const root=mode==='title'?one('h1',contentRoot):contentRoot;
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  while(walker.nextNode()){
    const node=walker.currentNode, parent=node.parentElement;
    if (!node.data||!parent||parent.closest('script,style,svg,annotation,math,.editor,.example-head,.next,aside,.mobiletoc,.crumb,.tools,.exercise output,.situation[hidden],.hist-plot')) continue;
    // Search choice labels once. The corresponding answer may still be hidden.
    if (parent.closest('button') && !parent.closest('.way,.hist-top,.point-mode')) continue;
    if(mode==='code'&&!parent.closest('pre'))continue;
    if(mode==='body'&&!parent.closest('.entry,.prose'))continue;
    if(!parent.closest('.entry,.prose,h1,.case'))continue;
    const block=parent.closest('pre,p,tr,summary,button,figcaption,output,h1,h2,h3,h4,h5,li,dt,dd,.entry,details,.path-choice,.prose,.case');
    if(!block)continue;
    if(!blocks.has(block))blocks.set(block,{text:'',nodes:[]});
    const segment=blocks.get(block);
    segment.nodes.push({node,start:segment.text.length,end:segment.text.length+node.length});
    segment.text+=node.data;
  }
  return [...blocks.values()];
}
function paintFind(query,mode){
  removeMarks();
  if(!query){showNumber();return}
  const blocks=readBlocks(mode);
  const phrase=compact(query);
  const join=joinWords(phrase,mode);
  const terms=blocks.some(b=>compact(join?wordsOnly(b.text):b.text).includes(phrase))?[phrase]:keywords(query);
  // Keep the original highlighting spans intact, including split identifiers.
  for(const block of blocks){
    const ranges=spans(block.text,terms,mode);
    if(!ranges.length)continue;
    const changes=new Map();
    let cursor=0;
    for(const [left,right] of ranges) {
      const id=groups.length;groups.push([]);
      while(cursor<block.nodes.length && block.nodes[cursor].end<=left)cursor++;
      for(let j=cursor;j<block.nodes.length&&block.nodes[j].start<right;j++){
        const {node,start,end}=block.nodes[j];
        const a=Math.max(left,start)-start,b=Math.min(right,end)-start;
        if(b<=a)continue;
        if(!changes.has(node))changes.set(node,[]);
        changes.get(node).push([a,b,id]);
      }
    }
    for(const [node,cuts] of changes){
      const fragment=document.createDocumentFragment();
      let pos=0;
      for(const [a,b,id] of cuts){
        const mark=make('mark',node.data.slice(a,b));
        mark.dataset.match=String(id);
        groups[id].push(mark);
        fragment.append(node.data.slice(pos,a),mark);
        pos=b;
      }
      fragment.append(node.data.slice(pos));
      node.replaceWith(fragment);
    }
  }
  if(groups.length) jump(0);
  else showNumber();
}
function showNumber(){
  one('#match-number').textContent=groups.length?(current+1)+' / '+groups.length:'0 / 0';
  list('[data-move]',findPanel).forEach(b=>b.disabled=groups.length<2);
}
function jump(n){
  if(!groups.length)return;
  if (!groups[(n+groups.length)%groups.length]?.[0]?.isConnected) {
    paintFind(queryText(localField.value),'all');
    return;
  }
  groups[current]?.forEach(mark=>mark.classList.remove('active-match'));
  current=(n+groups.length)%groups.length;
  const first=groups[current][0];
  if (!first || !first.isConnected) return;
  for(let el=first.parentElement;el;el=el.parentElement)if(el.tagName==='DETAILS')el.open=true;
  const outcome=first.closest('.path-choice');
  if (outcome?.hidden) {
    const branch=outcome.closest('.try-step');
    const position=list('.path-choice',branch).indexOf(outcome);
    list('.way button',branch)[position]?.click();
  }
  // A highlighted token must be visible even if its example started in edit mode.
  const box=first.closest('.codebox.editing');
  if (box) one('.example-head button:last-child',box)?.click();
  groups[current].forEach(mark=>mark.classList.add('active-match'));
  centerMatch(first);
  showNumber();
}
function closeFind(){
  if(!findPanel || findPanel.hidden)return;
  const restore=findPanel.contains(document.activeElement);
  removeMarks();findPanel.hidden=true;
  one('#within-button')?.setAttribute('aria-expanded','false');
  if (restore) one('#within-button')?.focus({preventScroll:true});
  if(location.hash.startsWith('#find='))history.replaceState(history.state,'',location.pathname+location.search);
}
function followResult(){
  if(!contentRoot||!findPanel)return;
  if(!location.hash.startsWith('#find=')){closeFind();return}
  const params=new URLSearchParams(location.hash.slice(1));
  const query=queryText(params.get('find')||'');
  if(!query){closeFind();return}
  findPanel.hidden=false;
  one('#within-button')?.setAttribute('aria-expanded','true');
  localField.value=query;
  const mode=params.get('in');
  const render=()=>{if(!findPanel.hidden&&localField.value===query)paintFind(query,mode)};
  render();
  document.fonts.ready.then(()=>{if(readingMatch&&!findPanel.hidden&&current===0&&localField.value===query) jump(0)});
}
if(contentRoot && findPanel){
  window.addEventListener('scroll',dropOffscreenMatch,{passive:true});
  window.addEventListener('resize',followColumnWidth);
  let delayed;
  one('#within-button').addEventListener('click',()=>{
    findPanel.hidden=false;
    one('#within-button').setAttribute('aria-expanded','true');
    localField.focus();
    localField.select();
    paintFind(queryText(localField.value),'all');
  });
  localField.addEventListener('input',()=>{
    clearTimeout(delayed);
    delayed=setTimeout(()=>{
      if (findPanel.hidden) return;
      const q=queryText(localField.value);
      history.replaceState(history.state,'',location.pathname+location.search+(q?'#'+new URLSearchParams({find:q,in:'all'}):''));
      paintFind(q,'all');
    },150);
  });
  findPanel.addEventListener('submit',e=>{e.preventDefault();jump(current+1)});
  list('[data-move]',findPanel).forEach(b=>b.addEventListener('click',()=>jump(current+Number(b.dataset.move))));
  one('#close-find').onclick=closeFind;
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!modal.open&&!e.isComposing&&e.keyCode!==229&&!findPanel.hidden){
    e.preventDefault();
    closeFind();
  }});
  window.addEventListener('hashchange',followResult);
  // Deferred exercises replace their sample <output> as they initialize.
  // Highlight the rendered text after all of those scripts have run.
  if(document.readyState==='complete')followResult();
  else document.addEventListener('DOMContentLoaded',followResult,{once:true});
}

