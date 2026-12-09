(function () {
  "use strict";
  var D = window.HR, APP = document.getElementById("app");
  var LS = window.localStorage;
  function $(s) { return document.querySelector(s); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function norm(s) {
    return String(s || "").replace(/İ/g, "i").replace(/I/g, "ı").toLowerCase()
      .replace(/[çğıöşüâîû]/g, function (c) { return { "ç": "c", "ğ": "g", "ı": "i", "ö": "o", "ş": "s", "ü": "u", "â": "a", "î": "i", "û": "u" }[c]; });
  }
  function trn(x, d) { if (!isFinite(x)) return "–"; var s = x.toFixed(d == null ? 1 : d); if (s.indexOf(".") >= 0) s = s.replace(/0+$/, "").replace(/\.$/, ""); return s.replace(".", ","); }
  function num(v) { return parseFloat(String(v || "").replace(",", ".")); }

  // ---------- pediatri (upsell) ----------
  var q = new URLSearchParams(location.search);
  if (q.get("p")) { LS.setItem("gn_pk", q.get("p").replace(/[^a-z0-9]/gi, "")); history.replaceState(null, "", location.pathname + location.hash); }
  function cargarPedi(cb) {
    var k = LS.getItem("gn_pk");
    if (!k || D.PEDI) return cb();
    var s = document.createElement("script"); s.src = "pk-" + k + ".js";
    s.onload = function () { cb(); }; s.onerror = function () { LS.removeItem("gn_pk"); cb(); };
    document.head.appendChild(s);
  }

  // ---------- índice de búsqueda ----------
  var IDX = [];
  function construirIndice() {
    IDX = [];
    Object.keys(D.P).forEach(function (id) {
      var p = D.P[id];
      if (p.tip === "pedi" && !D.PEDI) return;
      var t = p.baslik || p.ad;
      IDX.push({ id: id, t: t, a: p.alan || "", n: norm(t), k: norm((p.anahtar || []).join(" ") + " " + (p.ticari || "") + " " + (p.ilaclar || []).join(" ")) });
    });
  }
  function buscar(txt) {
    var w = norm(txt).split(/\s+/).filter(Boolean);
    if (!w.length) return [];
    var r = [];
    IDX.forEach(function (x) {
      var sc = 0, hit = 0;
      w.forEach(function (t) {
        var s0 = sc;
        if (x.n.indexOf(t) === 0) sc += 6; else if (x.n.indexOf(" " + t) >= 0) sc += 5; else if (x.n.indexOf(t) >= 0) sc += 3;
        else if (x.k.indexOf(t) >= 0) sc += 2; else if (t.length >= 5 && (x.n + " " + x.k).indexOf(t.slice(0, 5)) >= 0) sc += 1;
        if (sc > s0) hit++;
      });
      if (hit && hit >= Math.ceil(w.length / 2)) r.push([hit * 100 + sc, x]);
    });
    r.sort(function (a, b) { return b[0] - a[0] || a[1].t.localeCompare(b[1].t, "tr"); });
    return r.slice(0, 40).map(function (z) { return z[1]; });
  }

  // ---------- favoritos / recientes ----------
  function getL(k) { try { return JSON.parse(LS.getItem(k) || "[]"); } catch (e) { return []; } }
  function setL(k, v) { LS.setItem(k, JSON.stringify(v)); }
  function reciente(id) { var r = getL("gn_rec").filter(function (x) { return x !== id; }); r.unshift(id); setL("gn_rec", r.slice(0, 8)); }

  // ---------- render helpers ----------
  function top(t, back) {
    return '<div class="top">' + (back ? '<button class="bk" onclick="history.back()">‹</button>' : '<span class="rx">℞</span>') + "<h1>" + esc(t) + "</h1>" +
      (back && back !== true ? back : "") + "</div>";
  }
  function ul(a, cls) { a = (a || []).filter(function (x) { return String(x).trim(); }); return a.length ? '<ul class="' + (cls || "") + '">' + a.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" : ""; }
  function lbl(t) { return '<div class="lbl">' + esc(t) + "</div>"; }
  function linea(n, s) {
    if (s.genel && !s.ilac) return '<div class="ln"><span class="n">' + n + "</span><div>" + esc(s.genel) + "</div></div>";
    var h = "<b>" + esc(s.ilac) + "</b>" + (s.sunum ? ' <span class="s">' + esc(s.sunum) + "</span>" : "");
    var dz = [s.doz, s.yol].filter(Boolean).join(" · ");
    if (dz) h += '<br><span class="dz">' + esc(dz) + "</span>";
    var k = [];
    if (s.hazirlama) k.push("<i>Приготвяне:</i> " + esc(s.hazirlama));
    if (s.hiz_siklik) k.push("<i>Скорост / честота:</i> " + esc(s.hiz_siklik));
    if (k.length) h += '<div class="k">' + k.join("<br>") + "</div>";
    if (s.not) h += '<div class="nt">⚠ ' + esc(s.not) + "</div>";
    return '<div class="ln"><span class="n">' + n + "</span><div>" + h + "</div></div>";
  }
  function tabla(t) {
    if (!t || !t.satirlar || !t.satirlar.length) return "";
    return (t.baslik ? lbl(t.baslik) : "") + '<div class="scroll"><table>' + (t.kolonlar && t.kolonlar.length ? "<tr>" + t.kolonlar.map(function (c) { return "<th>" + esc(c) + "</th>"; }).join("") + "</tr>" : "") +
      t.satirlar.map(function (r) { return "<tr>" + r.map(function (c) { return "<td>" + esc(c) + "</td>"; }).join("") + "</tr>"; }).join("") + "</table></div>";
  }
  function favBtn(id) { var f = getL("gn_fav").indexOf(id) >= 0; return '<button class="fav" data-fav="' + id + '">' + (f ? "★" : "☆") + "</button>"; }

  function vistaItem(id) {
    var p = D.P[id];
    if (!p) return vistaInicio();
    reciente(id);
    var h = top(p.baslik || p.ad, favBtn(id)) + '<div class="wrap" style="--ac:' + (p.renk || "#1B3A6B") + '"><div class="lbl" style="margin-top:4px">' + esc(p.alan || "") + "</div>";
    if (p.ozet) h += '<p class="ozet">' + esc(p.ozet) + "</p>";
    if (p.tip === "d") {
      h += '<div class="card"><div class="s">' + esc(p.sinif) + "</div><div>" + esc([p.ticari, p.sunum].filter(Boolean).join(" · ")) + "</div>" +
        '<table class="opt">' + (p.endikasyonlar || []).map(function (x) { return "<tr><td>" + esc(x.durum) + "</td><td>" + esc(x.doz) + "</td></tr>"; }).join("") + "</table>" +
        (p.hazirlama ? lbl("Приготвяне") + "<div>" + esc(p.hazirlama) + "</div>" : "") + (p.dikkat ? lbl("Внимание") + ul(p.dikkat) : "") +
        (p.izlem ? lbl("Мониторинг") + ul(p.izlem) : "") + (p.bobrek_karaciger ? lbl("Бъбрек / черен дроб") + "<div>" + esc(p.bobrek_karaciger) + "</div>" : "") + "</div>";
    } else if (p.tip === "c") {
      (p.bolumler || []).forEach(function (b) { h += lbl(b.baslik) + ul(b.maddeler, "chk"); });
      h += tabla(p.tablo);
      if (p.not) h += '<div class="red">' + esc(p.not) + "</div>";
    } else if (p.tip === "e") {
      h += lbl("Медикаменти") + "<div>" + esc((p.ilaclar || []).join(" · ")) + "</div>" + lbl("Механизъм") + "<div>" + esc(p.mekanizma) + "</div>" +
        lbl("Рискови фактори") + ul(p.risk_faktorleri) + '<div class="red">' + lbl("Симптоми") + ul(p.belirtiler) + "</div>" +
        lbl("Преди назначаване") + ul(p.yazmadan_once, "chk") + lbl("Първоначално поведение") + ul(p.ilk_mudahale) + lbl("Безопасна алтернатива") + ul(p.guvenli_alternatif);
    } else if (p.tip === "g") {
      h += lbl("Показания") + ul(p.endikasyon) + lbl("Противопоказания") + ul(p.kontrendikasyon) + (p.malzeme ? lbl("Консумативи") + "<div>" + esc(p.malzeme.join(" · ")) + "</div>" : "") +
        lbl("Стъпка по стъпка") + "<ol>" + (p.adimlar || []).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ol>" + tabla(p.tablo) +
        '<div class="red">' + lbl("Усложнения") + ul(p.komplikasyon) + "</div>" + lbl("След процедурата") + ul(p.sonrasi_order) + lbl("Практически съвети") + ul(p.ipuclari);
    } else {
      if (p.tani) h += lbl("Диагноза и тежест") + ul(p.tani);
      if (p.kirmizi_bayrak) h += '<div class="red">' + lbl("Червени флагове") + ul(p.kirmizi_bayrak) + "</div>";
      if (p.order) {
        var n = 0; h += '<div class="rx"><div class="h"><b>℞</b>ГОТОВО НАЗНАЧЕНИЕ</div>';
        p.order.forEach(function (g) { h += '<div class="g"><div class="gt">' + esc(g.grup) + "</div>"; (g.satirlar || []).forEach(function (s) { n++; h += linea(n, s); }); h += "</div>"; });
        h += "</div>";
      }
      if (p.secenekler && p.secenekler.length) h += lbl("Адаптиране според пациента") + '<table class="opt">' + p.secenekler.map(function (x) { return "<tr><td>" + esc(x.durum) + "</td><td>" + esc(x.metin) + "</td></tr>"; }).join("") + "</table>";
      if (p.takip) h += lbl("Проследяване") + ul(p.takip);
      if (p.dikkat) h += lbl("Внимание") + ul(p.dikkat);
      if (p.konsultasyon) h += lbl("Консултация и дежурен старши") + ul(p.konsultasyon);
    }
    if (p.kaynak) h += '<div class="src">Източник: ' + esc(p.kaynak) + " · Съобрази с вътреболничния протокол.</div>";
    return h + "</div>";
  }

  function lista(ids) {
    return '<div class="list">' + ids.map(function (i) { var p = D.P[i]; if (!p) return ""; return '<a href="#/p/' + i + '"><span class="dot" style="background:' + (p.renk || "#1B3A6B") + '"></span><div>' + esc(p.baslik || p.ad) + (p.alan ? "<small>" + esc(p.alan) + "</small>" : "") + '</div><span class="ar">›</span></a>'; }).join("") + "</div>";
  }

  function vistaInicio() {
    var h = top("Готови назначения") + '<div class="wrap"><div class="search"><input id="q" type="search" placeholder="Въведи заболяване, симптом или медикамент…" autocomplete="off"></div><div id="res"></div><div id="home">';
    h += '<div class="grid">';
    D.AREAS.forEach(function (a) { h += '<a class="tile" href="#/a/' + a.id + '"><div class="i">' + a.ico + "</div><b>" + esc(a.ad) + "</b><span>" + a.items.length + " теми</span></a>"; });
    h += '</div><h2 class="sec">Инструменти</h2><div class="grid">' +
      '<a class="tile gold" href="#/kart"><div class="i">⚖️</div><b>Дози според теглото</b><span>13 карти: БСИ и гърчове</span></a>' +
      '<a class="tile gold" href="#/hesap"><div class="i">🧮</div><b>Калкулатори</b><span>Инфузия, капки, концентрация, САН, CrCl</span></a>' +
      '<a class="tile" href="#/inf"><div class="i">💧</div><b>Инфузионни таблици</b><span>15 стандартни перфузора</span></a>' +
      '<a class="tile" href="#/fav"><div class="i">★</div><b>Любими</b><span>Отбелязани със звезда</span></a></div>';
    h += '<h2 class="sec">Бонуси</h2><div class="grid">';
    D.BON.forEach(function (b) { h += '<a class="tile" href="#/b/' + b.id + '"><div class="i">' + b.ico + "</div><b>" + esc(b.ad) + "</b><span>" + b.items.length + " теми</span></a>"; });
    if (D.PEDI) h += '<a class="tile gold" href="#/b/pedi"><div class="i">🧸</div><b>Педиатрични назначения за дежурство</b><span>' + D.PEDI.items.length + " таблици + дози според теглото</span></a>";
    h += "</div>";
    var rec = getL("gn_rec").filter(function (i) { return D.P[i]; });
    if (rec.length) h += '<h2 class="sec">Последно прегледани</h2>' + lista(rec.slice(0, 5));
    h += '<div class="foot">Справочно помагало с образователна цел; не заменя клиничната преценка и вътреболничните протоколи.<br>Лиценз: ' + esc(LS.getItem("gn_mail") || "") + ' · <a href="#/cikis">Изход</a></div>';
    return h + "</div></div>";
  }

  function vistaArea(id) {
    var a = D.AREAS.filter(function (x) { return x.id === id; })[0];
    var b = (D.BON.concat(D.PEDI ? [D.PEDI] : [])).filter(function (x) { return x.id === id; })[0];
    var o = a || b; if (!o) return vistaInicio();
    var extra = "";
    if (id === "girisim") extra = '<div class="list"><a href="#/inf"><span class="dot" style="background:#6D4C41"></span><div>Стандартни инфузионни таблици</div><span class="ar">›</span></a><a href="#/kart"><span class="dot" style="background:#6D4C41"></span><div>Карти за дозиране според теглото</div><span class="ar">›</span></a></div>';
    if (id === "pedi") extra = '<div class="list"><a href="#/pkg"><span class="dot" style="background:#00897B"></span><div><b>Педиатрични дози според теглото (3-40 kg)</b><small>Въведи теглото – всички спешни дози са готови</small></div><span class="ar">›</span></a></div>';
    return top(o.ad, true) + '<div class="wrap"><p class="ozet">' + esc(o.desc || "") + "</p>" + extra + lista(o.items) + "</div>";
  }

  function vistaKart() {
    var kg = LS.getItem("gn_kg") || "70";
    var h = top("Дози според теглото", true) + '<div class="wrap"><div class="kg"><span>Тегло на пациента</span><input id="kg" inputmode="decimal" value="' + esc(kg) + '"><span>kg</span></div><div id="kk"></div></div>';
    setTimeout(function () { var i = $("#kg"); function r() { LS.setItem("gn_kg", i.value); $("#kk").innerHTML = kartlar(num(i.value)); } i.oninput = r; r(); }, 0);
    return h;
  }
  function kartlar(kg) {
    if (!(kg > 0)) return '<p class="empty">Въведи тегло.</p>';
    var h = "";
    ["HSE", "Konvülziyon"].forEach(function (g) {
      h += '<h2 class="sec">' + (g === "HSE" ? "Бърза серийна интубация (RSI)" : "Гърчове / епилептичен статус") + "</h2>";
      D.KART.filter(function (k) { return k.grup === g; }).forEach(function (k) {
        var a = k.dmin * kg, b = k.dmax * kg; if (k.maks) { a = Math.min(a, k.maks); b = Math.min(b, k.maks); }
        var mg = a === b ? trn(a, a >= 20 ? 0 : 1) : trn(a, a >= 20 ? 0 : 1) + "-" + trn(b, b >= 20 ? 0 : 1);
        var ml = a === b ? trn(a / k.konst, 1) : trn(a / k.konst, 1) + "-" + trn(b / k.konst, 1);
        var dk = trn(k.dmin, 2) + (k.dmin === k.dmax ? "" : "-" + trn(k.dmax, 2)) + (k.birim === "mcg" ? " mcg/kg" : " mg/kg") + (k.maks ? " · макс. " + trn(k.maks, 0) + " " + k.birim : "");
        h += '<div class="card"><div class="wc"><div><b>' + esc(k.ad) + '</b> <span class="s">· ' + esc(k.rol) + '</span><div class="s">' + esc(dk) + " · " + esc(k.sunum) + '</div></div><div class="v">' + mg + " " + k.birim + "<small>" + ml + ' mL</small></div></div><div class="nt">⚠ ' + esc(k.not_) + "</div></div>";
      });
    });
    return h;
  }

  function vistaInf() {
    var kg = LS.getItem("gn_kg") || "70";
    var h = top("Инфузионни таблици", true) + '<div class="wrap"><div class="kg"><span>Тегло на пациента</span><input id="kg" inputmode="decimal" value="' + esc(kg) + '"><span>kg</span></div><div id="ii"></div></div>';
    setTimeout(function () { var i = $("#kg"); function r() { LS.setItem("gn_kg", i.value); $("#ii").innerHTML = infs(num(i.value)); } i.oninput = r; r(); }, 0);
    return h;
  }
  function mlsa(f, d, kg) {
    var k = f.konst, b = f.birim;
    if (b === "mcg/kg/мин") return d * kg * 60 / k; if (b === "mg/kg/ч" || b === "IU/kg/ч") return d * kg / k;
    if (b === "mcg/мин" || b === "mg/мин") return d * 60 / k; return d / k;
  }
  function infs(kg) {
    return D.INF.map(function (f) {
      var rows = f.dozlar.map(function (d) { return "<tr><td>" + trn(d, 2) + " " + f.birim + "</td><td><b>" + trn(mlsa(f, d, kg), 1) + " mL/ч</b></td></tr>"; }).join("");
      return '<div class="card"><b>' + esc(f.ad) + '</b><div class="s">' + esc(f.sunum) + "</div><div class='k'><i>Приготвяне:</i> " + esc(f.hazir) + " → <b>" + trn(f.konst, 2) + " " + f.kbir + "</b><br><i>Диапазон:</i> " + esc(f.aralik) +
        "</div><table>" + rows + '</table><div class="nt">⚠ ' + esc(f.not_) + "</div></div>";
    }).join("") + '<p class="s">Скоростите са валидни за това разреждане. При различна концентрация използвай Калкулатори → Скорост на инфузия.</p>';
  }

  function vistaHesap() {
    var h = top("Калкулатори", true) + '<div class="wrap calc">';
    h += '<div class="card"><b>1 · Скорост на инфузия (mL/ч)</b><label>Доза</label><input id="i1" inputmode="decimal" value="0,1"><label>Мерна единица</label><select id="i2"><option value="mcg/kg/мин">mcg/kg/мин</option><option value="mcg/мин">mcg/мин</option><option value="mg/kg/ч">mg/kg/ч</option><option value="mg/ч">mg/ч</option><option value="IU/kg/ч">IU/kg/ч</option><option value="IU/ч">IU/ч</option></select>' +
      '<label>Тегло на пациента (kg)</label><input id="i3" inputmode="decimal" value="70"><label>Количество медикамент в спринцовката (mg или IU)</label><input id="i4" inputmode="decimal" value="4"><label>Общ обем (mL)</label><input id="i5" inputmode="decimal" value="50"><div class="out" id="o1"></div></div>';
    h += '<div class="card"><b>2 · Скорост на капките</b><label>Обем (mL)</label><input id="d1" inputmode="decimal" value="1000"><label>Време (ч)</label><input id="d2" inputmode="decimal" value="8"><label>Инфузионна система</label><select id="d3"><option value="20">Стандартна (20 капки/mL)</option><option value="60">Микросистема (60 капки/mL)</option><option value="15">Система за кръв (15 капки/mL)</option></select><div class="out" id="o2"></div></div>';
    h += '<div class="card"><b>3 · Концентрация и обем за изтегляне</b><label>Количество медикамент (mg)</label><input id="c1" inputmode="decimal" value="300"><label>Общ обем (mL)</label><input id="c2" inputmode="decimal" value="250"><label>Желана доза (mg) — по избор</label><input id="c3" inputmode="decimal" value=""><div class="out" id="o3"></div></div>';
    h += '<div class="card"><b>4 · Средно артериално налягане (САН)</b><label>Систолно (mmHg)</label><input id="m1" inputmode="decimal" value="120"><label>Диастолно (mmHg)</label><input id="m2" inputmode="decimal" value="80"><div class="out" id="o4"></div></div>';
    h += '<div class="card"><b>5 · Креатининов клирънс по Cockcroft-Gault</b><label>Възраст</label><input id="g1" inputmode="decimal" value="65"><label>Тегло (kg)</label><input id="g2" inputmode="decimal" value="70"><label>Креатинин (mg/dL)</label><input id="g3" inputmode="decimal" value="1,2"><label>Пол</label><select id="g4"><option value="1">Мъж</option><option value="0.85">Жена</option></select><div class="out" id="o5"></div></div>';
    h += "</div>";
    setTimeout(function () {
      function v(id) { return num($("#" + id).value); }
      function r() {
        var d = v("i1"), u = $("#i2").value, kg = v("i3"), m = v("i4"), vol = v("i5"), c = m / vol, x;
        if (u === "mcg/kg/мин") x = d * kg * 60 / (c * 1000); else if (u === "mcg/мин") x = d * 60 / (c * 1000); else if (u === "mg/kg/ч" || u === "IU/kg/ч") x = d * kg / c; else x = d / c;
        $("#o1").innerHTML = trn(x, 1) + " mL/ч<small>Концентрация " + trn(c, 3) + (u.indexOf("U") === 0 ? " IU/mL" : " mg/mL") + (u.indexOf("mcg") === 0 ? " = " + trn(c * 1000, 1) + " mcg/mL" : "") + "</small>";
        var dr = v("d1") * num($("#d3").value) / (v("d2") * 60);
        $("#o2").innerHTML = Math.round(dr) + " капки/мин<small>" + trn(v("d1") / v("d2"), 0) + " mL/ч · приблизително 1 капка на всеки " + trn(60 / dr, 1) + " сек</small>";
        var cc = v("c1") / v("c2"), want = v("c3");
        $("#o3").innerHTML = trn(cc, 3) + " mg/mL<small>= " + trn(cc * 1000, 1) + " mcg/mL" + (want > 0 ? " · за " + trn(want, 2) + " mg изтегли " + trn(want / cc, 1) + " mL" : "") + "</small>";
        var map = (v("m1") + 2 * v("m2")) / 3;
        $("#o4").innerHTML = trn(map, 0) + " mmHg<small>" + (map < 65 ? "Под таргета (при повечето шокови състояния ≥ 65)" : "≥ 65 mmHg") + "</small>";
        var cg = (140 - v("g1")) * v("g2") / (72 * v("g3")) * num($("#g4").value);
        $("#o5").innerHTML = trn(cg, 0) + " mL/мин<small>" + (cg < 15 ? "< 15: тежка бъбречна недостатъчност" : cg < 30 ? "15-29: силно намален, нужно е коригиране на дозата" : cg < 60 ? "30-59: умерено намален" : "≥ 60") + " · при затлъстяване използвай идеално/коригирано тегло</small>";
      }
      Array.prototype.forEach.call(document.querySelectorAll(".calc input,.calc select"), function (el) { el.oninput = r; el.onchange = r; });
      r();
    }, 0);
    return h;
  }

  function vistaPkg() {
    if (!D.PEDI) return vistaInicio();
    var kg = LS.getItem("gn_pkg") || "15";
    var h = top("Педиатрични дози (според теглото)", true) + '<div class="wrap"><div class="kg"><span>Тегло на детето</span><input id="kg" inputmode="decimal" value="' + esc(kg) + '"><span>kg</span></div><div id="pp"></div></div>';
    setTimeout(function () {
      var i = $("#kg");
      function r() {
        LS.setItem("gn_pkg", i.value); var w = num(i.value);
        if (!(w > 0)) { $("#pp").innerHTML = ""; return; }
        $("#pp").innerHTML = D.PEDI.dozlar.map(function (g) {
          return '<h2 class="sec">' + esc(g.grup) + "</h2>" + g.ilaclar.map(function (k) {
            var a = k.dmin * w, b = k.dmax * w;
            if (k.hs) { a = b = w <= 10 ? 4 * w : w <= 20 ? 40 + 2 * (w - 10) : Math.min(60 + (w - 20), 100); }
            else if (k.esik) { for (var z = 0; z < k.esik.length; z++) if (w < k.esik[z][0]) { a = b = k.esik[z][1]; break; } }
            else {
              if (k.esik_kg && w <= k.esik_kg) { a = b = k.alt_doz * w; }
              if (k.minimo) { a = Math.max(a, k.minimo); b = Math.max(b, k.minimo); }
              if (k.maks) { a = Math.min(a, k.maks); b = Math.min(b, k.maks); }
            }
            var dd = a === b ? trn(a, a >= 20 ? 0 : (a >= 1 ? 1 : 2)) : trn(a, a >= 20 ? 0 : (a >= 1 ? 1 : 2)) + "-" + trn(b, b >= 20 ? 0 : (b >= 1 ? 1 : 2));
            var ml = k.konst ? (a === b ? trn(a / k.konst, 2) : trn(a / k.konst, 2) + "-" + trn(b / k.konst, 2)) + " mL" : "";
            return '<div class="card"><div class="wc"><div><b>' + esc(k.ad) + '</b><div class="s">' + esc(k.kural) + '</div></div><div class="v">' + dd + " " + esc(k.birim) + "<small>" + ml + "</small></div></div>" + (k.not_ ? '<div class="nt">⚠ ' + esc(k.not_) + "</div>" : "") + "</div>";
          }).join("");
        }).join("");
      }
      i.oninput = r; r();
    }, 0);
    return h;
  }

  function vistaFav() {
    var f = getL("gn_fav").filter(function (i) { return D.P[i]; });
    return top("Любими", true) + '<div class="wrap">' + (f.length ? lista(f) : '<p class="empty">Докосни знака ☆ горе вдясно на дадена тема и тя ще се запази тук.</p>') + "</div>";
  }

  function vistaLogin() {
    APP.innerHTML = '<div class="login"><div style="font:700 12px Segoe UI;letter-spacing:.24em;color:#E2B85C">ЗА ДЕЖУРНИ ЛЕКАРИ</div><h1>Готови назначения<br><em>за дежурство</em></h1>' +
      '<p>Влез с имейла от покупката. Личен лиценз: използвай на до 2 устройства. След влизане работи и без интернет.</p>' +
      '<input id="mail" type="email" placeholder="Имейл от покупката" autocomplete="email"><div class="err" id="err"></div><button class="btn" id="go">Вход</button>' +
      '<p style="font-size:12.5px;margin-top:18px">Съвет: от менюто на браузъра избери „Добави към началния екран“ – ще се отваря като приложение.</p></div>';
    $("#go").onclick = function () {
      var m = $("#mail").value.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(m)) { $("#err").textContent = "Въведи валиден имейл."; return; }
      LS.setItem("gn_mail", m); route();
    };
  }

  function route() {
    if (!LS.getItem("gn_mail")) return vistaLogin();
    var h = location.hash.replace(/^#\/?/, ""), p = h.split("/"), v;
    if (p[0] === "cikis") { LS.removeItem("gn_mail"); location.hash = ""; return vistaLogin(); }
    if (p[0] === "p") v = vistaItem(p[1]); else if (p[0] === "a" || p[0] === "b") v = vistaArea(p[1]); else if (p[0] === "kart") v = vistaKart();
    else if (p[0] === "hesap") v = vistaHesap(); else if (p[0] === "inf") v = vistaInf(); else if (p[0] === "fav") v = vistaFav(); else if (p[0] === "pkg") v = vistaPkg(); else v = vistaInicio();
    APP.innerHTML = v; window.scrollTo(0, 0);
    var q = $("#q");
    if (q) {
      q.value = sessionStorage.getItem("gn_q") || "";
      var run = function () {
        sessionStorage.setItem("gn_q", q.value);
        var r = buscar(q.value), home = $("#home");
        home.style.display = q.value.trim() ? "none" : "";
        $("#res").innerHTML = q.value.trim() ? (r.length ? '<div class="res">' + r.map(function (x) { var pp = D.P[x.id]; return '<a href="#/p/' + x.id + '"><span class="dot" style="background:' + (pp.renk || "#1B3A6B") + '"></span><div>' + esc(x.t) + "<small>" + esc(x.a) + "</small></div></a>"; }).join("") + "</div>" : '<p class="empty">Няма резултати. Опитай с друга дума или име на медикамент.</p>') : "";
      };
      q.oninput = run; run();
    }
    var fb = document.querySelector("[data-fav]");
    if (fb) fb.onclick = function () { var id = fb.getAttribute("data-fav"), f = getL("gn_fav"), i = f.indexOf(id); if (i >= 0) f.splice(i, 1); else f.unshift(id); setL("gn_fav", f); fb.textContent = i >= 0 ? "☆" : "★"; };
  }

  window.addEventListener("hashchange", route);
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(function () {});
  cargarPedi(function () { construirIndice(); route(); });
})();
