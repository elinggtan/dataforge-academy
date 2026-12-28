/* In-browser SQL (sql.js) and Python (Pyodide) practice consoles.
 * Both are marked 未实测 on the page: the package's SQL ran in SQLite 3.45 and its Python in desktop CPython 3.13.
 */
(function () {
  "use strict";
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  function loadScript(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = function () { rej(new Error("无法载入 " + src)); };
      document.head.appendChild(s);
    });
  }
  function csvCell(v) {
    v = v == null ? "" : String(v);
    return /[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
  }
  function toCsv(cols, rows) { return [cols].concat(rows).map(function (r) { return r.map(csvCell).join(","); }).join("\n") + "\n"; }
  function tableHtml(cols, rows, max) {
    max = max || 200;
    var h = "<table><thead><tr>" + cols.map(function (c) { return "<th>" + esc(c) + "</th>"; }).join("") + "</tr></thead><tbody>";
    rows.slice(0, max).forEach(function (r) { h += "<tr>" + r.map(function (c) { return "<td>" + esc(c) + "</td>"; }).join("") + "</tr>"; });
    h += "</tbody></table>";
    if (rows.length > max) h += '<p class="small mute" style="padding:0 8px">只显示前 ' + max + " 行，共 " + rows.length + " 行。</p>";
    return h;
  }

  // ---------- SQL ----------
  var sqlPromise = null;
  function getSql() {
    if (!sqlPromise) {
      sqlPromise = (window.initSqlJs ? Promise.resolve() : loadScript("vendor/sql-wasm.js")).then(function () {
        return window.initSqlJs({ locateFile: function (f) { return "vendor/" + f; } });
      });
      sqlPromise.catch(function () { sqlPromise = null; });
    }
    return sqlPromise;
  }

  function mountSql(el, ctx) {
    el.innerHTML =
      '<p>先载入资料，再写 SQL。这里用的是 SQLite，不用安装东西。</p>' +
      '<div class="row"><select id="sqlsrc" aria-label="选择数据"></select><button class="ghost" id="sqlload">载入资料</button></div>' +
      '<p class="small mute" id="sqlinfo">还没有资料。CSV 的每一栏都会先当成文字，文件名就是 Table（表）的名字。</p>' +
      (ctx.lessonId === "DF-B-L013" ? '<div class="row"><button class="ghost" id="sqlrecon">运行 recon.sql（课文用的 8 个视图）</button><span class="small mute">四个 CSV 载入为 prev_raw、curr_raw、approved、employees</span></div>' : "") +
      '<label for="sqltext">SQL</label><textarea id="sqltext" spellcheck="false" placeholder="SELECT name FROM sqlite_master WHERE type=\'table\';"></textarea>' +
      '<div class="row"><button class="primary" id="sqlrun">运行</button><select id="sqlto" aria-label="放进哪一题"></select><button class="ghost" id="sqluse" disabled>把结果放进这一题</button></div>' +
      '<div class="out" id="sqlout"></div>';
    var sources = ctx.sqlSources(); // [{label, kind:'sqlite'|'zip', url}]
    var srcSel = el.querySelector("#sqlsrc"), toSel = el.querySelector("#sqlto");
    srcSel.innerHTML = sources.map(function (s, i) { return '<option value="' + i + '">' + esc(s.label) + "</option>"; }).join("");
    toSel.innerHTML = ctx.csvTasks().map(function (t) { return '<option value="' + esc(t.id) + '">' + esc(t.label || t.id) + "</option>"; }).join("");
    var db = null, last = null;
    var draftKey = "sql:" + ctx.lessonId;
    var ta = el.querySelector("#sqltext");
    ta.value = ctx.getDraft(draftKey) || "";
    ta.addEventListener("input", function () { ctx.setDraft(draftKey, ta.value); });
    el.querySelector("#sqlload").onclick = function () {
      var s = sources[+srcSel.value], info = el.querySelector("#sqlinfo");
      if (!s) return;
      info.textContent = "正在载入…";
      Promise.all([getSql(), ctx.fetchBytes(s.url)]).then(function (r) {
        var SQL = r[0], bytes = r[1];
        if (db) db.close();
        if (s.kind === "sqlite") { db = new SQL.Database(new Uint8Array(bytes)); return null; }
        db = new SQL.Database();
        return window.JSZip.loadAsync(bytes).then(function (z) {
          var names = Object.keys(z.files).filter(function (n) { return /\.csv$/i.test(n) && !z.files[n].dir; });
          return Promise.all(names.map(function (n) { return z.files[n].async("string").then(function (t) { return [n, t]; }); }));
        }).then(function (files) {
          var rename = ctx.lessonId === "DF-B-L013" ? { previous: "prev_raw", current: "curr_raw" } : {};
          files.forEach(function (f) {
            // like the course: every column imported as TEXT, values exactly as in the file
            var rows = window.DFChecker.parseCsv(f[1].replace(/^\ufeff/, ""));
            if (!rows.length) return;
            var head = rows[0], data = rows.slice(1).filter(function (r) { return r.length === head.length; });
            var stem = f[0].split("/").pop().replace(/\.csv$/i, "");
            var tname = (rename[stem] || stem).replace(/[^A-Za-z0-9_]/g, "_");
            db.run('CREATE TABLE "' + tname + '" (' + head.map(function (h) { return '"' + h.replace(/"/g, '""') + '" TEXT'; }).join(",") + ")");
            var st = db.prepare('INSERT INTO "' + tname + '" VALUES (' + head.map(function () { return "?"; }).join(",") + ")");
            db.run("BEGIN");
            data.forEach(function (r) { st.run(r); });
            db.run("COMMIT"); st.free();
          });
        });
      }).then(function () {
        var t = db.exec("SELECT name FROM sqlite_master WHERE type IN ('table','view') ORDER BY name");
        info.textContent = "已载入：" + (t.length ? t[0].values.map(function (v) { return v[0]; }).join("、") : "（没有表）");
      }).catch(function (e) { info.textContent = "载入失败：" + e.message; });
    };
    var rb = el.querySelector("#sqlrecon");
    if (rb) rb.onclick = function () {
      var out = el.querySelector("#sqlout");
      if (!db) { out.innerHTML = "<pre>先按「载入资料」。</pre>"; return; }
      fetch("data/recon.sql").then(function (r) { return r.text(); }).then(function (q) {
        try { db.exec(q); var v = db.exec("SELECT name FROM sqlite_master WHERE type='view' ORDER BY name"); out.innerHTML = "<pre>已建立视图：" + esc(v.length ? v[0].values.map(function (x) { return x[0]; }).join("、") : "") + "</pre>"; }
        catch (e) { out.innerHTML = "<pre>错误：" + esc(e.message) + "</pre>"; }
      });
    };
    el.querySelector("#sqlrun").onclick = function () {
      var out = el.querySelector("#sqlout");
      if (!db) { out.innerHTML = '<pre>先按「载入资料」。</pre>'; return; }
      try {
        var res = db.exec(ta.value);
        if (!res.length) { out.innerHTML = "<pre>运行完成，没有返回行。</pre>"; last = null; }
        else { last = res[res.length - 1]; out.innerHTML = tableHtml(last.columns, last.values); }
        el.querySelector("#sqluse").disabled = !last;
      } catch (e) { out.innerHTML = "<pre>错误：" + esc(e.message) + "</pre>"; last = null; el.querySelector("#sqluse").disabled = true; }
    };
    el.querySelector("#sqluse").onclick = function () {
      if (!last) return;
      ctx.putSubmission(toSel.value, toCsv(last.columns, last.values));
    };
  }

  // ---------- Python ----------
  var pyPromise = null, pyStatus = null;
  var EXPORT_PY = null;
  function getPy(onMsg) {
    if (!pyPromise) {
      onMsg("正在准备 Python，第一次要等一下…");
      pyPromise = (window.loadPyodide ? Promise.resolve() : loadScript("vendor/pyodide/pyodide.js")).then(function () {
        return window.loadPyodide({ indexURL: new URL("vendor/pyodide/", location.href).href, packageBaseUrl: "https://cdn.jsdelivr.net/pyodide/v0.29.5/full/" });
      });
      pyPromise.catch(function () { pyPromise = null; });
    }
    return pyPromise;
  }

  function mountPy(el, ctx) {
    el.innerHTML =
      '<p>第一次打开要下载约 12 MB，之后会快很多。这一课的文件会放在 <code>/data/</code>。用到 <code>pandas</code> 时会再从网上下载，用不到就不需要。</p><p class="small">写 <code>from df_export import export_result</code>，就能把结果直接放进要交的题目。</p>' +
      '<div class="row"><button class="ghost" id="pyload">载入这一课的资料</button><span class="small mute" id="pyinfo"></span></div>' +
      '<label for="pytext">代码</label><textarea id="pytext" spellcheck="false" placeholder="print(\'hello\')"></textarea>' +
      '<div class="row"><button class="primary" id="pyrun">运行</button><label class="small" for="pyto">export_result 放进</label><select id="pyto"></select></div>' +
      '<div class="out"><pre id="pyout"></pre></div>';
    var toSel = el.querySelector("#pyto"), out = el.querySelector("#pyout"), info = el.querySelector("#pyinfo");
    toSel.innerHTML = ctx.csvTasks().map(function (t) { return '<option value="' + esc(t.id) + '">' + esc(t.label || t.id) + "</option>"; }).join("");
    var ta = el.querySelector("#pytext"), draftKey = "py:" + ctx.lessonId;
    ta.value = ctx.getDraft(draftKey) || "";
    ta.addEventListener("input", function () { ctx.setDraft(draftKey, ta.value); });
    var say = function (m) { info.textContent = m; };
    function prepare(py) {
      if (!EXPORT_PY) EXPORT_PY = ctx.exportHelperSource();
      return EXPORT_PY.then(function (src) {
        try { py.FS.mkdirTree("/home/pyodide"); } catch (e) { /* exists */ }
        py.FS.writeFile("/home/pyodide/df_export.py", src);
        window.dfExportResult = function (text, filename) {
          ctx.putSubmission(toSel.value, String(text));
        };
        return py;
      });
    }
    el.querySelector("#pyload").onclick = function () {
      getPy(say).then(prepare).then(function (py) {
        say("正在放入数据…");
        return Promise.all(ctx.zipUrls().map(function (u) {
          return ctx.fetchBytes(u).then(function (b) { return window.JSZip.loadAsync(b); }).then(function (z) {
            return Promise.all(Object.keys(z.files).filter(function (n) { return !z.files[n].dir; }).map(function (n) {
              return z.files[n].async("uint8array").then(function (data) {
                var p = "/data/" + n, dir = p.slice(0, p.lastIndexOf("/"));
                py.FS.mkdirTree(dir); py.FS.writeFile(p, data);
              });
            }));
          });
        })).then(function () {
          var listing = py.runPython("import os\n'\\n'.join(sorted(os.path.join(r,f)[6:] for r,_,fs in os.walk('/data') for f in fs))");
          say("数据已放在 /data/：" + String(listing).split("\n").length + " 个文件");
          out.textContent = "可用文件：\n" + listing;
        });
      }).catch(function (e) { say("载入失败：" + e.message); });
    };
    el.querySelector("#pyrun").onclick = function () {
      out.textContent = "正在准备 Python，好了就会运行…";
      getPy(say).then(prepare).then(function (py) {
        say("运行中…");
        var buf = [];
        py.setStdout({ batched: function (s) { buf.push(s); } });
        py.setStderr({ batched: function (s) { buf.push(s); } });
        return py.loadPackagesFromImports(ta.value).then(function () {
          if (/^\s*(import|from)\s+(pandas|numpy)/m.test(ta.value)) { try { py.runPython('import importlib.util as _u\nassert _u.find_spec("numpy")'); } catch (e) { throw new Error('pandas 没有下载成功'); } }
          try {
            py.runPython("import os, sys\nos.chdir('/home/pyodide')\nsys.path.insert(0,'/home/pyodide') if '/home/pyodide' not in sys.path else None");
            var r = py.runPython(ta.value);
            if (r !== undefined && r !== null) buf.push(String(r));
          } catch (e) { buf.push(String(e.message || e)); }
          out.textContent = buf.join("\n");
          say("完成");
        });
      }).catch(function (e) { say("没有跑成功：" + e.message + (/pandas|numpy|fetch|network|load/i.test(e.message) ? "。可能是网络断了，再按一次「运行」。不用 pandas 的话，改用 csv 也能做。" : "")); });
    };
  }

  window.DFRunners = { mountSql: mountSql, mountPy: mountPy, toCsv: toCsv, tableHtml: tableHtml, getSql: getSql, getPy: getPy };
})();
