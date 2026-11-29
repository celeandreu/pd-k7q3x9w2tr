/* Poz Defteri™ — Reels & Hareketli Poz */
(function () {
  var D = window.RD, M = {}, app = document.getElementById("app"), KEY = "pd-reels-liste";
  D.mov.forEach(function (x) { M[x.m] = x; });
  var E = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var poster = function (m) { return "v/" + m + ".jpg"; }, clip = function (m) { return "v/" + m + ".mp4"; };
  var filtre = { kat: "", sz: "" };

  function lista() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } }
  function kaydet(l) { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch (e) {} sayac(); }
  function sayac() { document.getElementById("lc").textContent = lista().length; }
  function var_(m) { return lista().some(function (x) { return x.m === m; }); }
  function ekle(m) { var l = lista(); if (!l.some(function (x) { return x.m === m; })) { l.push({ m: m, k: false }); kaydet(l); return true; } return false; }
  function cikar(m) { kaydet(lista().filter(function (x) { return x.m !== m; })); }
  function toast(t) { var d = document.createElement("div"); d.className = "toast"; d.textContent = t; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 1600); }

  function sekme(t) { document.querySelectorAll(".tabs a").forEach(function (a) { a.classList.toggle("on", a.dataset.t === t); }); }

  function kart(x) {
    return '<div class="mk" data-m="' + x.m + '"><div class="v" style="background-image:url(' + poster(x.m) + ')">' +
      '<span class="no">' + x.m + '</span><span class="sz">' + E(x.szerep) + '</span><span class="play">▶</span></div>' +
      '<button class="ekle' + (var_(x.m) ? " on" : "") + '" data-e="' + x.m + '" aria-label="Çekim listesine ekle">' + (var_(x.m) ? "✓" : "+") + '</button>' +
      '<div class="t"><b>' + E(x.nev) + '</b><i>' + E(x.kat) + '</i></div></div>';
  }

  function mozgasok() {
    sekme("m");
    var kats = []; D.mov.forEach(function (x) { if (kats.indexOf(x.kat) < 0) kats.push(x.kat); });
    var l = D.mov.filter(function (x) { return (!filtre.kat || x.kat === filtre.kat) && (!filtre.sz || x.szerep === filtre.sz); });
    var h = '<h1>80 hareket fikri</h1><p class="alt">Her biri gerçek bir Poz Kartına dayanıyor ve 5 saniyelik örnek klibi var.</p>' +
      '<div class="giris">Bir karta dokun: <b>örnek klibi izlersin</b>, modele söyleyeceğin cümleyi ve kamera ayarını görürsün. <b>+</b> ile <b>çekim listene</b> eklersin.</div>' +
      '<div class="filtre"><button class="chip' + (!filtre.sz ? " on" : "") + '" data-sz="">Tümü</button>' +
      ["Giriş", "Orta", "Kapanış"].map(function (s) { return '<button class="chip' + (filtre.sz === s ? " on" : "") + '" data-sz="' + s + '">' + s + '</button>'; }).join("") + '</div>' +
      '<div class="filtre"><button class="chip' + (!filtre.kat ? " on" : "") + '" data-kat="">Tüm kategoriler</button>' +
      kats.map(function (k) { return '<button class="chip' + (filtre.kat === k ? " on" : "") + '" data-kat="' + E(k) + '">' + E(k) + '</button>'; }).join("") + '</div>' +
      '<p class="alt" style="margin-bottom:8px">' + l.length + ' hareket</p><div class="izgara">' + l.map(kart).join("") + '</div>' +
      '<h2>İndirilebilir PDF\'ler</h2><div class="pdfs">' + D.pdf.map(function (p) { return '<a href="' + p.dosya + '" target="_blank" rel="noopener">' + E(p.ad) + '<span>PDF ↓</span></a>'; }).join("") + '</div>';
    app.innerHTML = h;
  }

  function detay(m) {
    var x = M[m]; if (!x) return;
    var d = document.createElement("div"); d.className = "det";
    d.innerHTML = '<div class="ic"><button class="kapat" aria-label="Kapat">✕</button>' +
      '<video src="' + clip(m) + '" poster="' + poster(m) + '" autoplay muted loop playsinline controls></video><div class="gov">' +
      '<p class="alt">' + x.m + ' · ' + E(x.kat) + ' · ' + E(x.szerep) + '</p><h1>' + E(x.nev) + '</h1>' +
      '<div class="alan"><small>Hareket (5 sn)</small>' + E(x.mozdulat) + '</div>' +
      '<div class="alan mondd"><small>Bunu söyle</small>' + E(x.mondd) + '</div>' +
      '<div class="alan"><small>Kamera</small>' + E(x.kamera) + '</div>' +
      '<div class="alan"><small>Gösteren ipucu</small>' + E(x.tipp) + '</div>' +
      '<p class="alt">Temel poz: Poz Defteri\'ndeki ' + E(x.card) + ' numaralı kart</p>' +
      '<button class="btn" data-de="' + m + '">' + (var_(m) ? "✓ Çekim listende" : "+ Çekim listesine ekle") + '</button></div></div>';
    document.body.appendChild(d); document.body.style.overflow = "hidden";
    d.addEventListener("click", function (ev) {
      if (ev.target === d || ev.target.classList.contains("kapat")) { d.remove(); document.body.style.overflow = ""; yenile(); }
      var b = ev.target.closest("[data-de]");
      if (b) { if (var_(m)) { cikar(m); b.textContent = "+ Çekim listesine ekle"; } else { ekle(m); b.textContent = "✓ Çekim listende"; toast("Listeye eklendi"); } }
    });
  }

  function receptler() {
    sekme("r");
    app.innerHTML = '<h1>15 Reels tarifi</h1><p class="alt">Çekime hazır, ritme göre zamanlanmış: giriş, orta, kapanış.</p>' +
      '<div class="giris">Bir tarif seç, <b>Çekim listesine yükle</b> düğmesine bas, çekimde çektiklerini işaretle. Kurguda klipleri ritme göre sıraya dizmen yeterli.</div>' +
      D.rec.map(function (r) {
        return '<div class="rc"><h3>' + r.r + ' · ' + E(r.cim) + '</h3><p class="meta">' + E(r.hossz) + ' · ' + E(r.tempo) + '</p><p>' + E(r.cel) + '</p>' +
          r.lepesek.map(function (s) {
            var x = M[s.m] || {};
            return '<div class="adim"><div class="th" style="background-image:url(' + poster(s.m) + ')" data-m="' + s.m + '"></div><div><b>' + E(s.ido) + ' · ' + E(s.resz) + ' · ' + s.m + ' ' + E(x.nev || "") + '</b><p>' + E(s.mit) + '</p>' + (s.szoveg ? '<q>' + E(s.szoveg) + '</q>' : "") + '</div></div>';
          }).join("") +
          '<div class="alan"><small>Açıklama</small><div class="felirat">' + E(r.felirat) + '</div></div>' +
          '<div class="alan"><small>Kurgu ipucu</small>' + E(r.tipp) + '</div>' +
          '<button class="btn" data-rec="' + r.r + '">Çekim listesine yükle</button>' +
          '<button class="btn ikinci" data-cp="' + r.r + '">Açıklamayı kopyala</button></div>';
      }).join("");
  }

  function listeS() {
    sekme("l");
    var l = lista();
    var h = '<h1>Çekim listesi</h1><p class="alt">Bugünkü çekimde bunları çekeceksin. Liste telefonunda kalır.</p>';
    if (!l.length) { app.innerHTML = h + '<p class="bos">Henüz boş. <b>+</b> ile hareket ekle ya da bir tarif yükle.</p><a class="btn" href="#/">Hareketleri aç</a>'; return; }
    var kesz = l.filter(function (x) { return x.k; }).length;
    h += '<p class="alt" style="margin:8px 0">' + kesz + ' / ' + l.length + ' çekildi</p>' +
      l.map(function (it, i) {
        var x = M[it.m] || {};
        return '<div class="ls' + (it.k ? " kesz" : "") + '"><input type="checkbox" data-k="' + it.m + '"' + (it.k ? " checked" : "") + '>' +
          '<div class="th" style="background-image:url(' + poster(it.m) + ')" data-m="' + it.m + '"></div>' +
          '<div class="yuk" data-m="' + it.m + '"><b>' + (i + 1) + '. ' + E(x.nev) + '</b><i>' + it.m + ' · ' + E(x.szerep) + ' · ' + E(x.kamera).slice(0, 60) + '…</i></div>' +
          '<button class="sil" data-s="' + it.m + '" aria-label="Sil">✕</button></div>';
      }).join("") +
      '<div class="alt-bar"><button data-act="kopya">Listeyi kopyala</button><button data-act="sifir">İşaretleri temizle</button><button data-act="bosalt">Listeyi boşalt</button></div>';
    app.innerHTML = h;
  }

  function ajandek() {
    sekme("a");
    var a = D.aj;
    app.innerHTML = '<p class="alt">Hediye</p><h1>' + E(a.cim) + '</h1><div class="giris">' + E(a.bevezeto) + '</div>' +
      a.beallitasok.map(function (b) {
        return '<div class="bl"><h3><span>' + b.n + '.</span>' + E(b.nev) + '</h3><p class="alt">' + E(b.mikor) + '</p><ol>' +
          b.lepesek.map(function (s) { return '<li>' + E(s) + '</li>'; }).join("") + '</ol><div class="hiba"><b>Sık yapılan hata:</b> ' + E(b.hiba) + '</div></div>';
      }).join("") + '<p class="alt" style="margin:10px 0">' + E(a.zaro) + '</p>';
  }

  function yenile() {
    var h = location.hash.replace(/^#\/?/, "");
    window.scrollTo(0, 0);
    if (h === "receptek") receptler();
    else if (h === "lista") listeS();
    else if (h === "ajandek") ajandek();
    else if (/^M\d\d$/.test(h)) { mozgasok(); detay(h); }
    else mozgasok();
    sayac();
  }

  function kopyala(t, msg) {
    var ok = function () { toast(msg); };
    if (navigator.clipboard) navigator.clipboard.writeText(t).then(ok, function () { prompt("Kopyala:", t); });
    else prompt("Kopyala:", t);
  }

  app.addEventListener("click", function (ev) {
    var t = ev.target;
    var c = t.closest(".chip");
    if (c) { if ("kat" in c.dataset) filtre.kat = c.dataset.kat; if ("sz" in c.dataset) filtre.sz = c.dataset.sz; mozgasok(); return; }
    var e = t.closest("[data-e]");
    if (e) { var m = e.dataset.e; if (var_(m)) cikar(m); else { ekle(m); toast("Listeye eklendi"); } e.classList.toggle("on", var_(m)); e.textContent = var_(m) ? "✓" : "+"; return; }
    var r = t.closest("[data-rec]");
    if (r) { var rc = D.rec.filter(function (x) { return x.r === r.dataset.rec; })[0], n = 0; rc.lepesek.forEach(function (s) { if (ekle(s.m)) n++; }); toast(n + " hareket listeye eklendi"); return; }
    var cp = t.closest("[data-cp]");
    if (cp) { var rr = D.rec.filter(function (x) { return x.r === cp.dataset.cp; })[0]; kopyala(rr.felirat, "Açıklama kopyalandı"); return; }
    var k = t.closest("[data-k]");
    if (k) { var l = lista(); l.forEach(function (x) { if (x.m === k.dataset.k) x.k = k.checked; }); kaydet(l); listeS(); return; }
    var s = t.closest("[data-s]");
    if (s) { cikar(s.dataset.s); listeS(); return; }
    var act = t.closest("[data-act]");
    if (act) {
      var a = act.dataset.act, ll = lista();
      if (a === "kopya") kopyala(ll.map(function (x, i) { var y = M[x.m] || {}; return (i + 1) + ". " + x.m + " " + y.nev + " — " + y.mondd; }).join("\n"), "Liste kopyalandı");
      if (a === "sifir") { ll.forEach(function (x) { x.k = false; }); kaydet(ll); listeS(); }
      if (a === "bosalt" && confirm("Listeyi boşaltmak istediğine emin misin?")) { kaydet([]); listeS(); }
      return;
    }
    var mk = t.closest("[data-m]");
    if (mk) detay(mk.dataset.m);
  });

  window.addEventListener("hashchange", yenile);
  yenile();
})();
