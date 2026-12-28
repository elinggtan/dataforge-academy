/* DataForge V3 formula engine: a small, safe spreadsheet calculator (no eval).
 * Works in the browser (window.DFFormula) and in Node (module.exports) so tests run on the same code. */
(function (root, factory) { const m = factory(); if (typeof module === "object" && module.exports) module.exports = m; else root.DFFormula = m; })(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  class Err { constructor(code) { this.code = code; } toString() { return this.code; } }
  class Unsupported extends Error { constructor(what) { super(what); this.what = what; } }
  class SyntaxErr extends Error {}
  const NA = new Err("#N/A"), VAL = new Err("#VALUE!"), DIV0 = new Err("#DIV/0!"), REF = new Err("#REF!"), NAME = new Err("#NAME?"), NUM = new Err("#NUM!"), CALC = new Err("#CALC!"), SPILL = new Err("#SPILL!"), CIRC = new Err("#CIRC!");
  const isErr = v => v instanceof Err, isArr = Array.isArray;

  const colNum = s => { let n = 0; for (const c of s.toUpperCase()) n = n * 26 + c.charCodeAt(0) - 64; return n; };
  const colName = n => { let s = ""; while (n > 0) { const r = (n - 1) % 26; s = String.fromCharCode(65 + r) + s; n = (n - 1 - r) / 26; } return s; };
  const addr = (c, r) => colName(c) + r;
  const REFRE = /^(\$?)([A-Za-z]{1,3})(\$?)([1-9][0-9]{0,6})(?![A-Za-z0-9_.(])/;

  // ---------- tokens ----------
  function tokenize(src) {
    const out = []; let i = 0;
    while (i < src.length) {
      const c = src[i], rest = src.slice(i); let m;
      if (/\s/.test(c)) { i++; continue; }
      if (c === '"') {
        let j = i + 1, s = "";
        for (;;) { if (j >= src.length) throw new SyntaxErr("quote"); if (src[j] === '"') { if (src[j + 1] === '"') { s += '"'; j += 2; continue; } break; } s += src[j++]; }
        out.push({ t: "str", v: s, s: i, e: j + 1 }); i = j + 1; continue;
      }
      if (/[“”‘’，（）；：＝]/.test(c)) throw new SyntaxErr("fullwidth");
      if ((m = /^(?:'([^']+)'|([A-Za-z_\u4e00-\u9fff][A-Za-z0-9_.\u4e00-\u9fff]*))!(?=\$?[A-Za-z])/.exec(rest))) { out.push({ t: "sh", v: m[1] || m[2], s: i, e: i + m[0].length }); i += m[0].length; continue; }
      if ((m = /^([A-Za-z_][A-Za-z0-9_.]*)?\[(?:\[?(#All|#Data|#Headers|#Totals)\]?,\s*)?(@)?\[?([^\[\]@#]*)\]?\]/.exec(rest)) && (m[1] || m[3])) { if (m[3] && !/@\[/.test(m[0]) && /[^A-Za-z0-9.\u4e00-\u9fff]/.test(m[4])) throw new SyntaxErr("bracket " + m[4]); out.push({ t: "tb", tb: m[1] || "", at: !!m[3], part: m[2] || "", v: m[4], s: i, e: i + m[0].length }); i += m[0].length; continue; }
      if ((m = /^(\$?)([A-Za-z]{1,3}):(\$?)([A-Za-z]{1,3})(?![A-Za-z0-9_.(])/.exec(rest))) { out.push({ t: "cols", c1: colNum(m[2]), c2: colNum(m[4]), a1: !!m[1], a2: !!m[3], s: i, e: i + m[0].length }); i += m[0].length; continue; }
      if ((m = /^#(?![A-Z])/.exec(rest)) && out.length && out[out.length - 1].t === "ref") { out[out.length - 1].sp = 1; i++; continue; }
      if ((m = REFRE.exec(rest))) { out.push({ t: "ref", v: m[0], ac: !!m[1], c: colNum(m[2]), ar: !!m[3], r: +m[4], s: i, e: i + m[0].length }); i += m[0].length; continue; }
      if ((m = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i.exec(rest))) { out.push({ t: "num", v: +m[0], s: i, e: i + m[0].length }); i += m[0].length; continue; }
      if ((m = /^#(N\/A|VALUE!|REF!|DIV\/0!|NAME\?|NUM!|CALC!|SPILL!)/i.exec(rest))) { out.push({ t: "err", v: m[0].toUpperCase(), s: i, e: i + m[0].length }); i += m[0].length; continue; }
      if ((m = /^[A-Za-z_\u4e00-\u9fff][A-Za-z0-9_.\u4e00-\u9fff]*/.exec(rest))) { out.push({ t: "id", v: m[0], s: i, e: i + m[0].length }); i += m[0].length; continue; }
      if ((m = /^(<>|<=|>=|[-+*\/^&=<>%(),:{};!])/.exec(rest))) { out.push({ t: "op", v: m[0], s: i, e: i + m[0].length }); i += m[0].length; continue; }
      throw new SyntaxErr("char " + c);
    }
    return out;
  }

  // ---------- parser ----------
  function parse(text) {
    let src = String(text).trim(); if (src[0] === "=") src = src.slice(1);
    if (!src.trim()) throw new SyntaxErr("empty");
    const T = tokenize(src); let p = 0;
    const is = v => T[p] && T[p].t === "op" && T[p].v === v;
    const eat = v => { if (!is(v)) throw new SyntaxErr(T[p] ? "expected " + v : "unfinished " + v); p++; };
    const LV = [["=", "<>", "<", ">", "<=", ">="], ["&"], ["+", "-"], ["*", "/"], ["^"]];
    function bin(l) {
      if (l === LV.length) return unary();
      let a = bin(l + 1);
      while (T[p] && T[p].t === "op" && LV[l].includes(T[p].v)) { const o = T[p++].v; a = { k: "bin", o, a, b: bin(l + 1) }; }
      return a;
    }
    function unary() { if (is("-")) { p++; return { k: "neg", a: unary() }; } if (is("+")) { p++; return unary(); } return post(); }
    function post() { let a = prim(); while (is("%")) { p++; a = { k: "pct", a }; } return a; }
    function prim() {
      const t = T[p]; if (!t) throw new SyntaxErr("unfinished"); p++;
      if (t.t === "num" || t.t === "str") return { k: "lit", v: t.v };
      if (t.t === "err") return { k: "lit", v: new Err(t.v) };
      if (t.t === "sh") { const a = prim(); if (!a || a.k !== "ref") throw new SyntaxErr("sheet"); a.sh = t.v; return a; }
      if (t.t === "cols") return { k: "ref", c1: Math.min(t.c1, t.c2), c2: Math.max(t.c1, t.c2), r1: 1, r2: 0, s: t.s, e: t.e };
      if (t.t === "tb") return { k: "tb", tb: t.tb, at: t.at, part: t.part, v: t.v };
      if (t.t === "ref" && t.sp) return { k: "spill", c: t.c, r: t.r };
      if (t.t === "ref") {
        if (is(":")) { p++; const u = T[p++]; if (!u || u.t !== "ref") throw new SyntaxErr("range"); return { k: "ref", c1: Math.min(t.c, u.c), r1: Math.min(t.r, u.r), c2: Math.max(t.c, u.c), r2: Math.max(t.r, u.r), s: t.s, e: u.e }; }
        return { k: "ref", c1: t.c, r1: t.r, c2: t.c, r2: t.r, s: t.s, e: t.e };
      }
      if (t.t === "id") {
        const U = t.v.toUpperCase();
        if (is("(")) {
          p++; const args = [];
          if (is(")")) p++; else for (;;) { args.push(is(",") || is(")") ? { k: "omit" } : bin(0)); if (is(",")) { p++; if (is(")")) { args.push({ k: "omit" }); p++; break; } continue; } eat(")"); break; }
          return { k: "fn", n: U.replace(/^_XLFN\./, ""), args };
        }
        if (is("!")) throw new Unsupported("Sheet!");
        if (is(":")) throw new Unsupported("A:A");
        if (U === "TRUE") return { k: "lit", v: true }; if (U === "FALSE") return { k: "lit", v: false };
        return { k: "name", n: U };
      }
      if (t.v === "(") { const a = bin(0); eat(")"); return a; }
      if (t.v === "{") { const rows = [[]]; for (;;) { const a = unary(); if (a.k !== "lit" && a.k !== "neg") throw new SyntaxErr("array"); rows[rows.length - 1].push(a.k === "neg" ? -a.a.v : a.v); if (is(",")) { p++; continue; } if (is(";")) { p++; rows.push([]); continue; } eat("}"); return { k: "lit", v: rows }; } }
      throw new SyntaxErr("unexpected " + t.v);
    }
    const ast = bin(0); if (p < T.length) throw new SyntaxErr("extra " + T[p].v); return ast;
  }

  // ---------- helpers ----------
  const serial = (y, m, d) => Math.round((Date.UTC(y, m - 1, d) - Date.UTC(1899, 11, 30)) / 864e5);
  const fromSerial = n => new Date(Date.UTC(1899, 11, 30) + (Math.floor(n) + (n >= 1 && n < 60 ? 1 : 0)) * 864e5);
  const r10 = x => Number(x.toPrecision(15));
  function num(v) {
    if (isErr(v)) return v; if (v == null) return 0; if (typeof v === "number") return v; if (typeof v === "boolean") return v ? 1 : 0;
    if (isArr(v)) return num(v[0][0]);
    const s = String(v).trim(); let m;
    if (s === "") return VAL;
    if ((m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s))) return serial(+m[1], +m[2], +m[3]);
    if ((m = /^(?:(\d{4})-(\d{1,2})-(\d{1,2})[ T]+)?(\d{1,2}):([0-5]\d)(?::([0-5]\d))?$/.exec(s)) && +m[4] < 24) return (m[1] ? serial(+m[1], +m[2], +m[3]) : 0) + (+m[4] * 3600 + +m[5] * 60 + +(m[6] || 0)) / 86400;
    if (/^[-+]?(\d{1,3}(,\d{3})+|\d+)?(\.\d+)?(e[-+]?\d+)?%?$/i.test(s) && /\d/.test(s)) { const pc = s.endsWith("%"); const n = Number(s.replace(/[,%]/g, "")); return pc ? n / 100 : n; }
    return VAL;
  }
  const str = v => isErr(v) ? v : v == null ? "" : typeof v === "boolean" ? (v ? "TRUE" : "FALSE") : typeof v === "number" ? String(r10(v)) : isArr(v) ? str(v[0][0]) : String(v);
  const bool = v => { if (isErr(v) || typeof v === "boolean") return v; if (isArr(v)) return bool(v[0][0]); if (v == null) return false; if (typeof v === "string") { if (/^true$/i.test(v)) return true; if (/^false$/i.test(v)) return false; return VAL; } return v !== 0; };
  const rank = v => typeof v === "number" ? 0 : typeof v === "string" ? 1 : 2;
  function cmp(a, b) {
    if (a == null) a = typeof b === "string" ? "" : typeof b === "boolean" ? false : 0;
    if (b == null) b = typeof a === "string" ? "" : typeof a === "boolean" ? false : 0;
    const x = rank(a), y = rank(b); if (x !== y) return x - y;
    if (typeof a === "string") { a = a.toLowerCase(); b = b.toLowerCase(); }
    if (typeof a === "number") { a = r10(a); b = r10(b); }
    return a < b ? -1 : a > b ? 1 : 0;
  }
  const map2 = (a, b, f) => {
    if (!isArr(a) && !isArr(b)) return f(a, b);
    const A = isArr(a) ? a : [[a]], B = isArr(b) ? b : [[b]], R = Math.max(A.length, B.length), C = Math.max(A[0].length, B[0].length), out = [];
    const at = (M, r, c) => { const rr = M.length === 1 ? 0 : r, cc = M[0].length === 1 ? 0 : c; return rr < M.length && cc < M[0].length ? M[rr][cc] : NA; };
    for (let r = 0; r < R; r++) { out.push([]); for (let c = 0; c < C; c++) out[r].push(f(at(A, r, c), at(B, r, c))); } return out;
  };
  const map1 = (a, f) => isArr(a) ? a.map(r => r.map(f)) : f(a);
  function binop(o, x, y) {
    if (isErr(x)) return x; if (isErr(y)) return y;
    if (o === "&") return str(x) + str(y);
    if ("+-*/^".includes(o)) {
      const a = num(x), b = num(y); if (isErr(a)) return a; if (isErr(b)) return b;
      if (o === "/") return b === 0 ? DIV0 : r10(a / b);
      const v = o === "+" ? a + b : o === "-" ? a - b : o === "*" ? a * b : Math.pow(a, b); return isFinite(v) ? r10(v) : NUM;
    }
    const c = cmp(x, y); return o === "=" ? c === 0 : o === "<>" ? c !== 0 : o === "<" ? c < 0 : o === ">" ? c > 0 : o === "<=" ? c <= 0 : c >= 0;
  }
  const flat = v => isArr(v) ? [].concat(...v) : [v];
  // numbers the way SUM sees them: text inside ranges is skipped, typed-in text is converted
  function nums(args, vals) { const out = []; for (let i = 0; i < vals.length; i++) { const v = vals[i]; if (isArr(v)) for (const x of flat(v)) { if (isErr(x)) return x; if (typeof x === "number") out.push(x); } else { if (v == null) continue; const n = num(v); if (isErr(n)) return n; out.push(n); } } return out; }
  function wild(p) { return new RegExp("^" + p.replace(/~([*?~])|([.*+?^${}()|[\]\\])/g, (m, esc, ch) => esc ? "\\" + esc : ch === "*" ? ".*" : ch === "?" ? "." : "\\" + ch) + "$", "is"); }
  function criteria(c) {
    if (isArr(c)) c = c[0][0]; if (c == null) c = 0;
    if (typeof c !== "string") return v => v != null && typeof v === typeof c && cmp(v, c) === 0 || (typeof c === "number" && typeof v === "string" && num(v) === c);
    const m = /^(<>|<=|>=|=|<|>)?([\s\S]*)$/.exec(c), o = m[1] || "=", t = m[2], n = t.trim() === "" ? VAL : num(t);
    if (!isErr(n)) return v => { const x = typeof v === "number" ? v : (o === "=" || o === "<>") && typeof v === "string" ? num(v) : null; if (x == null || isErr(x)) return o === "<>"; const d = cmp(x, n); return o === "=" ? d === 0 : o === "<>" ? d !== 0 : o === "<" ? d < 0 : o === ">" ? d > 0 : o === "<=" ? d <= 0 : d >= 0; };
    if (o === "=" || o === "<>") { if (t === "") return v => (v == null || v === "") === (o === "="); const re = wild(t); return v => (typeof v === "string" && re.test(v)) === (o === "="); }
    return v => { if (typeof v !== "string") return false; const d = cmp(v, t); return o === "<" ? d < 0 : o === ">" ? d > 0 : o === "<=" ? d <= 0 : d >= 0; };
  }
  const round = (x, d, mode) => { const f = Math.pow(10, d), y = r10(Math.abs(x) * f), z = mode === "up" ? Math.ceil(y) : mode === "down" ? Math.floor(y) : Math.floor(y + 0.5); return r10(Math.sign(x) * z / f) || 0; };
  const quant = (a, q) => { a = a.slice().sort((x, y) => x - y); const p = (a.length - 1) * q, lo = Math.floor(p); return r10(a[lo] + ((a[lo + 1] ?? a[lo]) - a[lo]) * (p - lo)); };
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], DOW = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  function text(v, f) {
    if (typeof v === "string") { const n = num(v); if (isErr(n)) return v; v = n; }
    if (/[ymdhs]/i.test(f.replace(/"[^"]*"/g, "")) && !/[0#]/.test(f)) {
      let sec = Math.round((v - Math.floor(v)) * 86400), day = Math.floor(v); if (sec === 86400) { sec = 0; day++; }
      const d = fromSerial(day), Y = day ? d.getUTCFullYear() : 1900, M = day ? d.getUTCMonth() : 0, D = day ? d.getUTCDate() : 0, p2 = n => String(n).padStart(2, "0"), ap = /am\/pm/i.test(f), h = Math.floor(sec / 3600), H = ap ? h % 12 || 12 : h, mi = Math.floor(sec / 60) % 60, T = f.match(/"[^"]*"|\[h+\]|am\/pm|yyyy|yy|mmmm|mmm|mm|m|dddd|ddd|dd|d|hh|h|ss|s|[^]/gi), clock = k => /^(\[h+\]|h+|s+|m+|[yd]+)$/i.test(k);
      return T.map((k0, n) => { const k = k0.toLowerCase(); if (k[0] === '"') return k0.slice(1, -1); if (k === "mm" || k === "m") { const b = T.slice(0, n).reverse().find(clock), a = T.slice(n + 1).find(clock); if (b && /h/i.test(b) || a && /^s/i.test(a)) return k === "mm" ? p2(mi) : mi; }
        return k === "yyyy" ? Y : k === "yy" ? String(Y).slice(2) : k === "mmmm" ? d.toLocaleString("en", { month: "long", timeZone: "UTC" }) : k === "mmm" ? MON[M] : k === "mm" ? p2(M + 1) : k === "m" ? M + 1 : k === "dddd" ? DOW[d.getUTCDay()] : k === "ddd" ? DOW[d.getUTCDay()].slice(0, 3) : k === "dd" ? p2(D) : k === "d" ? D : k === "hh" ? p2(H) : k === "h" ? H : k === "ss" ? p2(sec % 60) : k === "s" ? sec % 60 : k[0] === "[" ? day * 24 + h : k === "am/pm" ? (h < 12 ? "AM" : "PM") : k0; }).join("");
    }
    const m = /^([^0#]*)([#,0]+)(?:\.(0+))?(%?)(.*)$/.exec(f); if (!m) throw new Unsupported('TEXT "' + f + '"');
    const x = round(Math.abs(v) * (m[4] ? 100 : 1), (m[3] || "").length); let [a, b] = x.toFixed((m[3] || "").length).split(".");
    a = a.padStart((m[2].match(/0/g) || []).length, "0"); if (m[2].includes(",")) a = a.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return (v < 0 ? "-" : "") + m[1].replace(/"/g, "") + a + (b ? "." + b : "") + m[4] + m[5].replace(/"/g, "");
  }
  function table(rows) { return rows.length && rows[0].length ? rows : CALC; }
  const vec = a => isArr(a) ? (a.length === 1 ? a[0] : a.map(r => r[0])) : [a];
  function lookupPos(key, arr, mode, last) {
    const w = mode === 2 && typeof key === "string" ? wild(key) : null; let best = -1; const n = arr.length;
    for (let k = 0; k < n; k++) { const i = last ? n - 1 - k : k, v = arr[i]; if (v == null || isErr(v)) continue; if (w ? typeof v === "string" && w.test(v) : rank(v) === rank(key) && cmp(v, key) === 0) return i; if ((mode === -1 || mode === 1) && rank(v) === rank(key)) { const d = cmp(v, key) * -mode; if (d > 0 && false) continue; if ((mode === -1 ? cmp(v, key) < 0 : cmp(v, key) > 0) && (best < 0 || (mode === -1 ? cmp(v, arr[best]) > 0 : cmp(v, arr[best]) < 0))) best = i; } }
    return best;
  }
  function condIdx(a, from) { let ok = null; for (let i = from; i < a.length; i += 2) { const f = criteria(a[i + 1]), v = flat(a[i]); if (ok && v.length !== ok.length) return VAL; const h = v.map(f); ok = ok ? ok.map((x, k) => x && h[k]) : h; } return ok; }
  const addMonths = (n, k, end) => { const d = fromSerial(n), y = d.getUTCFullYear(), m = d.getUTCMonth() + k; if (end) return serial(y, m + 2, 0); const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(); return serial(y, m + 1, Math.min(d.getUTCDate(), last)); };

  // each entry: [min args, max args, fn(values)]; errors in scalar args propagate unless listed in RAW
  const N = (f) => (...a) => { for (let i = 0; i < a.length; i++) { a[i] = num(a[i]); if (isErr(a[i])) return a[i]; } const v = f(...a); return typeof v === "number" && !isFinite(v) ? NUM : typeof v === "number" ? r10(v) : v; };
  const S = f => (a, ...r) => map1(a, v => { if (isErr(v)) return v; return f(str(v), ...r); });
  const agg = f => (...v) => { const n = nums(0, v); return isErr(n) ? n : f(n); };
  const numsOf = a => a.flatMap(x => isArr(x) ? x.flat() : [x]).filter(x => typeof x === "number"), stdev = (a, d) => { const v = numsOf(a); if (v.length <= d) return DIV0; const m = v.reduce((s, x) => s + x, 0) / v.length; return Math.sqrt(v.reduce((s, x) => s + (x - m) ** 2, 0) / (v.length - d)); }, pctl = (a, q) => { const v = numsOf([a]).sort((x, y) => x - y); if (!v.length || q < 0 || q > 1) return NUM; const p = q * (v.length - 1), i = Math.floor(p); return v[i] + (p - i) * ((v[i + 1] ?? v[i]) - v[i]); }, mode = a => { const c = new Map(); numsOf(a).forEach(x => c.set(x, (c.get(x) || 0) + 1)); const b = [...c].sort((x, y) => y[1] - x[1])[0]; return b && b[1] > 1 ? b[0] : NA; }, rankOf = (x, a, o) => { const v = numsOf([a]), n = num(x); return v.includes(n) ? 1 + v.filter(y => o ? y < n : y > n).length : NA; };
  const FN = {
    SUM: [1, 99, agg(a => r10(a.reduce((x, y) => x + y, 0)))], AVERAGE: [1, 99, agg(a => a.length ? r10(a.reduce((x, y) => x + y, 0) / a.length) : DIV0)],
    MIN: [1, 99, agg(a => a.length ? Math.min(...a) : 0)], MAX: [1, 99, agg(a => a.length ? Math.max(...a) : 0)], MEDIAN: [1, 99, agg(a => a.length ? quant(a, .5) : NUM)],
    COUNT: [1, 99, (...v) => v.reduce((s, x) => s + flat(x).filter(y => typeof y === "number").length, 0)],
    COUNTA: [1, 99, (...v) => v.reduce((s, x) => s + flat(x).filter(y => y != null).length, 0)], COUNTBLANK: [1, 1, v => flat(v).filter(y => y == null || y === "").length],
    "STDEV.S": [1, 99, agg(a => { if (a.length < 2) return DIV0; const m = a.reduce((x, y) => x + y, 0) / a.length; return r10(Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1))); })],
    "QUARTILE.INC": [2, 2, (a, q) => quant(flat(a).filter(x => typeof x === "number"), num(q) / 4)], "PERCENTILE.INC": [2, 2, (a, q) => quant(flat(a).filter(x => typeof x === "number"), num(q))],
    "MODE.SNGL": [1, 99, agg(a => { let b = NA, n = 1; a.forEach(x => { const k = a.filter(y => y === x).length; if (k > n) { n = k; b = x; } }); return b; })],
    CORREL: [2, 2, (a, b) => { a = flat(a); b = flat(b); const n = a.length, ma = a.reduce((x, y) => x + y, 0) / n, mb = b.reduce((x, y) => x + y, 0) / n; let s = 0, sa = 0, sb = 0; a.forEach((x, i) => { s += (x - ma) * (b[i] - mb); sa += (x - ma) ** 2; sb += (b[i] - mb) ** 2; }); return sa && sb ? r10(s / Math.sqrt(sa * sb)) : DIV0; }],
    LARGE: [2, 2, (a, k) => { a = flat(a).filter(x => typeof x === "number").sort((x, y) => y - x); return a[num(k) - 1] ?? NUM; }], SMALL: [2, 2, (a, k) => { a = flat(a).filter(x => typeof x === "number").sort((x, y) => x - y); return a[num(k) - 1] ?? NUM; }],
    SUMPRODUCT: [1, 20, (...v) => { let a = v[0]; for (let i = 1; i < v.length; i++) a = map2(a, v[i], (x, y) => isErr(x) ? x : isErr(y) ? y : (typeof x === "number" ? x : 0) * (typeof y === "number" ? y : 0)); let s = 0; for (const x of flat(a)) { if (isErr(x)) return x; if (typeof x === "number") s += x; } return r10(s); }],
    COUNTIF: [2, 2, (r, c) => isErr(r) ? r : flat(r).filter(criteria(c)).length], COUNTIFS: [2, 40, (...a) => { const e = a.find((x, i) => i % 2 === 0 && isErr(x)); if (e) return e; const k = condIdx(a, 0); return isErr(k) ? k : k.filter(Boolean).length; }],
    SUMIF: [2, 3, (r, c, s) => { const k = flat(r).map(criteria(c)), v = flat(s === undefined ? r : s); let t = 0; for (let i = 0; i < k.length; i++) if (k[i]) { if (isErr(v[i])) return v[i]; if (typeof v[i] === "number") t += v[i]; } return r10(t); }],
    SUMIFS: [3, 41, (s, ...a) => cagg(s, a, x => x.reduce((p, q) => p + q, 0))], AVERAGEIF: [2, 3, (r, c, s) => cagg(s === undefined ? r : s, [r, c], x => x.length ? x.reduce((p, q) => p + q, 0) / x.length : DIV0)],
    AVERAGEIFS: [3, 41, (s, ...a) => cagg(s, a, x => x.length ? x.reduce((p, q) => p + q, 0) / x.length : DIV0)], MINIFS: [3, 41, (s, ...a) => cagg(s, a, x => x.length ? Math.min(...x) : 0)], MAXIFS: [3, 41, (s, ...a) => cagg(s, a, x => x.length ? Math.max(...x) : 0)],
    AND: [1, 40, (...a) => { let r = true; for (const v of flat(a.map(flat))) { if (v == null) continue; const b = bool(v); if (isErr(b)) return b; r = r && b; } return r; }], OR: [1, 40, (...a) => { let r = false; for (const v of flat(a.map(flat))) { if (v == null) continue; const b = bool(v); if (isErr(b)) return b; r = r || b; } return r; }], NOT: [1, 1, a => { const b = bool(a); return isErr(b) ? b : !b; }],
    ISNUMBER: [1, 1, a => map1(a, v => typeof v === "number")], ISTEXT: [1, 1, a => map1(a, v => typeof v === "string")], ISBLANK: [1, 1, a => map1(a, v => v == null)], ISNA: [1, 1, a => map1(a, v => isErr(v) && v.code === "#N/A")], ISERROR: [1, 1, a => map1(a, isErr)], NA: [0, 0, () => NA],
    REPT: [2, 2, (s, n) => str(s).repeat(Math.max(0, num(n)))], NUMBERVALUE: [1, 3, s => { const v = num(String(str(s)).replace(/\s+/g, "")); return v; }], UNICHAR: [1, 1, N(n => String.fromCodePoint(n))], UNICODE: [1, 1, S(s => s ? s.codePointAt(0) : VAL)], CODE: [1, 1, S(s => s ? s.codePointAt(0) : VAL)], TIME: [3, 3, N((h, m, x) => (h * 3600 + m * 60 + x) / 86400 % 1)], REPLACE: [4, 4, (s, a, n, t) => { s = str(s); return s.slice(0, num(a) - 1) + str(t) + s.slice(num(a) - 1 + num(n)); }], CHOOSE: [2, 30, (i, ...v) => v[num(i) - 1] ?? VAL], CHOOSECOLS: [2, 30, (a, ...c) => a.map(r => c.map(j => num(j) > 0 ? r[num(j) - 1] : r[r.length + num(j)]))], ISOWEEKNUM: [1, 1, N(n => { const d = fromSerial(n), t = new Date(d); t.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7)); return Math.ceil(((t - Date.UTC(t.getUTCFullYear(), 0, 1)) / 864e5 + 1) / 7); })], MODE: [1, 30, (...a) => mode(a)], "MODE.SNGL": [1, 30, (...a) => mode(a)], "STDEV.S": [1, 30, (...a) => stdev(a, 1)], STDEV: [1, 30, (...a) => stdev(a, 1)], "STDEV.P": [1, 30, (...a) => stdev(a, 0)], "QUARTILE.INC": [2, 2, (a, q) => pctl(a, num(q) / 4)], "PERCENTILE.INC": [2, 2, (a, q) => pctl(a, num(q))], "RANK.EQ": [2, 3, (x, a, o) => rankOf(x, a, o)], RANK: [2, 3, (x, a, o) => rankOf(x, a, o)],
    ABS: [1, 1, a => map1(a, N(Math.abs))], ROUND: [2, 2, (a, d) => map1(a, v => N((x, y) => round(x, y))(v, d))], ROUNDUP: [2, 2, N((x, d) => round(x, d, "up"))], ROUNDDOWN: [2, 2, N((x, d) => round(x, d, "down"))], INT: [1, 1, a => map1(a, N(Math.floor))], MOD: [2, 2, N((a, b) => b === 0 ? DIV0 : a - b * Math.floor(a / b))], SQRT: [1, 1, N(a => a < 0 ? NUM : Math.sqrt(a))],
    LEN: [1, 1, S(s => s.length)], TRIM: [1, 1, S(s => s.replace(/ +/g, " ").replace(/^ | $/g, ""))], CLEAN: [1, 1, S(s => s.replace(/[\x00-\x1f]/g, ""))], UPPER: [1, 1, S(s => s.toUpperCase())], LOWER: [1, 1, S(s => s.toLowerCase())], PROPER: [1, 1, S(s => s.toLowerCase().replace(/(^|[^a-z])([a-z])/g, (m, a, b) => a + b.toUpperCase()))],
    LEFT: [1, 2, (a, n) => S(s => { const k = n === undefined ? 1 : num(n); return isErr(k) ? k : k < 0 ? VAL : s.slice(0, k); })(a)], RIGHT: [1, 2, (a, n) => S(s => { const k = n === undefined ? 1 : num(n); return isErr(k) ? k : k < 0 ? VAL : k ? s.slice(-k) : ""; })(a)], MID: [3, 3, (a, s, n) => S(t => t.substr(num(s) - 1, num(n)))(a)],
    FIND: [2, 3, (f, t, s) => { const i = str(t).indexOf(str(f), (s === undefined ? 1 : num(s)) - 1); return i < 0 ? VAL : i + 1; }], SEARCH: [2, 3, (f, t, s) => { const i = str(t).toLowerCase().indexOf(str(f).toLowerCase(), (s === undefined ? 1 : num(s)) - 1); return i < 0 ? VAL : i + 1; }],
    SUBSTITUTE: [3, 4, (a, f, t, n) => S(s => { f = str(f); t = str(t); if (!f) return s; if (n === undefined) return s.split(f).join(t); let i = -1; for (let k = 0; k < num(n); k++) { i = s.indexOf(f, i + 1); if (i < 0) return s; } return s.slice(0, i) + t + s.slice(i + f.length); })(a)],
    ...(() => { const rk = avg => [2, 3, (x, r, o) => { const v = num(x), L = flat(r).filter(y => typeof y === "number"); if (isErr(v)) return v; if (!L.includes(v)) return NA; const up = o !== undefined && num(o) !== 0, before = L.filter(y => up ? y < v : y > v).length, same = L.filter(y => y === v).length; return before + 1 + (avg ? (same - 1) / 2 : 0); }]; return { "RANK.AVG": rk(true) }; })(),
    DATEVALUE: [1, 1, a => map1(a, v => { if (typeof v !== "string") return isErr(v) ? v : VAL; const n = num(v); return isErr(n) ? n : n < 1 ? 0 : Math.floor(n); })], TIMEVALUE: [1, 1, a => map1(a, v => { if (typeof v !== "string") return isErr(v) ? v : VAL; const n = num(v); return isErr(n) ? n : n % 1; })],
    VALUE: [1, 1, a => map1(a, v => num(v))], TEXT: [2, 2, (a, f) => map1(a, v => isErr(v) ? v : text(v == null ? 0 : v, str(f)))], CHAR: [1, 1, N(n => String.fromCharCode(n))], EXACT: [2, 2, (a, b) => str(a) === str(b)],
    CONCAT: [1, 40, (...a) => { let s = ""; for (const v of flat(a.map(flat))) { if (isErr(v)) return v; s += str(v); } return s; }], TEXTJOIN: [3, 40, (d, ig, ...a) => { const l = flat(a.map(flat)); const e = l.find(isErr); return e || l.map(str).filter(x => !bool(ig) || x !== "").join(str(d)); }],
    TEXTBEFORE: [2, 2, (a, d) => { const s = str(a), i = s.indexOf(str(d)); return i < 0 ? NA : s.slice(0, i); }], TEXTAFTER: [2, 2, (a, d) => { const s = str(a), i = s.indexOf(str(d)); return i < 0 ? NA : s.slice(i + str(d).length); }],
    DATE: [3, 3, N((y, m, d) => serial(y, m, d))], YEAR: [1, 1, a => map1(a, N(n => fromSerial(n).getUTCFullYear()))], MONTH: [1, 1, a => map1(a, N(n => fromSerial(n).getUTCMonth() + 1))], DAY: [1, 1, a => map1(a, N(n => fromSerial(n).getUTCDate()))],
    WEEKDAY: [1, 2, N((n, t = 1) => { const d = fromSerial(n).getUTCDay(); return t === 2 ? (d + 6) % 7 + 1 : d + 1; })], EDATE: [2, 2, N((n, k) => addMonths(n, k))], EOMONTH: [2, 2, N((n, k) => addMonths(n, k, true))], DAYS: [2, 2, N((a, b) => a - b)], HOUR: [1, 1, N(n => Math.floor((n % 1) * 24 + 1e-9))],
    NETWORKDAYS: [2, 3, (a, b, h) => { a = num(a); b = num(b); const H = h === undefined ? [] : flat(h).map(num); let n = 0; for (let d = a; d <= b; d++) { const w = fromSerial(d).getUTCDay(); if (w && w < 6 && !H.includes(d)) n++; } return n; }],
    MATCH: [2, 3, (k, a, m) => { if (isErr(k)) return k; const v = vec(a), t = m === undefined ? 1 : num(m), i = lookupPos(k, v, t === 0 ? (typeof k === "string" ? 2 : 0) : t === 1 ? -1 : 1); return i < 0 ? NA : i + 1; }],
    XMATCH: [2, 4, (k, a, m, d) => { const i = lookupPos(k, vec(a), m === undefined ? 0 : num(m), d !== undefined && num(d) === -1); return i < 0 ? NA : i + 1; }],
    INDEX: [2, 3, (a, r, c) => { if (!isArr(a)) a = [[a]]; r = num(r); if (isErr(r)) return r; if (c === undefined) { if (a.length === 1 && a[0].length > 1) { c = r; r = 1; } else c = a[0].length === 1 ? 1 : 0; } else c = num(c); if (isErr(c)) return c; if (r < 0 || c < 0 || r > a.length || c > a[0].length) return REF; if (r === 0 && c === 0) return a; if (r === 0) return a.map(x => [x[c - 1]]); if (c === 0) return [a[r - 1]]; return a[r - 1][c - 1]; }],
    XLOOKUP: [3, 6, (k, a, b, nf, m, d) => { const one = q => { if (isErr(q)) return q; const v = vec(a), i = lookupPos(q == null ? 0 : q, v, m === undefined ? 0 : num(m), d !== undefined && num(d) === -1); if (i < 0) return nf === undefined ? NA : nf; if (!isArr(b)) return b; return !isArr(a) || a.length > 1 || (a.length === 1 && a[0].length === 1) ? (b.length !== v.length ? VAL : b[i].length === 1 ? b[i][0] : [b[i]]) : (b[0].length !== v.length ? VAL : b.length === 1 ? b[0][i] : b.map(r => [r[i]])); }; return isArr(k) ? k.map(r => r.map(q => { const v = one(q); return isArr(v) ? v[0][0] : v; })) : one(k); }],
    VLOOKUP: [3, 4, (k, a, c, m) => { if (isErr(k)) return k; c = num(c); if (!isArr(a)) a = [[a]]; if (c < 1) return VAL; if (c > a[0].length) return REF; const i = lookupPos(k, a.map(r => r[0]), m === undefined || bool(m) ? -1 : (typeof k === "string" ? 2 : 0)); return i < 0 ? NA : a[i][c - 1]; }],
    FILTER: [2, 3, (a, c, e) => { if (isErr(c)) return c; if (!isArr(a)) a = [[a]]; if (!isArr(c)) c = [[c]]; const h = flat(c).map(bool); const er = h.find(isErr); if (er) return er; let o; if (c.length === a.length && c[0].length === 1) o = a.filter((r, i) => h[i]); else if (c[0].length === a[0].length && c.length === 1) o = h.some(Boolean) ? a.map(r => r.filter((x, i) => h[i])) : []; else return VAL; return o.length ? o : e === undefined ? CALC : e; }],
    UNIQUE: [1, 1, a => { if (!isArr(a)) return a; const s = new Set(); return a.filter(r => { const k = JSON.stringify(r.map(x => typeof x === "string" ? x.toLowerCase() : isErr(x) ? x.code : x)); if (s.has(k)) return false; s.add(k); return true; }); }],
    SORT: [1, 3, (a, i, o) => { if (!isArr(a)) return a; const k = (i === undefined ? 1 : num(i)) - 1, d = o === undefined ? 1 : num(o); return a.slice().sort((x, y) => cmp(x[k], y[k]) * d); }], SORTBY: [2, 3, (a, b, o) => { const d = o === undefined ? 1 : num(o), v = vec(b); return a.map((r, i) => [r, v[i]]).sort((x, y) => cmp(x[1], y[1]) * d).map(x => x[0]); }],
    VSTACK: [1, 20, (...a) => { a = a.map(x => isArr(x) ? x : [[x]]); const w = Math.max(...a.map(x => x[0].length)); return [].concat(...a).map(r => r.concat(Array(w - r.length).fill(NA))); }], HSTACK: [1, 20, (...a) => { a = a.map(x => isArr(x) ? x : [[x]]); const h = Math.max(...a.map(x => x.length)); return Array.from({ length: h }, (_, i) => [].concat(...a.map(x => x[i] || Array(x[0].length).fill(NA)))); }],
    TRANSPOSE: [1, 1, a => isArr(a) ? a[0].map((_, c) => a.map(r => r[c])) : a], ROWS: [1, 1, a => isArr(a) ? a.length : 1], COLUMNS: [1, 1, a => isArr(a) ? a[0].length : 1], SEQUENCE: [1, 1, n => Array.from({ length: num(n) }, (_, i) => [i + 1])], TAKE: [2, 2, (a, n) => { n = num(n); return n < 0 ? a.slice(n) : a.slice(0, n); }]
  };
  function cagg(s, a, f) { const k = condIdx(a, 0), v = flat(s); if (isErr(k)) return k; if (k.length !== v.length) return VAL; const o = []; for (let i = 0; i < k.length; i++) if (k[i]) { if (isErr(v[i])) return v[i]; if (typeof v[i] === "number") o.push(v[i]); } const r = f(o); return typeof r === "number" ? r10(r) : r; }
  const LAZY = new Set(["IF", "IFS", "IFERROR", "IFNA", "LET", "SWITCH", "ROW", "COLUMN", "SUBTOTAL"]);
  const TAKES_ERR = new Set(["ISNA", "ISERROR", "ISNUMBER", "ISTEXT", "ISBLANK", "COUNT", "COUNTA", "COUNTIF", "COUNTIFS"]);

  function evaluate(ast, ctx) {
    const E = n => evaluate(n, ctx);
    switch (ast.k) {
      case "lit": return ast.v;
      case "omit": return undefined;
      case "ref": { let g = ctx.get, last = ast.r2; if (ast.sh || !last) { const o = ctx.sheet && ctx.sheet(ast.sh); if (ast.sh && !o) return REF; if (ast.sh) g = o.get; if (!last) { if (!o) throw new Unsupported("A:A"); last = o.rows; } } if (ast.c1 === ast.c2 && ast.r1 === ast.r2) return g(ast.c1, ast.r1); const o = []; for (let r = ast.r1; r <= last; r++) { const w = []; for (let c = ast.c1; c <= ast.c2; c++) w.push(g(c, r)); o.push(w); } return o; }
      case "spill": { const v = ctx.arr && ctx.arr(ast.c, ast.r); return v || REF; }
      case "tb": { const t = ctx.table && ctx.table(ast.tb); if (!t) return ctx.table ? REF : NAME; const g = t.get, j = ast.v === "" ? -1 : t.cols.findIndex(x => String(x).toLowerCase() === ast.v.toLowerCase()); if (ast.v !== "" && j < 0) return REF; const c1 = j < 0 ? t.c1 : t.c1 + j, c2 = j < 0 ? t.c2 : c1; if (ast.at) return ctx.at.r > t.r1 && ctx.at.r <= t.r2 ? g(c1, ctx.at.r) : VAL; const o = []; for (let r = ast.part === "#Headers" || ast.part === "#All" ? t.r1 : t.r1 + 1; r <= (ast.part === "#Headers" ? t.r1 : t.r2); r++) { const w = []; for (let c = c1; c <= c2; c++) w.push(g(c, r)); o.push(w); } return o.length === 1 && o[0].length === 1 ? o[0][0] : o; }
      case "name": if (ctx.names && ast.n in ctx.names) return ctx.names[ast.n]; return NAME;
      case "neg": return map1(E(ast.a), v => { const n = num(v); return isErr(n) ? n : -n; });
      case "pct": return map1(E(ast.a), v => { const n = num(v); return isErr(n) ? n : n / 100; });
      case "bin": return map2(E(ast.a), E(ast.b), (x, y) => binop(ast.o, x, y));
      case "fn": {
        const a = ast.args, n = ast.n, need = (lo, hi) => { if (a.length < lo || a.length > hi) throw new SyntaxErr("args " + n + " " + lo + (hi > lo ? "–" + (hi > 20 ? "…" : hi) : "")); };
        if (LAZY.has(n)) {
          if (n === "IF") { need(2, 3); const c = E(a[0]); if (isArr(c)) { const y = E(a[1]), z = a[2] ? E(a[2]) : false; return map2(map2(c, y, (p, q) => [p, q]), z, (pq, w) => { const b = bool(pq[0]); return isErr(b) ? b : b ? pq[1] : w; }); } const b = bool(c); return isErr(b) ? b : b ? E(a[1]) : a[2] ? E(a[2]) ?? 0 : false; }
          if (n === "IFS") { need(2, 40); for (let i = 0; i + 1 < a.length; i += 2) { const b = bool(E(a[i])); if (isErr(b)) return b; if (b) return E(a[i + 1]); } return NA; }
          if (n === "SWITCH") { need(3, 40); const v = E(a[0]); let i = 1; for (; i + 1 < a.length; i += 2) if (cmp(v, E(a[i])) === 0) return E(a[i + 1]); return i < a.length ? E(a[i]) : NA; }
          if (n === "IFERROR" || n === "IFNA") { need(2, 2); const t = v => isErr(v) && (n === "IFERROR" || v.code === "#N/A"), v = E(a[0]); return isArr(v) ? map2(v, E(a[1]), (x, y) => t(x) ? y : x) : t(v) ? E(a[1]) : v; }
          if (n === "LET") { need(3, 41); if (a.length % 2 === 0) throw new SyntaxErr("args LET"); const names = Object.assign({}, ctx.names); const c2 = Object.assign({}, ctx, { names }); for (let i = 0; i + 1 < a.length; i += 2) { if (a[i].k !== "name") throw new SyntaxErr("LET name"); names[a[i].n] = evaluate(a[i + 1], c2); } return evaluate(a[a.length - 1], c2); }
          if (n === "SUBTOTAL") { need(2, 2); const k = num(E(a[0])) % 100, r = a[1]; if (r.k !== "ref") throw new Unsupported("SUBTOTAL"); const v = []; for (let y = r.r1; y <= r.r2; y++) if (!ctx.hidden || !ctx.hidden(y)) for (let x = r.c1; x <= r.c2; x++) v.push([ctx.get(x, y)]); const f = { 9: "SUM", 1: "AVERAGE", 2: "COUNT", 3: "COUNTA", 4: "MAX", 5: "MIN" }[k]; if (!f) throw new Unsupported("SUBTOTAL " + k); return v.length ? FN[f][2](v) : 0; }
          if (!a.length) return n === "ROW" ? ctx.at.r : ctx.at.c; if (a[0].k !== "ref") return VAL; return n === "ROW" ? a[0].r1 : a[0].c1;
        }
        const F = Object.prototype.hasOwnProperty.call(FN, n) ? FN[n] : null; if (!F) { if (KNOWN.has(n)) throw new Unsupported(n); return NAME; }
        need(F[0], F[1]); const v = a.map(E);
        while (v.length && v[v.length - 1] === undefined) v.pop();
        if (!TAKES_ERR.has(n)) for (const x of v) if (isErr(x)) return x;
        const r = F[2](...v); return r === undefined ? null : r;
      }
    }
  }
  const KNOWN = new Set("GETPIVOTDATA OFFSET INDIRECT REDUCE LAMBDA MAP BYROW PMT NPV IRR FORECAST TREND RAND RANDBETWEEN TODAY NOW CELL HLOOKUP LOOKUP TEXTSPLIT WORKDAY PIVOTBY GROUPBY VAR.S Z.TEST T.TEST CONFIDENCE.NORM AVERAGEA HYPERLINK DROP DATEDIF AGGREGATE CONCATENATE".split(" "));

  // ---------- a sheet ----------
  class Sheet {
    constructor(cells, book, name) { this.book = book || null; this.name = name || ""; this.cells = Object.assign({}, cells); for (const k in this.cells) if (this.cells[k] == null || this.cells[k] === "") delete this.cells[k]; this.hiddenRows = new Set(); this.calc(); }
    set(a, v) { if (v === "" || v == null) delete this.cells[a]; else this.cells[a] = v; this.calc(); }
    static raw(v) { if (typeof v !== "string") return v; if (v[0] === "'") return v.slice(1); if (/^[-+]?\d+(\.\d+)?$/.test(v.trim()) && !/^0\d/.test(v.trim())) return +v; if (/^(true|false)$/i.test(v)) return /^t/i.test(v); return v; }
    calc() {
      const S = this; S.vals = {}; S.spill = {}; S.problems = {}; const state = {};
      const get = (c, r) => { const a = addr(c, r); if (a in S.cells) return ev(a); return a in S.spill ? S.spill[a] : null; };
      function ev(a) {
        if (a in S.vals) return S.vals[a]; const x = S.cells[a];
        if (typeof x !== "string" || x[0] !== "=" || x.length < 2) return (S.vals[a] = Sheet.raw(x));
        if (state[a]) return CIRC; state[a] = 1; let v; const m = /^([A-Z]+)(\d+)$/.exec(a), at = { c: colNum(m[1]), r: +m[2] };
        try { v = evaluate(parse(x), { get, at, hidden: r => S.hiddenRows.has(r), arr: (c, r) => { get(c, r); return S.vals["#" + addr(c, r)] || null; }, sheet: n => S.book ? S.book.look(n, S) : n ? null : { get, rows: S.maxRow() }, table: n => S.book ? S.book.table(n, S, at) : null }); if (v === undefined) v = null; }
        catch (e) { if (!(e instanceof Unsupported || e instanceof SyntaxErr)) throw e; S.problems[a] = e; v = e instanceof Unsupported ? new Err("#未支持") : new Err("#语法"); }
        if (isArr(v)) {
          if (v.length === 1 && v[0].length === 1) v = v[0][0];
          else { let block = false; v.forEach((r, i) => r.forEach((_, j) => { if ((i || j) && addr(at.c + j, at.r + i) in S.cells) block = true; })); if (block) v = SPILL; else { v.forEach((r, i) => r.forEach((q, j) => { if (i || j) S.spill[addr(at.c + j, at.r + i)] = q; })); S.vals["#" + a] = v; v = v[0][0]; } }
        }
        if (v == null) v = 0; state[a] = 0; return (S.vals[a] = v);
      }
      const F = Object.keys(S.cells); S.get = get;
      F.forEach(ev);
      if (Object.keys(S.spill).length) { const keep = S.spill; S.vals = {}; S.problems = {}; S.spill = keep; F.forEach(ev); }
    }
    maxRow() { return Math.max(1, ...Object.keys(this.cells).map(a => +/\d+$/.exec(a)[0])); }
    value(a) { return a in this.vals ? this.vals[a] : a in this.spill ? this.spill[a] : null; }
    array(a) { return this.vals["#" + a] || null; }
  }
  // several worksheets that can point at each other.  sheets: {name: cells}, tables: {name: {sheet, c1, r1, c2, r2}}
  class Book {
    constructor(sheets, tables) { this.raw = sheets; this.tb = tables || {}; this.s = {}; this.calc(); }
    find(n) { const k = Object.keys(this.raw).find(x => x.toLowerCase() === String(n).toLowerCase()); return k === undefined ? null : k; }
    calc() { this.s = {}; this.wip = {}; for (const n of Object.keys(this.raw)) this.open(n); }
    open(n) { if (this.s[n]) return this.s[n]; if (this.wip[n]) return this.wip[n]; const me = this, sh = Object.create(Sheet.prototype); this.wip[n] = sh; sh.book = me; sh.name = n; sh.hiddenRows = new Set(); sh.cells = {}; const c = this.raw[n]; for (const k in c) if (c[k] != null && c[k] !== "") sh.cells[k] = c[k]; sh.calc(); this.s[n] = sh; return sh; }

    look(n, from) { if (!n) return { get: from.get, rows: from.maxRow() }; const k = this.find(n); if (k == null) return null; const sh = this.open(k); return { get: (c, r) => sh.get ? sh.get(c, r) : sh.cells[addr(c, r)] ?? null, rows: sh.maxRow() }; }
    table(n, from, at) { const me = this, k = n ? Object.keys(me.tb).find(x => x.toLowerCase() === n.toLowerCase()) : Object.keys(me.tb).find(x => { const t = me.tb[x]; return t.sheet === from.name && at.r >= t.r1 && at.r <= t.r2 && at.c >= t.c1 && at.c <= t.c2 + 12; }); if (!k) return null; const t = me.tb[k], l = me.look(t.sheet === from.name ? "" : t.sheet, from); let c2 = t.c2; while (l.get(c2 + 1, t.r1) != null && l.get(c2 + 1, t.r1) !== "") c2++; return { get: l.get, c1: t.c1, r1: t.r1, c2, r2: t.r2, cols: Array.from({ length: c2 - t.c1 + 1 }, (_, i) => l.get(t.c1 + i, t.r1)) }; }
    set(n, a, v) { if (v === "" || v == null) delete this.raw[n][a]; else this.raw[n][a] = v; this.calc(); }
    value(n, a) { return this.s[n].value(a); }
  }
  function show(v, fmt) {
    if (v == null) return ""; if (isErr(v)) return v.code; if (typeof v === "boolean") return v ? "TRUE" : "FALSE"; if (typeof v !== "number") return String(v);
    if (fmt === "date") return text(v, "yyyy-mm-dd"); if (fmt === "money") return round(v, 2).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ","); if (fmt === "pct") return r10(round(v * 100, 2)) + "%"; return String(r10(round(v, 6)));
  }
  // move the references of a copied formula: $ keeps that part still
  function shift(f, dc, dr) {
    if (typeof f !== "string" || f[0] !== "=") return f; let T; try { T = tokenize(f.slice(1)); } catch (e) { return f; }
    let out = "", i = 0; const src = f.slice(1);
    for (const t of T) if (t.t === "cols") { out += src.slice(i, t.s) + (t.a1 ? "$" : "") + colName(Math.max(1, t.a1 ? t.c1 : t.c1 + dc)) + ":" + (t.a2 ? "$" : "") + colName(Math.max(1, t.a2 ? t.c2 : t.c2 + dc)); i = t.e; } else if (t.t === "ref") { const c = t.ac ? t.c : t.c + dc, r = t.ar ? t.r : t.r + dr; out += src.slice(i, t.s) + (c < 1 || r < 1 ? "#REF!" : (t.ac ? "$" : "") + colName(c) + (t.ar ? "$" : "") + r); i = t.e; }
    return "=" + out + src.slice(i);
  }
  const F4 = [[1, 1], [0, 1], [1, 0], [0, 0]];
  function cycleRef(f, caret) {
    let T; try { T = tokenize(f.slice(1)); } catch (e) { return null; }
    const t = T.find(x => x.t === "ref" && x.s + 1 <= caret && caret <= x.e + 1); if (!t) return null;
    const k = t.ac && t.ar ? 1 : !t.ac && t.ar ? 2 : t.ac ? 3 : 0, n = F4[k], s = (n[0] ? "$" : "") + colName(t.c) + (n[1] ? "$" : "") + t.r;
    return { text: f.slice(0, t.s + 1) + s + f.slice(t.e + 1), caret: t.s + 1 + s.length };
  }
  function refs(f) {
    if (typeof f !== "string" || f[0] !== "=") return []; const src = f.slice(1), o = []; const re = /"[^"]*"?|(\$?[A-Za-z]{1,3}\$?[1-9]\d*)(?::(\$?[A-Za-z]{1,3}\$?[1-9]\d*))?(?![A-Za-z0-9_.(])/g; let m;
    while ((m = re.exec(src))) { if (!m[1] || /[A-Za-z0-9_.$]/.test(src[m.index - 1] || "")) continue; const p = x => { const q = /([A-Za-z]+)\$?(\d+)/.exec(x.replace(/^\$/, "")); return { c: colNum(q[1]), r: +q[2] }; }, a = p(m[1]), b = m[2] ? p(m[2]) : a; o.push({ s: m.index + 1, e: m.index + 1 + m[0].length, text: m[0], c1: Math.min(a.c, b.c), c2: Math.max(a.c, b.c), r1: Math.min(a.r, b.r), r2: Math.max(a.r, b.r) }); }
    return o;
  }
  // which function and argument is the caret in
  function callAt(f, caret) { const st = []; let q = false; for (let i = 0; i < Math.min(caret, f.length); i++) { const c = f[i]; if (c === '"') q = !q; if (q) continue; if (c === "(") { const m = /([A-Za-z][A-Za-z0-9_.]*)$/.exec(f.slice(0, i)); st.push({ fn: m ? m[1].toUpperCase() : "", arg: 0 }); } else if (c === ")") st.pop(); else if (c === "," && st.length) st[st.length - 1].arg++; } return st.reverse().find(x => x.fn) || null; }
  const usesFn = (f, name) => new RegExp("(^|[^A-Za-z0-9_.])" + name.replace(".", "\\.") + "\\s*\\(", "i").test(String(f).replace(/"[^"]*"/g, ""));
  const same = (a, b, tol) => { if (isErr(a) || isErr(b)) return isErr(a) && isErr(b) && a.code === b.code; if (a == null) a = ""; if (b == null) b = ""; if (typeof a === "number" && typeof b === "number") return Math.abs(a - b) <= (tol == null ? 0.005 : tol); return typeof a === typeof b && a === b; };
  return { parse, evaluate, Sheet, Book, show, shift, cycleRef, refs, callAt, usesFn, same, colName, colNum, addr, serial, text, isErr, Err, Unsupported, SyntaxErr, functions: () => Object.keys(FN).concat([...LAZY]).sort(),
    calc: (f, names) => { const n = {}; for (const k in names || {}) n[k.toUpperCase()] = names[k]; return evaluate(parse(f), { get: () => null, names: n, at: { c: 1, r: 1 } }); } };
});
