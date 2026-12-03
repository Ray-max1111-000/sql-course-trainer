// The page: navigation, exercises, exam, playground, flashcards and saved progress.
{
  const $ = (s, r = document) => r.querySelector(s);
  const make = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const day = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  const until = s => Math.round((day(s) - today()) / 864e5);
  const short = s => day(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const main = $('#main');

  // ---------- Saved progress: this browser always, and the claude.ai account when the page runs there ----------
  const KEY = 'sql-course';
  const blank = era => ({ era, done: {}, code: {}, ticks: {}, words: {}, exams: [] });
  let S = blank(0), cloud = null, timer = 0, writing = Promise.resolve(), typed = false, tutor = null;
  try { S = Object.assign(blank(0), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* storage is off: progress lasts until the page closes */ }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* same */ }
    if (!cloud) return;
    clearTimeout(timer);
    timer = setTimeout(() => { writing = writing.then(() => cloud.set(JSON.parse(JSON.stringify(S)))).catch(() => {}); }, 1200);
  }
  function merge(r) {
    if (!r || (r.era || 0) < S.era) return;
    if (r.era > S.era) { S = Object.assign(blank(r.era), r); return; }
    for (const k of ['done', 'code', 'ticks', 'words']) S[k] = Object.assign({}, r[k], S[k]);
    const seen = new Set(S.exams.map(e => e.at));
    S.exams = S.exams.concat((r.exams || []).filter(e => !seen.has(e.at))).sort((a, b) => a.at - b.at);
  }
  async function connect() {
    if (!window.claude || !window.claude.use) return;
    window.claude.use('sample').then(s => { tutor = s; document.querySelectorAll('.ask').forEach(b => { b.hidden = !s; }); }).catch(() => {});
    try {
      const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
      const id = db && user && await user.id();
      if (!id) return;
      const ref = db.collection('data/users/' + id).doc('progress');
      const snap = await ref.get();
      if (snap.exists) merge(snap.data());
      cloud = ref;
      save();
      if (!typed) route();
    } catch (e) { /* keep using this browser's copy */ }
  }

  // ---------- Building blocks ----------
  function table(r) {
    const box = make('div', 'scroll'), t = make('table'), head = make('tr');
    r.cols.forEach(c => { const th = make('th'); th.textContent = c; head.append(th); });
    t.append(head);
    r.rows.slice(0, 100).forEach(row => {
      const tr = make('tr');
      row.forEach(v => { const td = make('td', v == null ? 'null' : ''); td.textContent = v == null ? 'NULL' : v; tr.append(td); });
      t.append(tr);
    });
    box.append(t);
    if (!r.rows.length) { const p = make('p', 'mute'); p.textContent = 'No rows.'; box.append(p); }
    return box;
  }
  function show(out, box) {
    box.replaceChildren();
    out.forEach(r => {
      if (r.cols) return box.append(table(r));
      const p = make('p', r.error ? 'say no' : 'mute');
      p.textContent = r.error || r.msg;
      box.append(p);
    });
  }
  function editor(id, text, label) {
    const t = make('textarea');
    t.id = id; t.value = text; t.spellcheck = false; t.autocapitalize = 'off';
    t.setAttribute('aria-label', label);
    t.rows = Math.max(3, text.split('\n').length + 1);
    t.addEventListener('input', () => { typed = true; });
    return t;
  }
  const onRun = (t, run) => t.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); run(); } });

  // Runnable example inside a lesson.
  function demo(code, db, id) {
    const box = make('div', 'lab'), t = editor('demo-' + id, code, 'Example SQL'), out = make('div'), b = make('button', '', 'Run');
    const run = () => { const l = new SQLLab.Lab(SEEDS[db]); show(l.run(t.value), out); l.close(); };
    b.onclick = run; onRun(t, run);
    const row = make('div', 'row'); row.append(b);
    box.append(t, row, out);
    return box;
  }

  // Exercise with automatic marking. In an exam the feedback is held back.
  function exercise(ex, id, exam) {
    const box = make('div', 'lab' + (!exam && S.done[id] ? ' ok' : '')), q = make('p', '', ex.q);
    const t = editor('ex-' + id, (!exam && S.code[id]) || ex.pre || '', 'Your answer');
    const row = make('div', 'row'), say = make('p', 'say'), out = make('div'), extra = make('div');
    const btn = (label, f, cls) => { const b = make('button', cls || '', label); b.onclick = f; row.append(b); return b; };
    say.setAttribute('role', 'status');
    const run = () => {
      if (exam) { const l = new SQLLab.Lab(SEEDS[ex.db] + '\n' + (ex.setup || '')); show(l.run(t.value), out); l.close(); return; }
      const g = SQLLab.grade(ex, t.value, SEEDS);
      show(g.error ? g.out.filter(r => !r.error) : g.out, out);
      say.className = 'say ' + (g.ok ? 'good' : 'no');
      say.textContent = g.ok ? 'Correct.' : g.error ? g.why : 'Not yet. ' + g.why;
      S.code[id] = t.value;
      if (g.ok) { S.done[id] = 1; box.classList.add('ok'); }
      save();
      ask.hidden = g.ok || !tutor;
    };
    btn(ex.py ? 'Check' : 'Run', run, 'main');
    const note = text => { const d = make('div', 'hint'); d.textContent = text; extra.replaceChildren(d); return d; };
    let ask = { hidden: true };
    if (!exam) {
      btn('Hint', () => note(ex.h));
      btn('Show answer', () => note(ex.s.replace(/;\s+(?=[A-Z])/g, ';\n')));
      ask = btn('Explain my mistake', async () => {
        const d = note('Thinking…');
        ask.disabled = true;
        try {
          await tutor('You help a beginner in a Swedish database course (MySQL 8.4). Explain in simple English, at most 90 words, what is wrong in their answer and what to think about next. Do not write the full solution. Plain text only.\n\nTask: ' + ex.q.replace(/<[^>]+>/g, '') + '\n\nTheir answer:\n' + t.value + '\n\nResult: ' + say.textContent, { onText: u => { d.textContent = u.text; } });
        } catch (e) { d.textContent = 'Claude could not answer right now. Try the hint instead.'; }
        ask.disabled = false;
      }, 'ask');
      ask.hidden = true;
    }
    onRun(t, run);
    box.append(q, t, row, say, out, extra);
    box.answer = () => t.value;
    return box;
  }

  // Multiple choice. The first option in the data is the right one, so the order is mixed here.
  function question(q, id, exam) {
    const f = make('fieldset'), l = make('legend'), why = make('p', 'say');
    l.textContent = q[0]; f.append(l);
    let picked = null;
    const opts = shuffle([1, 2, 3]).map(i => {
      const o = make('label', 'opt'), r = make('input'), s = make('span');
      r.type = 'radio'; r.name = 'q-' + id; r.id = 'q-' + id + '-' + i; s.textContent = q[i];
      r.onchange = () => { picked = i; typed = true; if (!exam) { mark(); if (i === 1) { S.done[id] = 1; save(); } } };
      o.append(r, s); f.append(o); o.n = i;
      return o;
    });
    function mark() {
      opts.forEach(o => { o.classList.toggle('right', o.n === 1 && (exam || picked === 1)); o.classList.toggle('wrong', o.n === picked && picked !== 1); });
      why.className = 'say ' + (picked === 1 ? 'good' : 'no');
      why.textContent = picked === 1 || exam ? q[4] : 'Not that one. Try again.';
    }
    f.append(why);
    f.mark = () => { mark(); return picked === 1; };
    return f;
  }

  // ---------- Drawings inside lessons ----------
  const mini = (cols, rows) => '<div class="scroll"><table><tr>' + cols.map(c => '<th>' + c + '</th>').join('') + '</tr>' + rows.map(r => '<tr>' + r.map(c => '<td>' + c + '</td>').join('') + '</tr>').join('') + '</table></div>';
  const FIGS = {
    relations: () => make('div', 'rel', '<div><b>One-to-one</b><span>Students<br>student_id PK</span><span>StudentProfiles<br>student_id PK + FK</span></div><div><b>One-to-many</b><span>Departments<br>department_id PK</span><span>Courses<br>course_id PK<br>department_id FK</span></div><div><b>Many-to-many</b><span>Students, Courses</span><span>Enrollments<br>student_id PK + FK<br>course_id PK + FK</span></div>'),
    star: () => make('div', 'rel', '<div><b>When and where</b><span>DimDate<br>date_id PK</span><span>DimStore<br>store_id PK</span></div><div style="background:var(--green);color:#04140d"><b>FactSales</b><span style="color:var(--ink)">date_id FK<br>store_id FK<br>product_id FK</span><span style="color:var(--ink)">quantity, amount</span></div><div><b>What</b><span>DimProduct<br>product_id PK<br>category</span></div>'),
    normal: () => make('div', '', '<h3>Start: a list in one cell</h3>' + mini(['student', 'courses'], [['1 Nadia', 'SQL (IT), Linux (IT)']]) +
      '<p><b>1NF:</b> one value per cell, one row per enrolment. The key is (student_id, course_id).</p>' + mini(['student_id', 'name', 'course_id', 'title', 'dept_id', 'dept_name'], [[1, 'Nadia', 2, 'SQL', 1, 'IT'], [1, 'Nadia', 3, 'Linux', 1, 'IT']]) +
      '<p><b>2NF:</b> name depends only on student_id, and title only on course_id. Move them out.</p>' + mini(['Students', 'Courses', 'Enrollments'], [['student_id, name', 'course_id, title, dept_id, dept_name', 'student_id, course_id']]) +
      '<p><b>3NF:</b> dept_name depends on dept_id, not on the course. Move it out.</p>' + mini(['Students', 'Courses', 'Departments', 'Enrollments'], [['student_id, name', 'course_id, title, dept_id', 'dept_id, dept_name', 'student_id, course_id']])),
    joins: () => {
      const box = make('div'), row = make('div', 'row'), list = make('div', 'join');
      const data = [['Leo', 'Norrstad', 'b'], ['Milo', 'Sundvik', 'b'], ['Elias', 'Ekdalen', 'b'], ['Sam', 'NULL', 'l'], ['NULL', 'Klippans', 'r']];
      const keep = { 'INNER JOIN': 'b', 'LEFT JOIN': 'bl', 'RIGHT JOIN': 'br' };
      const draw = k => {
        [...row.children].forEach(b => { b.classList.toggle('main', b.textContent === k); b.setAttribute('aria-pressed', b.textContent === k); });
        list.innerHTML = '<div class="off"><b>Players</b><b>Teams</b><span></span></div>' + data.map(d => { const on = keep[k].includes(d[2]); return '<div class="' + (on ? '' : 'off') + '"><span>' + d[0] + '</span><span>' + d[1] + '</span><span>' + (on ? 'kept' : 'left out') + '</span></div>'; }).join('');
      };
      Object.keys(keep).forEach(k => { const b = make('button', '', k); b.onclick = () => draw(k); row.append(b); });
      box.append(row, list); draw('LEFT JOIN');
      return box;
    }
  };

  // ---------- Views ----------
  const withDb = (ex, parent) => Object.assign({ db: parent.db }, ex);
  const ids = l => l.ex.map((_, i) => l.id + '-' + i).concat(l.quiz.map((_, i) => l.id + '-q' + i));
  const count = list => list.filter(i => S.done[i]).length;
  const page = (title, intro) => { const p = make('div', 'pad'), i = make('div', 'in'); i.append(make('h1', '', title)); if (intro) i.append(make('p', '', intro)); p.append(i); main.replaceChildren(p); return i; };
  const NAMES = { projects: 'Projects', exam: 'Practice exam', words: 'Words' };
  const nameOf = id => NAMES[id] || (LESSONS.find(l => l.id === id) || {}).sv || WORKSHOPS.find(w => w.id === id).title;

  function home() {
    const plan = PLAN.find(p => until(p[0]) >= 0);
    const open = id => { const l = LESSONS.find(x => x.id === id); return l && count(ids(l)) < ids(l).length; };
    const next = (plan && plan[2].find(open)) || (LESSONS.find(l => open(l.id)) || { id: 'exam' }).id;
    const left = until('2026-12-16'), hand = until('2026-12-13');
    const when = n => (n === 0 ? 'today' : n === 1 ? 'tomorrow' : 'in ' + n + ' days');
    main.innerHTML = '<div class="top"><section class="hero pad"><h1>Databasteknik</h1>' +
      (left >= 0 ? '<div class="big">' + left + '</div><b>' + (left === 1 ? 'day' : 'days') + ' to the exam</b>' : '<p>The exam is over. The projects are still here.</p>') +
      (hand >= 0 ? '<p>Hand in your project ' + when(hand) + '.</p>' : '') +
      '<a class="btn" href="#' + next + '">' + (Object.keys(S.done).length ? 'Continue' : 'Start') + ': ' + nameOf(next) + '</a></section><section class="grid pad">' +
      LESSONS.map(l => { const all = ids(l), n = count(all); return '<a href="#' + l.id + '"><small>' + short(l.date) + '</small><span><b>' + l.sv + '</b><small>' + l.en + '</small></span><span class="cells" role="img" aria-label="' + n + ' of ' + all.length + ' done">' + all.map(i => '<i class="' + (S.done[i] ? 'on' : '') + '"></i>').join('') + '</span></a>'; }).join('') +
      '</section></div><section class="pink pad"><div class="in"><h2>Your plan until the exam</h2><ul class="plan">' +
      PLAN.map(p => { const n = until(p[0]); return '<li class="' + (n < 0 ? 'past' : n === 0 ? 'now' : '') + '"><span>' + (n === 0 ? 'Today' : short(p[0])) + '</span><span>' + p[1] + '<br>' + p[2].map(i => '<a href="#' + i + '">' + nameOf(i) + '</a>').join(', ') + '</span></li>'; }).join('') +
      '</ul></div></section><section class="pad"><div class="in"><h2>Start over</h2><p>This clears your answers, ticks and exam results.</p><div class="row" id="reset"></div></div></section>';
    const row = $('#reset'), a = make('button', '', 'Clear my progress');
    a.onclick = () => {
      const yes = make('button', '', 'Yes, clear everything'), no = make('button', '', 'Keep it');
      yes.onclick = () => { S = blank(S.era + 1); save(); home(); scrollTo(0, 0); };
      no.onclick = () => row.replaceChildren(a);
      row.replaceChildren(yes, no);
    };
    row.append(a);
  }

  function lesson(l) {
    const p = page(l.sv, l.en + '. ' + l.book + '. Class on ' + short(l.date) + '.');
    l.learn.forEach((s, i) => {
      const c = make('section', 'card');
      c.append(make('h2', '', s.h), make('p', '', s.p));
      if (s.fig) c.append(FIGS[s.fig]());
      if (s.text) { const pre = make('pre'); pre.textContent = s.text; c.append(pre); }
      if (s.code) c.append(demo(s.code, l.db, l.id + '-' + i));
      p.append(c);
    });
    const e = make('section', 'card');
    e.append(make('h2', '', 'Practise'), make('p', 'mute', 'Every run starts with fresh tables, so you cannot break anything. Ctrl or Cmd + Enter also runs.'), schema(l.db));
    l.ex.forEach((x, i) => e.append(exercise(withDb(x, l), l.id + '-' + i)));
    const k = make('section', 'card');
    k.append(make('h2', '', 'Check that you understood'), make('p'));
    l.quiz.forEach((x, i) => k.append(question(x, l.id + '-q' + i)));
    const n = LESSONS[LESSONS.indexOf(l) + 1];
    if (n) k.append(make('a', 'btn', 'Next: ' + n.sv)), k.lastChild.href = '#' + n.id;
    p.append(e, k);
  }

  function schema(db) {
    const d = make('details'), l = new SQLLab.Lab(SEEDS[db]);
    d.append(make('summary', '', 'Tables in this database'));
    l.run('SHOW TABLES;')[0].rows.forEach(([t]) => {
      const c = make('p');
      c.innerHTML = '<b>' + t + '</b>: ' + l.run('DESCRIBE ' + t)[0].rows.map(r => r[0]).join(', ');
      d.append(c);
    });
    l.close();
    const s = make('div'); s.style.marginBottom = '22px'; s.append(d);
    return s;
  }

  function workshops() {
    const p = page('Workshops', 'Build something real, one step at a time. They get harder as you go down.');
    WORKSHOPS.forEach(w => {
      const c = make('section', 'card'), n = count(w.steps.map((_, i) => w.id + '-' + i));
      c.innerHTML = '<h2>' + w.title + '</h2><p>' + w.about + '</p><p class="mute">' + w.level + ', about ' + w.time + '. Best after: ' + w.after.toLowerCase() + '. ' + n + ' of ' + w.steps.length + ' steps done.</p><a class="btn" href="#' + w.id + '">' + (n ? 'Continue' : 'Start') + '</a>';
      p.append(c);
    });
  }
  function workshop(w) {
    const p = page(w.title, w.about);
    if (w.db !== 'empty') p.append(schema(w.db));
    let setup = '';
    w.steps.forEach((s, i) => {
      const c = make('section', 'card');
      c.append(make('h2', '', 'Step ' + (i + 1)), exercise(Object.assign({ db: w.db, setup }, s), w.id + '-' + i));
      p.append(c);
      setup += 'DELIMITER ;\n' + s.s.replace(/;?\s*$/, ';') + '\n';
    });
  }

  function projects() {
    const p = page('Projects', 'Build these in DBeaver and Python on your own computer. Tick off as you go.');
    PROJECTS.forEach(x => {
      const c = make('section', 'card');
      c.append(make('h2', '', x.title), make('p', '', '<b>' + x.level + '.</b> ' + x.about));
      x.steps.forEach((s, i) => {
        const l = make('label', 'tick'), b = make('input'), t = make('span');
        b.type = 'checkbox'; b.id = x.id + '-' + i; b.checked = !!S.ticks[b.id]; t.textContent = s;
        b.onchange = () => { S.ticks[b.id] = b.checked ? 1 : 0; save(); };
        l.append(b, t); c.append(l);
      });
      p.append(c);
    });
  }

  let examView = null, examClock = 0;
  function exam() {
    if (examView) { main.replaceChildren(examView); return; }
    const p = page('Practice exam', '12 questions and 5 SQL tasks from the whole course, in 60 minutes. No hints. You see the answers when you hand in.');
    const best = S.exams.length ? Math.max(...S.exams.map(e => e.score)) : null;
    if (best != null) p.append(make('p', '', 'Best so far: <b>' + best + ' %</b>. Last: ' + S.exams[S.exams.length - 1].score + ' %.'));
    const b = make('button', 'main', 'Start the exam');
    b.onclick = () => {
      const qs = shuffle(LESSONS.flatMap(l => l.quiz.map(q => [q, l]))).slice(0, 12);
      const xs = shuffle(LESSONS.flatMap(l => l.ex.filter(x => !x.py).map(x => [withDb(x, l), l]))).slice(0, 5);
      const e = page('Practice exam'), left = make('p', 'say'), end = Date.now() + 36e5;
      examView = main.firstChild;
      e.append(left);
      const parts = qs.map(([q, l], i) => { const f = question(q, 'x' + i, true); e.append(f); return { l, test: f.mark }; });
      xs.forEach(([x, l], i) => {
        const n = exercise(x, 'x' + i, true);
        e.append(make('h3', '', 'SQL task ' + (i + 1)), schema(x.db), n);
        parts.push({ l, test: () => {
          const g = SQLLab.grade(x, n.answer(), SEEDS), s = make('p', 'say ' + (g.ok ? 'good' : 'no')), a = make('pre');
          s.textContent = g.ok ? 'Correct.' : g.why; a.textContent = x.s; n.append(s, a);
          return g.ok;
        } });
      });
      const hand = make('button', 'main', 'Hand in');
      const finish = () => {
        clearInterval(examClock);
        const res = parts.map(x => [x.l, x.test()]), right = res.filter(r => r[1]).length, score = Math.round(100 * right / res.length);
        S.exams.push({ at: Date.now(), score }); save();
        const weak = [...new Set(res.filter(r => !r[1]).map(r => r[0]))];
        left.textContent = score + ' %. ' + right + ' of ' + res.length + ' right.';
        const w = make('p', '', weak.length ? 'Read again: ' + weak.map(l => '<a href="#' + l.id + '">' + l.sv + '</a>').join(', ') : 'Everything right.');
        const again = make('button', '', 'New exam'); again.onclick = () => { examView = null; exam(); scrollTo(0, 0); };
        left.after(w, again); hand.remove(); scrollTo(0, 0);
      };
      hand.onclick = finish; e.append(hand);
      const tick = () => { const s = Math.round((end - Date.now()) / 1000); if (s <= 0) return finish(); left.textContent = Math.ceil(s / 60) + ' minutes left'; };
      clearInterval(examClock); examClock = setInterval(tick, 1000); tick(); scrollTo(0, 0);
    };
    p.append(b);
  }

  let sandbox = null;
  function play() {
    const p = page('Playground', 'Try anything. Your changes stay until you load the database again.');
    const row = make('div', 'row'), pick = make('select'), out = make('div'), tabs = make('div');
    pick.id = 'db'; pick.setAttribute('aria-label', 'Database');
    [['school', 'SchoolDB'], ['football', 'FootballDB'], ['gym', 'GymDB'], ['bank', 'BankDB'], ['warehouse', 'Data warehouse'], ['empty', 'Empty database']].forEach(([v, n]) => pick.append(new Option(n, v)));
    const t = editor('play', 'SHOW TABLES;\nSELECT * FROM Students;', 'SQL');
    const load = () => { if (sandbox) sandbox.lab.close(); sandbox = { lab: new SQLLab.Lab(SEEDS[pick.value]), db: pick.value }; out.replaceChildren(); tabs.replaceChildren(schema(pick.value)); };
    if (sandbox) { pick.value = sandbox.db; tabs.append(schema(sandbox.db)); } else load();
    pick.onchange = () => { load(); t.value = 'SHOW TABLES;'; };
    const run = () => show(sandbox.lab.run(t.value), out);
    const b = make('button', 'main', 'Run'), r = make('button', '', 'Load again');
    b.onclick = run; r.onclick = load; onRun(t, run);
    row.append(b, pick, r); row.style.marginBottom = '12px';
    p.append(tabs, t, row, out);
  }

  function words() {
    const p = page('Words', 'The exam is in Swedish. Say what the word means, then turn the card.');
    const card = make('div', 'word'), row = make('div', 'row'), info = make('p', 'mute');
    let pile = [];
    const step = () => {
      const left = WORDS.filter(w => !S.words[w[0]]);
      info.textContent = (WORDS.length - left.length) + ' of ' + WORDS.length + ' known';
      if (!left.length) {
        card.innerHTML = '<b>You know them all</b>';
        const a = make('button', '', 'Go again'); a.onclick = () => { WORDS.forEach(w => { S.words[w[0]] = 0; }); save(); step(); };
        row.replaceChildren(a); return;
      }
      if (!pile.length) pile = shuffle(left);
      const w = pile.pop();
      card.innerHTML = '<b>' + w[0] + '</b>';
      const turn = make('button', 'main', 'Turn the card');
      turn.onclick = () => {
        card.innerHTML = '<b>' + w[1] + '</b><p>' + w[2] + '</p>';
        const yes = make('button', 'main', 'I knew it'), no = make('button', '', 'Ask me again');
        yes.onclick = () => { S.words[w[0]] = 1; save(); step(); }; no.onclick = step;
        row.replaceChildren(yes, no);
      };
      row.replaceChildren(turn);
    };
    p.append(card, row, info);
    const d = make('details'); d.append(make('summary', '', 'All words'));
    d.append(table({ cols: ['Svenska', 'English', 'Meaning'], rows: WORDS }));
    p.append(d); step();
  }

  const TABS = [['home', 'Course', home], ['workshops', 'Workshops', workshops], ['projects', 'Projects', projects], ['exam', 'Exam', exam], ['play', 'Playground', play], ['words', 'Words', words]];
  function route() {
    const id = location.hash.slice(1) || 'home', l = LESSONS.find(x => x.id === id), w = WORKSHOPS.find(x => x.id === id);
    const tab = l ? 'home' : w ? 'workshops' : (TABS.find(t => t[0] === id) || TABS[0])[0];
    $('#nav').innerHTML = TABS.map(t => '<a href="#' + t[0] + '"' + (t[0] === tab ? ' aria-current="page"' : '') + '>' + t[1] + '</a>').join('');
    typed = false;
    if (l) lesson(l); else if (w) workshop(w); else TABS.find(t => t[0] === tab)[2]();
  }
  addEventListener('hashchange', () => { route(); scrollTo(0, 0); });
  (window.initSqlJs ? SQLLab.ready() : Promise.reject(new Error('missing'))).then(() => { route(); connect(); }).catch(() => {
    main.innerHTML = '<div class="pad"><h1>Databasteknik</h1><p>The practice database could not load. Check your internet connection and reload the page.</p></div>';
  });

  // Runs every model answer and example. Use it in the browser console after editing the lessons: selfTest()
  window.selfTest = () => {
    const bad = [];
    let n = 0;
    const test = (ex, id) => {
      n++;
      const g = SQLLab.grade(ex, ex.s, SEEDS);
      if (!g.ok) bad.push(id + ' model answer: ' + g.why);
      if (SQLLab.grade(ex, ex.pre || 'SELECT 12345;', SEEDS).ok) bad.push(id + ' accepts a wrong answer');
      if (!ex.py && !ex.v && !g.out.filter(r => r.cols).pop().rows.length) bad.push(id + ' has an empty result');
    };
    LESSONS.forEach(l => {
      l.ex.forEach((x, i) => test(withDb(x, l), l.id + '-' + i));
      l.learn.forEach((s, i) => { if (!s.code) return; n++; const b = new SQLLab.Lab(SEEDS[l.db]); const e = b.run(s.code).find(r => r.error); b.close(); if (!!e !== !!s.err) bad.push(l.id + ' example ' + i + ': ' + (e ? e.error : 'should fail')); });
    });
    WORKSHOPS.forEach(w => { let setup = ''; w.steps.forEach((s, i) => { test(Object.assign({ db: w.db, setup }, s), w.id + '-' + i); setup += 'DELIMITER ;\n' + s.s.replace(/;?\s*$/, ';') + '\n'; }); });
    return { checked: n, bad };
  };
}
