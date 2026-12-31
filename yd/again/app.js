// 이 페이지에서만 쓰는 화면 상태. 질문 내용은 외부에 보내지 않는다.
"use strict";
const byId = id => document.getElementById(id);
const list = byId("list");
const query = byId("query");
const editor = byId("editor");
const files = byId("files");
const filters = document.querySelectorAll("[data-scope]");
const key = "one-line:v1:" + location.pathname.replace(/index\.html$/, "");
let state = Study.samples();
let scope = "all";
let disk = null;
let previous = null;
let raw = null;
let broken = false;
let conflict = false;
let editing = null;
let incoming = null;
let selection = 0;

function warn(message) {
  byId("warning").textContent = message;
  byId("warning").hidden = !message;
}
function announce(message) {
  byId("message").textContent = message;
}
function markConflict() {
  conflict = true;
  byId("refresh").hidden = false;
  warn("다른 탭의 기록이 바뀌었습니다. 이 화면의 목록은 백업할 수 있습니다. 편집한 글은 따로 복사하고 저장된 목록을 다시 읽으세요.");
}

function restore() {
  let stored = null;
  if (location.protocol !== "file:") {
    try {
      disk = window.localStorage;
      stored = disk.getItem(key);
    } catch {
      disk = null;
    }
  }
  if (!disk && conflict) {
    warn("저장소를 확인할 수 없습니다. 이 목록을 백업하고 브라우저의 저장 설정을 확인하세요.");
    return;
  }
  previous = null;
  byId("undo").hidden = true;
  byId("refresh").hidden = true;
  raw = stored;
  broken = false;
  conflict = false;
  warn("");
  try {
    state = raw === null ? Study.samples() : Study.unpack(raw);
  } catch {
    broken = true;
    state = { version: 1, next: 1, items: [] };
    warn("기존 기록을 읽지 못했습니다. 덮어쓰지 않았습니다. ‘백업과 복원’에서 원본을 받은 뒤 정상 파일을 선택하세요.");
  }
  if (!disk) warn("이 탭에서만 쓸 수 있습니다. 새로고침하기 전에 목록을 파일로 받으세요.");
  byId("mode").textContent = disk ? "이 브라우저에 저장" : "임시 목록";
  byId("title").disabled = broken;
  byId("add").querySelector("button").disabled = broken;
  byId("add").hidden = false;
  announce("");
  showAll();
}

function save(next, message, options = {}) {
  if (broken && !options.repair) throw new Error("백업 파일에서 복원해 주세요.");
  if (conflict) throw new Error("다른 탭의 기록이 바뀌었습니다. 창을 닫고 저장된 목록을 다시 읽으세요.");
  if (disk) {
    let written;
    try { written = Study.persist(disk, key, raw, next); }
    catch { throw new Error("저장하지 못했습니다. 기존 목록은 그대로입니다. 브라우저의 저장 공간과 권한을 확인하세요."); }
    if (written === null) {
      markConflict();
      throw new Error("다른 탭과 내용이 달라졌습니다. 저장하지 않았습니다.");
    }
    raw = written;
  }
  previous = (options.undo || broken) ? null : state;
  byId("undo").hidden = !previous;
  state = next;
  if (broken) {
    broken = false;
    byId("title").disabled = false;
    byId("add").querySelector("button").disabled = false;
  }
  if (disk) warn("");
  announce(message);
}

function attempt(action, target = "message") {
  try { action(); }
  catch (err) { byId(target).textContent = err.message; }
}

function draw(targetId, keepPosition = false) {
  const rows = Study.visible(state.items, query.value, scope);
  const completed = state.items.filter(row => row.done).length;
  const filtered = !!query.value.trim() || scope !== "all";
  byId("count").textContent = filtered
    ? rows.length + "개 표시 / 총 " + state.items.length + "개"
    : completed + " / " + state.items.length + " 완료";
  filters.forEach(btn => btn.setAttribute("aria-pressed", String(btn.dataset.scope === scope)));
  byId("empty").hidden = rows.length > 0;
  byId("empty").textContent = broken ? "읽지 못한 목록을 보호하고 있습니다."
    : state.items.length === 0 ? "위에 첫 질문을 적어 보세요."
    : query.value.trim() ? "일치하는 질문이나 메모가 없습니다."
    : scope === "done" ? "아직 완료한 질문이 없습니다."
    : "지금 남은 질문은 없습니다.";
  byId("reset").hidden = rows.length > 0 || !filtered || broken;
  list.replaceChildren();
  let focus;
  for (const row of rows) {
    const li = document.createElement("li");
    const check = document.createElement("button");
    check.type = "button";
    check.className = "line";
    check.setAttribute("aria-pressed", String(row.done));
    check.setAttribute("aria-label", "완료 표시 " + row.id + "번 " + row.title);
    const text = document.createElement("span");
    text.textContent = row.title;
    check.append(text);
    if (query.value.trim() && !Study.visible([{ ...row, answer: "" }], query.value).length) {
      const found = document.createElement("small");
      found.textContent = "메모에서 찾음";
      text.append(found);
    }
    check.addEventListener("click", () => attempt(() => {
      const next = { ...state, items: Study.toggle(state.items, row.id) };
      save(next, row.done ? "복습 전으로 옮겼습니다." : "완료했습니다.");
      draw(row.id, true);
    }));
    const edit = document.createElement("button");
    edit.type = "button";
    edit.className = "text";
    edit.textContent = "메모";
    edit.setAttribute("aria-label", "메모 열기 " + row.id + "번 " + row.title);
    edit.setAttribute("aria-haspopup", "dialog");
    edit.addEventListener("click", () => openNote(row));
    li.append(check, edit);
    list.append(li);
    if (row.id === targetId) focus = keepPosition ? check : edit;
  }
  if (targetId !== undefined) {
    const fallback = byId("reset").hidden ? document.querySelector('[data-scope][aria-pressed="true"]') : byId("reset");
    (focus || fallback).focus();
  }
}
function showAll() {
  query.value = "";
  scope = "all";
  draw();
}

