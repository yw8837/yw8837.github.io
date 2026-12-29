// Each run gets an opaque-origin iframe and a new worker. Edited text is
// transferred as data, never interpolated into an HTML document.
async function pythonWorker() {
  self.onmessage = async ({ data: job }) => {
    const append = line => {
      if (output.length < 8192) output += String(line).slice(0, 8192) + '\n';
    };
    let output = '';
    let ready = false;
    try {
      const { loadPyodide } = await import(job.base + 'pyodide.mjs');
      const py = await loadPyodide({
        indexURL: job.base, stdout: append, stderr: append, stdin: () => null
      });
      self.postMessage({ state: 'ready' });
      ready = true;
      py.globals.set('source_text', job.source);
      if (job.lang === 'sql') {
        py.globals.set('seed', job.seed);
        py.runPython([
          'import sqlite3',
          'db = sqlite3.connect(":memory:")',
          'db.executescript(seed)',
          'db.execute("PRAGMA query_only = ON")',
          'cur = db.execute(source_text)',
          'if not cur.description: raise ValueError("SELECT 문 하나만 실행해 보세요.")',
          'print(" | ".join(col[0] for col in cur.description))',
          'rows = cur.fetchmany(51)',
          'for row in rows[:50]:',
          '    print(" | ".join("NULL" if x is None else str(x) for x in row))',
          'if not rows: print("조건에 맞는 행이 없습니다.")',
          'if len(rows) > 50: print("처음 50행까지 표시합니다.")',
          'db.close()'
        ].join('\n'));
      } else {
        py.runPython('exec(compile(source_text, "example.py", "exec"), {"__name__":"__main__"})');
      }
      self.postMessage({ state: 'done', text: output });
    } catch (err) {
      self.postMessage({ state: ready ? 'error' : 'load', text: output + String(err?.message || err).split('\n').slice(-8).join('\n') });
    }
  };
}

function jsPrelude() {
  const rows = [];
  let size = 0;
  const log = (...args) => {
    if (size > 8192) return;
    const line = args.map(v => typeof v === 'object' ? JSON.stringify(v) : String(v)).join(' ').slice(0,8192);
    rows.push(line);
    size += line.length + 1;
  };
  Object.assign(console, {log, info:log, warn:log, error:log});
  // A .then() can queue another callback after the outer async body returns.
  // Allow microtasks to drain and give the worker time to report a rejected promise.
  // Exercises with timers or pending I/O must still await their own work.
  const rejectionGraceMs = 20;
  const nextTask = self.setTimeout.bind(self);
  self.finishExample = () => nextTask(() => {
    self.postMessage({state:'done', text:rows.join('\n')});
  }, rejectionGraceMs);
  self.addEventListener('unhandledrejection', event => {
    event.preventDefault();
    self.postMessage({state:'error', text:String(event.reason)});
  });
  self.postMessage({state:'ready'});
}

function frameMain(py, js) {
  let worker, url;
  addEventListener('message', event => {
    if (event.source !== parent || !event.ports.length || worker) return;
    const channel = event.ports[0];
    const job = event.data;
    const stop = () => {
      worker?.terminate();
      if (url) URL.revokeObjectURL(url);
    };
    channel.onmessage = stop;
    const send = (state, text = '') => {
      channel.postMessage({state, text:String(text).slice(0,8192)});
      if (state !== 'ready') stop();
    };
    try {
      const isJS = job.lang === 'javascript';
      const lines = isJS ? ['(', js.toString(), ')();\n;(async function(){\n',job.source,'\n})().then(() => self.finishExample(), err => self.postMessage({state:"error",text:String(err)}));'] : ['(', py.toString(), ')();'];
      if (isJS) url = URL.createObjectURL(new Blob(lines, {type:'text/javascript'}));
      // A data URL only carries the fixed module loader, never edited code.
      worker = isJS ? new Worker(url) : new Worker('data:text/javascript;charset=utf-8,' + encodeURIComponent(lines.join('')), {type:'module', credentials:'omit'});
      worker.onerror = event => {
        event.preventDefault();
        const ln = event.lineno - js.toString().split('\n').length;
        send(isJS?'error':'load', (isJS && ln>1 ? (ln-1)+'번째 줄 · ': '') + (event.message || '코드의 괄호와 따옴표, 변수 이름을 확인해 보세요.'));
      };
      worker.onmessage = ({ data }) => {
        if (data && ['done','error','ready','load'].includes(data.state)) send(data.state,data.text);
      };
      if (!isJS) worker.postMessage(job);
    } catch (e) {
      send('load', e.message);
    }
  }, {once:true});
}

