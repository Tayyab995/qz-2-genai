// Quiz 2 PYQ practice: renders window.PAPERS (data.js) + window.NOTES (notes.js) by week.
{
const WEEKS = ['1','2','3','4','5','6','7','8'];
const TITLES = {1:'The neuron & backprop',2:'PyTorch',3:'CNN basics',4:'Deeper CNNs',5:'Optimisation',6:'GANs',7:'RNN, BPTT, LSTM',8:'GRU, Seq2Seq, BLEU'};
const KIND_ORDER = {Q2:0, ET:1, Q1:2};
const $ = s => document.querySelector(s);

// ---- state (per viewer, convenience only) ----
let state = {};
try { state = JSON.parse(localStorage.getItem('q2pyq') || '{}'); } catch (e) {}
const save = () => { try { localStorage.setItem('q2pyq', JSON.stringify(state)); } catch (e) {} };

// ---- flatten questions ----
const ALL = [];
for (const p of window.PAPERS || []) {
  const kind = /_Q2_/.test(p.paper) ? 'Q2' : /_Q1_/.test(p.paper) ? 'Q1' : 'ET';
  const term = (p.paper.match(/(\d{4}T\d)/) || [])[1] || '';
  const short = kind + '-' + term.replace('20', '').replace('T', 't') + (kind === 'ET' ? (/_AN/.test(p.paper) ? 'an' : 'fn') : '');
  for (const q of p.questions) {
    if (!WEEKS.includes(String(q.week))) continue;
    ALL.push({ ...q, week: String(q.week), kind, term, exam: p.exam, id: short + '·Q' + q.n });
  }
}
ALL.sort((a, b) => KIND_ORDER[a.kind] - KIND_ORDER[b.kind] || b.term.localeCompare(a.term) || a.n - b.n);

// ---- tiny markdown: escape first, then ``` blocks, `code`, **bold**, $math$, paragraphs ----
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function md(src) {
  const blocks = [];
  let s = esc(src).replace(/```[a-z]*\n?([\s\S]*?)```/g, (_, code) => { blocks.push('<pre><code>' + code.replace(/\n$/, '') + '</code></pre>'); return '\u0000' + (blocks.length - 1) + '\u0000'; });
  s = s.replace(/`([^`\n]+)`/g, '<code>$1</code>')
       .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
       .replace(/\$\$([^$]+)\$\$/g, '<div class="m">$1</div>')
       .replace(/\$([^$\n]+)\$/g, '<span class="m">$1</span>');
  s = s.split(/\n{2,}/).map(par => /^\u0000\d+\u0000$/.test(par.trim()) ? par : '<p>' + par.replace(/\n/g, '<br>') + '</p>').join('');
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => blocks[i]);
}

// ---- checking ----
function isCorrect(q, given) {
  if (Array.isArray(q.answer)) {
    const a = [...q.answer].sort().join(','), g = [...(given || [])].sort().join(',');
    return a === g;
  }
  const x = parseFloat(given);
  if (!isFinite(x)) return false;
  const lo = Math.min(q.answer.min, q.answer.max), hi = Math.max(q.answer.min, q.answer.max);
  const tol = lo === hi ? Math.max(Math.abs(lo) * 0.01, 1e-9) : 1e-9;   // exact keys get ±1% for rounding
  return x >= lo - tol && x <= hi + tol;
}
const keyText = q => Array.isArray(q.answer) ? q.answer.join(', ').toUpperCase()
  : (q.answer.min === q.answer.max ? String(q.answer.min) : q.answer.min + ' to ' + q.answer.max);

// ---- rendering ----
const kindPill = k => k === 'Q2' ? '<span class="pill q2">Quiz 2</span>' : k === 'ET' ? '<span class="pill et">End-term</span>' : '<span class="pill q1">Quiz 1</span>';

function card(q) {
  const st = state[q.id] || {};
  const multi = q.type === 'MSQ';
  let input;
  if (Array.isArray(q.answer)) {
    input = '<div class="opts">' + (q.options || []).map(o => {
      const on = (st.given || []).includes(o.k);
      let cls = '';
      if (st.revealed || st.ok) cls = q.answer.includes(o.k) ? ' right' : on ? ' wrong' : '';
      else if (st.checked && on) cls = st.ok ? ' right' : ' wrong';
      return `<label class="opt${cls}"><input type="${multi ? 'checkbox' : 'radio'}" name="${esc(q.id)}" value="${esc(o.k)}"${on ? ' checked' : ''}><span class="k">${esc(o.k)}.</span><div>${md(o.t)}</div></label>`;
    }).join('') + '</div>';
  } else {
    input = `<div class="nat"><input type="text" inputmode="decimal" id="in-${esc(q.id)}" placeholder="Type your number" value="${esc(st.given ?? '')}" autocomplete="off"></div>`;
  }
  const verdict = st.checked ? (st.ok ? '<span class="verdict ok">✓ Correct</span>' : '<span class="verdict bad">✗ Not quite. Try again, or ask Claude about ' + esc(q.id) + '</span>') : '';
  const showSol = st.ok || st.revealed;
  const sol = showSol ? `<div class="sol"><div class="box analogy"><span class="h">Answer: ${esc(keyText(q))}</span>${md(q.explain)}</div>${q.flag ? `<div class="box fix"><span class="h">Heads-up</span>${md(q.flag)}</div>` : ''}</div>` : '';
  return `<div class="q${st.checked ? (st.ok ? ' ok' : ' bad') : ''}" id="${esc(q.id)}" data-id="${esc(q.id)}">
    <div class="qhead"><span class="id">${esc(q.id)}</span>${kindPill(q.kind)}<span class="pill">${esc(q.exam)}</span><span class="pill">${esc(q.type)}${q.type === 'MSQ' ? ' · tick all correct' : ''}</span><span class="pill">${esc(q.marks)} marks</span><span class="pill">${esc(q.topic)}</span></div>
    <div class="stem">${md(q.stem)}</div>${input}
    <div class="act"><button class="primary" data-do="check">Check the answer</button>${st.checked && !st.ok && !st.revealed ? '<button data-do="reveal">Show answer & why</button>' : ''}${st.checked ? '<button data-do="reset">Reset</button>' : ''}${verdict}</div>${sol}</div>`;
}

function weekStats(w) {
  const qs = ALL.filter(q => q.week === w);
  return { n: qs.length, q2: qs.filter(q => q.kind === 'Q2').length, done: qs.filter(q => state[q.id]?.ok).length, qs };
}

function navHtml(cur) {
  let h = `<a href="#overview" class="${cur === 'overview' ? 'cur' : ''}"><b>Overview & pattern</b></a><h2>Weeks</h2>`;
  for (const w of WEEKS) {
    const s = weekStats(w);
    h += `<a href="#w${w}" class="wk${cur === 'w' + w ? ' cur' : ''}${+w >= 5 ? ' hot' : ''}"><b>W${w} · ${TITLES[w]}</b><small>${s.done}/${s.n}</small></a><div class="meter"><i style="width:${s.n ? 100 * s.done / s.n : 0}%"></i></div>`;
  }
  return h + `<p class="hint" style="padding:0 8px">★ = Weeks 5–8, most of Quiz 2. Progress is saved in this browser.</p>`;
}

let filter = 'all';
function weekView(w) {
  const s = weekStats(w), note = (window.NOTES || {})['w' + w] || '';
  const list = s.qs.filter(q => filter === 'all' || (filter === 'todo' ? !state[q.id]?.ok : q.kind === filter));
  const i = WEEKS.indexOf(w);
  const prev = i > 0 ? `<a href="#w${WEEKS[i - 1]}">← W${WEEKS[i - 1]}</a>` : '<a href="#overview">← Overview</a>';
  const next = i < WEEKS.length - 1 ? `<a href="#w${WEEKS[i + 1]}">W${WEEKS[i + 1]} →</a>` : '<span></span>';
  return `<span class="tag">WEEK ${w}${+w >= 5 ? ' · CORE QUIZ 2' : ''}</span><h1>W${w} · ${TITLES[w]}</h1>
    <p class="lead">${s.n} questions (${s.q2} from past Quiz 2 papers). Solved ${s.done}. Pick an answer, press <b>Check the answer</b>. Stuck? Tell Claude the question ID, e.g. <code>${esc(s.qs[0]?.id || 'Q2-26t2·Q5')}</code>.</p>
    ${note}
    <div class="filters">${[['all', 'All'], ['Q2', 'Quiz 2 only'], ['ET', 'End-term'], ['Q1', 'Quiz 1'], ['todo', 'Not solved yet']].map(([k, l]) => `<button data-filter="${k}" class="${filter === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    ${list.map(card).join('') || '<p class="hint">Nothing here for this filter.</p>'}
    <div class="pager">${prev}${next}</div>`;
}

function overview() {
  const total = ALL.length, done = ALL.filter(q => state[q.id]?.ok).length;
  const q2 = ALL.filter(q => q.kind === 'Q2');
  const marks = w => q2.filter(q => q.week === w).reduce((a, q) => a + (+q.marks || 0), 0);
  const allMarks = q2.reduce((a, q) => a + (+q.marks || 0), 0) || 1;
  const bars = WEEKS.map(w => { const m = marks(w); return `<div><span>W${w} ${TITLES[w].split(/[,&]/)[0]}</span><i class="${+w < 5 ? 'lo' : ''}" style="width:${100 * m / Math.max(...WEEKS.map(marks), 1)}%"></i><em>${Math.round(100 * m / allMarks)}%</em></div>`; }).join('');
  return `<span class="tag">QUIZ 2 · SAT 5 DEC</span><h1>Quiz 2 PYQs, sorted by week</h1>
    <p class="lead">Every question from the 3 past Quiz 2 papers, plus the Week 1–8 questions from 3 Quiz 1 and 4 end-term papers. Solve week by week; ask Claude whenever you're stuck.</p>
    <div class="stats"><div><b>${total}</b><span>questions</span></div><div><b>${q2.length}</b><span>from past Quiz 2</span></div><div><b>${done}</b><span>solved correctly</span></div><div><b>${total ? Math.round(100 * done / total) : 0}%</b><span>progress</span></div></div>
    <h3>Where past Quiz 2 marks came from</h3><div class="bars">${bars}</div>
    ${(window.NOTES || {}).overview || ''}
    <div class="pager"><span></span><a href="#w1">Start with W1 →</a></div>`;
}

function render() {
  const h = location.hash.slice(1) || 'overview';
  const view = /^w[1-8]$/.test(h) ? h : /^(Q|ET)/.test(decodeURIComponent(h)) ? 'w' + (ALL.find(q => q.id === decodeURIComponent(h))?.week || '1') : 'overview';
  $('nav').innerHTML = navHtml(view);
  $('main').innerHTML = view === 'overview' ? overview() : weekView(view.slice(1));
  if (view !== h) document.getElementById(decodeURIComponent(h))?.scrollIntoView();
  else scrollTo(0, 0);
}

// ---- events ----
document.addEventListener('click', e => {
  const f = e.target.closest('[data-filter]');
  if (f) { filter = f.dataset.filter; const y = scrollY; render(); scrollTo(0, y); return; }
  const b = e.target.closest('[data-do]'); if (!b) return;
  const el = b.closest('.q'), q = ALL.find(x => x.id === el.dataset.id);
  const st = state[q.id] = state[q.id] || {};
  if (b.dataset.do === 'check') {
    const given = Array.isArray(q.answer) ? [...el.querySelectorAll('input:checked')].map(i => i.value) : el.querySelector('.nat input').value.trim();
    if (!given.length) { b.textContent = Array.isArray(q.answer) ? 'Pick an option first' : 'Type a number first'; return; }
    Object.assign(st, { given, checked: true, ok: isCorrect(q, given), tries: (st.tries || 0) + 1 });
  } else if (b.dataset.do === 'reveal') st.revealed = true;
  else if (b.dataset.do === 'reset') delete state[q.id];
  save();
  el.outerHTML = card(q);
  $('nav').innerHTML = navHtml(location.hash.slice(1) || 'overview');
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('.nat input')) e.target.closest('.q').querySelector('[data-do=check]').click(); });
addEventListener('hashchange', render);
window.toggleTheme = () => {
  const r = document.documentElement;
  const dark = r.dataset.theme ? r.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  r.dataset.theme = dark ? 'light' : 'dark';
  try { localStorage.setItem('theme', r.dataset.theme); } catch (e) {}
};
try { const t = localStorage.getItem('theme'); if (t) document.documentElement.dataset.theme = t; } catch (e) {}
render();
}
