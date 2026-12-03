// Runs MySQL-style SQL in the browser on top of SQLite (sql.js).
// It translates the MySQL syntax used in the course, and reports errors with MySQL's error numbers.
(function (root) {
  let SQL = null;

  const QUOTED = /'(?:[^'\\]|\\[\s\S]|'')*'|"(?:[^"\\]|\\[\s\S]|"")*"|`[^`]*`/g;

  // Split a script into statements. Understands quotes, comments and DELIMITER.
  function split(src) {
    const out = [];
    const token = /('(?:[^'\\]|\\[\s\S]|'')*'|"(?:[^"\\]|\\[\s\S]|"")*"|`[^`]*`)|(--(?=\s|$)[^\n]*|#[^\n]*|\/\*[\s\S]*?\*\/)/y;
    const delimCmd = /DELIMITER[ \t]+(\S+)[^\n]*/iy;
    let cur = '', delim = ';', i = 0;
    const push = () => { if (cur.trim()) out.push(cur.trim()); cur = ''; };
    while (i < src.length) {
      token.lastIndex = i;
      const t = token.exec(src);
      if (t) { cur += t[1] || ' '; i = token.lastIndex; continue; }
      if (!cur.trim()) {
        delimCmd.lastIndex = i;
        const d = delimCmd.exec(src);
        if (d) { delim = d[1]; cur = ''; i = delimCmd.lastIndex; continue; }
      }
      if (src.startsWith(delim, i)) { push(); i += delim.length; continue; }
      cur += src[i++];
    }
    push();
    return out;
  }

  // Hide string literals so the rewrites below never touch text inside quotes.
  function mask(sql) {
    const strings = [];
    const text = sql.replace(QUOTED, q => {
      if (q[0] === '`') return q.slice(1, -1);
      const body = q[0] === '"' ? q.slice(1, -1).replace(/""/g, '"').replace(/'/g, "''") : q.slice(1, -1);
      strings.push("'" + body.replace(/\\'/g, "''") + "'");
      return '\x01' + (strings.length - 1) + '\x02';
    });
    return { text, restore: s => s.replace(/\x01(\d+)\x02/g, (_, n) => strings[n]) };
  }

  function translate(sql) {
    const m = mask(sql);
    let s = m.text;
    if (/^CREATE\s+TABLE|^ALTER\s+TABLE/i.test(s)) {
      s = s.replace(/\)\s*(ENGINE|DEFAULT\s+CHAR|CHARSET|CHARACTER|COLLATE)\b[^()]*$/i, ')');
      const auto = /(\w+)\s+(?:TINY|SMALL|MEDIUM|BIG)?INT(?:EGER)?\b([^,()]*?)\bAUTO_INCREMENT\b([^,()]*)/i.exec(s);
      if (auto) {
        const pk = new RegExp(',\\s*(?:CONSTRAINT\\s+\\w+\\s+)?PRIMARY\\s+KEY\\s*\\(\\s*' + auto[1] + '\\s*\\)', 'i');
        if (!pk.test(s) && !/PRIMARY\s+KEY/i.test(auto[2] + auto[3])) throw new Error('#1075 An AUTO_INCREMENT column must also be a key. Add PRIMARY KEY.');
        s = s.replace(auto[0], auto[1] + ' INTEGER PRIMARY KEY AUTOINCREMENT').replace(pk, '');
      }
      s = s.replace(/(\w+)\s+ENUM\s*\(([^)]*)\)/gi, '$1 TEXT COLLATE NOCASE CHECK ($1 IN ($2))')
        .replace(/\b((?:VAR)?CHAR\s*\(\s*\d+\s*\))/gi, '$1 COLLATE NOCASE')
        .replace(/\b(?:NOW|CURRENT_TIMESTAMP)\s*\(\s*\)/gi, 'CURRENT_TIMESTAMP')
        .replace(/\(\s*(?:CURDATE|CURRENT_DATE)\s*\(\s*\)\s*\)/gi, 'CURRENT_DATE')
        .replace(/\bUNSIGNED\b/gi, '');
    }
    s = s.replace(/^START\s+TRANSACTION/i, 'BEGIN')
      .replace(/^EXPLAIN\s+(?:ANALYZE\s+)?/i, 'EXPLAIN QUERY PLAN ')
      .replace(/^TRUNCATE\s+(?:TABLE\s+)?/i, 'DELETE FROM ')
      .replace(/^INSERT\s+IGNORE/i, 'INSERT OR IGNORE')
      .replace(/,\s*INTERVAL\s+(-?\w+)\s+(\w+)\s*\)/gi, ", $1, '$2')")
      .replace(/([\w.]+(?:\(\s*\))?|\x01\d+\x02)\s*([+-])\s*INTERVAL\s+(\d+)\s+(\w+)/gi, "DATE_ADD($1, $2$3, '$4')")
      .replace(/\s+SEPARATOR\s+(\x01\d+\x02)/gi, ', $1')
      .replace(/\bIF\s*\((?!\s*NOT\s+EXISTS)/gi, 'IIF(')
      .replace(/<=>/g, ' IS ')
      .replace(/\//g, '*1.0/')
      .replace(/\bDIV\b/gi, '/');
    return m.restore(s);
  }

  // SQLite's messages, reworded as the MySQL errors a student will meet in DBeaver.
  function mysqlError(msg) {
    const rules = [
      [/FOREIGN KEY constraint failed/i, () => '#1451/#1452 The foreign key stopped this. Either the parent row does not exist, or other rows still point to the row you are removing.'],
      [/UNIQUE constraint failed: (.+)/i, m => '#1062 Duplicate entry. This value already exists in ' + m[1] + '.'],
      [/NOT NULL constraint failed: (.+)/i, m => '#1048 Column ' + m[1] + ' cannot be NULL.'],
      [/CHECK constraint failed/i, () => '#3819 A CHECK rule refused this value.'],
      [/no such table: (.+)/i, m => '#1146 Table ' + m[1] + " doesn't exist. Check the spelling and capital letters."],
      [/no such column: (.+)/i, m => '#1054 Unknown column ' + m[1] + '. If it is text, put it in single quotes.'],
      [/ambiguous column name: (.+)/i, m => '#1052 Column ' + m[1] + ' is ambiguous. Write the table name in front of it.'],
      [/misuse of aggregate/i, () => '#1111 You cannot use COUNT, SUM or AVG in WHERE. Use HAVING.'],
      [/table (.+) already exists/i, m => '#1050 Table ' + m[1] + ' already exists.'],
      [/(\d+) values for (\d+) columns/i, () => '#1136 The number of values does not match the number of columns.'],
      [/near "(.*?)": syntax error/i, m => '#1064 Syntax error near "' + m[1] + '". Look just before that word.'],
      [/incomplete input/i, () => '#1064 The statement is not finished. Look for a missing bracket or quote.']
    ];
    for (const [re, f] of rules) { const m = re.exec(msg); if (m) return f(m); }
    return msg;
  }

  const pad = n => String(n).padStart(2, '0');
  const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const clock = d => iso(d) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
  const parse = v => { const p = String(v).split(/\D+/).map(Number); return new Date(p[0], (p[1] || 1) - 1, p[2] || 1, p[3] || 0, p[4] || 0, p[5] || 0); };
  function shift(v, n, unit) {
    if (v == null) return null;
    const d = parse(v), u = String(unit).toUpperCase();
    if (u === 'MONTH' || u === 'YEAR') {
      const day = d.getDate();
      d.setDate(1);
      d.setMonth(d.getMonth() + n * (u === 'YEAR' ? 12 : 1));
      d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
    } else if (u === 'DAY' || u === 'WEEK') d.setDate(d.getDate() + n * (u === 'WEEK' ? 7 : 1));
    else d.setTime(d.getTime() + n * ({ HOUR: 36e5, MINUTE: 6e4, SECOND: 1e3 }[u] || 0));
    return String(v).length > 10 || /HOUR|MINUTE|SECOND/.test(u) ? clock(d) : iso(d);
  }
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const part = f => v => (v == null ? null : f(parse(v)));
  const FUNCS = {
    NOW: () => clock(new Date()),
    CURDATE: () => iso(new Date()),
    YEAR: part(d => d.getFullYear()),
    MONTH: part(d => d.getMonth() + 1),
    DAY: part(d => d.getDate()),
    MONTHNAME: part(d => MONTHS[d.getMonth()]),
    CHAR_LENGTH: v => (v == null ? null : String(v).length),
    DATEDIFF: (a, b) => (a == null || b == null ? null : Math.round((parse(String(a).slice(0, 10)) - parse(String(b).slice(0, 10))) / 864e5)),
    DATE_ADD: (v, n, u) => shift(v, n, u),
    DATE_SUB: (v, n, u) => shift(v, -n, u),
    DATE_FORMAT: (v, f) => (v == null ? null : String(f).replace(/%([YmdHisMe])/g, (_, c) => {
      const d = parse(v);
      return { Y: d.getFullYear(), m: pad(d.getMonth() + 1), d: pad(d.getDate()), e: d.getDate(), H: pad(d.getHours()), i: pad(d.getMinutes()), s: pad(d.getSeconds()), M: MONTHS[d.getMonth()] }[c];
    }))
  };
  // sql.js stores functions by exact name while SQLite ignores case, so each CONCAT length gets its own spelling.
  const join = a => (a.some(v => v == null) ? null : a.join(''));
  const CONCATS = [
    ['CONCAT', (a, b) => join([a, b])], ['cONCAT', (a, b, c) => join([a, b, c])], ['CoNCAT', (a, b, c, d) => join([a, b, c, d])],
    ['COnCAT', (a, b, c, d, e) => join([a, b, c, d, e])], ['CONcAT', (a, b, c, d, e, f) => join([a, b, c, d, e, f])],
    ['CONCaT', (a, b, c, d, e, f, g) => join([a, b, c, d, e, f, g])], ['CONCAt', (a, b, c, d, e, f, g, h) => join([a, b, c, d, e, f, g, h])]
  ];

  class Lab {
    constructor(seed) {
      this.db = new SQL.Database();
      this.procs = {};
      this.users = {};
      for (const k in FUNCS) this.db.create_function(k, FUNCS[k]);
      for (const [k, f] of CONCATS) this.db.create_function(k, f);
      this.db.run('PRAGMA foreign_keys = ON');
      if (seed) {
        const bad = this.run(seed).find(r => r.error);
        if (bad) throw new Error('Seed: ' + bad.error + ' in ' + bad.sql);
      }
    }
    close() { this.db.close(); }
    // Runs a script and stops at the first error, like a MySQL client does.
    run(src) {
      const out = [];
      for (const sql of split(src)) {
        try { for (const r of this.exec(sql)) out.push(Object.assign({ sql }, r)); }
        catch (e) { out.push({ sql, error: mysqlError(e.message || String(e)) }); break; }
      }
      return out;
    }
    exec(sql) {
      const ok = msg => [{ msg }];
      let m;
      if ((m = /^USE\s+(\S+)$/i.exec(sql))) return ok('Using ' + m[1]);
      if (/^(CREATE|DROP)\s+DATABASE\b/i.test(sql)) return ok('Database command accepted. This practice page uses one database at a time.');
      if (/^FLUSH\s+PRIVILEGES$/i.test(sql)) return ok('OK');
      if (/^SHOW\s+TABLES$/i.test(sql)) return this.query("SELECT name AS Tables FROM sqlite_master WHERE type IN ('table','view') AND name NOT LIKE 'sqlite%' ORDER BY name");
      if ((m = /^(?:DESCRIBE|DESC|SHOW\s+COLUMNS\s+FROM)\s+`?(\w+)`?$/i.exec(sql))) {
        const r = this.query("SELECT name AS Field, REPLACE(UPPER(type),'INTEGER','INT') AS Type, CASE WHEN \"notnull\" OR pk THEN 'NO' ELSE 'YES' END AS 'Null', CASE WHEN pk THEN 'PRI' ELSE '' END AS 'Key', dflt_value AS 'Default' FROM pragma_table_info('" + m[1] + "')");
        if (!r[0].rows.length) throw new Error('no such table: ' + m[1]);
        return r;
      }
      if (/^(CREATE\s+USER|DROP\s+USER|GRANT|REVOKE|SHOW\s+GRANTS)\b/i.test(sql)) return this.access(sql);
      if ((m = /^CREATE\s+PROCEDURE\s+`?(\w+)`?\s*\(((?:[^()]|\([^()]*\))*)\)\s*([\s\S]+)$/i.exec(sql))) return this.createProc(m);
      if ((m = /^DROP\s+PROCEDURE\s+(IF\s+EXISTS\s+)?`?(\w+)`?$/i.exec(sql))) { delete this.procs[m[2].toLowerCase()]; return ok('Procedure removed'); }
      if ((m = /^CALL\s+`?(\w+)`?\s*(?:\(([\s\S]*)\))?$/i.exec(sql))) return this.call(m[1], m[2] || '');
      if ((m = /^CREATE\s+OR\s+REPLACE\s+VIEW\s+(\w+)/i.exec(sql))) {
        this.db.run('DROP VIEW IF EXISTS ' + m[1]);
        sql = sql.replace(/OR\s+REPLACE\s+/i, '');
      }
      const q = translate(sql);
      if (/^EXPLAIN/i.test(q)) {
        const r = this.query(q)[0];
        return [{ cols: ['plan'], rows: r.rows.map(x => [x[3]]) }];
      }
      const res = this.query(q);
      if (res[0].cols.length) return res;
      if (/^\s*(INSERT|UPDATE|DELETE|REPLACE|TRUNCATE)/i.test(sql)) {
        const n = this.db.getRowsModified();
        const all = /^\s*(UPDATE|DELETE)\b/i.test(sql) && !/\bWHERE\b/i.test(sql) ? ' There was no WHERE, so this touched every row.' : '';
        return ok(n + (n === 1 ? ' row' : ' rows') + ' affected.' + all);
      }
      return ok('OK');
    }
    query(sql) {
      const st = this.db.prepare(sql);
      try {
        const cols = st.getColumnNames(), rows = [];
        while (st.step()) rows.push(st.get());
        return [{ cols, rows }];
      } finally { st.free(); }
    }
    createProc([, name, params, body]) {
      if (this.procs[name.toLowerCase()]) throw new Error('#1304 Procedure ' + name + ' already exists. Run DROP PROCEDURE first.');
      if (/^BEGIN\b/i.test(body)) {
        if (!/\bEND$/i.test(body)) throw new Error('#1064 MySQL stopped at the first semicolon inside the procedure. Put DELIMITER // before CREATE PROCEDURE and end with END //');
        body = body.replace(/^BEGIN\b/i, '').replace(/\bEND$/i, '');
      }
      if (/\b(DECLARE|WHILE|LOOP|ELSEIF|END\s+IF)\b/i.test(body)) throw new Error('This practice page cannot run DECLARE, IF blocks or loops inside procedures. Run this one in DBeaver.');
      const names = params.replace(/\([^()]*\)/g, '').split(',').map(p => p.trim().replace(/^(IN|OUT|INOUT)\s+/i, '').split(/\s+/)[0]).filter(Boolean);
      this.procs[name.toLowerCase()] = { names, body };
      return [{ msg: 'Procedure ' + name + ' created. Run it with CALL.' }];
    }
    call(name, args) {
      const p = this.procs[name.toLowerCase()];
      if (!p) throw new Error('#1305 Procedure ' + name + ' does not exist.');
      const values = args.trim() ? this.query(translate('SELECT ' + args))[0].rows[0] : [];
      if (values.length !== p.names.length) throw new Error('#1318 ' + name + ' expects ' + p.names.length + ' values, you sent ' + values.length + '.');
      const lit = v => (v == null ? 'NULL' : typeof v === 'number' ? String(v) : "'" + String(v).replace(/'/g, "''") + "'");
      const m = mask(p.body);
      const byName = {};
      p.names.forEach((n, i) => { byName[n.toLowerCase()] = lit(values[i]); });
      const text = m.text.replace(/\b\w+\b/g, w => (Object.prototype.hasOwnProperty.call(byName, w.toLowerCase()) ? byName[w.toLowerCase()] : w));
      const out = [];
      for (const s of split(m.restore(text))) out.push(...this.exec(s));
      return out;
    }
    // A small model of accounts and privileges, so GRANT and REVOKE can be practised.
    access(sql) {
      const clean = t => t.replace(/['"`\s]/g, '').replace(/^(\w+)$/, '$1@%');
      const list = t => t.toUpperCase().split(',').map(x => x.trim().replace(/\s+/g, ' ').replace(/^ALL PRIVILEGES$/, 'ALL'));
      const need = u => { if (!this.users[u]) throw new Error('#1410 User ' + u + ' does not exist. Run CREATE USER first.'); return this.users[u]; };
      let m;
      if ((m = /^CREATE\s+USER\s+(?:IF\s+NOT\s+EXISTS\s+)?(\S+)/i.exec(sql))) { this.users[clean(m[1])] = {}; return [{ msg: 'User created' }]; }
      if ((m = /^DROP\s+USER\s+(?:IF\s+EXISTS\s+)?(\S+)/i.exec(sql))) { delete this.users[clean(m[1])]; return [{ msg: 'User removed' }]; }
      if ((m = /^SHOW\s+GRANTS\s+FOR\s+(\S+)/i.exec(sql))) {
        const u = clean(m[1]), g = need(u);
        return [{ cols: ['Grants'], rows: Object.keys(g).sort().filter(o => g[o].size).map(o => ['GRANT ' + [...g[o]].sort().join(', ') + ' ON ' + o + ' TO ' + u]) }];
      }
      if ((m = /^GRANT\s+([\s\S]+?)\s+ON\s+(\S+)\s+TO\s+(\S+)/i.exec(sql))) {
        const g = need(clean(m[3])), o = m[2].replace(/`/g, '');
        g[o] = g[o] || new Set();
        list(m[1]).forEach(p => g[o].add(p));
        return [{ msg: 'Privileges granted' }];
      }
      if ((m = /^REVOKE\s+([\s\S]+?)\s+ON\s+(\S+)\s+FROM\s+(\S+)/i.exec(sql))) {
        const g = need(clean(m[3])), o = m[2].replace(/`/g, '');
        if (!g[o]) throw new Error('#1141 There is no such grant for this user on ' + o + '.');
        list(m[1]).forEach(p => g[o].delete(p));
        return [{ msg: 'Privileges removed' }];
      }
      throw new Error('near "' + sql.split(/\s+/)[0] + '": syntax error');
    }
  }

  const norm = v => (v == null ? null : typeof v === 'number' ? Math.round(v * 1e4) / 1e4 : String(v).toLowerCase());
  const last = res => res.filter(r => r.cols).pop();

  // Marks an answer by running it and the model answer in two fresh databases and comparing the outcome.
  function grade(ex, answer, seeds) {
    if (ex.py) {
      const miss = ex.py.find(([re, , not]) => re.test(answer) === !!not);
      return { out: [], ok: !miss, why: miss ? miss[1] : '' };
    }
    const seed = (seeds[ex.db] || '') + '\n' + (ex.setup || '');
    const a = new Lab(seed), b = new Lab(seed);
    try {
      const out = a.run(answer);
      const bad = out.find(r => r.error);
      if (bad) return { out, ok: false, why: bad.error, error: true };
      if (!out.length) return { out, ok: false, why: 'Write some SQL first.' };
      const model = b.run(ex.s);
      const mine = ex.v ? a.run(ex.v) : out, want = ex.v ? b.run(ex.v) : model;
      const no = why => ({ out, ok: false, why });
      const broke = mine.find(r => r.error);
      if (broke) return no('Your SQL ran, but the check afterwards failed: ' + broke.error);
      const x = last(mine), y = last(want);
      if (!x) return no('The task asks for rows back. Use SELECT.');
      if (!ex.v && x.cols.length !== y.cols.length) return no('The task wants ' + y.cols.length + (y.cols.length === 1 ? ' column' : ' columns') + ', you have ' + x.cols.length + '.');
      if (!ex.v && x.rows.length !== y.rows.length) return no('The task wants ' + y.rows.length + (y.rows.length === 1 ? ' row' : ' rows') + ', you have ' + x.rows.length + '.');
      const flat = r => r.rows.map(row => JSON.stringify(row.map(norm)));
      let p = flat(x), q = flat(y);
      const sameSet = p.slice().sort().join() === q.slice().sort().join();
      if (!sameSet) return no(ex.v ? 'It ran, but the tables do not look the way the task describes yet.' : 'Right shape, but some values are different. Check your conditions and the column order.');
      if (ex.ord && p.join() !== q.join()) return no('Right rows, wrong order. Check ORDER BY.');
      if (ex.must) for (const [re, msg] of ex.must) if (!re.test(answer)) return no('The result is right. Now do it the way the task asks: ' + msg);
      return { out, ok: true, why: '' };
    } finally { a.close(); b.close(); }
  }

  root.SQLLab = {
    ready: () => (SQL ? Promise.resolve() : root.initSqlJs().then(x => { SQL = x; })),
    Lab, grade, split
  };
})(typeof window === 'undefined' ? globalThis : window);
