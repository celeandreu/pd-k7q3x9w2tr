/* Poz Defteri™ — web app */
(function () {
  "use strict";
  var PD = window.PD, $app = document.getElementById("app");
  var BYID = {}, BYKAT = {};
  PD.kartlar.forEach(function (c, i) { c.i = i; BYID[c.id] = c; (BYKAT[c.k] = BYKAT[c.k] || []).push(c); });
  var KAT = {}; PD.kats.forEach(function (k) { KAT[k.slug] = k; });

  // ---------- depolama ----------
  function oku(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function yaz(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var FAV = oku("pd_fav", []), SEQ = oku("pd_seq", []);
  function isFav(id) { return FAV.indexOf(id) >= 0; }
  function favToggle(id) { var i = FAV.indexOf(id); if (i >= 0) FAV.splice(i, 1); else FAV.push(id); yaz("pd_fav", FAV); return i < 0; }

  // ---------- yardımcılar ----------
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function norm(s) {
    return String(s).toLocaleLowerCase("tr").replace(/[ıi̇]/g, "i").replace(/ş/g, "s").replace(/ğ/g, "g")
      .replace(/ç/g, "c").replace(/ö/g, "o").replace(/ü/g, "u").replace(/[âà]/g, "a").replace(/î/g, "i").replace(/û/g, "u");
  }
  function img(id) { return "img/" + id + ".jpg"; }
  function sil(id) { return "sil/" + id + ".png"; }
  function foto(c, cls) {
    return '<img loading="lazy" alt="' + esc(c.ad) + '" src="' + img(c.id) + '" onerror="this.outerHTML=\'<div class=yok>' + esc(c.ad).replace(/'/g, "") + '</div>\'"' + (cls ? ' class="' + cls + '"' : "") + ">";
  }
  function toast(t) { var e = document.getElementById("toast"); e.textContent = t; e.classList.add("gor"); clearTimeout(e._t); e._t = setTimeout(function () { e.classList.remove("gor"); }, 1600); }
  var KEYS = [["sv", "Seviye"], ["kd", "Kadraj"], ["du", "Duruş"], ["me", "Mekân"], ["ki", "Kişi"]];
  var ORDER = {
    sv: ["Başlangıç", "Orta", "İleri"], kd: ["Yakın plan", "Bel plan", "Orta plan", "Boy plan", "Geniş plan"],
    du: ["Ayakta", "Oturarak", "Yürürken", "Hareketli", "Eğilerek", "Diz çökerek", "Uzanarak"],
    me: ["Her mekân", "Stüdyo", "İç mekân", "Dış mekân", "Şehir", "Doğa", "Sahil"], ki: ["1 kişi", "2 kişi", "3–5 kişi", "6+ kişi"]
  };

  // ---------- liste görünümü (kategori / arama / favoriler) ----------
  var F = { q: "", sel: {}, kat: null, n: 40 };
  function listeHTML(havuz, baslik, alt) {
    var q = norm(F.q.trim()), sonuc = havuz.filter(function (c) {
      for (var k in F.sel) { if (F.sel[k].length && F.sel[k].indexOf(c[k]) < 0) return false; }
      if (!q) return true;
      var t = c._n || (c._n = norm([c.id, c.ad, c.so, c.ip, c.va.join(" "), c.sv, c.kd, c.du, c.me, c.ki, KAT[c.k].ad].join(" ")));
      return q.split(/\s+/).every(function (w) { return t.indexOf(w) >= 0; });
    });
    var h = '<h1>' + esc(baslik) + '</h1><p class="alt">' + esc(alt) + '</p>';
    h += '<div class="ara"><input id="q" type="search" placeholder="Ara: çiftler oturarak, merdiven, kahkaha…" value="' + esc(F.q) + '"></div>';
    if (!F.kat && havuz.length > 200) {
      h += '<div class="filtre"><span class="et">Kategori</span>' + PD.kats.map(function (k) {
        return '<a class="chip" href="#/k/' + k.slug + '">' + esc(k.ad) + "</a>";
      }).join("") + "</div>";
    }
    KEYS.forEach(function (kv) {
      var k = kv[0], var_ = {}; havuz.forEach(function (c) { var_[c[k]] = 1; });
      var vals = ORDER[k].filter(function (v) { return var_[v]; }); if (vals.length < 2) return;
      h += '<div class="filtre"><span class="et">' + kv[1] + "</span>" + vals.map(function (v) {
        var on = (F.sel[k] || []).indexOf(v) >= 0;
        return '<button class="chip' + (on ? " on" : "") + '" data-f="' + k + '" data-v="' + esc(v) + '">' + esc(v) + "</button>";
      }).join("") + "</div>";
    });
    var aktif = Object.keys(F.sel).some(function (k) { return F.sel[k].length; }) || F.q;
    h += '<div class="sayac"><span>' + sonuc.length + " poz kartı</span>" + (aktif ? '<button id="temizle">Filtreleri temizle ✕</button>' : "") + "</div>";
    h += '<div class="izgara">' + sonuc.slice(0, F.n).map(mini).join("") + "</div>";
    if (sonuc.length > F.n) h += '<button class="daha" id="daha">Daha fazla göster (' + (sonuc.length - F.n) + ")</button>";
    if (!sonuc.length) h += '<p class="alt" style="text-align:center;padding:30px">Bu filtrelerle kart yok. Bir filtreyi kaldır.</p>';
    return h;
  }
  function mini(c) {
    return '<a class="mini" href="#/kart/' + c.id + '"><div class="f">' + foto(c) + '</div><span class="fav' + (isFav(c.id) ? " on" : "") + '">♥</span><div class="t"><b>' + esc(c.ad) + "</b><small>" + c.id + " · " + esc(c.sv) + "</small></div></a>";
  }
  function listeBagla(render) {
    var q = document.getElementById("q");
    if (q) q.addEventListener("input", function () { F.q = q.value; F.n = 40; var p = q.selectionStart; render(); var q2 = document.getElementById("q"); q2.focus(); try { q2.setSelectionRange(p, p); } catch (e) {} });
    $app.querySelectorAll("[data-f]").forEach(function (b) {
      b.addEventListener("click", function () {
        var k = b.dataset.f, v = b.dataset.v, a = F.sel[k] = F.sel[k] || [], i = a.indexOf(v);
        if (i >= 0) a.splice(i, 1); else a.push(v); F.n = 40; render();
      });
    });
    var t = document.getElementById("temizle"); if (t) t.onclick = function () { F.sel = {}; F.q = ""; render(); };
    var d = document.getElementById("daha"); if (d) d.onclick = function () { F.n += 60; render(); };
    $app.querySelectorAll(".mini .fav").forEach(function (f) {
      f.addEventListener("click", function (e) { e.preventDefault(); var id = f.parentNode.getAttribute("href").split("/").pop(); f.classList.toggle("on", favToggle(id)); });
    });
  }

  // ---------- sayfalar ----------
  function ana() {
    var h = '<h1>Bir daha çekimin ortasında donup kalma.</h1><p class="alt">15 kategoride 1.200 poz kartı · Aç, filtrele, cümleyi söyle, kareyi çek.</p>';
    h += '<form class="ara" id="araf"><input id="aq" type="search" placeholder="Tüm kartlarda ara…"></form>';
    h += '<div class="hizli"><a href="#/favoriler"><span>♥</span>Favoriler</a><a href="#/cekim"><span>▶</span>Çekim Modu</a><a href="#/komutlar"><span>💬</span>300 Komut</a></div>';
    h += "<h2>Kategoriler</h2><div class=\"kats\">" + PD.kats.map(function (k) {
      var c = BYID[k.kapak] || BYKAT[k.slug][0];
      return '<a class="kat" href="#/k/' + k.slug + '">' + foto(c) + '<div class="ust"><b>' + esc(k.ad) + "</b><i>" + BYKAT[k.slug].length + " poz kartı</i></div></a>";
    }).join("") + "</div>";
    h += '<h2>Bonuslar & Hediyeler</h2><a class="btn" href="#/bonuslar">8 bonus + 3 hediye → aç</a>';
    h += '<div class="kutu"><b>Çevrimdışı kullanım:</b> Uygulamayı ana ekranına ekle ve bir kez internetle aç. Gördüğün kartlar telefonuna kaydedilir. Tüm fotoğrafları önceden indirmek için <a href="#/ayarlar" style="color:var(--cu2)">Çevrimdışı İndir</a>.</div>';
    $app.innerHTML = h;
    document.getElementById("araf").onsubmit = function (e) { e.preventDefault(); F.q = document.getElementById("aq").value; F.sel = {}; F.kat = null; F.n = 40; location.hash = "#/ara"; };
  }
  function kategori(slug) {
    var k = KAT[slug]; if (!k) return ana();
    if (F.kat !== slug) { F = { q: "", sel: {}, kat: slug, n: 40 }; }
    function r() { $app.innerHTML = listeHTML(BYKAT[slug], k.ad, BYKAT[slug].length + " poz kartı · filtreleri birleştirebilirsin"); listeBagla(r); }
    r();
  }
  function ara() {
    if (F.kat) { F = { q: F.q, sel: {}, kat: null, n: 40 }; }
    function r() { $app.innerHTML = listeHTML(PD.kartlar, "Tüm kartlar", "1.200 poz kartında ara ve filtrele"); listeBagla(r); }
    r();
  }
  function favoriler() {
    F = { q: "", sel: {}, kat: "__fav", n: 400 };
    var l = FAV.map(function (id) { return BYID[id]; }).filter(Boolean);
    if (!l.length) { $app.innerHTML = '<h1>Favoriler</h1><p class="alt">Henüz favori yok. Bir kartta ♥ işaretine dokun; burada toplanır.</p>'; return; }
    function r() { $app.innerHTML = listeHTML(l, "Favoriler", l.length + " kart"); listeBagla(r); }
    r();
  }
  function kart(id) {
    var c = BYID[id]; if (!c) return ana();
    var kk = BYKAT[c.k], j = kk.indexOf(c), on = kk[j - 1], son = kk[j + 1];
    var h = '<div class="kart"><div><div class="foto">' + foto(c) + '<div class="sil"><img alt="" src="' + sil(c.id) + '" onerror="this.parentNode.remove()"></div></div></div><div style="display:grid;gap:12px">';
    h += '<div><a class="etk" href="#/k/' + c.k + '">' + esc(KAT[c.k].ad) + " · #" + c.id.split("-")[1] + " · " + esc(c.sv) + "</a><h1>" + esc(c.ad) + "</h1></div>";
    h += '<div class="soyle"><small>Bunu söyle</small>“' + esc(c.so) + "”</div>";
    h += '<div class="ipucu"><small>Güzel gösteren ipucu</small>' + esc(c.ip) + "</div>";
    h += '<div class="vary"><small>Varyasyonlar</small><div class="chips">' + c.va.map(function (v) { return "<span>" + esc(v) + "</span>"; }).join("") + "</div></div>";
    h += '<div class="etiketler">' + [c.kd, c.du, c.me, c.sv, c.ki].map(function (v) { return "<span>" + esc(v) + "</span>"; }).join("") + "</div>";
    h += '<div class="dugmeler"><button class="btn' + (isFav(c.id) ? " on" : "") + '" id="bfav">♥ Favori</button><button class="btn" id="bek">+ Çekime ekle</button><a class="btn ana" href="#/musteri/' + c.id + '">⛶ Müşteriye göster</a></div>';
    h += '<div class="gezin">' + (on ? '<a href="#/kart/' + on.id + '">‹ ' + esc(on.ad) + "</a>" : "<span></span>") + (son ? '<a href="#/kart/' + son.id + '">' + esc(son.ad) + " ›</a>" : "") + "</div></div></div>";
    $app.innerHTML = h;
    document.getElementById("bfav").onclick = function () { var x = favToggle(c.id); this.classList.toggle("on", x); toast(x ? "Favorilere eklendi" : "Favorilerden çıkarıldı"); };
    document.getElementById("bek").onclick = function () { cekimeEkle(c.id); };
    kaydir(on, son);
  }
  function kaydir(on, son) {
    var x0 = null, y0 = null;
    $app.ontouchstart = function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; };
    $app.ontouchend = function (e) {
      if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
      if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) { var t = dx < 0 ? son : on; if (t) location.hash = "#/kart/" + t.id; }
    };
  }
  function musteri(id) {
    var c = BYID[id]; if (!c) return ana();
    var d = document.createElement("div"); d.className = "musteri";
    d.innerHTML = '<img src="' + img(c.id) + '" alt=""><button class="kapat">✕</button><button class="dondur">Silüeti göster</button>';
    document.body.appendChild(d);
    var s = false; d.querySelector(".dondur").onclick = function () { s = !s; d.querySelector("img").src = s ? sil(c.id) : img(c.id); d.style.background = s ? "#F8F2E6" : "#000"; this.textContent = s ? "Fotoğrafı göster" : "Silüeti göster"; };
    d.querySelector(".kapat").onclick = function () { d.remove(); history.back(); };
    try { if (d.requestFullscreen) d.requestFullscreen().catch(function () {}); } catch (e) {}
    window.addEventListener("hashchange", function x() { d.remove(); try { document.exitFullscreen && document.fullscreenElement && document.exitFullscreen(); } catch (e) {} window.removeEventListener("hashchange", x); });
  }

  // ---------- çekim modu ----------
  function cekimeEkle(id) {
    var s = document.createElement("div"); s.className = "sec";
    var h = '<div class="ic"><h3>Hangi çekime eklensin?</h3>';
    SEQ.forEach(function (q, i) { h += '<button class="s" data-i="' + i + '">' + esc(q.ad) + " <small>(" + q.k.length + " poz)</small></button>"; });
    h += '<button class="s" data-i="yeni">+ Yeni çekim oluştur</button></div>';
    s.innerHTML = h; document.body.appendChild(s);
    s.onclick = function (e) {
      var b = e.target.closest("button"); if (!b) { if (e.target === s) s.remove(); return; }
      var i = b.dataset.i;
      if (i === "yeni") { var ad = prompt("Çekimin adı (ör. Ayşe & Can — Kapadokya):"); if (!ad) return; SEQ.push({ ad: ad, k: [id] }); }
      else SEQ[+i].k.push(id);
      yaz("pd_seq", SEQ); s.remove(); toast("Çekime eklendi");
    };
  }
  function cekim() {
    var h = '<h1>Çekim Modu</h1><p class="alt">Diziyi çekimden önce kur, çekim sırasında adım adım takip et.</p>';
    h += '<h2>Çekimlerin</h2>';
    if (!SEQ.length) h += '<p class="alt">Henüz kendi çekimin yok. Bir kartta «+ Çekime ekle»ye dokun ya da aşağıdaki hazır akışlardan birini kopyala.</p>';
    h += '<div class="liste">' + SEQ.map(function (q, i) {
      return '<a class="akis" href="#/cekim/s' + i + '"><div><b>' + esc(q.ad) + "</b><small>" + q.k.length + ' poz</small></div><span class="ok">›</span></a>';
    }).join("") + "</div>";
    h += '<button class="btn" id="yeni" style="margin-top:8px;width:100%">+ Yeni boş çekim</button>';
    h += '<h2>Hazır Çekim Akışları <small class="alt">(Bonus 03)</small></h2><div class="liste">' + PD.akislar.map(function (a, i) {
      return '<a class="akis" href="#/cekim/h' + i + '"><div><b>' + esc(a.ad) + "</b><small>" + a.kartlar.length + " poz · " + esc(a.sure || "") + '</small></div><span class="ok">›</span></a>';
    }).join("") + "</div>";
    $app.innerHTML = h;
    document.getElementById("yeni").onclick = function () { var ad = prompt("Çekimin adı:"); if (!ad) return; SEQ.push({ ad: ad, k: [] }); yaz("pd_seq", SEQ); cekim(); };
  }
  function seqAl(key) {
    if (key[0] === "h") { var a = PD.akislar[+key.slice(1)]; return a && { ad: a.ad, k: a.kartlar, hazir: true, not: a.aciklama, asamalar: a.asamalar }; }
    var q = SEQ[+key.slice(1)]; return q && { ad: q.ad, k: q.k, hazir: false, ref: q };
  }
  function cekimDetay(key) {
    var q = seqAl(key); if (!q) return cekim();
    var h = '<a class="etk" href="#/cekim">‹ Çekim Modu</a><h1>' + esc(q.ad) + '</h1><p class="alt">' + q.k.length + " poz" + (q.not ? " · " + esc(q.not) : "") + "</p>";
    h += '<a class="btn ana" style="margin:12px 0" href="#/oynat/' + key + '/0">▶ Çekimi başlat</a>';
    h += '<div class="liste">' + q.k.map(function (id, i) {
      var c = BYID[id]; if (!c) return "";
      return '<div class="satir"><img src="' + img(id) + '" onerror="this.className=\'bos\';this.removeAttribute(\'src\')"><a class="ad" href="#/kart/' + id + '"><b>' + (i + 1) + ". " + esc(c.ad) + "</b><small>" + id + " · " + esc(c.kd) + "</small></a>" +
        (q.hazir ? "" : '<div class="k"><button data-a="u" data-i="' + i + '">↑</button><button data-a="d" data-i="' + i + '">↓</button><button data-a="x" data-i="' + i + '">✕</button></div>') + "</div>";
    }).join("") + "</div>";
    h += q.hazir ? '<button class="btn" id="kopya" style="margin-top:10px;width:100%">Kopyala ve düzenle</button>' : '<button class="btn" id="sil" style="margin-top:10px;width:100%;color:#ff8b8b">Bu çekimi sil</button>';
    $app.innerHTML = h;
    $app.querySelectorAll("[data-a]").forEach(function (b) {
      b.onclick = function () {
        var i = +b.dataset.i, k = q.ref.k;
        if (b.dataset.a === "x") k.splice(i, 1);
        if (b.dataset.a === "u" && i > 0) k.splice(i - 1, 0, k.splice(i, 1)[0]);
        if (b.dataset.a === "d" && i < k.length - 1) k.splice(i + 1, 0, k.splice(i, 1)[0]);
        yaz("pd_seq", SEQ); cekimDetay(key);
      };
    });
    var kp = document.getElementById("kopya"); if (kp) kp.onclick = function () { SEQ.push({ ad: q.ad, k: q.k.slice() }); yaz("pd_seq", SEQ); location.hash = "#/cekim/s" + (SEQ.length - 1); toast("Kopyalandı"); };
    var sl = document.getElementById("sil"); if (sl) sl.onclick = function () { if (confirm("Silinsin mi?")) { SEQ.splice(+key.slice(1), 1); yaz("pd_seq", SEQ); location.hash = "#/cekim"; } };
  }
  function oynat(key, n) {
    var q = seqAl(key); if (!q || !q.k.length) return cekim(); n = Math.max(0, Math.min(+n || 0, q.k.length - 1));
    var c = BYID[q.k[n]];
    var h = '<div class="oynat"><div class="ilerleme"><a class="etk" href="#/cekim/' + key + '">✕ ' + esc(q.ad) + '</a><span class="sayi">Poz ' + (n + 1) + " <small>/ " + q.k.length + "</small></span></div>";
    h += '<div class="bar"><i style="width:' + ((n + 1) / q.k.length * 100) + '%"></i></div>';
    h += '<div class="kart"><div class="foto">' + foto(c) + '<div class="sil"><img alt="" src="' + sil(c.id) + '" onerror="this.parentNode.remove()"></div></div><div style="display:grid;gap:10px"><h1>' + esc(c.ad) + '</h1><div class="soyle"><small>Bunu söyle</small>“' + esc(c.so) + '”</div><div class="ipucu"><small>İpucu</small>' + esc(c.ip) + "</div>" +
      '<a class="btn" href="#/musteri/' + c.id + '">⛶ Müşteriye göster</a></div></div>';
    h += '<div class="alt-bar"><a class="btn" href="#/oynat/' + key + "/" + Math.max(0, n - 1) + '">‹ Önceki</a>' + (n < q.k.length - 1 ? '<a class="btn ana" href="#/oynat/' + key + "/" + (n + 1) + '">Sonraki ›</a>' : '<a class="btn ana" href="#/cekim/' + key + '">✓ Bitti</a>') + "</div></div>";
    $app.innerHTML = h;
    kaydir(n > 0 ? { id: null } : null, null);
    var x0 = null;
    $app.ontouchstart = function (e) { x0 = e.touches[0].clientX; };
    $app.ontouchend = function (e) { if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 70) location.hash = "#/oynat/" + key + "/" + (dx < 0 ? Math.min(n + 1, q.k.length - 1) : Math.max(n - 1, 0)); };
    if (q.k[n + 1]) { var pre = new Image(); pre.src = img(q.k[n + 1]); }
  }

  // ---------- komutlar & bonuslar ----------
  function komutlar() {
    var K = PD.komut, h = '<a class="etk" href="#/bonuslar">‹ Bonuslar</a><h1>«Bunu Söyle» Senaryosu</h1><p class="alt">300 poz komutu · ' + esc(K.giris) + "</p>";
    h += '<div class="ara"><input id="kq" type="search" placeholder="Komutlarda ara: gülümseme, eller, çocuk…"></div><div id="kl"></div>';
    $app.innerHTML = h;
    function r(q) {
      q = norm(q || ""); var n = 0;
      document.getElementById("kl").innerHTML = K.bolumler.map(function (b) {
        var l = b.komutlar.filter(function (k) { return !q || norm(k.c + " " + (k.not || "")).indexOf(q) >= 0; }); n += l.length; if (!l.length) return "";
        return '<div class="bolum-k"><h2>' + esc(b.baslik) + ' <small class="alt">(' + b.komutlar.length + ")</small></h2><p class=\"alt\" style=\"margin:-6px 0 8px\">" + esc(b.aciklama) + "</p>" +
          l.map(function (k) { return '<div class="kmt">«' + esc(k.c) + "»" + (k.not ? "<small>" + esc(k.not) + "</small>" : "") + "</div>"; }).join("") + "</div>";
      }).join("") || '<p class="alt">Sonuç yok.</p>';
    }
    r(); document.getElementById("kq").oninput = function () { r(this.value); };
  }
  function bonuslar() {
    var h = "<h1>Bonuslar & Hediyeler</h1><p class=\"alt\">Hepsi Premium Paket'e dahil. PDF'leri telefonuna indirip çevrimdışı da kullanabilirsin.</p><h2>Başlarken</h2>";
    h += '<a class="bonus" href="pdf/' + PD.basla + '" target="_blank"><span class="no">▶</span><div><b>BURADAN BAŞLA</b><small>2 sayfalık hızlı başlangıç rehberi</small></div></a>';
    h += '<a class="bonus" href="pdf/' + PD.dizin + '" target="_blank"><span class="no">≡</span><div><b>Genel Dizin</b><small>1.200 kartın tamamı, kategori kategori</small></div></a>';
    h += "<h2>8 Özel Bonus</h2>" + PD.bonuslar.filter(function (b) { return b.tur === "Bonus"; }).map(bonusHTML).join("");
    h += "<h2>3 Hediye</h2>" + PD.bonuslar.filter(function (b) { return b.tur === "Hediye"; }).map(bonusHTML).join("");
    h += "<h2>Kategori PDF'leri (15)</h2>" + PD.kats.map(function (k, i) { return '<a class="bonus" href="pdf/' + k.pdf + '" target="_blank"><span class="no">' + (i + 1) + "</span><div><b>" + esc(k.ad) + "</b><small>" + BYKAT[k.slug].length + " poz kartı · PDF</small></div></a>"; }).join("");
    $app.innerHTML = h;
  }
  function bonusHTML(b) {
    var href = b.ic ? "#/" + b.ic : (b.dosya ? "pdf/" + b.dosya : "#");
    return '<a class="bonus" href="' + href + '"' + (b.ic ? "" : ' target="_blank"') + '><span class="no">' + esc(b.no) + "</span><div><b>" + esc(b.ad) + "</b><small>" + esc(b.alt) + "</small></div></a>" +
      (b.ekler || []).map(function (e) { return '<a class="bonus" style="margin-left:24px" href="pdf/' + e.dosya + '" target="_blank"><span class="no" style="background:var(--bg3);color:var(--cu2)">↳</span><div><b>' + esc(e.ad) + "</b><small>" + esc(e.alt || "") + "</small></div></a>"; }).join("");
  }

  // ---------- çevrimdışı ----------
  function ayarlar() {
    var h = "<h1>Çevrimdışı İndir</h1><p class=\"alt\">Çekim yerinde internet yoksa bile tüm fotoğraflar telefonunda olsun. Wi-Fi'deyken bir kategoriye dokun.</p>";
    h += '<div class="liste" style="margin-top:12px">' + PD.kats.map(function (k) {
      return '<button class="akis" data-k="' + k.slug + '"><div style="text-align:left"><b>' + esc(k.ad) + "</b><small>" + BYKAT[k.slug].length + ' kart</small></div><span class="ok" id="d_' + k.slug + '">↓</span></button>';
    }).join("") + '</div><button class="btn ana" id="hepsi" style="margin-top:12px;width:100%">Hepsini indir (1.200 kart)</button>';
    $app.innerHTML = h;
    function indir(slug) {
      if (!("caches" in window)) { toast("Tarayıcın desteklemiyor"); return Promise.resolve(); }
      var el = document.getElementById("d_" + slug), l = BYKAT[slug], i = 0, ok = 0;
      return caches.open("pd-img").then(function (cache) {
        function next() {
          if (i >= l.length) { el.textContent = "✓"; return; }
          var id = l[i++], urls = [img(id), sil(id)];
          return Promise.all(urls.map(function (u) { return cache.match(u).then(function (m) { return m || fetch(u).then(function (r) { if (r.ok) return cache.put(u, r); }).catch(function () {}); }); }))
            .then(function () { ok++; el.textContent = Math.round(ok / l.length * 100) + "%"; return next(); });
        }
        return next();
      });
    }
    $app.querySelectorAll("[data-k]").forEach(function (b) { b.onclick = function () { indir(b.dataset.k).then(function () { toast("İndirildi"); }); }; });
    document.getElementById("hepsi").onclick = function () {
      var p = Promise.resolve(); PD.kats.forEach(function (k) { p = p.then(function () { return indir(k.slug); }); }); p.then(function () { toast("1.200 kart indirildi ✓"); });
    };
  }

  // ---------- yönlendirme ----------
  function yol() {
    var p = (location.hash || "#/").slice(2).split("/");
    window.scrollTo(0, 0); $app.ontouchstart = $app.ontouchend = null;
    switch (p[0]) {
      case "k": return kategori(p[1]);
      case "ara": return ara();
      case "kart": return kart(p[1]);
      case "musteri": kart(p[1]); return musteri(p[1]);
      case "favoriler": return favoriler();
      case "cekim": return p[1] ? cekimDetay(p[1]) : cekim();
      case "oynat": return oynat(p[1], p[2]);
      case "komutlar": return komutlar();
      case "bonuslar": return bonuslar();
      case "ayarlar": return ayarlar();
      default: return ana();
    }
  }
  window.addEventListener("hashchange", yol); yol();
  if ("serviceWorker" in navigator && location.protocol.indexOf("http") === 0) navigator.serviceWorker.register("sw.js").catch(function () {});
})();
