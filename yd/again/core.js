// 화면과 저장소를 직접 만지지 않는 함수들이다. 브라우저와 Node에서 함께 쓴다.
"use strict";
const Study = (() => {
  const LIMIT = 200;
  const CAP = 1_000_000;
  const fail = msg => { throw new Error(msg); };
  const clean = text => text.trim().normalize("NFC");
  const number = id => Number.isSafeInteger(id) && id > 0;
  function samples() {
    return {
      version: 1,
      next: 39,
      items: [
        { id: 11, title: "파이썬에서 두 문자열을 더하면?", answer: "두 문자열을 순서대로 이어 붙인다.", done: false },
        { id: 24, title: "SQL에서 NULL은 왜 빠질까?", answer: "COUNT(열)은 그 열의 NULL을 세지 않는다. COUNT(*)와 비교해 보자.", done: false },
        { id: 38, title: "표를 합치면 왜 행이 늘까?", answer: "조인할 때 같은 키로 만나는 상대가 몇 행인지 먼저 세어 본다.", done: false },
      ],
    };
  }

  function question(title, answer) {
    if (typeof title !== "string" || typeof answer !== "string") fail("질문과 메모에는 글자를 넣어 주세요.");
    title = clean(title);
    answer = clean(answer);
    if (!title) fail("공백을 뺀 질문을 입력해 주세요.");
    if (title.length > 120 || answer.length > 500) fail("질문은 120칸, 메모는 500칸 안에 적어 주세요.");
    if (/[\0\r\n]/.test(title) || answer.includes("\0")) fail("질문은 한 줄로 쓰고 제어 문자를 확인해 주세요.");
    return { title, answer };
  }

  function unpack(raw) {
    let value;
    if (typeof raw !== "string" || raw.length > CAP) fail("파일 크기를 확인해 주세요.");
    try { value = JSON.parse(raw); } catch { fail("이 앱에서 받은 JSON 파일인지 확인해 주세요."); }
    if (value?.version !== 1 || !Array.isArray(value.items) || !number(value.next)) fail("백업 형식이나 버전이 맞지 않습니다.");
    if (value.items.length > LIMIT) fail("질문이 200개보다 많습니다.");
    const ids = new Set();
    const items = value.items.map(row => {
      if (!number(row?.id) || row.id >= value.next || ids.has(row.id)) fail("번호가 중복되거나 올바르지 않습니다.");
      if (typeof row.done !== "boolean") fail("완료 표시가 올바르지 않습니다.");
      ids.add(row.id);
      return { id: row.id, ...question(row.title, row.answer), done: row.done };
    });
    return { version: 1, next: value.next, items };
  }

  function add(state, title, answer = "") {
    if (state.items.length >= LIMIT) fail("질문이 200개입니다. 백업한 뒤 필요 없는 질문을 지워 주세요.");
    if (!number(state.next + 1)) fail("새 번호를 만들 수 없습니다. 기존 내용을 파일로 보관해 주세요.");
    const row = { id: state.next, ...question(title, answer), done: false };
    return { ...state, next: state.next + 1, items: [row, ...state.items] };
  }

  function visible(items, query, scope = "all") {
    const word = clean(query).toLowerCase();
    return items.filter(row => {
      const keep = scope === "all" || (scope === "done" ? row.done : !row.done);
      return keep && [row.title, row.answer].some(s => s.normalize("NFC").toLowerCase().includes(word));
    });
  }

  function toggle(items, id) {
    return items.map(row => row.id === id ? { ...row, done: !row.done } : row);
  }

  function update(state, id, title, answer) {
    if (!state.items.some(x => x.id === id)) fail("고칠 질문을 찾을 수 없습니다.");
    const changes = question(title, answer);
    return { ...state, items: state.items.map(row => row.id === id ? { ...row, ...changes } : row) };
  }

  function remove(state, id) {
    return { ...state, items: state.items.filter(row => row.id !== id) };
  }

  // 다른 탭을 감지하면 기존 값을 지킨다. 여러 컴퓨터에서 동시에 쓰는 데이터베이스는 아니다.
  function persist(storage, key, expected, state) {
    const next = JSON.stringify(state);
    if (storage.getItem(key) !== expected) return null;
    storage.setItem(key, next);
    return next;
  }

  return { LIMIT, CAP, samples, question, unpack, add, visible, toggle, update, remove, persist };
})();
if (typeof module !== "undefined") module.exports = Study;