byId("add").addEventListener("submit", event => {
  event.preventDefault();
  attempt(() => {
    save(Study.add(state, byId("title").value), "질문을 추가했습니다.");
    showAll();
    event.target.reset();
  });
  byId("title").focus();
});
query.addEventListener("input", () => draw());
filters.forEach(btn => btn.addEventListener("click", () => {
  scope = btn.dataset.scope;
  draw();
}));
byId("reset").addEventListener("click", () => {
  showAll();
  query.focus();
});
byId("undo").addEventListener("click", () => attempt(() => {
  if (!previous) return;
  save(previous, "마지막 변경을 되돌렸습니다.", { undo: true });
  showAll();
  byId("title").focus();
}));
byId("refresh").addEventListener("click", () => {
  restore();
  if (conflict) return;
  (broken ? byId("backup") : byId("title")).focus();
});
window.addEventListener("storage", event => {
  if (disk && event.storageArea === disk && (event.key === key || event.key === null)) {
    if (event.newValue !== raw) markConflict();
  }
});

function openNote(row) {
  editing = row.id;
  byId("edit-name").textContent = row.id + "번 질문과 메모";
  byId("rename").value = row.title;
  byId("answer").value = row.answer;
  byId("edit-error").textContent = "";
  byId("confirm-row").hidden = true;
  editor.showModal();
  byId("answer").focus();
}
byId("cancel").addEventListener("click", () => editor.close());
byId("edit").addEventListener("submit", event => {
  event.preventDefault();
  attempt(() => {
    save(Study.update(state, editing, byId("rename").value, byId("answer").value), "메모를 반영했습니다.");
    editor.close();
    draw(editing);
  }, "edit-error");
});
byId("remove").addEventListener("click", () => {
  byId("confirm-row").hidden = false;
  byId("keep").focus();
});
byId("keep").addEventListener("click", () => {
  byId("confirm-row").hidden = true;
  byId("remove").focus();
});
byId("destroy").addEventListener("click", () => attempt(() => {
  save(Study.remove(state, editing), "질문을 삭제했습니다.");
  editor.close();
  draw();
  byId("undo").focus();
}, "edit-error"));

function download(body, name) {
  const blob = new Blob([body], { type: "application/json" });
  const a = document.createElement("a");
  a.download = name;
  a.href = URL.createObjectURL(blob);
  files.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}

byId("backup").addEventListener("click", () => {
  incoming = null;
  selection += 1;
  byId("file-error").textContent = "";
  byId("export-count").textContent = broken
    ? "저장된 원본을 먼저 받아 두세요. 복원하면 이전 내용을 덮어씁니다."
    : "현재 " + state.items.length + "개입니다. 목록을 바꾸기 전 파일로 받아 두세요.";
  byId("download").hidden = broken;
  byId("raw").hidden = !broken;
  byId("preview").textContent = "1 MB 이하의 JSON 파일을 선택하세요. 먼저 개수를 확인합니다.";
  byId("apply").disabled = true;
  byId("pick").value = "";
  files.showModal();
});
byId("download").addEventListener("click", () =>
  attempt(() => download(JSON.stringify(state), "questions.json"), "file-error"));
byId("raw").addEventListener("click", () =>
  attempt(() => download(raw, "unreadable.json"), "file-error"));
byId("pick").addEventListener("change", async event => {
  const ticket = ++selection;
  const file = event.target.files[0];
  byId("apply").disabled = true;
  byId("file-error").textContent = "";
  incoming = null;
  if (!file) {
    byId("preview").textContent = "백업을 선택해 주세요.";
    return;
  }
  byId("preview").textContent = "파일을 읽고 있습니다.";
  try {
    if (file.size > Study.CAP) throw new Error("1 MB 이하의 파일만 열 수 있습니다.");
    const data = await file.text();
    if (ticket !== selection || !files.open) return;
    incoming = Study.unpack(data);
    const n = incoming.items.length;
    const count = incoming.items.filter(x => x.done).length;
    byId("preview").textContent = "질문 " + n + "개 중 완료 " + count + "개입니다. 전체 교체를 누르면 지금 목록을 이 파일로 대체합니다.";
    byId("apply").disabled = false;
  } catch (err) {
    if (ticket !== selection || !files.open) return;
    byId("preview").textContent = "지금 목록은 그대로입니다.";
    byId("file-error").textContent = err.message;
  }
});
byId("apply").addEventListener("click", () => attempt(() => {
  if (!incoming) return;
  save(incoming, "목록을 교체했습니다.", { repair: true });
  files.close();
  showAll();
}, "file-error"));
byId("close").addEventListener("click", () => files.close());
files.addEventListener("close", () => {
  selection += 1;
  incoming = null;
});
restore();
