(() => {
  const marker = document.getElementById('pad-marker');
  if (!marker) return;
  const links = Array.from(document.querySelectorAll('.prose li a[href^="/use/"]'));
  function showProgress() {
    let last = null;
    let done = 0;
    try {
      const history = JSON.parse(localStorage.getItem('yd6:last-read') || 'null');
      for (const link of links) {
        const id = /^\/use\/([a-z-]+)\/$/.exec(link.pathname);
        if (!id) continue;
        const li = link.closest('li');
        const wasRead = localStorage.getItem('yd6:use-' + id[1]) === '1';
        if (history && history.path === link.pathname) last = link;
        let badge = li.querySelector('.pad-status');
        if (wasRead) {
          done += 1;
          if (!badge) {
            badge = document.createElement('span');
            badge.className = 'pad-status';
            badge.textContent = '✓';
            const sr = document.createElement('span');
            sr.className = 'sr-only';
            sr.textContent = '복습 완료';
            badge.append(sr);
            li.append(badge);
          }
        } else badge?.remove();
        li.classList.toggle('hereline', wasRead);
      }
    } catch { return; }
    marker.replaceChildren();
    marker.hidden = !last && !done;
    if (done) {
      const label = document.createElement('span');
      label.textContent = '복습한 글 ' + done + '편';
      marker.append(label);
    }
    if (last) {
      const back = document.createElement('a');
      back.href = last.pathname;
      back.textContent = last.textContent;
      marker.append('마지막으로 읽은 글 · ', back);
    }
  }
  showProgress();
  window.addEventListener('pageshow', showProgress);
  window.addEventListener('storage', showProgress);
})();
