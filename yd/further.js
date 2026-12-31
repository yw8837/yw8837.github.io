(() => {
  function showQuestion() {
    const id = location.hash.slice(1);
    if (!/^try-\d+-\d+-\d+$/.test(id)) return;
    const question = document.getElementById(id);
    const parent = question?.closest("details.rehearse");
    if (!parent) return;
    parent.open = true;
    question.focus({preventScroll:true});
    question.scrollIntoView({block:"start",behavior:"instant"});
  }
  window.addEventListener("hashchange", showQuestion);
  if (document.readyState === "complete") showQuestion();
  else window.addEventListener("load", showQuestion, {once:true});
})();
