/* Rules added by the V3 lessons, on top of checker.js. Anything this file cannot judge is handed to the learner ("manual"), never passed automatically. */
(function (root) {
  "use strict";
  var C = typeof module !== "undefined" && module.exports ? require("./checker.js") : root.DFChecker;
  var S = function (v) { return String(v == null ? "" : v).normalize("NFKC").trim(); }, low = function (v) { return S(v).toLowerCase(); }, arr = function (x) { return x == null ? [] : Array.isArray(x) ? x : [x]; };
  var cell = function (v) { v = v == null ? "" : String(v); return /[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
  var csv = function (h, rows) { return [h].concat(rows).map(function (r) { return r.map(cell).join(","); }).join("\r\n") + "\r\n"; };
  var num = function (v) { try { return C.parseNumber(String(v)); } catch (e) { return null; } }, val = function (v) { var n = num(v); return n === null ? null : Number(n.m) / Math.pow(10, n.s); };
  var MANUAL = { rubric: 1, manual: 1, process_evidence: 1, trace_check: 1, formula_same_ref: 1 };

  // "normalize" is written in words in the pack; each phrase maps to one small function
  function normalizer(txt) {
    var t = low(txt), f = [];
    if (/collapse spaces/.test(t)) f.push(function (v) { return v.replace(/\s+/g, " "); });
    if (/leading number only/.test(t)) f.push(function (v) { var m = /^\D{0,2}(\d+)/.exec(v); return m ? m[1] : v; });
    if (/\\ -> \//.test(t)) f.push(function (v) { return v.toLowerCase().replace(/\\/g, "/").replace(/\/+$/, ""); });
    if (/leading dot/.test(t)) f.push(function (v) { return v.replace(/^\./, ""); });
    if (/sheet!/.test(t)) f.push(function (v) { return v.replace(/^'?[^!']+'?!/, "").replace(/\$/g, ""); });
    if (/orders! prefix/.test(t)) f.push(function (v) { return v.toLowerCase().replace(/^'?orders'?!/, "").replace(/\$/g, ""); });
    if (/remove spaces/.test(t)) f.push(function (v) { return v.replace(/\s+/g, ""); });
    if (/numeric compare/.test(t)) f.push(function (v) { var n = val(v); return n === null ? v : String(n); });
    if (/parse datetime/.test(t)) f.push(function (v) { var p = function (x) { return ("0" + x).slice(-2); }, m = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})[ T]+(\d{1,2}):(\d{2})/.exec(v); if (m) return m[1] + "-" + p(m[2]) + "-" + p(m[3]) + " " + p(m[4]) + ":" + m[5]; m = /^(\d{1,2})[-/](\d{1,2})[-/](\d{4})[ T]+(\d{1,2}):(\d{2})/.exec(v); return m ? m[3] + "-" + p(m[2]) + "-" + p(m[1]) + " " + p(m[4]) + ":" + m[5] : v; });
    if (/trim lower|case-insensitive/.test(t)) f.push(function (v) { return v.toLowerCase(); });
    if (/any order/.test(t)) f.push(function (v) { return /[;,]/.test(v) ? v.split(/\s*[;,]\s*/).map(function (x) { return x.replace(/\\/g, "/").replace(/^.*\/(?=[^/]+$)/, "").trim().toLowerCase(); }).filter(Boolean).sort().join("; ") : v; });
    if (/^trim$/.test(t)) f.push(function (v) { return v; });
    return f.length ? function (v) { return f.reduce(function (a, g) { return g(a); }, S(v)); } : null;
  }
  var KNOWN = { columns: "required equals aliases allow_extra case_insensitive", row_count: "equals min max", keys: "key normalize case_sensitive acceptAlternatives", values: "key columns numeric tolerance_cents tolerance tolerance_abs rows rows_filter normalize allow_text allowText blank_must_match blank_allowed blank blank_ok_for target", text_values: "key columns case_insensitive normalize rows rows_filter accept_alias accept_alternatives accept_blank_for ignore_spaces valueDiagnostics", text_values_case_sensitive: "key columns rows", order: "by", row_order_exact: "column expected", blank_means: "column value" };

  function table(txt) { var r = C.readCsv(txt); return { h: r[0], rows: r[1].map(function (x) { return x[1]; }), n: r[1].map(function (x) { return x[0]; }), bad: r[2] }; }
  var at = function (T, c) { return T.h.findIndex(function (h) { return low(h) === low(c); }); };
  var clone = function (T) { return { h: T.h.slice(), rows: T.rows.map(function (r) { return r.slice(); }), n: T.n.slice(), bad: T.bad }; };

  function one(task, c, E0, L0, out) {
    var push = function (ok, detail) { out.push({ check: c.type, status: ok ? "pass" : "fail", detail: ok ? "" : detail, hint: ok ? "" : c.hint || c.note || "" }); }, man = function (d) { out.push({ check: c.type, status: "manual", detail: d }); };
    var k0 = arr(c.key)[0], iL = function (n) { return at(L0, n); }, col = function (n) { var i = iL(n); return i < 0 ? null : L0.rows.map(function (r) { return S(r[i]); }); };
    var need = function (names) { var miss = names.filter(function (n) { return n && iL(n) < 0; }); if (miss.length) { push(false, "缺少列：" + miss.join("、")); return false; } return true; };
    if (MANUAL[c.type]) return man(arr(c.items || c.item || c.note || c.rule || c.scope || c.hint).map(String).join("；") || (c.type === "trace_check" ? "照文件名、行号和栏名，回原文件逐个找一遍" : "照讲评的标准自己核对"));
    if (c.type === "word_count") return man("字数由你自己数一数：" + (c.min ? "至少 " + c.min + " 个词，" : "") + (c.max ? "最多 " + c.max + " 个词" : ""));
    if (c.type === "value_diagnostics" || c.type === "text_aliases" || c.type === "line_no_alternatives") return; // folded into the task before this point
    if (c.type === "keys_include" || c.type === "one_of") { if (!need([k0])) return; var have = col(k0).map(low), hit = c.values.filter(function (v) { return have.indexOf(low(v)) >= 0; }); return c.type === "one_of" ? push(hit.length === c.count, "这几个里面刚好要有 " + c.count + " 个：" + c.values.join("、") + "。你有 " + hit.length + " 个。") : push(hit.length === c.values.length, "还少：" + c.values.filter(function (v) { return hit.indexOf(v) < 0; }).join("、")); }
    if (c.type === "forbidden_text") { var txt = L0.rows.map(function (r) { return r.join(" "); }).join("\n"), f = c.patterns.filter(function (p) { return /^[A-Za-z]+$/.test(p) ? new RegExp("(^|[^A-Za-z])" + p + "($|[^A-Za-z])", "i").test(txt) : txt.indexOf(p) >= 0; }); return push(!f.length, "还看得到不该留下的内容：" + f.join("、")); }
    if (c.type === "allowed_values") { if (!need([k0].concat(c.columns))) return; var bad0 = L0.rows.filter(function (r) { return !c.rows || c.rows.map(low).indexOf(low(r[iL(k0)])) >= 0; }).filter(function (r) { return c.columns.some(function (x) { return c.allowed.map(low).indexOf(low(r[iL(x)])) < 0; }); }); return push(!bad0.length, "只能写 " + c.allowed.join(" / ")); }
    if (c.type === "same_value") { if (!need([c.column])) return; var ks = c.rows.map(low), vs = L0.rows.filter(function (r) { return ks.indexOf(low(r[0])) >= 0; }).map(function (r) { return low(r[iL(c.column)]); }); return push(vs.length === ks.length && vs[0] !== "" && vs.every(function (v) { return v === vs[0]; }), c.rows.join(" 和 ") + " 的 " + c.column + " 要写成一样"); }
    if (c.type === "sum_equals" || c.type === "balance") { var a = c.column || c.debit, b = c.credit; if (!need(b ? [a, b] : [a])) return; var sum = function (n) { return col(n).reduce(function (s, v) { return s + (val(v) || 0); }, 0); }, x = sum(a), y = b ? sum(b) : c.equals; return push(Math.abs(x - y) < 0.005, a + " 加起来是 " + +x.toFixed(2) + (b ? "，" + b + " 是 " + +y.toFixed(2) + "，两边要一样" : "，应该是 " + y)); }
    if (c.type === "text_format") { if (!need([c.column])) return; var re = new RegExp(c.pattern), w = col(c.column).filter(function (v) { return !re.test(v); }); return push(!w.length, c.column + " 有 " + w.length + " 格的写法不对，例如「" + w[0] + "」"); }
    // written exactly as in the file: 0001 is not 1
    if (c.type === "text_exact") { if (!need([c.column])) return; var ei = at(E0, c.column); if (ei < 0) return man(c.note || "逐格核对文字"); var raw = function (T, i) { return T.rows.map(function (r) { return String(r[i] == null ? "" : r[i]); }); }, wantX = raw(E0, ei), odd1 = raw(L0, iL(c.column)).filter(function (v) { return wantX.indexOf(v) < 0; }); return push(!odd1.length, c.column + " 要照原文写，前面的 0 不能少。你写的「" + odd1[0] + "」跟原文不一样"); }
    if (c.type === "cell_set") { if (!need([k0, c.column])) return; var r0 = L0.rows.find(function (r) { return low(r[iL(k0)]) === low(c.row); }), g = r0 ? S(r0[iL(c.column)]).toUpperCase().replace(/\$/g, "").split(/[\s,;、，；]+/).filter(Boolean).sort().join() : ""; return push(g === c.expected.slice().sort().join(), "“" + c.row + "” 要列出 " + c.expected.length + " 个格子地址"); }
    if (c.type === "blank_where_expected") {
      if (!need(c.columns)) return; var keys = E0.h.filter(function (h) { return c.columns.map(low).indexOf(low(h)) < 0; }).slice(0, 1), kk = arr(c.key).length ? c.key : keys; if (!need(kk)) return; var idk = function (T, r) { return kk.map(function (n) { return low(r[at(T, n)]); }).join("|"); }, M = new Map(L0.rows.map(function (r) { return [idk(L0, r), r]; })), msg = [];
      E0.rows.forEach(function (r) { var m = M.get(idk(E0, r)); if (!m) return; c.columns.forEach(function (n) { if (S(r[at(E0, n)]) === "" && S(m[iL(n)]) !== "") msg.push(idk(E0, r).replace(/\|/g, " + ") + " 的 " + n + " 要留空"); }); }); return push(!msg.length, msg.slice(0, 6).join("；")); }
    if (c.type === "row_count") { var n = L0.rows.length; if (c.equals != null ? n === c.equals : n >= (c.min || 0) && n <= (c.max == null ? 1e9 : c.max)) return push(true); return push(false, "应有 " + (c.equals != null ? c.equals : c.min + "–" + c.max) + " 行数据（不含表头），你交了 " + n + " 行"); }
    if (c.type === "columns") { var al = c.aliases || {}, want = arr(c.required || c.equals), miss = want.filter(function (w) { return iL(w) < 0 && !arr(al[w]).some(function (x) { return iL(x) >= 0; }); }); if (miss.length && miss.every(function (w) { return at(E0, w) < 0; })) return man("另外要写的栏：" + miss.join("、")); if (miss.length) return push(false, "缺少列：" + miss.join("、")); if (c.equals) { var ok = want.concat(arr(c.allow_extra)).map(low), ex = L0.h.filter(function (h) { return h && ok.indexOf(low(h)) < 0; }); if (ex.length) return push(false, "多了这几栏，拿掉再交：" + ex.join("、")); } return push(true); }
    if (c.type === "order" && c.by.some(function (b) { return / /.test(b); })) {
      var by = c.by.map(function (b) { var p = b.split(/\s+/); return { n: p[0], d: p.indexOf("desc") > 0 ? -1 : 1, x: p.indexOf("numeric") > 0 }; }); if (!need(by.map(function (b) { return b.n; }))) return; var cmp = function (p, q) { for (var i = 0; i < by.length; i++) { var j = iL(by[i].n), u = by[i].x ? val(p[j]) : low(p[j]), v = by[i].x ? val(q[j]) : low(q[j]); if (u !== v) return (u < v ? -1 : 1) * by[i].d; } return 0; }; return push(L0.rows.every(function (r, i) { return !i || cmp(L0.rows[i - 1], r) <= 0; }), "没有按 " + c.by.join("、") + " 排序"); }

    if (!KNOWN[c.type]) return man("这一项网站不会自动核对，请照讲评自己看");
    var odd = Object.keys(c).filter(function (k) { return ["type", "hint", "note", "fallback", "file", "answerRef"].indexOf(k) < 0 && KNOWN[c.type].split(" ").indexOf(k) < 0; }); if (odd.length) return man("这一项网站不会自动核对，请照讲评自己看");

    // the usual keyed comparisons: prepare both tables, then let checker.js compare
    var E = clone(E0), L = clone(L0), cols = arr(c.columns), kcols = arr(c.key), N = c.normalize && normalizer(c.normalize); if (c.normalize && !N) return man("这一项网站不会自动核对，请照讲评自己看");
    if (kcols.concat(cols).some(function (n) { return at(E0, n) < 0; })) return man("这一项网站不会自动核对，请照讲评自己看：" + cols.join("、"));
    var each = function (T, names, fn) { names.forEach(function (n) { var i = at(T, n); if (i >= 0) T.rows.forEach(function (r) { r[i] = fn(r[i], r); }); }); };
    if (N) { each(E, c.type === "keys" ? kcols : cols, N); each(L, c.type === "keys" ? kcols : cols, N); }
    if (c.ignore_spaces) { var ns = function (v) { return S(v).replace(/\s+/g, ""); }; each(E, cols, ns); each(L, cols, ns); }
    if (c.acceptAlternatives) each(L, kcols, function (v) { return Object.prototype.hasOwnProperty.call(c.acceptAlternatives, S(v)) ? c.acceptAlternatives[S(v)] : v; });
    if (c.acceptAlternatives) each(E, kcols, function (v) { return Object.prototype.hasOwnProperty.call(c.acceptAlternatives, S(v)) ? c.acceptAlternatives[S(v)] : v; });
    var ek = new Map(E.rows.map(function (r) { return [kcols.map(function (n) { return low(r[at(E, n)]); }).join("|"), r]; })), alias = Object.assign({}, c.accept_alias, c.accept_alternatives);
    if (Object.keys(alias).length || c.blank_ok_for || c.accept_blank_for) L.rows.forEach(function (r) { var id = kcols.map(function (n) { return low(r[at(L, n)]); }).join("|"), e = ek.get(id), ak = Object.keys(alias).find(function (a) { return low(a) === id; }); if (!e) return; cols.forEach(function (n) { var i = at(L, n), j = at(E, n); if (i < 0 || j < 0) return; if (ak && alias[ak].some(function (v) { return low(v).replace(/\s+/g, "") === low(r[i]).replace(/\s+/g, ""); })) r[i] = e[j]; if (S(r[i]) === "" && arr(c.blank_ok_for).concat(arr(c.accept_blank_for)).some(function (v) { return low(v) === id; })) r[i] = e[j]; }); });
    var pickRows = c.rows || c.rows_filter; if (pickRows) {
      var rf = c.rows_filter || (function () { var o = {}; o[k0] = c.rows; return o; })(), keep = function (T) { var idx = Object.keys(rf).map(function (n) { return [at(T, n), rf[n].map(low)]; }), keepN = T.rows.map(function (r) { return idx.every(function (p) { return p[0] >= 0 && p[1].indexOf(low(r[p[0]])) >= 0; }); }); T.n = T.n.filter(function (_, i) { return keepN[i]; }); T.rows = T.rows.filter(function (_, i) { return keepN[i]; }); }; keep(E); keep(L);
      var got = new Set(L.rows.map(function (r) { return kcols.map(function (n) { return low(r[at(L, n)]); }).join("|"); })), lost = E.rows.filter(function (r) { return !got.has(kcols.map(function (n) { return low(r[at(E, n)]); }).join("|")); }); if (!E.rows.length) return man("这一项网站不会自动核对，请照讲评自己看"); if (lost.length) return push(false, "还没看到这几行：" + lost.slice(0, 8).map(function (r) { return kcols.map(function (n) { return r[at(E, n)]; }).join(" + "); }).join("、")); }
    if (cols.length && !need(cols.filter(function (n) { return at(E0, n) >= 0; }))) return;
    var c2 = { type: c.type }; ["key", "columns", "numeric", "case_insensitive", "by", "column", "expected", "value"].forEach(function (k) { if (c[k] !== undefined) c2[k] = c[k]; }); if (c.type === "values") { c2.numeric = c.numeric === undefined ? true : c.numeric; c2.tolerance_cents = c.tolerance_cents || (c.tolerance != null ? +(c.tolerance * 100).toFixed(6) : c.tolerance_abs != null ? +(c.tolerance_abs * 100).toFixed(6) : 0); }
    var spec = Object.assign({}, task.expectedSchema); Object.keys(spec).forEach(function (n) { var s = Object.assign({}, spec[n]); if (s.type === "number" || s.type === "integer" && at(E, n) >= 0 && E.rows.some(function (r) { return /\.\d*[1-9]/.test(S(r[at(E, n)])); })) s.type = "decimal"; if (s.type === "datetime" || s.type === "date_text") s.type = "code"; if (s.assessment === "manual" || s.type === "free_text") { if (cols.indexOf(n) >= 0) s = { type: "text" }; } if (kcols.indexOf(n) >= 0 && c.case_sensitive) s.case = "sensitive"; if (N && (c.type === "keys" ? kcols : cols).indexOf(n) >= 0 && c.type !== "values") s = { type: "text" }; if (c.type === "values" && cols.indexOf(n) >= 0 && ["yn", "date", "mixed", "text", "code", "id"].indexOf(s.type) >= 0) s = { type: "mixed" }; if (c.type !== "values" && cols.indexOf(n) >= 0 && s.type === "mixed") s = { type: "mixed" }; spec[n] = s; });
    var res = C.run(Object.assign({}, task, { checks: [c2], expectedSchema: spec }), csv(E.h, E.rows), csv(L.h, L.rows)).filter(function (r) { return r.check === c.type || r.check === "internal"; });
    res.forEach(function (r) { if (Array.isArray(r.detail)) r.detail.forEach(function (d) { if (d && d.file_row) d.file_row = L.n[d.file_row - 2] || d.file_row; }); if (r.status === "fail" && !r.hint) r.hint = c.hint || ""; out.push(r); });
  }

  // expected / learner: text, or {part: text} when a task hands in more than one file
  function run(task, expected, learner) {
    var parts = typeof expected === "string" ? { "": expected } : expected, mine = typeof expected === "string" ? { "": learner } : learner || {}, out = [], checks = task.checks || [], diag = (task.valueDiagnostics || []).slice();
    checks.forEach(function (c) { arr(c.valueDiagnostics).concat(c.type === "value_diagnostics" ? c.items : []).forEach(function (d) { diag.push(Object.assign({ column: arr(c.columns)[0] }, d)); }); });
    try {
      Object.keys(parts).forEach(function (p) {
        var set = checks.filter(function (c) { return (c.file && parts[c.file] !== undefined ? c.file : Object.keys(parts)[0]) === p; }), t = Object.assign({}, task, { valueDiagnostics: diag }), txt = mine[p], E = table(parts[p]), L = txt == null || txt === "" ? { h: [], rows: [], n: [], bad: ["还没有交"] } : table(txt), name = p ? "「" + p + "」" : "";
        var cols = E.h.filter(function (h) { return at(L, h) < 0 && !checks.some(function (c) { return c.aliases && arr(c.aliases[h]).some(function (x) { return at(L, x) >= 0; }); }); }), schema = task.expectedSchema || {}; cols = cols.filter(function (h) { return !Object.keys(schema).length || schema[h] && schema[h].required !== false || set.some(function (c) { return arr(c.columns).concat(arr(c.key), arr(c.required)).map(low).indexOf(low(h)) >= 0; }); });
        var sp = L.bad.concat(cols.length ? ["缺少必需的列：" + cols.join("、")] : []); out.push({ check: "structure", status: sp.length ? "fail" : "pass", detail: sp.slice(0, 10).map(function (x) { return name + x; }), hint: "" }); if (!L.h.length || (L.bad.length && !L.rows.length)) return;
        checks.forEach(function (c) { if (c.type === "line_no_alternatives") L.rows.forEach(function (r) { var a = c.accept[S(r[at(L, arr(c.key)[0])])], e = E.rows.find(function (x) { return low(x[at(E, arr(c.key)[0])]) === low(r[at(L, arr(c.key)[0])]); }), i = at(L, c.column); if (a && e && i >= 0 && a.map(String).indexOf(S(r[i])) >= 0) r[i] = e[at(E, c.column)]; }); if (c.type === "text_aliases") [E, L].forEach(function (T) { var i = at(T, c.column); if (i >= 0) T.rows.forEach(function (r) { r[i] = S(r[i]).split(/(\s*[;,|]\s*)/).map(function (x) { return c.aliases[x] || x; }).join(""); }); }); if (c.type === "columns" && c.aliases) Object.keys(c.aliases).forEach(function (n) { if (at(L, n) < 0) arr(c.aliases[n]).forEach(function (x) { var i = at(L, x); if (i >= 0) L.h[i] = n; }); }); });
        set.forEach(function (c) { one(t, c, E, L, out); });
        var free = E.h.filter(function (h) { return schema[h] && (schema[h].type === "free_text" || schema[h].assessment === "manual") && at(L, h) >= 0; }), blank = []; free.forEach(function (h) { L.rows.forEach(function (r, i) { if (!S(r[at(L, h)])) { var e = E.rows[i]; if (!e || S(e[at(E, h)])) blank.push("第 " + L.n[i] + " 行「" + h + "」"); } }); }); if (free.length) { out.push({ check: "manual_columns_present", status: blank.length > E.rows.length ? "fail" : blank.length && blank.length === L.rows.length * free.length ? "fail" : "pass", detail: blank.slice(0, 8) }); out.push({ check: "manual_columns", status: "manual", detail: "这些栏要自己看：" + free.join("、") }); }
      });
    } catch (e) { out.push({ check: "internal", status: "fail", detail: "这个文件没有核对成功（" + (e && e.message) + "）" }); }
    return out;
  }
  // is there anything a machine really compared?  Row counts and headings alone do not prove an answer
  var judged = function (checks) { return checks.some(function (c) { return !MANUAL[c.type] && ["word_count", "value_diagnostics", "columns", "row_count", "text_aliases", "line_no_alternatives"].indexOf(c.type) < 0; }); };
  var words = function (s) { return (String(s).match(/[A-Za-z0-9][A-Za-z0-9'’.,%-]*/g) || []).length; };
  // a whole table against the reference: any row order, and never the right value in the message
  function sameTable(ref, mine) {
    var tidy = function (t) { var r = C.parseCsv(String(t).replace(/^\ufeff/, "")).filter(function (x) { return x.length > 1 || S(x[0]) !== ""; }); return { h: (r[0] || []).map(S), r: r.slice(1) }; }, A = tidy(ref), B = tidy(mine), say = [];
    var nv = function (v) { v = S(v); if (/^0\d/.test(v)) return low(v); var t = v.replace(/^(-?)(RM|USD|\$|US\$)\s*/i, "$1").replace(/,/g, ""); return /^[-+]?(\d+\.?\d*|\.\d+)$/.test(t) ? +t : low(v).replace(/\s+/g, " "); };
    var ix = A.h.map(function (h) { return B.h.findIndex(function (g) { return low(g) === low(h); }); }), miss = A.h.filter(function (_, i) { return ix[i] < 0; });
    if (miss.length) return { ok: false, rows: B.r.length, say: ["缺少这几栏：" + miss.join("、") + "。栏名要跟「要交什么」写的一样。"] };
    var P = A.r.map(function (r) { return A.h.map(function (_, i) { return nv(r[i]); }); }), Q = B.r.map(function (r) { return ix.map(function (i) { return nv(r[i]); }); }), k = 0, id = function (r) { return r.slice(0, k).join(" + "); };
    for (k = 1; k <= A.h.length; k++) if (new Set(P.map(id)).size === P.length) break; if (k > A.h.length) k = A.h.length;
    if (P.length !== Q.length) say.push("应该有 " + P.length + " 行，你交了 " + Q.length + " 行。");
    var M = new Map(); Q.forEach(function (r, i) { var x = id(r); if (!M.has(x)) M.set(x, []); M.get(x).push([r, i]); }); var lost = 0, bad = [];
    var show = function (n) { return ix.slice(0, k).map(function (j) { return S(B.r[n][j]); }).join(" + "); };
    P.forEach(function (r, n) {
      var q = (M.get(id(r)) || []).shift(); if (!q) { lost++; return; }
      r.forEach(function (v, i) { var w = q[0][i], d = (/\.(\d+)$/.exec(S(A.r[n][i])) || ["", ""])[1].length, same = typeof v === "number" && typeof w === "number" ? Math.abs(v - w) <= (d > 2 ? 1.01 * Math.pow(10, -d) : 0.0051) : v === w; if (!same) bad.push("第 " + (q[1] + 2) + " 行（" + show(q[1]) + "）的 " + A.h[i] + (S(B.r[q[1]][ix[i]]) === "" ? " 还空着" : " 不对")); });
    });
    var extra = []; M.forEach(function (l) { l.forEach(function (q) { extra.push(show(q[1])); }); });
    if (lost) say.push("有 " + lost + " 行没有找到，靠 " + A.h.slice(0, k).join(" + ") + " 来认。"); if (extra.length) say.push("这几行不该在里面，或编号写错了：" + extra.slice(0, 5).join("、") + (extra.length > 5 ? " 等 " + extra.length + " 行" : ""));
    bad.slice(0, 8).forEach(function (b) { say.push(b); }); if (bad.length > 8) say.push("另外还有 " + (bad.length - 8) + " 格不对。"); return { ok: !say.length, rows: B.r.length, say: say };
  }
  var api = { run: run, sameTable: sameTable, summarize: C.summarize, parseCsv: C.parseCsv, readCsv: C.readCsv, judged: judged, words: words };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.DFChecker3 = api;
})(typeof self !== "undefined" ? self : this);
