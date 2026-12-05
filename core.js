// Намоз вақтлари — умумий ҳисоб: илова ҳам, service worker ҳам шуни ишлатади.
// Ўзбекистон мусулмонлари идораси жадвалига мосланган (2026 й. Тошкент, Қўқон, Самарқанд ва б. билан текширилган).
(function (g) {
  "use strict";
  var D = Math.PI / 180, TZ = 5;
  var P = { fajr: 15.5, isha: 15.5, sunAng: 0.5, maghAng: 1.0, off: { fajr: -0.5, sun: -2.5, dhuhr: -0.5, asr: -0.5, magh: 2.5, isha: -0.5 } };
  function julian(y, m, d) { if (m <= 2) { y--; m += 12; } var A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4); return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5; }
  function sunPos(jd) {
    var d = jd - 2451545.0, gg = (357.529 + 0.98560028 * d) % 360, q = (280.459 + 0.98564736 * d) % 360,
      L = (q + 1.915 * Math.sin(gg * D) + 0.020 * Math.sin(2 * gg * D)) % 360, e = 23.439 - 0.00000036 * d;
    var RA = Math.atan2(Math.cos(e * D) * Math.sin(L * D), Math.cos(L * D)) / D / 15; RA = ((RA % 24) + 24) % 24;
    return { decl: Math.asin(Math.sin(e * D) * Math.sin(L * D)) / D, eqt: q / 15 - RA };
  }
  // Қайтаради: {fajr,sun,dhuhr,asr,magh,isha} — ярим тундан бошлаб дақиқада (Тошкент вақти)
  function calc(y, m, d, lat, lng) {
    var jd = julian(y, m, d) - lng / 360;
    function fix(h) { return ((h % 24) + 24) % 24; }
    function mid(t) { return fix(12 - sunPos(jd + t).eqt); }
    function sat(ang, t, dir) {
      var dc = sunPos(jd + t).decl;
      var x = (-Math.sin(ang * D) - Math.sin(dc * D) * Math.sin(lat * D)) / (Math.cos(dc * D) * Math.cos(lat * D));
      var v = Math.acos(Math.max(-1, Math.min(1, x))) / D / 15; return mid(t) + (dir < 0 ? -v : v);
    }
    function asr(f, t) { var dc = sunPos(jd + t).decl; return sat(-Math.atan(1 / (f + Math.tan(Math.abs(lat - dc) * D))) / D, t, 1); }
    var r = { fajr: sat(P.fajr, 5 / 24, -1), sun: sat(P.sunAng, 6 / 24, -1), dhuhr: mid(12 / 24), asr: asr(2, 13 / 24), magh: sat(P.maghAng, 18 / 24, 1), isha: sat(P.isha, 18 / 24, 1) };
    var adj = TZ - lng / 15, out = {};
    for (var k in r) out[k] = Math.ceil((r[k] + adj) * 60 + P.off[k] - 1e-9);
    return out;
  }
  // Ҳижрий сана (Умм ал-Қуро): {d,m,y} ёки null
  var hf = null;
  try { hf = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", { day: "numeric", month: "numeric", year: "numeric", timeZone: "UTC" }); } catch (e) { hf = null; }
  function hijri(y, m, d) {
    if (!hf) return null;
    try {
      var p = {}; hf.formatToParts(new Date(Date.UTC(y, m - 1, d, 12))).forEach(function (x) { p[x.type] = x.value; });
      var r = { d: parseInt(p.day, 10), m: parseInt(p.month, 10), y: parseInt(p.year, 10) };
      return (r.m >= 1 && r.m <= 12 && r.d >= 1) ? r : null;
    } catch (e) { return null; }
  }
  function fill(tpl, o) { return String(tpl).replace(/\{(\w)\}/g, function (_, k) { return o[k] != null ? o[k] : ""; }); }
  function hm(m) { m = ((m % 1440) + 1440) % 1440; var h = Math.floor(m / 60), mm = m % 60; return (h < 10 ? "0" : "") + h + ":" + (mm < 10 ? "0" : "") + mm; }
  // Шу дақиқада қандай эслатма бўлиши керак. lateMax — неча дақиқа кечикишга рози (сервер хабари учун 6, илова учун 0)
  function makeNote(s, nowMs, lateMax) {
    if (!s) return null;
    var t = new Date(nowMs + TZ * 3600000), y = t.getUTCFullYear(), mo = t.getUTCMonth() + 1, d = t.getUTCDate();
    var nowMin = t.getUTCHours() * 60 + t.getUTCMinutes(), lo = lateMax ? -1 : 0;
    if (s.juma && t.getUTCDay() === 5) {
      var jl = nowMin - 600;
      if (jl >= lo && jl <= lateMax) return { title: s.jumaTitle || "Жума", body: s.jumaBody || "", tag: "namoz-juma-" + y + mo + d };
    }
    var tt = calc(y, mo, d, s.lat, s.lng), best = null, offs = s.offs && s.offs.length ? s.offs : [0];
    ["fajr", "dhuhr", "asr", "magh", "isha"].forEach(function (k) {
      offs.forEach(function (o) {
        var late = nowMin - (tt[k] - o);
        if (late >= lo && late <= lateMax && (!best || Math.abs(late) < Math.abs(best.late))) best = { k: k, o: o, late: late };
      });
    });
    if (!best) return null;
    var name = s.names[best.k], at = hm(tt[best.k]), body = name + " " + at + " · " + s.city;
    var h = hijri(y, mo, d), ram = h && h.m === 9 && s.ramFajrAt, title;
    var entT = s.enteredT || ("{p}" + (s.entered || " вақти кирди")), leftT = s.leftT || ("{p}" + (s.left1 || "гача ") + "{n}" + (s.left2 || " дақиқа қолди"));
    if (ram && best.k === "fajr") title = best.o ? fill(s.ramFajrLeft, { n: best.o }) : s.ramFajrAt;
    else if (ram && best.k === "magh") title = best.o ? fill(s.ramMaghLeft, { n: best.o }) : s.ramMaghAt;
    else title = best.o ? fill(leftT, { p: name, n: best.o }) : fill(entT, { p: name });
    return { title: title, body: body, tag: "namoz-" + best.k + (best.o ? "-" + best.o : "") };
  }
  // «Ўқимагунча қўймайди»: намоз ойналари
  function windows(tt) { return { fajr: [tt.fajr, tt.sun], dhuhr: [tt.dhuhr, tt.asr], asr: [tt.asr, tt.magh], magh: [tt.magh, tt.isha], isha: [tt.isha, Math.min(tt.isha + 150, 1439)] }; }
  function dkey(t) { var m = t.getUTCMonth() + 1, d = t.getUTCDate(); return t.getUTCFullYear() + "-" + (m < 10 ? "0" : "") + m + "-" + (d < 10 ? "0" : "") + d; }
  // exact=true: фақат эслатиш дақиқасида (илова очиқ турганда); false: сервер хабари келганда матн танлаш учун
  function nagNote(s, nowMs, exact) {
    if (!s || !s.nag || !s.askT) return null;
    var t = new Date(nowMs + TZ * 3600000), nowMin = t.getUTCHours() * 60 + t.getUTCMinutes(), dk = dkey(t);
    var tt = calc(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate(), s.lat, s.lng), W = windows(tt);
    var done = s.doneD === dk && s.doneL ? s.doneL : [];
    var ks = ["fajr", "dhuhr", "asr", "magh", "isha"];
    for (var i = 0; i < ks.length; i++) {
      var k = ks[i], st = W[k][0], en = W[k][1];
      if (nowMin <= st || nowMin >= en || done.indexOf(k) >= 0) continue;
      var el = nowMin - st;
      if (exact && !((el >= 15 && el % 15 === 0 && nowMin <= en - 10) || nowMin === en - 20)) continue;
      if (!exact && el < 5) continue;
      var name = s.names[k], warn = nowMin >= en - 25;
      return { title: fill(warn ? s.warnT : s.askT, { p: name }), body: fill(warn ? s.warnB : s.askB, { t: hm(en) }), tag: "namoz-nag-" + k, k: k, d: dk, nag: true };
    }
    return null;
  }
  g.NamozCore = { calc: calc, hijri: hijri, fill: fill, hm: hm, makeNote: makeNote, nagNote: nagNote, TZ: TZ };
})(typeof self !== "undefined" ? self : this);