const base = location.origin + '/yd/py314/';
const loadingError = '실행 환경을 불러오지 못했습니다. 연결을 확인하고 다시 시도하거나 코드를 복사해 실행해 보세요.';
let running = null;
export function execute(lang, source, onStatus, standalone=false) {
  if (!['javascript','python','sql'].includes(lang)) throw new Error('지원하지 않는 언어입니다.');
  if (running) running();
  const frame = document.createElement('iframe');
  frame.hidden = true;
  frame.title = '코드 실행용 임시 공간';
  frame.setAttribute('sandbox','allow-scripts');
  frame.referrerPolicy='no-referrer';
  const jsOnly = lang === 'javascript';
  const allowed = jsOnly ? '' : 'data: ' + base;
  const policy = "default-src 'none'; base-uri 'none'; script-src 'unsafe-inline' 'wasm-unsafe-eval' blob: " + allowed +
    "; worker-src blob: data:; connect-src " + (jsOnly ? "'none'" : base) + "; form-action 'none'; object-src 'none'";
  const program = '('+ frameMain.toString() + ')(' + pythonWorker.toString() + ',' + jsPrelude.toString() + ');';
  const { port1,port2 } = new MessageChannel();
  let id, closed=false, started=false;
  const finish = (state, value) => {
    if (closed) return;
    closed = true;
    clearTimeout(id);
    port1.postMessage('stop');
    port1.close();
    frame.remove();
    running = null;
    onStatus(state,value);
  };
  const cancel = () => finish('stop', '실행을 멈췄습니다.');
  running = cancel;
  const timer = (ms,reason) => {
    clearTimeout(id);
    id = setTimeout(() => finish('error',reason),ms);
  };
  port1.onmessage = ({data}) => {
    if (closed) return;
    if (data.state==='ready') {
      if (started) return;
      started = true;
      timer(6000, '6초가 지나 실행을 멈췄습니다. 반복문이 끝나는 조건을 확인해 보세요.');
      onStatus('busy','코드를 실행하고 있습니다.');
    } else if (data.state==='load') {
      finish('error', loadingError);
    } else {
      let value = data.text.trimEnd();
      if (data.state==='error' && !jsOnly) {
        const lines = value.split('\n');
        const from = lines.findIndex(line=>line.includes('File "example.py"'));
        value = (from>=0 ? lines.slice(from).join('\n') : lines[lines.length-1]).trim();
        const tips = {
          ZeroDivisionError:'나누는 수에 0이 들어갔습니다.',
          SyntaxError:'괄호와 따옴표가 짝이 맞는지 보세요.',
          IndentationError:'들여쓰기를 같은 칸 수로 맞추세요.',
          NameError:'사용하기 전에 이름을 정의했는지, 철자가 맞는지 확인하세요.',
          TypeError:'글자와 숫자를 섞어 계산하지 않았는지 확인하세요.',
          ModuleNotFoundError:'이 실습에서는 기본으로 제공하는 모듈만 사용할 수 있습니다.',
          IndexError:'첫 위치는 0이고 마지막 위치는 길이에서 1을 뺀 값입니다.',
          'no such column':'열 이름을 표의 첫 줄과 대조해 보세요.',
          'no such table':standalone?'WITH 다음에 만든 표 이름과 FROM 뒤에 적은 이름이 같은지 확인하세요.':'사용할 수 있는 표는 trips와 stations입니다.'
        };
        for (const [key,tip] of Object.entries(tips)) if(value.includes(key)) {value=tip+'\n'+value;break;}
      }
      const empty = jsOnly ? '출력이 없습니다. console.log()로 값을 표시해 보세요.' :
        '출력이 없습니다. print()로 값을 표시해 보세요.';
      finish(data.state,(value || empty) + (value.length>=8192?'\n출력이 길어 일부만 표시했습니다.':''));
    }
  };
  frame.addEventListener('load', async () => {
    try {
      let seed = '';
      if (lang==='sql' && !standalone) {
        const response = await fetch('/yd/stations.sql');
        if (!response.ok) throw new Error('missing data');
        seed = await response.text();
      }
      if (!closed) frame.contentWindow.postMessage({lang,source,base,seed},'*',[port2]);
    } catch { finish('error',loadingError); }
  },{once:true});
  onStatus('busy', jsOnly ? '코드를 실행하고 있습니다.' : '실행 환경을 준비하고 있습니다. 처음에는 시간이 걸릴 수 있습니다.');
  timer(jsOnly?8000:60000,loadingError);
  frame.srcdoc='<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="'+policy+'"><script>'+program+'</script>';
  document.body.append(frame);
  return cancel;
}
window.addEventListener('pagehide', () => running?.());

