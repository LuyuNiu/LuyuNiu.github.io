// "Ask about Luyu" chat window. The HTML is written by build.py (agent_widget), this file only makes it work.
// It sends the question to the chat worker and shows the answer with its sources.
(function () {
  var box = document.getElementById('agent');
  if (!box) return;
  var api = (box.dataset.api || '').replace(/\/$/, ''), email = box.dataset.email;
  var panel = box.querySelector('.ag-panel'), fab = box.querySelector('.ag-fab'), log = box.querySelector('.ag-log'), view = box.querySelector('.ag-body');
  var form = box.querySelector('form'), input = form.querySelector('input'), send = form.querySelector('button');
  var lastOpener = fab, history = [], busy = false;
  var lang = function () { return document.documentElement.getAttribute('data-lang') === 'zh' ? 'zh' : 'en'; };

  // small helpers: every text goes in as plain text, never as HTML
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function both(e, en, zh) { e.append(el('span', 'en', en), el('span', 'zh', zh)); return e; }   // follows the EN/中文 button
  function add(cls, node) { var m = el('div', 'ag-msg ' + cls); m.append(node); log.append(m); return m; }

  function toTop(m) { view.scrollTop += m.getBoundingClientRect().top - view.getBoundingClientRect().top - 10; }   // the new question at the top, its answer below

  function toggle(open) {
    panel.hidden = !open;
    fab.setAttribute('aria-expanded', open);
    if (open) input.focus(); else lastOpener.focus();
  }
  document.querySelectorAll('.ag-open').forEach(function (b) {
    b.addEventListener('click', function () { lastOpener = b; toggle(b === fab ? panel.hidden : true); });
  });
  box.querySelector('.ag-close').addEventListener('click', function () { toggle(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) toggle(false); });

  function placeholder() { input.placeholder = lang() === 'zh' ? '问一个关于鲁豫的问题…' : 'Ask a question about Luyu…'; }
  placeholder();
  new MutationObserver(placeholder).observe(document.documentElement, { attributes: true, attributeFilter: ['data-lang'] });

  function offline() {
    var p = both(el('p'), 'The assistant could not be reached from your network (this can happen in mainland China). Everything it knows is on this page and in the résumé above, or write to Luyu at ', '你的网络连不上助手（中国大陆有时会这样）。它知道的内容都在这个页面和上面的简历里，也可以直接发邮件给鲁豫：');
    var a = el('a', '', email); a.href = 'mailto:' + email; p.append(a);
    add('bot err', p);
  }

  function showSources(m, sources) {
    if (!sources || !sources.length) return;
    var d = el('details', 'ag-src'), n = sources.length;
    d.append(both(el('summary'), 'Sources the assistant read (' + n + ')', '助手读到的原文（' + n + '）'));
    sources.forEach(function (x) { var i = el('div'); i.append(el('b', '', x.title), el('p', '', x.snippet)); d.append(i); });
    m.append(d);
  }

  async function ask(q) {
    q = q.trim();
    if (!q || busy) return;
    busy = send.disabled = true;
    input.value = '';
    var mine = add('me', el('p', '', q));
    var wait = add('bot wait', both(el('p'), 'Searching her documents…', '正在查她的资料…'));
    toTop(mine);
    var stop = new AbortController(), timer = setTimeout(function () { stop.abort(); }, 15000), r = null;
    try {
      if (api) {
        var res = await fetch(api + '/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: stop.signal,
          body: JSON.stringify({ question: q, lang: lang(), history: history }) });
        r = await res.json();
      }
    } catch (e) { r = null; }   // no network, wrong address, or longer than 15 seconds
    clearTimeout(timer);
    wait.remove();
    if (r && r.answer) {
      showSources(add('bot', el('p', '', r.answer)), r.sources);
      if (!r.refused) history = history.concat({ role: 'user', content: q }, { role: 'assistant', content: r.answer }).slice(-4);
    } else if (r && r.message) add('bot err', el('p', '', r.message));
    else offline();
    toTop(mine);
    busy = send.disabled = false;
    if (!panel.hidden) input.focus();
  }
  form.addEventListener('submit', function (e) { e.preventDefault(); ask(input.value); });
  box.querySelectorAll('.ag-ideas button').forEach(function (b) {
    b.addEventListener('click', function () { ask(b.querySelector('.' + lang()).textContent); });
  });
})();
