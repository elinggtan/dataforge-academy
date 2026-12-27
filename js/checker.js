/* DataForge Academy - answer checker (JavaScript port of tools/check_answer.py v2).
 * Same rules as the reference checker: compares structure, keys, typed values, blank semantics, row counts and
 * order; never compares formula text; never throws on learner input (every problem becomes a located message).
 * Works in the browser (window.DFChecker) and in Node (module.exports) so it can be tested against the
 * package's 475 reference answers and 15 regression cases.
 */
(function (root) {
  "use strict";

  // ---------- Python-compatible helpers ----------
  var PY_WS = "\t\n\u000b\f\r\u001c\u001d\u001e\u001f \u0085\u00a0\u1680\u2000\u2001\u2002\u2003\u2004\u2005\u2006\u2007\u2008\u2009\u200a\u2028\u2029\u202f\u205f\u3000";
  function isWs(ch) { return PY_WS.indexOf(ch) >= 0; }
  function strip(s) {
    var a = 0, b = s.length;
    while (a < b && isWs(s[a])) a++;
    while (b > a && isWs(s[b - 1])) b--;
    return s.slice(a, b);
  }
  function lower(s) { return s.toLowerCase(); }
  function upper(s) { return s.toUpperCase(); }

  // Map any Unicode decimal digit to ASCII (Python's \d and Decimal() accept them).
  var ND = /\p{Nd}/u;
  function asciiDigits(s) {
    var out = "";
    for (var ch of s) {
      if (ch >= "0" && ch <= "9") { out += ch; continue; }
      if (ND.test(ch)) {
        var cp = ch.codePointAt(0), start = cp;
        while (start > 0 && ND.test(String.fromCodePoint(start - 1)) && cp - start < 100) start--;
        out += String((cp - start) % 10);
      } else out += ch;
    }
    return out;
  }

  // ---------- exact decimals (BigInt mantissa + scale) ----------
  function dec(str) { // str: optional sign, ascii digits, optional '.'
    var neg = false, s = str;
    if (s[0] === "+" || s[0] === "-") { neg = s[0] === "-"; s = s.slice(1); }
    var p = s.indexOf("."), ip = p < 0 ? s : s.slice(0, p), fp = p < 0 ? "" : s.slice(p + 1);
    var m = BigInt((ip + fp) || "0");
    return { m: neg ? -m : m, s: fp.length };
  }
  function neg(d) { return { m: -d.m, s: d.s }; }
  function align(a, b) {
    var s = Math.max(a.s, b.s);
    return [a.m * 10n ** BigInt(s - a.s), b.m * 10n ** BigInt(s - b.s), s];
  }
  function cmp(a, b) { var x = align(a, b); return x[0] < x[1] ? -1 : x[0] > x[1] ? 1 : 0; }
  function isIntegral(d) { return d.m % 10n ** BigInt(d.s) === 0n; }
  function absDiffLE(a, b, tol) { // |a-b| <= tol
    var x = align(a, b), diff = x[0] - x[1]; if (diff < 0n) diff = -diff;
    return cmp({ m: diff, s: x[2] }, tol) <= 0;
  }
  // normalized canonical form: digits without trailing zeros + exponent (like Decimal.normalize)
  function normParts(d) {
    var m = d.m < 0n ? -d.m : d.m, e = -d.s, sign = d.m < 0n ? "-" : "";
    if (m === 0n) return { sign: "", digits: "0", exp: 0 };
    var ds = m.toString();
    while (ds.length > 1 && ds[ds.length - 1] === "0") { ds = ds.slice(0, -1); e++; }
    return { sign: sign, digits: ds, exp: e };
  }
  function canon(d) { var p = normParts(d); return p.sign + p.digits + "e" + p.exp; }
  function pyStrNormalized(d) { // str(Decimal(x).normalize())
    var p = normParts(d), n = p.digits.length, adj = n - 1 + p.exp;
    if (p.exp <= 0 && adj >= -6) {
      if (p.exp === 0) return p.sign + p.digits;
      var k = -p.exp;
      if (k >= n) return p.sign + "0." + "0".repeat(k - n) + p.digits;
      return p.sign + p.digits.slice(0, n - k) + "." + p.digits.slice(n - k);
    }
    return p.sign + p.digits[0] + (n > 1 ? "." + p.digits.slice(1) : "") + "E" + (adj >= 0 ? "+" : "") + adj;
  }

  // ---------- strict number parser ----------
  var NUM_RE = /^[+-]?(\p{Nd}{1,3}(,\p{Nd}{3})+|\p{Nd}+)(\.\p{Nd}+)?$|^[+-]?\.\p{Nd}+$/u;
  var LOOSE_RE = /^[+-]?[\p{Nd},]+(\.\p{Nd}+)?$/u;
  var CURRENCY = ["USD", "AUD", "SGD", "MYR", "HKD", "GBP", "EUR", "JPY", "PHP", "INR", "$", "A$", "S$", "RM"];
  var CURRENCY_SORTED = CURRENCY.map(function (c, i) { return [c, i]; })
    .sort(function (a, b) { return b[0].length - a[0].length || a[1] - b[1]; }).map(function (x) { return x[0]; });
  var NUMERIC = ["integer", "decimal", "money", "percent"];

  function Bad(msg) { this.msg = msg; }

  function parseNumber(raw, ctype) {
    ctype = ctype || "decimal";
    var s = strip(raw).split("\u2212").join("-").split("\u00a0").join("").split(" ").join("");
    if (s === "") throw new Bad("空白");
    if (s[0] === "#") throw new Bad("「" + s + "」是表格错误值，不是数字；先修好公式再导出");
    var isNeg = false;
    if (s[0] === "(" && s[s.length - 1] === ")") { isNeg = true; s = s.slice(1, -1); }
    for (var i = 0; i < CURRENCY_SORTED.length; i++) {
      var c = CURRENCY_SORTED[i], forms = [c, "-" + c, "+" + c];
      for (var j = 0; j < 3; j++) {
        if (upper(s).startsWith(forms[j])) {
          var f = forms[j];
          s = (f[0] === "+" || f[0] === "-" ? f[0] : "") + s.slice(f.length);
          break;
        }
      }
    }
    if (ctype === "percent" && s.endsWith("%")) s = s.slice(0, -1);
    var low = lower(s).replace(/^[+-]+/, "");
    if (["nan", "inf", "infinity", "-inf"].indexOf(low) >= 0) throw new Bad("「" + raw + "」不是有限的数字");
    if (low.indexOf("e") >= 0) throw new Bad("「" + raw + "」用了科学计数法；请写出完整数字");
    if (!NUM_RE.test(s)) {
      if (LOOSE_RE.test(s)) throw new Bad("「" + raw + "」的千分位逗号位置不对（应三位一组，例如 1,250.00）");
      throw new Bad("「" + raw + "」不是数字");
    }
    var v = dec(asciiDigits(s.split(",").join("")));
    if (isNeg) v = neg(v);
    if (ctype === "integer" && !isIntegral(v)) throw new Bad("「" + raw + "」必须是整数");
    return v;
  }
  function tryNum(v, t) { try { return parseNumber(v, t); } catch (e) { if (e instanceof Bad) return null; throw e; } }

  // ---------- CSV reader (Python csv module, excel dialect, non-strict) ----------
  function splitLines(text) { // universal newlines, keeping terminators (like newline='')
    var lines = [], start = 0, i = 0, n = text.length;
    while (i < n) {
      var ch = text[i];
      if (ch === "\n") { lines.push(text.slice(start, i + 1)); start = i + 1; i++; }
      else if (ch === "\r") {
        if (i + 1 < n && text[i + 1] === "\n") { lines.push(text.slice(start, i + 2)); start = i + 2; i += 2; }
        else { lines.push(text.slice(start, i + 1)); start = i + 1; i++; }
      } else i++;
    }
    if (start < n) lines.push(text.slice(start));
    return lines;
  }
  function parseCsv(text) {
    var lines = splitLines(text), records = [], li = 0;
    var START_RECORD = 0, START_FIELD = 1, IN_FIELD = 2, IN_Q = 3, Q_IN_Q = 4, EAT_CRNL = 5;
    while (li < lines.length) {
      var fields = [], field = "", fieldLen = 0, state = START_RECORD;
      var save = function () { fields.push(field); field = ""; fieldLen = 0; };
      var add = function (c) { field += c; fieldLen++; };
      while (true) {
        if (li >= lines.length) { // end of input inside a record
          if (fieldLen !== 0 || state === IN_Q) { save(); records.push(fields); }
          return records;
        }
        var line = lines[li++], chars = Array.from(line);
        chars.push(null); // EOL marker
        for (var k = 0; k < chars.length; k++) {
          var c = chars[k], eol = c === null, nl = c === "\n" || c === "\r";
          switch (state) {
            case START_RECORD:
              if (eol) break;
              if (nl) { state = EAT_CRNL; break; }
              state = START_FIELD;
            /* falls through */
            case START_FIELD:
              if (nl || eol) { save(); state = eol ? START_RECORD : EAT_CRNL; }
              else if (c === '"') state = IN_Q;
              else if (c === ",") save();
              else { add(c); state = IN_FIELD; }
              break;
            case IN_FIELD:
              if (nl || eol) { save(); state = eol ? START_RECORD : EAT_CRNL; }
              else if (c === ",") { save(); state = START_FIELD; }
              else add(c);
              break;
            case IN_Q:
              if (eol) break;
              if (c === '"') state = Q_IN_Q; else add(c);
              break;
            case Q_IN_Q:
              if (c === '"') { add(c); state = IN_Q; }
              else if (c === ",") { save(); state = START_FIELD; }
              else if (nl || eol) { save(); state = eol ? START_RECORD : EAT_CRNL; }
              else { add(c); state = IN_FIELD; }
              break;
            case EAT_CRNL:
              if (nl) break;
              if (eol) { state = START_RECORD; break; }
              throw new Error("new-line character seen in unquoted field");
          }
        }
        if (state === START_RECORD) { records.push(fields); break; }
      }
    }
    return records;
  }

  function decodeBytes(bytes) {
    if (typeof bytes === "string") return bytes.charCodeAt(0) === 0xfeff ? bytes.slice(1) : bytes;
    var td = new TextDecoder("utf-8", { fatal: true, ignoreBOM: false });
    return td.decode(bytes); // strips a leading BOM (utf-8-sig)
  }

  // input: string (already text) or Uint8Array/ArrayBuffer of bytes
  function readCsv(input) {
    var probs = [], text;
    try { text = decodeBytes(input instanceof ArrayBuffer ? new Uint8Array(input) : input); }
    catch (e) { return [[], [], ["文件不是 UTF-8 编码（请另存为「CSV UTF-8」）"]]; }
    var raw;
    try { raw = parseCsv(text); } catch (e) { return [[], [], ["文件不是有效的 CSV：" + e.message]]; }
    if (!raw.length) return [[], [], ["文件是空的"]];
    var header = raw[0].map(strip);
    while (header.length && header[header.length - 1] === "" && raw.slice(1).every(function (r) {
      return r.length < header.length || (r.length >= header.length ? r[header.length - 1] : "") === "";
    })) header.pop();
    var seen = {};
    header.forEach(function (h, i) {
      if (h === "") probs.push("表头第 " + (i + 1) + " 列是空的");
      else if (Object.prototype.hasOwnProperty.call(seen, lower(h))) probs.push("表头「" + h + "」重复出现在第 " + (seen[lower(h)] + 1) + " 列和第 " + (i + 1) + " 列");
      else seen[lower(h)] = i;
    });
    var rows = [];
    for (var n = 2; n <= raw.length; n++) {
      var r = raw[n - 1];
      if (!r.some(function (c) { return strip(c) !== ""; })) continue;
      var extra = r.slice(header.length).filter(function (c) { return strip(c) !== ""; });
      if (extra.length) probs.push("文件第 " + n + " 行有 " + r.length + " 个单元格，但表头只有 " + header.length + " 列（多出：" + JSON.stringify(extra.slice(0, 3)) + "）");
      if (r.length < header.length) probs.push("文件第 " + n + " 行只有 " + r.length + " 个单元格，表头有 " + header.length + " 列");
      var cells = r.slice(0, header.length).map(strip);
      while (cells.length < header.length) cells.push("");
      if (cells.map(lower).join("\u0000") === header.map(lower).join("\u0000") && cells.length === header.length) {
        probs.push("文件第 " + n + " 行重复了表头"); continue;
      }
      rows.push([n, cells]);
    }
    return [header, rows, probs];
  }

  // ---------- column specs ----------
  function inferSpec(col, values) {
    var vals = values.filter(function (v) { return v !== ""; });
    if (["_statement", "_note", "_reason", "symptom", "_comment"].some(function (e) { return col.endsWith(e); }))
      return { type: "free_text", assessment: "manual" };
    var isnum = function (v) { return tryNum(v) !== null; };
    if (vals.length && vals.every(function (v) { return /^0\p{Nd}+$/u.test(v); })) return { type: "id", width: Array.from(vals[0]).length };
    if (vals.length && vals.every(isnum)) {
      if (vals.every(function (v) { return v.indexOf(".") < 0; })) return { type: "integer" };
      return { type: "decimal" };
    }
    if (vals.length && vals.some(isnum)) return { type: "mixed" };
    return { type: "code" };
  }
  function specFor(task, col, expValues) {
    var s = (task.expectedSchema || {})[col];
    if (s && typeof s === "object" && s.type) return s;
    return inferSpec(col, expValues);
  }
  function normKey(v, spec) {
    var t = spec.type || "code";
    if (NUMERIC.indexOf(t) >= 0) {
      var d = tryNum(v, t);
      if (d) return { k: "n", d: d, c: "n:" + canon(d), show: pyStrNormalized(d) };
      return { k: "t", v: v, c: "t:" + v, show: v };
    }
    if (t === "id" || spec.case === "sensitive") return { k: "t", v: v, c: "t:" + v, show: v };
    var lv = lower(v);
    return { k: "t", v: lv, c: "t:" + lv, show: lv };
  }
  function keyOf(parts) { return parts.map(function (p) { return p.c; }).join("\u0001"); }
  function keyCmp(a, b) { // tuple comparison like Python
    for (var i = 0; i < Math.min(a.length, b.length); i++) {
      var x = a[i], y = b[i];
      if (x.k !== y.k) return x.k < y.k ? -1 : 1;
      var r = x.k === "n" ? cmp(x.d, y.d) : (x.v < y.v ? -1 : x.v > y.v ? 1 : 0);
      if (r) return r;
    }
    return a.length - b.length;
  }

  function compare(a, b, spec, tolCents, ciDefault) {
    var t = spec.type || "code";
    var special = (spec.special || []).map(upper).concat(["N/A", "NOT FOUND"]);
    if (t === "free_text" || spec.assessment === "manual") return a !== "" ? null : "这一格是必填文字，不能留空";
    if (b === "") return a === "" ? null : "这里应留空（没有这个值），你填了「" + a + "」";
    if (a === "") return "留空了；空白不等于 0，请填写数值";
    if (NUMERIC.indexOf(t) >= 0 || t === "mixed") {
      if (special.indexOf(upper(b)) >= 0) return upper(strip(a)) === upper(b) ? null : "应为「" + b + "」";
      var pt = t === "mixed" ? "decimal" : t, vb, va;
      try { vb = parseNumber(b, pt); }
      catch (e) {
        if (!(e instanceof Bad)) throw e;
        if (t === "mixed") {
          var ok = (spec.case || "insensitive") === "insensitive" ? lower(a) === lower(b) : a === b;
          return ok ? null : "文字不一致";
        }
        return "参考值无法读取";
      }
      try { va = parseNumber(a, pt); } catch (e) { if (e instanceof Bad) return e.msg; throw e; }
      var tol = tolCents ? dec(String(tolCents)) : { m: 0n, s: 0 };
      tol = { m: tol.m, s: tol.s + 2 }; // cents -> units
      return absDiffLE(va, vb, tol) ? null : "数值不一致";
    }
    if (t === "id") {
      if (spec.width && Array.from(a).length !== spec.width) return "编号必须是 " + spec.width + " 位（保留前导零）";
      return a === b ? null : "数值不一致";
    }
    if (t === "yn") return upper(a) === upper(b) ? null : "数值不一致";
    var ci = (spec.case || (ciDefault ? "insensitive" : "sensitive")) === "insensitive";
    return (ci ? lower(a) === lower(b) : a === b) ? null : "内容不一致";
  }

  function diagnose(task, key, col, got) {
    var out = [];
    (task.valueDiagnostics || []).forEach(function (d) {
      if (d.column !== col) return;
      if ("key" in d) {
        var dk = d.key.map(function (x) { return lower(String(x)); }), kk = key.map(function (x) { return lower(String(x)); });
        if (dk.join("\u0000") !== kk.join("\u0000") || dk.length !== kk.length) return;
      }
      var same, g = tryNum(got), v = tryNum(String(d.value));
      if (g !== null && v !== null) same = cmp(g, v) === 0;
      else same = lower(strip(got)) === lower(strip(String(d.value)));
      if (same) out.push(d.message);
    });
    return out;
  }

  // task: full task object (with checks, expectedSchema, valueDiagnostics)
  // expected: CSV text of the reference answer; learner: CSV text or bytes
  function run(task, expected, learner) {
    var results = [];
    try {
      var E = readCsv(expected), eh = E[0], er = E[1];
      var expCols = {}, specs = {};
      eh.forEach(function (c, i) { expCols[c] = er.map(function (r) { return r[1][i]; }); });
      eh.forEach(function (c) { specs[c] = specFor(task, c, expCols[c]); });
      var G = readCsv(learner), gh = G[0], gr = G[1], gp = G[2];
      var gmap = {};
      gh.forEach(function (h, i) { if (h) gmap[lower(h)] = i; });
      var has = function (c) { return Object.prototype.hasOwnProperty.call(gmap, lower(c)); };
      var missing = eh.filter(function (c) { return !has(c) && specs[c].required !== false; });
      var sp = gp.slice();
      if (missing.length) sp.push("缺少必需的列：" + missing.join("、"));
      results.push({ check: "structure", status: sp.length ? "fail" : "pass", detail: sp.slice(0, 10),
        hint: sp.length ? "先修好文件格式：只有一行表头、列名不重复、每一行的单元格数一样。" : "" });
      if (sp.length && ((gp.length && !gr.length) || !gh.length)) return results;
      var cell = function (row, c) { return has(c) ? row[gmap[lower(c)]] : ""; };
      var erows = er.map(function (r) { var o = {}; eh.forEach(function (h, i) { o[h] = r[1][i]; }); return o; });
      var eget = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k) ? o[k] : ""; };
      var specOf = function (k) { return Object.prototype.hasOwnProperty.call(specs, k) ? specs[k] : { type: "code" }; };

      (task.checks || []).forEach(function (c) {
        var t = c.type, ok = true, detail = "";
        if (t === "columns") {
          var miss = c.required.filter(function (x) { return !has(x); });
          ok = !miss.length; detail = miss.length ? "缺少列：" + miss.join("、") : "";
        } else if (t === "row_count") {
          ok = gr.length === c.equals;
          detail = ok ? "" : "应有 " + c.equals + " 行数据（不含表头），你交了 " + gr.length + " 行";
        } else if (t === "keys") {
          var ks = c.key.map(specOf);
          var cnt = new Map(), shows = new Map();
          gr.forEach(function (x) {
            var parts = c.key.map(function (k, i) { return normKey(cell(x[1], k), ks[i]); }), kk = keyOf(parts);
            if (!cnt.has(kk)) { cnt.set(kk, []); shows.set(kk, parts.map(function (p) { return p.show; })); }
            cnt.get(kk).push(x[0]);
          });
          var ek = new Map();
          erows.forEach(function (e) {
            var parts = c.key.map(function (k, i) { return normKey(eget(e, k), ks[i]); });
            ek.set(keyOf(parts), parts.map(function (p) { return p.show; }));
          });
          var dup = [], extra = [], missK = [];
          cnt.forEach(function (rowsN, kk) {
            if (rowsN.length > 1) dup.push(shows.get(kk).join(" + ") + "（文件第 " + rowsN.join("、") + " 行）");
            if (!ek.has(kk)) extra.push(shows.get(kk).join(" + ") + "（文件第 " + rowsN[0] + " 行）");
          });
          ek.forEach(function (show, kk) { if (!cnt.has(kk)) missK.push(show.join(" + ")); });
          missK.sort();
          ok = !(dup.length || extra.length || missK.length);
          detail = ok ? "" : { duplicate_keys: dup.slice(0, 10), unexpected_keys: extra.slice(0, 10), missing_keys: missK.slice(0, 10) };
        } else if (t === "row_order_exact") {
          var seq = gr.map(function (x) { return cell(x[1], c.column); });
          ok = seq.length === c.expected.length && seq.every(function (v, i) { return v === c.expected[i]; });
          detail = ok ? "" : "顺序是 " + JSON.stringify(seq) + "，应为 " + JSON.stringify(c.expected);
        } else if (t === "values" || t === "text_values" || t === "text_values_case_sensitive") {
          var ks2 = c.key.map(specOf), em = new Map();
          erows.forEach(function (e) { em.set(keyOf(c.key.map(function (k, i) { return normKey(eget(e, k), ks2[i]); })), e); });
          var bad = [];
          gr.forEach(function (x) {
            var n = x[0], r = x[1];
            var parts = c.key.map(function (kk, i) { return normKey(cell(r, kk), ks2[i]); }), k = keyOf(parts);
            if (!em.has(k)) return;
            var erow = em.get(k);
            c.columns.forEach(function (col) {
              var spec = Object.assign({}, specOf(col));
              if (t === "text_values_case_sensitive") spec.case = "sensitive";
              if (t === "values" && ["code", "text", "id"].indexOf(spec.type) >= 0 && (c.numeric === undefined ? true : c.numeric)) spec.type = "mixed";
              var ciDef = c.case_insensitive === undefined ? t !== "text_values_case_sensitive" : c.case_insensitive;
              var why = compare(cell(r, col), eget(erow, col), spec, c.tolerance_cents || 0, ciDef);
              if (why) {
                var item = { file_row: n, key: parts.map(function (p) { return p.show; }), column: col, got: cell(r, col),
                  expected: eget(erow, col) || "(空白)", why: why };
                var dg = diagnose(task, item.key, col, cell(r, col));
                if (dg.length) item.diagnosis = dg;
                bad.push(item);
              }
            });
          });
          ok = !bad.length; detail = bad.slice(0, 10);
        } else if (t === "order") {
          var ks3 = c.by.map(specOf);
          var seq3 = gr.map(function (x) { return c.by.map(function (k, i) { return normKey(cell(x[1], k), ks3[i]); }); });
          ok = seq3.every(function (v, i) { return i === 0 || keyCmp(seq3[i - 1], v) <= 0; });
          detail = ok ? "" : "没有按 " + c.by.join("、") + " 排序";
        } else if (t === "blank_means") {
          var badRows = gr.filter(function (x) { return cell(x[1], c.column) === ""; }).map(function (x) { return x[0]; });
          ok = !badRows.length; detail = ok ? "" : "第 " + badRows.join("、") + " 行留空，这里必须写「" + c.value + "」";
        } else if (t === "rubric") {
          results.push({ check: t, status: "manual", detail: "按量规自评" });
          return;
        } else {
          results.push({ check: t, status: "manual", detail: "未知的检查类型「" + t + "」，不自动评分" });
          return;
        }
        results.push({ check: t, status: ok ? "pass" : "fail", detail: detail, hint: ok ? "" : (c.hint || "") });
      });
      var manualCols = eh.filter(function (col) { return specs[col].assessment === "manual" || specs[col].type === "free_text"; });
      if (manualCols.length) {
        var blank = [];
        gr.forEach(function (x) { manualCols.forEach(function (col) { if (has(col) && cell(x[1], col) === "") blank.push("文件第 " + x[0] + " 行「" + col + "」列"); }); });
        results.push({ check: "manual_columns_present", status: blank.length ? "fail" : "pass", detail: blank.slice(0, 10) });
        results.push({ check: "manual_columns", status: "manual", detail: "这些列按量规自评：" + manualCols.join("、") });
      }
    } catch (e) {
      results.push({ check: "internal", status: "fail", detail: "评分器无法处理这个文件（" + (e && e.name) + "）" });
    }
    return results;
  }

  function summarize(results) {
    var auto = results.filter(function (r) { return r.status === "pass" || r.status === "fail"; });
    var man = results.some(function (r) { return r.status === "manual"; });
    var a = !auto.length ? "none" : (auto.some(function (r) { return r.status === "fail"; }) ? "fail" : "pass");
    var label = a === "fail" ? "未通过" : (man ? "数值相符，文字待自评" : (a === "pass" ? "数值相符" : "待自评"));
    return { auto: a, manual: man ? "pending" : "none", label: label };
  }

  var api = { run: run, summarize: summarize, readCsv: readCsv, parseCsv: parseCsv, parseNumber: parseNumber, Bad: Bad };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.DFChecker = api;
})(typeof self !== "undefined" ? self : this);
