/* 도쿄 가족여행 — render & interaction (vanilla JS, 외부 라이브러리 없음) */
(function () {
  "use strict";
  var T = window.TRIP;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) {} }
  };
  var P = "tk26-";
  /* ---------- 일정 편집 (Firebase 저장분 덮어쓰기) ----------
     data.js 는 기본값 · 편집자가 저장한 일자별 일정(tk26_trip_edits/d1~d4)이 있으면 그것으로 교체 */
  var DEF = JSON.parse(JSON.stringify(window.TRIP.days.map(function (d) { return d.items; })));
  var EDK = "tk26-edits";
  var EDIT_MIN = Date.parse("2026-12-19T12:45:00+09:00"); /* 이 시각 이전 편집본은 data.js 보다 오래됨 → 적용 안 함 */
  var edCache = (function () { try { return JSON.parse(localStorage.getItem(EDK) || "{}") || {}; } catch (e) { return {}; } })();
  function applyEdits() {
    window.TRIP.days.forEach(function (d, i) {
      var e = edCache[d.id];
      if (e && !(Number(e.at) > EDIT_MIN)) e = null; /* 데이터 개정(R17) 이전에 저장된 편집본은 무시 */
      d.items = e && e.items ? JSON.parse(JSON.stringify(e.items)) : JSON.parse(JSON.stringify(DEF[i]));
      d.edited = !!(e && e.items);
    });
  }
  applyEdits();
  var fn = function (n) { return n ? '<sup class="fn"><a href="#fn' + n + '" data-jump="fn' + n + '">[' + n + "]</a></sup>" : ""; };
  var gmap = function (q) { return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(q); };
  var groute = function (a, b) { return "https://www.google.com/maps/dir/?api=1&travelmode=transit&origin=" + encodeURIComponent(a) + "&destination=" + encodeURIComponent(b); };
  var yen = function (n) { return n.toLocaleString("ko-KR") + "엔"; };
  var hm = function (m) { var h = Math.floor(m / 60), r = Math.round(m % 60); return (h ? h + "시간 " : "") + (r ? r + "분" : (h ? "" : "0분")); };
  var tip = function (t) { return ' <span class="tip" tabindex="0" data-tip="' + esc(t) + '">i</span>'; };
  var reduceMotion = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  var ICON = {
    qr: '<svg class="ic-qr" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM14 18h2M18 14h2"/></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
    car: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="6" y="3" width="12" height="14" rx="3"/><path d="M6 11h12M9 21l1.5-4M15 21l-1.5-4"/><circle cx="9" cy="14" r=".6"/><circle cx="15" cy="14" r=".6"/></svg>',
    plane: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M10.5 13.5L3 11l1.5-1.5 8 .5 4.5-4.5a2 2 0 0 1 3 3L15.5 13l.5 8L14.5 22.5 12 15"/></svg>',
    ext: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>'
  };
  var gimg = function (q) { return "https://www.google.com/search?tbm=isch&q=" + encodeURIComponent(q); };
  var imgsrc = function (f, w) { return "https://commons.wikimedia.org/wiki/Special:FilePath/" + encodeURIComponent(f) + "?width=" + (w || 800); };
  function photo(key, q, cls) {
    var p = key && T.photos && T.photos[key];
    if (p) return '<figure class="ph ' + (cls || "") + '"><img loading="lazy" decoding="async" alt="' + esc(p.cap) + '" src="' + (p.src || imgsrc(p.f)) + '" onerror="this.closest(\'figure\').classList.add(\'ph-err\')">' +
      '<figcaption><span>' + esc(p.cap) + "</span>" + (p.src ? "<em>" + esc(p.by || "가족 제공") + "</em>" : '<a href="https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(p.f) + '" target="_blank" rel="noopener">© ' + esc(p.by) + " · " + esc(p.lic) + "</a>") + "</figcaption></figure>";
    if (q) return '<a class="ph ph-none ' + (cls || "") + '" target="_blank" rel="noopener" href="' + gimg(q) + '">' + ICON.ext + "<span>대표 사진 보기 (이미지 검색)</span></a>";
    return "";
  }
  var DAYCLS = { d1: "dc1", d2: "dc2", d3: "dc3", d4: "dc4" };
  var CAT = { move: "이동", tour: "관광", shop: "쇼핑", meal: "식사", rest: "숙소 · 휴식", event: "축제 · 이벤트" };
  var CATORD = ["move", "tour", "shop", "event", "meal", "rest"];

  /* ---------- Theme ---------- */
  function sysDark() { return !!(window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches); }
  function curDark() {
    var a = document.documentElement.getAttribute("data-theme");
    if (a === "dark") return true; if (a === "light") return false; return sysDark();
  }
  function applyTheme(t) {
    if (t === "light" || t === "dark") document.documentElement.setAttribute("data-theme", t);
    var b = $("#themeBtn"); if (!b) return;
    var dark = curDark();
    b.innerHTML = (dark
      ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>')
      + "<span>" + (dark ? "다크" : "라이트") + "</span>";
    b.setAttribute("aria-label", (dark ? "라이트" : "다크") + " 모드로 전환");
  }
  var theme = store.get(P + "theme") || "system";
  applyTheme(theme);

  /* ---------- 집계 ---------- */
  var dayTot = T.days.map(function (d) {
    var ls = T.legs.filter(function (l) { return l.d === d.id; });
    var alloc = {}; d.items.forEach(function (it) { alloc[it.cat] = (alloc[it.cat] || 0) + (it.h[1] - it.h[0]) * 60; });
    return { id: d.id, label: d.label, date: d.date, n: ls.length, min: ls.reduce(function (a, l) { return a + l.min; }, 0), alloc: alloc };
  });
  var totMin = dayTot.reduce(function (a, d) { return a + d.min; }, 0);
  var spotCnt = T.days.reduce(function (a, d) { return a + d.items.filter(function (i) { return i.cat === "tour" || i.cat === "shop" || i.cat === "event"; }).length; }, 0);

  /* 툴팁: 화면 안에 들어오도록 위치를 계산하는 플로팅 박스 (모바일 탭 · PC 호버 · 키보드 포커스) */
  var tipEl = null, tipFor = null;
  function hideTip() { if (tipEl) tipEl.classList.remove("on"); tipFor = null; }
  function showTip(t) {
    var txt = t.getAttribute("data-tip"); if (!txt) return;
    if (!tipEl) { tipEl = document.createElement("div"); tipEl.className = "ftip"; tipEl.setAttribute("role", "tooltip"); document.body.appendChild(tipEl); }
    tipEl.textContent = txt; tipEl.classList.add("on"); tipFor = t;
    var vw = document.documentElement.clientWidth, pad = 8;
    tipEl.style.maxWidth = Math.min(300, vw - pad * 2) + "px";
    tipEl.style.left = "0px"; tipEl.style.top = "0px";
    var r = t.getBoundingClientRect(), w = tipEl.offsetWidth, h = tipEl.offsetHeight;
    var x = r.left + r.width / 2 - w / 2; x = Math.max(pad, Math.min(x, vw - w - pad));
    var y = r.top - h - 8; if (y < pad) y = r.bottom + 8;
    tipEl.style.left = x + "px"; tipEl.style.top = y + "px";
  }
  var touchUI = ("ontouchstart" in window) || (navigator.maxTouchPoints > 0);
  document.addEventListener("mouseover", function (e) { if (touchUI) return; var t = e.target.closest && e.target.closest("[data-tip]"); if (t) showTip(t); else if (tipFor) hideTip(); });
  document.addEventListener("click", function (e) { var t = e.target.closest && e.target.closest("[data-tip]"); if (t) { if (tipFor === t && tipEl && tipEl.classList.contains("on")) hideTip(); else showTip(t); } else hideTip(); }, true);
  document.addEventListener("keyup", function (e) { if (e.key === "Tab") { var t = document.activeElement && document.activeElement.closest && document.activeElement.closest("[data-tip]"); if (t) showTip(t); else hideTip(); } if (e.key === "Escape") hideTip(); });
  window.addEventListener("scroll", hideTip, { passive: true }); window.addEventListener("resize", hideTip);

  /* ---------- Hero ---------- */
  function renderHero() {
    $("#heroTitle").textContent = T.title;
    $("#heroSub").textContent = T.period.label + " · " + T.period.nights + " · " + T.purpose;
    $("#travelers").innerHTML = T.travelers.map(function (p) {
      return '<span class="traveler' + (p.star ? " star" : "") + '">' + esc(p.name) + (p.role ? "<small>" + esc(p.role) + "</small>" : "") + "</span>";
    }).join("");
    var kp = [
      { k: "여행 기간", v: T.period.nights, s: "12/19(토) 08:10 출국 ~ 12/22(화) 22:40 귀국" },
      { k: "항공", v: "RS247 · ZE608", s: "인천 T2 → 나리타 T1 / 나리타 T3 → 인천 T1" },
      { k: "방문 · 쇼핑 일정", v: spotCnt + "곳", s: "아키하바라 · 스기나미 · 나카노 · @cosme · 시부야 스카이" },
      { k: "숙소", v: "키타야마 아사쿠사", s: "디럭스 아파트 · 3박 · 주방" }
    ];
    $("#kpis").innerHTML = kp.map(function (k) {
      return '<div class="card kpi"><div class="k">' + esc(k.k) + '</div><div class="v">' + esc(k.v) + '</div><div class="s">' + esc(k.s) + "</div></div>";
    }).join("");
    $("#dayCards").innerHTML = T.days.map(function (d, i) {
      var t = dayTot[i];
      return '<button type="button" class="card day-card ' + DAYCLS[d.id] + '" data-goday="' + d.id + '">' +
        '<span class="dc-hd"><b>' + d.label + "</b><em>" + esc(d.date) + "</em></span>" +
        '<span class="dc-t">' + esc(d.theme) + "</span>" +
        '<span class="dc-s">' + esc(d.summary) + "</span>" +
        '<span class="dc-m"><span>' + esc(d.wx) + "</span><span>지상 이동 " + hm(t.min) + "</span><span>일정 보기 →</span></span></button>";
    }).join("");
    $("#likes").innerHTML = T.likes.map(function (l) {
      return '<div class="card like"><div class="like-hd"><b>' + esc(l.who) + "</b><span>" + esc(l.t) + "</span></div>" +
        '<div class="like-picks">' + l.picks.map(function (p) {
          var d = T.days.filter(function (x) { return x.id === p[0]; })[0];
          return '<button type="button" class="like-pick ' + DAYCLS[p[0]] + '" data-goev="ev-' + p[0] + "-" + p[1] + '" data-day="' + p[0] + '"><i></i>' + esc(p[2]) + "<small>" + esc(d.label + " · " + d.date) + "</small></button>";
        }).join("") + "</div></div>";
    }).join("");
    renderWeather();
  }
  function tickHero() {
    var now = Date.now(), dep = Date.parse(T.departAt), ret = Date.parse(T.returnAt);
    var big = $("#ddayBig"), lbl = $("#ddayLbl"), pill = $("#statusPill");
    if (now < dep) {
      var ms = dep - now, d = Math.floor(ms / 864e5), h = Math.floor((ms % 864e5) / 36e5);
      big.textContent = d > 0 ? "D-" + d : "D-DAY";
      lbl.textContent = "출국까지 " + d + "일 " + h + "시간 (12/19 08:10 인천 T2)";
      pill.textContent = "출발 전";
    } else if (now <= ret) {
      var day = Math.floor((now - Date.parse(T.tripStart)) / 864e5) + 1;
      big.textContent = "DAY " + Math.min(Math.max(day, 1), 4);
      lbl.textContent = "여행 진행 중 · 즐거운 도쿄";
      pill.textContent = "진행 중";
    } else {
      big.textContent = "완료";
      lbl.textContent = "여행 종료 · 사진 공유 앨범 정리";
      pill.textContent = "종료";
    }
  }

  /* ---------- 날씨: 기온 꺾은선 + 강수확률 막대 ---------- */
  function renderWeather() {
    var W0 = T.weather;
    $("#weatherCard").innerHTML =
      '<div class="card-hd"><b>도쿄 아사쿠사 날씨 예보' + fn(1) + '</b><span class="muted small">2026.12.14 기준 · 선 = 기온(°C) · 막대 = 낮 강수확률(%)</span></div>' +
      '<div id="wxChart" class="fig-wx"></div>' +
      '<div class="wx-row">' + W0.map(function (w, i) {
        return '<div class="wx ' + DAYCLS["d" + (i + 1)] + '"><b>' + esc(w.d) + "</b><span>" + esc(w.wx) + "</span><em>" + w.lo + " / " + w.hi + "°C · 밤 " + w.pn + "%</em><small>" + esc(w.note) + "</small></div>";
      }).join("") + "</div>" +
      '<div class="links wx-links"><a class="chip-link" target="_blank" rel="noopener" href="https://tenki.jp/">' + ICON.ext + "tenki.jp</a>" +
      '<a class="chip-link" target="_blank" rel="noopener" href="' + T.sources[16].u + '">' + ICON.ext + "일본 기상청" + "</a></div>";
    var box = $("#wxChart");
    var draw = function () {
      var W = box.clientWidth || 320, H = 190, L = 34, R = 34, Tp = 16, B = 26;
      var iw = W - L - R, ih = H - Tp - B, n = W0.length, bw = Math.min(44, iw / n * 0.42);
      var tMin = 0, tMax = 15;
      var ty = function (v) { return Tp + ih - (v - tMin) / (tMax - tMin) * ih; };
      var py = function (v) { return Tp + ih - v / 100 * ih; };
      var cx = function (i) { return L + iw / n * (i + 0.5); };
      var s = '<svg viewBox="0 0 ' + W + " " + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="일별 최저 최고 기온 꺾은선과 강수확률 막대">';
      for (var g = 0; g <= 15; g += 5) {
        var y = ty(g);
        s += '<line class="gl" x1="' + L + '" x2="' + (W - R) + '" y1="' + y + '" y2="' + y + '"/><text class="gt" x="' + (L - 6) + '" y="' + (y + 4) + '" text-anchor="end">' + g + "°</text>";
        s += '<text class="gt" x="' + (W - R + 6) + '" y="' + (y + 4) + '">' + Math.round(g / 15 * 100) + "%</text>";
      }
      W0.forEach(function (w, i) {
        var bh = w.pd / 100 * ih;
        s += '<rect class="wx-bar" x="' + (cx(i) - bw / 2) + '" y="' + (Tp + ih - bh) + '" width="' + bw + '" height="' + Math.max(bh, 0) + '" rx="3"><title>' + esc(w.d) + " 낮 강수확률 " + w.pd + "%</title></rect>";
        s += '<text class="wx-pv" x="' + cx(i) + '" y="' + (Tp + ih - 6) + '" text-anchor="middle">' + w.pd + "%</text>";
        s += '<text class="gt" x="' + cx(i) + '" y="' + (H - 8) + '" text-anchor="middle">' + esc(w.d.split(" ")[0]) + "</text>";
      });
      ["hi", "lo"].forEach(function (k) {
        s += '<polyline class="wx-' + k + '" points="' + W0.map(function (w, i) { return cx(i).toFixed(1) + "," + ty(w[k]).toFixed(1); }).join(" ") + '"/>';
        W0.forEach(function (w, i) {
          s += '<circle class="wx-pt wx-' + k + '-pt" cx="' + cx(i) + '" cy="' + ty(w[k]) + '" r="3.5"><title>' + esc(w.d) + (k === "hi" ? " 최고 " : " 최저 ") + w[k] + "°C</title></circle>";
          s += '<text class="wx-t" x="' + (cx(i) + 7) + '" y="' + (ty(w[k]) + (k === "hi" ? -6 : 13)) + '">' + w[k] + "°</text>";
        });
      });
      box.innerHTML = s + "</svg>";
    };
    draw();
    if (window.ResizeObserver) new ResizeObserver(draw).observe(box);
  }

  /* ---------- 교통: 항공편 ---------- */
  function renderFlights() {
    $("#flights").innerHTML = T.flights.map(function (f) {
      return '<article class="card pass"><div class="pass-top"><span class="dir"><em>' + esc(f.dir) + "</em>" + esc(f.date) + '</span><span class="fno">' + esc(f.air) + " " + esc(f.no) + fn(1) + "</span></div>" +
        '<div class="pass-route"><div class="pt"><div class="code">' + f.from + '</div><div class="city">' + esc(f.fromCity) + '</div><div class="tm">' + f.dep + "</div></div>" +
        '<div class="mid">' + ICON.plane + esc(f.dur) + '</div><div class="pt r"><div class="code">' + f.to + '</div><div class="city">' + esc(f.toCity) + '</div><div class="tm">' + f.arr + "</div></div></div>" +
        '<dl class="pass-meta"><div><dt>예약번호</dt><dd class="mono">' + esc(f.pnr) + tip("공개 사이트라 일부만 표기 · 전체 번호는 항공사 앱 · 메일 확인") + "</dd></div><div><dt>수하물</dt><dd>" + esc(f.bag) + "</dd></div>" +
        "<div><dt>탑승객</dt><dd>4명</dd></div><div><dt>항공사</dt><dd><a href=\"" + f.url + '" target="_blank" rel="noopener">웹사이트</a></dd></div>' +
        (f.board ? "<div><dt>탑승 시작</dt><dd class=\"mono\">" + esc(f.board) + "</dd></div><div><dt>게이트</dt><dd>" + esc(f.gate) + "</dd></div>" : "") + "</dl>" +
        (f.seats ? '<div class="pass-seats"><span class="ps-ck">' + esc(f.ck) + (f.qr ? " · 이름을 누르면 탑승권 QR" : "") + "</span>" + f.seats.map(function (x, i) {
          return f.qr ? '<button type="button" class="seat bp-open" data-bp="' + T.flights.indexOf(f) + ":" + i + '" aria-label="' + esc(x[1]) + ' 모바일 탑승권 QR 보기"><b class="mono">' + esc(x[0]) + "</b>" + esc(x[1]) + ICON.qr + "</button>" : '<span class="seat"><b class="mono">' + esc(x[0]) + "</b>" + esc(x[1]) + "</span>";
        }).join("") + (f.qr ? '<button type="button" class="btn primary bp-all" data-bp="' + T.flights.indexOf(f) + ':0">모바일 탑승권 4매 보기</button>' : "") + "</div>" : "") + "</article>";
    }).join("") + vjwCard();
  }

  /* ---------- Visit Japan Web 입국 심사 · 세관 QR (여권 정보 포함 → 암호화 데이터 안에만 보관) ---------- */
  function vjwReady() { return T.vjw ? T.vjw.list.filter(function (x) { return x[2]; }) : []; }
  function vjwCard() {
    if (!T.vjw) return "";
    var ok = vjwReady(), miss = T.vjw.list.filter(function (x) { return !x[2]; });
    return '<article class="card pass vjw-card"><div class="pass-top"><span class="dir"><em>입국</em>12/19 (토) · 나리타 T1</span><span class="fno">Visit Japan Web</span></div>' +
      '<p class="vjw-lead">입국 심사 · 세관 신고 QR — 심사대 · 세관 키오스크에서 <b>1인 1매씩</b> 제시' + tip("가족이라도 각자 QR을 읽혀야 함 · 사이트 안에 저장돼 있어 로밍 · 데이터 없이도 열림 · 여권 정보가 들어 있어 비밀번호 잠금 데이터에만 보관") + "</p>" +
      '<div class="pass-seats vjw-seats">' + T.vjw.list.map(function (x) {
        return x[2] ? '<button type="button" class="seat bp-open" data-bp="vjw:' + ok.indexOf(x) + '" aria-label="' + esc(x[1]) + ' 입국 QR 보기"><b>' + esc(x[1]) + "</b>" + ICON.qr + "</button>"
          : '<span class="seat vjw-miss" title="QR 미등록"><b>' + esc(x[1]) + '</b><span class="vjw-en">미등록</span></span>';
      }).join("") +
      (ok.length ? '<button type="button" class="btn primary bp-all" data-bp="vjw:0">입국 QR ' + ok.length + "매 보기</button>" : "") + "</div>" +
      (miss.length ? '<p class="vjw-warn">' + miss.map(function (x) { return esc(x[1]); }).join(" · ") + ' QR 아직 없음 → Visit Japan Web 앱에서 발급 화면 캡처해 공유하면 추가 · 원본 앱 화면도 그대로 사용 가능</p>' : "") +
      '<p class="vjw-src">출처: <a href="' + T.vjw.url + '" target="_blank" rel="noopener">Visit Japan Web (일본 디지털청)</a> 발급 QR을 재생성 · ' + esc(T.vjw.got) + " 반영</p></article>";
  }

  /* ---------- 모바일 탑승권 QR (BCBP 데이터 → QR 재생성 · 데이터는 암호화 파일 안에만 있음) ---------- */
  var BP = (function () {
    var fi = 0, ix = 0, m = null;
    function qrSvg(text, kind) {
      try { var q = qrcode(0, "M"); q.addData(text, "Byte"); q.make(); return q.createSvgTag({ cellSize: 8, margin: 4, scalable: true }); }
      catch (e) { return '<p class="small">QR 생성 실패 — ' + (kind === "VJW" ? "Visit Japan Web 앱" : "에어서울 앱 탑승권") + " 사용</p>"; }
    }
    function list() { return fi === "vjw" ? vjwReady() : T.flights[fi].qr; }
    function draw() {
      if (fi === "vjw") return drawVjw();
      var f = T.flights[fi], r = f.qr[ix];
      m.innerHTML = '<div class="bp-card" role="dialog" aria-modal="true" aria-label="모바일 탑승권">' +
        '<div class="bp-hd"><b>' + esc(f.air) + " " + esc(f.no) + '</b><span>' + esc(f.date) + " · " + esc(f.from) + " → " + esc(f.to) + '</span><button type="button" class="bp-x" data-bpx aria-label="닫기">×</button></div>' +
        '<div class="bp-name"><span>' + esc(r[1]) + '</span><b class="mono">' + esc(r[0]) + '</b></div>' +
        '<div class="bp-qr">' + qrSvg(r[2]) + "</div>" +
        '<dl class="bp-meta"><div><dt>탑승 시작</dt><dd class="mono">' + esc(f.board || "-") + '</dd></div><div><dt>출발</dt><dd class="mono">' + esc(f.dep) + '</dd></div><div><dt>게이트</dt><dd>' + esc((f.gate || "-").split(" · ")[0]) + "</dd></div></dl>" +
        '<p class="bp-tip">화면 밝기를 최대로 · 스캐너에 화면을 평평하게 대기 · 문제가 있으면 에어서울 앱 탑승권 사용</p>' +
        nav() + "</div>";
    }
    function nav() {
      var n = list().length;
      return '<div class="bp-nav"><button type="button" class="btn" data-bpn="-1"' + (ix === 0 ? " disabled" : "") + '>← 이전</button><span>' + (ix + 1) + " / " + n + '</span><button type="button" class="btn" data-bpn="1"' + (ix === n - 1 ? " disabled" : "") + ">다음 →</button></div>";
    }
    function drawVjw() {
      var r = vjwReady()[ix];
      m.innerHTML = '<div class="bp-card vjw-bp" role="dialog" aria-modal="true" aria-label="Visit Japan Web 입국 QR">' +
        '<div class="bp-hd vjw-hd"><b>Visit Japan Web</b><span>입국 심사 · 세관 신고 QR · 나리타 12/19</span><button type="button" class="bp-x" data-bpx aria-label="닫기">×</button></div>' +
        '<div class="bp-name"><span>' + esc(r[1]) + "</span></div>" +
        '<div class="bp-qr">' + qrSvg(r[2], "VJW") + "</div>" +
        '<p class="bp-tip">입국 심사대 · 세관 전자신고 키오스크에 이 화면 제시 · 밝기 최대 · 인식 안 되면 Visit Japan Web 앱 원본 화면 사용</p>' + nav() + "</div>";
    }
    function open(f, i) {
      fi = f; ix = i;
      if (!m) {
        m = document.createElement("div"); m.className = "bp-modal"; document.body.appendChild(m);
        m.addEventListener("click", function (e) {
          if (e.target === m || e.target.closest("[data-bpx]")) return close();
          var n = e.target.closest("[data-bpn]"); if (n) { ix = Math.max(0, Math.min(list().length - 1, ix + (+n.getAttribute("data-bpn")))); draw(); }
        });
        document.addEventListener("keydown", function (e) {
          if (!m || m.hidden) return;
          if (e.key === "Escape") close();
          else if (e.key === "ArrowRight" && ix < list().length - 1) { ix++; draw(); }
          else if (e.key === "ArrowLeft" && ix > 0) { ix--; draw(); }
        });
        var sx = 0; m.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; }, { passive: true });
        m.addEventListener("touchend", function (e) { var d = e.changedTouches[0].clientX - sx; if (Math.abs(d) > 60) { var n = ix + (d < 0 ? 1 : -1); if (n >= 0 && n < list().length) { ix = n; draw(); } } });
      }
      m.hidden = false; document.body.classList.add("modal-open"); draw();
    }
    function close() { m.hidden = true; m.innerHTML = ""; document.body.classList.remove("modal-open"); }
    document.addEventListener("click", function (e) { var b = e.target.closest("[data-bp]"); if (!b) return; var p = b.getAttribute("data-bp").split(":"); open(p[0] === "vjw" ? "vjw" : +p[0], +p[1]); });
    return { open: open };
  })();

  /* ---------- 교통: 동선도 (구글 지도 배경 + 경로 오버레이) ----------
     구글 지도 임베드(중심 · 줌 고정)를 배경으로 깔고, 같은 웹 메르카토르 투영으로 경로를 SVG로 겹쳐 그림.
     지도를 끌면 경로와 어긋나므로 배경 지도는 조작 잠금 → '구글 지도에서 열기'로 큰 지도 이동 */
  var curMap = "all";
  function renderMap() {
    var by = {}; T.places.forEach(function (p) { by[p.k] = p; });
    var CEN = { lat: 35.676, lon: 139.7175 };
    var LAB = { hotel: [0, -12, "middle"], senso: [-9, 12, "end"], riverwalk: [0, 18, "middle"], skytree: [9, 4, "start"], kaminari: [-9, 14, "end"], akiba: [-9, 4, "end"], suginami: [0, -12, "middle"], nakano: [0, 18, "middle"], tokyost: [9, 4, "start"], harajuku: [-9, -4, "end"], miyashita: [-9, 8, "end"], shibuya: [9, 14, "start"], shiba: [9, 4, "start"], ueno: [-9, -6, "end"], ginza: [9, 12, "start"] };
    var proj = function (lat, lon, z) {
      var sc = 256 * Math.pow(2, z), sn = Math.sin(lat * Math.PI / 180);
      return [(lon + 180) / 360 * sc, (0.5 - Math.log((1 + sn) / (1 - sn)) / (4 * Math.PI)) * sc];
    };
    var box = $("#routeMap"), curZ = null, frame, svgBox;
    box.innerHTML = '<iframe class="gmap" title="도쿄 구글 지도" loading="lazy" referrerpolicy="no-referrer-when-downgrade" tabindex="-1" aria-hidden="true"></iframe><div class="gmap-ov"></div>' +
      '<a class="gmap-open chip-link" target="_blank" rel="noopener" href="https://www.google.com/maps/@' + CEN.lat + "," + CEN.lon + ',12z">' + ICON.ext + "구글 지도에서 열기</a>";
    frame = $(".gmap", box); svgBox = $(".gmap-ov", box);
    var draw = function () {
      var W = box.clientWidth || 340, z = W >= 720 ? 12 : 11;
      var H = z === 12 ? 480 : Math.round(Math.max(280, Math.min(360, W * 0.8)));
      box.style.height = H + "px";
      if (z !== curZ) { curZ = z; frame.src = "https://maps.google.com/maps?ll=" + CEN.lat + "," + CEN.lon + "&z=" + z + "&t=m&hl=ko&output=embed"; }
      var c0 = proj(CEN.lat, CEN.lon, z);
      var px = function (lat, lon) { var p = proj(lat, lon, z); return [W / 2 + p[0] - c0[0], H / 2 + p[1] - c0[1]]; };
      var s = '<svg viewBox="0 0 ' + W + " " + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="일자별 동선 (구글 지도 배경)">';
      ["d1", "d2", "d3", "d4"].forEach(function (d) {
        var pts = T.routes[d].map(function (kk) { var p = by[kk]; return px(p.lat, p.lon).map(function (v) { return v.toFixed(1); }).join(","); });
        var on = curMap === d || curMap === "all";
        s += '<polyline class="rt-halo' + (on ? "" : " dim") + '" points="' + pts.join(" ") + '"/>';
        s += '<polyline class="rt ' + DAYCLS[d] + (on ? "" : " dim") + '" points="' + pts.join(" ") + '"/>';
      });
      T.places.forEach(function (p) {
        var c = px(p.lat, p.lon), on = curMap === "all" || p.d.indexOf(curMap) > -1, L = LAB[p.k] || [9, 4, "start"];
        if (c[0] < -20 || c[0] > W + 20) return;
        s += '<g class="pt' + (on ? "" : " dim") + (p.k === "hotel" ? " home" : "") + '"><circle cx="' + c[0].toFixed(1) + '" cy="' + c[1].toFixed(1) + '" r="' + (p.k === "hotel" ? 6.5 : 5) + '"/>' +
          '<text x="' + (c[0] + L[0]).toFixed(1) + '" y="' + (c[1] + L[1]).toFixed(1) + '" text-anchor="' + L[2] + '">' + esc(p.n) + "</text></g>";
      });
      svgBox.innerHTML = s + "</svg>";
    };
    draw();
    if (window.ResizeObserver) new ResizeObserver(draw).observe(box); else window.addEventListener("resize", draw);
    renderMap.draw = draw;
    var lg = $("#mapLegend");
    lg.innerHTML = [["all", "전체"], ["d1", "Day 1"], ["d2", "Day 2"], ["d3", "Day 3"], ["d4", "Day 4"]].map(function (x) {
      return '<button type="button" class="lg-btn ' + (DAYCLS[x[0]] || "") + (curMap === x[0] ? " on" : "") + '" data-map="' + x[0] + '"><i></i>' + x[1] + "</button>";
    }).join("");
    lg.addEventListener("click", function (e) {
      var b = e.target.closest("[data-map]"); if (!b) return;
      curMap = b.getAttribute("data-map");
      $$(".lg-btn", lg).forEach(function (x) { x.classList.toggle("on", x === b); });
      draw(); renderDayRoutes();
    });
    renderDayRoutes();
  }
  /* 일자별 구글 지도 경로 링크 (여러 지점 경유) */
  function renderDayRoutes() {
    var by = {}; T.places.forEach(function (p) { by[p.k] = p; });
    var el = $("#dayRoutes"); if (!el) return;
    el.innerHTML = ["d1", "d2", "d3", "d4"].filter(function (d) { return curMap === "all" || curMap === d; }).map(function (d) {
      var r = T.routes[d], url = "https://www.google.com/maps/dir/" + r.map(function (k) { return by[k].lat + "," + by[k].lon; }).join("/");
      var dd = T.days.filter(function (x) { return x.id === d; })[0];
      return '<a class="chip-link ' + DAYCLS[d] + '" target="_blank" rel="noopener" href="' + url + '">' + ICON.ext + dd.label + " 경로 · 구글 지도</a>";
    }).join("");
  }

  /* ---------- 교통: 차트 ---------- */
  function renderCharts() {
    var mx = 250;
    $("#kmChart").innerHTML = '<div class="hbars">' + dayTot.map(function (d) {
      return '<div class="hbar ' + DAYCLS[d.id] + '"><span class="lb">' + d.label + " <small>" + esc(d.date) + '</small></span><div class="tr"><div class="fl" style="width:' + (d.min / mx * 100) + '%" title="' + d.n + "구간 · " + hm(d.min) + '"></div></div><span class="vv">' + d.min + "</span></div>";
    }).join("") + '</div><div class="haxis"><span></span><div class="ticks"><span>0</span><span>50</span><span>100</span><span>150</span><span>200</span><span>250</span></div><span></span></div>';

    /* 일자별 시간 배분 (구분별 누적 막대) */
    var full = 0; dayTot.forEach(function (d) { var t = 0; Object.keys(d.alloc).forEach(function (c) { t += d.alloc[c]; }); full = Math.max(full, t); });
    var used = {}; dayTot.forEach(function (d) { Object.keys(d.alloc).forEach(function (c) { used[c] = 1; }); });
    $("#hrChart").innerHTML = '<div class="stk">' + dayTot.map(function (d) {
      var tot = 0; Object.keys(d.alloc).forEach(function (c) { tot += d.alloc[c]; });
      return '<div class="stk-row"><span class="lb">' + d.label + '</span><div class="stk-tr">' + CATORD.filter(function (c) { return d.alloc[c]; }).map(function (c) {
        var m = d.alloc[c];
        return '<i class="c-' + c + '" style="width:' + (m / full * 100) + '%" title="' + CAT[c] + " " + hm(m) + '"></i>';
      }).join("") + '</div><span class="vv">' + (tot / 60).toFixed(1) + "h</span></div>";
    }).join("") + '</div><div class="legend stk-lg">' + CATORD.filter(function (c) { return used[c]; }).map(function (c) { return '<span class="c-' + c + '"><i style="background:var(--c)"></i>' + CAT[c] + "</span>"; }).join("") + "</div>";
  }

  /* ---------- 교통: 구간표 ---------- */
  function renderLegs() {
    var td = function (l, v, cls) { return '<td data-l="' + l + '" class="' + (cls || "") + '">' + v + "</td>"; };
    $("#legAcc").innerHTML = T.days.map(function (d, di) {
      var ls = T.legs.filter(function (l) { return l.d === d.id; });
      var tot = ls.reduce(function (s, l) { return s + l.min; }, 0), yy = ls.reduce(function (s, l) { return s + (l.yen || 0); }, 0);
      return '<details class="card leg-acc ' + DAYCLS[d.id] + '"><summary><i></i><b>' + d.label + " · " + esc(d.date) + '</b><span>' + ls.length + "구간 · 약 " + hm(tot) + (yy ? " · 1인 " + yen(yy) : "") + '</span><em class="acc-ic" aria-hidden="true"></em></summary>' +
        '<div class="ctable-wrap"><table class="ctable"><thead><tr><th>출발</th><th>도착</th><th>교통수단</th><th>예상 소요</th><th>길찾기</th></tr></thead><tbody>' +
        ls.map(function (l) {
          return "<tr>" + td("출발", esc(l.from)) + td("도착", esc(l.to)) +
            td("교통수단", esc(l.mode) + (l.yen ? ' <em class="tbd">1인 ' + yen(l.yen) + "</em>" : "") + fn(l.fn)) +
            td("예상 소요", "약 " + hm(l.min), "num") +
            td("길찾기", '<a class="chip-link" target="_blank" rel="noopener" href="' + groute(l.from + " Tokyo", l.to + " Tokyo") + '">' + ICON.ext + "구글 지도</a>") + "</tr>";
        }).join("") + "</tbody></table></div></details>";
    }).join("");
    $("#driveNotes").innerHTML = [
      "가온 · 라온은 일본 철도 기준 12세 이상 → 4인 모두 성인 요금 적용",
      "Day 2는 비 예보(84%)에 맞춰 역 직결 · 실내 상점가 위주 · 도보 구간은 버스로 대체",
      "Day 1은 오다이바 왕복(4회 · 이동 약 2시간 40분) 대신 숙소 도보권으로 변경 → 지하철은 오시아게 → 아사쿠사 1구간만",
      "Day 3 하라주쿠 → 미야시타 파크 → 시부야 스크램블 스퀘어는 도보 연결 (13분 + 7분)",
      "스카이라이너는 전석 지정 → 12/22 16:00 전후 열차 사전 예매 권장",
      "소요 시간은 일정표 기준 추정치 — 당일 구글 지도 · 역 안내로 재확인"
    ].map(function (n) { return "<li>" + esc(n) + "</li>"; }).join("");
  }

  /* 장소 정보: 기본 정보(base)는 바로 보이고, 상세(info)는 툴팁 칩으로 */
  function infoBox(it) {
    if (!it.base && !it.info && !it.desc) return "";
    var h = '<div class="ev-info"><div class="ev-info-hd">장소 정보' + fn(it.fnBase || it.fn) + (it.fn2 ? fn(it.fn2) : "") + (it.desc ? fn(30) : "") + "</div>" + (it.desc ? '<p class="ev-desc">' + esc(it.desc) + "</p>" : "");
    if (it.base) h += '<dl class="ev-base">' + it.base.map(function (r) {
      return "<div><dt>" + esc(r[0]) + "</dt><dd>" + esc(r[1]) + (r[2] ? tip(r[2]) : "") + "</dd></div>";
    }).join("") + "</dl>";
    if (it.info) h += '<div class="ev-more"><span class="ev-more-l">상세</span>' + it.info.map(function (r) {
      return '<span class="dchip" tabindex="0" data-tip="' + esc(r[1]) + '">' + esc(r[0]) + "<i>i</i></span>";
    }).join("") + "</div>";
    return h + "</div>";
  }

  /* ---------- Schedule ---------- */
  var curDay = store.get(P + "day") || "d1";
  function placeLinks(it) {
    if (!it.q) return "";
    return '<div class="links"><a class="chip-link" target="_blank" rel="noopener" href="' + esc(it.url || gmap(it.q)) + '">' + ICON.ext + "구글 지도</a>" +
      '<button class="chip-link" type="button" data-copy="' + esc(it.q) + '">검색어 복사</button></div>';
  }
  function renderDayTabs() {
    $("#dayTabs").innerHTML = T.days.map(function (d) {
      return '<button class="day-tab" role="tab" aria-selected="' + (d.id === curDay) + '" data-day="' + d.id + '"><b>' + d.label + " · " + d.date + "</b><span>" + esc(d.theme) + "</span></button>";
    }).join("");
  }
  function renderGantt(day) {
    var x0 = 4, x1 = 24, W = 720, L = 8, R = 8, top = 18, barH = 30;
    var sx = function (h) { return L + (h - x0) / (x1 - x0) * (W - L - R); };
    var svg = '<svg viewBox="0 0 ' + W + ' 76" role="img" aria-label="' + esc(day.label) + ' 시간대별 일정 막대">';
    for (var h = x0; h <= x1; h += 2) {
      var x = sx(h);
      svg += '<line class="grid" x1="' + x + '" x2="' + x + '" y1="' + (top - 4) + '" y2="' + (top + barH + 4) + '"/>';
      svg += '<text x="' + x + '" y="' + (top + barH + 18) + '" text-anchor="' + (h === x0 ? "start" : h === x1 ? "end" : "middle") + '">' + (h < 10 ? "0" : "") + h + ":00</text>";
    }
    day.items.forEach(function (it, i) {
      var a = sx(it.h[0]), b = sx(it.h[1]);
      svg += '<rect class="seg c-' + it.cat + '" style="fill:var(--c)" x="' + a + '" y="' + top + '" width="' + Math.max(b - a - 1, 2) + '" height="' + barH + '" rx="3" data-i="' + i + '" tabindex="0"><title>' + esc(it.t + " · " + it.tag) + "</title></rect>";
    });
    svg += "</svg>";
    var cats = {}; day.items.forEach(function (it) { cats[it.cat] = 1; });
    $("#gantt").innerHTML =
      '<div class="gantt-head"><b>' + day.label + " 시간 배분 (04:00 ~ 24:00)</b>" +
      '<div class="legend">' + Object.keys(cats).map(function (c) { return '<span class="c-' + c + '"><i style="background:var(--c)"></i>' + CAT[c] + "</span>"; }).join("") + "</div></div>" +
      '<div class="gantt-wrap">' + svg + "</div>";
    $$(".seg", $("#gantt")).forEach(function (el) {
      var i = el.getAttribute("data-i");
      el.addEventListener("mouseenter", function () { if (!gtipPinned) showGtip(el, day, i, false); });
      el.addEventListener("mouseleave", function () { if (!gtipPinned) hideGtip(); });
      el.addEventListener("click", function (e) { e.stopPropagation(); showGtip(el, day, i, true); });
      el.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); showGtip(el, day, i, true); } });
    });
  }
  var gtipPinned = false;
  function gtipEl() {
    var t = $("#gtip");
    if (!t) {
      t = document.createElement("div"); t.id = "gtip"; t.hidden = true; t.setAttribute("role", "dialog"); t.setAttribute("aria-label", "일정 요약");
      document.body.appendChild(t);
      t.addEventListener("click", function (e) {
        e.stopPropagation();
        if (e.target.closest(".gtip-x")) { hideGtip(); return; }
        var go = e.target.closest("[data-goev]");
        if (go) { hideGtip(); goEvent(go.getAttribute("data-goev")); }
      });
    }
    return t;
  }
  function showGtip(el, day, i, pin) {
    var it = day.items[+i], t = gtipEl();
    gtipPinned = pin; t.classList.toggle("pinned", pin);
    t.innerHTML =
      '<div class="gtip-hd"><b>' + esc(it.t) + '</b><span class="ev-tag c-' + it.cat + '">' + esc(it.tag) + "</span>" +
        (pin ? '<button type="button" class="gtip-x" aria-label="닫기">×</button>' : "") + "</div>" +
      '<div class="gtip-tt">' + esc(it.title) + "</div>" +
      '<div class="gtip-pl">' + esc(it.place) + "</div>" +
      (pin ? '<button type="button" class="gtip-go" data-goev="ev-' + day.id + "-" + i + '">상세 일정 보기 ↓</button>'
           : '<div class="gtip-hint">클릭하면 상세 일정 보기 링크 표시</div>');
    t.hidden = false;
    var r = el.getBoundingClientRect(), w = t.offsetWidth, h = t.offsetHeight;
    var x = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), window.innerWidth - w - 8);
    var y = r.top - h - 8; if (y < 64) y = r.bottom + 8;
    t.style.left = x + "px"; t.style.top = y + "px";
    if (pin) { var g = t.querySelector(".gtip-go"); g && g.focus({ preventScroll: true }); }
  }
  function hideGtip() { var t = $("#gtip"); if (t) t.hidden = true; gtipPinned = false; }
  function goEvent(id) {
    var target = document.getElementById(id); if (!target) return;
    target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
    target.classList.remove("flash"); void target.offsetWidth; target.classList.add("flash");
  }
  function splitTime(t) { var p = t.split("~"); return "<span>" + p[0].trim() + "</span><span>~ " + (p[1] || "").trim() + "</span>"; }
  function renderDay() {
    var day = T.days.filter(function (d) { return d.id === curDay; })[0] || T.days[0];
    $$(".day-tab").forEach(function (b) { b.setAttribute("aria-selected", b.getAttribute("data-day") === day.id); });
    renderGantt(day); renderBrief(day);
    $("#timeline").innerHTML = day.items.map(function (it, i) {
      return '<li class="card ev c-' + it.cat + '" id="ev-' + day.id + "-" + i + '" data-s="' + it.s + '" data-e="' + it.e + '">' +
        '<div class="ev-time"><div class="t">' + splitTime(it.t) + '</div><span class="ev-tag">' + esc(it.tag) + '</span><span class="now-badge" hidden>● NOW</span></div>' +
        '<div class="ev-body">' + photo(it.ph, it.phq, "ev-ph") + '<h3>' + esc(it.title) + fn(it.info ? 0 : it.fn) + "</h3>" +
          '<div class="ev-meta"><span>' + ICON.pin + esc(it.place) + "</span>" +
          (it.by && it.by !== "-" ? "<span>" + ICON.car + esc(it.by) + "</span>" : "") + "</div>" +
          infoBox(it) +
          (it.vjw && vjwReady().length ? '<button type="button" class="btn primary vjw-ev" data-bp="vjw:0">' + ICON.qr + " 입국 QR 보기 (Visit Japan Web)</button>" : "") +
          placeLinks(it) +
          '<details class="memo ev-fm" data-evm="' + evKey(day.id, it) + '"><summary>메모 · 팁<em class="fm-dot" hidden>가족 메모</em></summary>' + (it.memo ? "<p>" + esc(it.memo) + "</p>" : "") +
            '<div class="ck-memo" data-memo="' + evKey(day.id, it) + '"><label class="sr" for="m-' + evKey(day.id, it) + '">가족 메모</label><textarea id="m-' + evKey(day.id, it) + '" rows="2" placeholder="가족 메모 입력 (모두에게 공유 · 자동 저장)"></textarea><div class="ck-memo-ft"><span class="ck-st" aria-live="polite"></span></div></div></details>' +
          (it.ed ? '<span class="ed-badge">수정됨' + (it.edBy ? " · " + esc(it.edBy) : "") + "</span>" : "") +
          (Edit.on() ? '<div class="ev-edit"><button class="btn" type="button" data-ed="' + i + '">수정</button><button class="btn" type="button" data-del="' + i + '">삭제</button></div>' : "") +
        "</div></li>";
    }).join("");
    markNow(); Edit.bar(day);
    day.items.forEach(function (it) { paintMemo(evKey(day.id, it)); });
  }
  /* 일정 카드 가족 메모 키 — 문서 ID c3 + 일자번호 + 시작 HHMM (기존 규칙: c + 숫자) */
  function evKey(dayId, it) { return "c3" + dayId.slice(1) + (it.s || "").slice(11, 16).replace(":", ""); }
  function markNow() {
    var now = Date.now();
    $$("#timeline .ev").forEach(function (li) {
      var s = Date.parse(li.getAttribute("data-s")), e = Date.parse(li.getAttribute("data-e"));
      var on = now >= s && now < e;
      li.classList.toggle("now", on); li.classList.toggle("past", now >= e);
      li.querySelector(".now-badge").hidden = !on;
    });
  }
  function autoDay() {
    var now = Date.now();
    for (var i = 0; i < T.days.length; i++) {
      var its = T.days[i].items, last = its[its.length - 1];
      if (now < Date.parse(last.e) && now >= Date.parse(its[0].s) - 6 * 36e5) return T.days[i].id;
    }
    return null;
  }
  /* ---------- 지금 · 다음 일정 ---------- */
  function allItems() {
    var out = [];
    T.days.forEach(function (d) { d.items.forEach(function (it, i) { out.push({ d: d, it: it, i: i }); }); });
    return out;
  }
  function rel(ms) {
    var m = Math.round(ms / 60000);
    if (m < 60) return m + "분 후";
    var h = Math.floor(m / 60), r = m % 60;
    if (h < 24) return h + "시간" + (r ? " " + r + "분" : "") + " 후";
    return Math.floor(h / 24) + "일 " + (h % 24) + "시간 후";
  }
  function nowNext() {
    var t = Date.now(), cur = null, nxt = null;
    allItems().forEach(function (x) {
      var s = Date.parse(x.it.s), e = Date.parse(x.it.e);
      if (t >= s && t < e) cur = x;
      if (s > t && (!nxt || s < Date.parse(nxt.it.s))) nxt = x;
    });
    return { cur: cur, nxt: nxt, t: t };
  }
  function nnRow(x, label, sub2) {
    if (!x) return "";
    return '<button type="button" class="nn-row c-' + x.it.cat + '" data-goev="ev-' + x.d.id + "-" + x.i + '" data-day="' + x.d.id + '">' +
      '<span class="nn-lb">' + label + '</span><span class="nn-t">' + esc(x.d.label + " · " + x.it.t) + '</span>' +
      '<b>' + esc(x.it.title) + '</b><span class="nn-pl">' + esc(x.it.place) + (sub2 ? " · " + sub2 : "") + "</span></button>";
  }
  function renderNow() {
    var n = nowNext(), html;
    if (!n.cur && !n.nxt) html = '<div class="nn-empty">여행 일정 모두 완료 · 수고 많으셨습니다</div>';
    else html = nnRow(n.cur, "지금", "") + nnRow(n.nxt, n.cur ? "다음" : "다음 일정", n.nxt ? rel(Date.parse(n.nxt.it.s) - n.t) : "");
    var c = $("#nowCard"); if (c) c.innerHTML = '<div class="nn-hd"><b>지금 · 다음 일정</b><span>' + new Date().toTimeString().slice(0, 5) + " 기준</span></div>" + html +
      (n.cur && n.cur.it.q ? '<div class="links nn-links"><a class="chip-link" target="_blank" rel="noopener" href="' + gmap(n.cur.it.q) + '">' + ICON.ext + "구글 지도</a></div>" : "");
    var s = $("#sideNow"); if (s) s.innerHTML = '<div class="nn-hd"><b>지금 · 다음</b></div>' + (html);
  }
  function renderBrief(day) {
    var ls = T.legs.filter(function (l) { return l.d === day.id; });
    var mn = ls.reduce(function (s, l) { return s + l.min; }, 0);
    var spots = day.items.filter(function (i) { return i.cat === "tour" || i.cat === "shop" || i.cat === "event"; }).length, meals = day.items.filter(function (i) { return i.cat === "meal"; }).length;
    $("#dayBrief").innerHTML = '<div class="db-hd ' + DAYCLS[day.id] + '"><b>' + day.label + " · " + esc(day.date) + "</b><span>" + esc(day.theme) + "</span></div>" +
      '<div class="db-kpi"><div><span>날씨</span><b>' + esc(day.wx.split(" · ")[0]) + '</b></div><div><span>지상 이동</span><b>' + hm(mn) + '</b></div><div><span>방문 · 식사</span><b>' + spots + " · " + meals + "</b></div></div>" +
      '<ol class="db-legs">' + ls.map(function (l) { return "<li><span>" + esc(l.from) + " → " + esc(l.to) + "</span><em>" + esc(l.mode) + " · 약 " + hm(l.min) + "</em></li>"; }).join("") + "</ol>" +
      (function () { var sp = daySpend(day); return sp && sp.n ? '<a class="db-cost" href="#cost" data-jump="cost"><span>이 날 경비 ' + sp.n + "건</span><b>" + won(sp.all) + "</b><em>지출 완료 " + won(sp.paid) + "</em></a>" : ""; })();
  }

  function goDay(id) { curDay = id; store.set(P + "day", curDay); renderDay(); jump("schedule"); }

  /* ---------- Hotel ---------- */
  function renderHotel() {
    var h = T.hotel;
    $("#hotelPick").innerHTML =
      '<div class="main">' + photo("hotel", null, "hp-ph") + '<div class="label">Booked · ' + esc(h.status) + tip("공개 사이트라 일정번호 일부만 표기") + '</div><h3>' + esc(h.name) + fn(1) + '</h3><div class="en">' + esc(h.en) + " · " + esc(h.room) + "</div>" +
      '<div class="deal"><div><span>요금</span><b>' + esc(h.price) + "</b></div><div><span>입 · 퇴실</span><b>" + esc(h.inout) + "</b></div></div>" +
      '<dl class="kv hk"><div><dt>주소</dt><dd>' + esc(h.addr) + fn(14) + '</dd></div><div><dt>숙박</dt><dd>' + esc(h.nights) + "</dd></div></dl>" +
      '<div class="links"><a class="chip-link" target="_blank" rel="noopener" href="' + gmap(h.q) + '">' + ICON.ext + "구글 지도</a>" +
      '<button class="chip-link" type="button" data-copy="' + esc(h.addrCopy) + '">주소 복사 (택시용 일본어)</button></div></div>' +
      '<ul class="reasons">' + h.rules.map(function (r) { return '<li class="' + (r.warn ? "warn" : "") + '"><b>' + esc(r.k) + "</b><span>" + esc(r.v) + "</span></li>"; }).join("") + "</ul>";
    $("#hotelFac").innerHTML = h.facilities.map(function (f) { return '<span class="fact">' + esc(f) + "</span>"; }).join("") + fn(14);
    $("#marts").innerHTML = h.marts.map(function (m) {
      return '<article class="card mart' + (m.star ? " star" : "") + '">' + (m.ph ? photo(m.ph, null, "mt-ph") : "") + '<div class="mt-hd"><b>' + esc(m.n) + fn(1) + '</b><span class="mt-h">' + esc(m.h) + "</span></div><p>" + esc(m.t) + "</p>" +
        '<div class="links"><a class="chip-link" target="_blank" rel="noopener" href="' + gmap(m.q) + '">' + ICON.ext + "구글 지도</a></div></article>";
    }).join("");
  }

  /* ---------- Food ---------- */
  function renderFood() {
    var foodCard = function (f) {
      return '<article class="card food' + (f.star ? " star" : "") + '">' + photo(f.ph, null, "fd-ph") + '<div class="fd-d">' + esc(f.d) + "</div>" +
        "<h4>" + esc(f.name) + fn(f.fn) + "<small>" + esc(f.area) + "</small></h4>" +
        '<dl class="kv"><div><dt>메뉴</dt><dd>' + esc(f.menu) + "</dd></div><div><dt>가격</dt><dd>" + esc(f.price) + "</dd></div><div><dt>메모</dt><dd>" + esc(f.note) + "</dd></div></dl>" +
        '<div class="links"><a class="chip-link" target="_blank" rel="noopener" href="' + gmap(f.q) + '">' + ICON.ext + "구글 지도</a>" +
        '<a class="chip-link" target="_blank" rel="noopener" href="' + gimg(f.q) + '">' + ICON.ext + "사진</a></div></article>";
    };
    var isL = function (t) { return /점심/.test(t); };
    var fL = T.foods.filter(function (f) { return isL(f.d); }), fD = T.foods.filter(function (f) { return !isL(f.d); });
    $("#foodGridL").innerHTML = fL.map(foodCard).join("");
    $("#foodGridD").innerHTML = fD.map(foodCard).join("");
    /* 체인점 가이드 */
    var fx = T.fx, krw = function (y) { return Math.round(y * fx.rate / 1000) / 10; };
    var chainCard = function (c) {
      return '<article class="card food chain' + (c.star ? " star" : "") + '">' + photo(c.ph, c.q, "fd-ph") +
        '<div class="fd-d">' + esc(c.when) + " · 체인</div>" +
        "<h4>" + esc(c.n) + fn(c.fn) + (c.fn2 ? fn(c.fn2) : "") + "<small>" + esc(c.jp) + "</small></h4>" +
        '<div class="sign-chip"><b>간판</b><span>' + esc(c.sign) + "</span></div>" +
        '<p class="ch-intro">' + esc(c.intro) + "</p>" +
        '<ul class="ch-menu">' + c.menu.map(function (m) { return "<li><span>" + esc(m[0]) + '</span><b class="v num">' + esc(m[1]) + "</b></li>"; }).join("") + "</ul>" +
        '<dl class="kv"><div><dt>가격대</dt><dd>' + esc(c.price) + (c.tip ? tip(c.tip) : "") + "</dd></div></dl>" +
        '<div class="links"><a class="chip-link" target="_blank" rel="noopener" href="' + gmap(c.q) + '">' + ICON.ext + "근처 매장 지도</a>" +
        '<a class="chip-link" target="_blank" rel="noopener" href="' + gimg(c.jp + " 看板") + '">' + ICON.ext + "간판 사진 더 보기</a></div></article>";
    };
    var cL = T.chains.filter(function (c) { return isL(c.when); }), cD = T.chains.filter(function (c) { return !isL(c.when); });
    $("#chainGridL").innerHTML = cL.map(chainCard).join("");
    $("#chainGridD").innerHTML = cD.map(chainCard).join("");
    $("#accLunchSum").textContent = "식당 " + fL.length + "곳 · 체인 " + cL.length + "곳 · 1인 1만 원 상한";
    $("#accDinnerSum").textContent = "식당 " + fD.length + "곳 · 체인 " + cD.length + "곳 · 뷔페 " + T.buffets.length + "곳 · 4인 15만 원 상한";
    /* 뷔페 후보 */
    $("#buffetGrid").innerHTML = T.buffets.map(function (b, i) {
      var k = krw(b.price), over = b.price * fx.rate > 40000;
      return '<article class="card food buffet' + (b.star ? " star" : "") + '">' + photo(b.ph, b.q, "fd-ph") +
        '<div class="fd-d">' + (b.fixed ? "확정 · " : "대안 · ") + esc(b.type) + "</div>" +
        "<h4>" + esc(b.n) + fn(b.fn) + (b.fn2 ? fn(b.fn2) : "") + "<small>" + esc(b.jp) + " · " + esc(b.area) + "</small></h4>" +
        '<div class="bf-price"><b class="num">' + yen(b.price) + (b.price === 3058 ? "~" : "") + '</b><span>1인 ≈ ' + k + "만 원" + (b.price === 3058 ? "~" : "") + '</span><em class="' + (over ? "warn" : "ok") + '">' + (over ? "상한 경계" : "예산 내") + "</em>" + (b.fixed ? '<em class="fix">Day 1 예약</em>' : "") + "</div>" +
        '<dl class="kv"><div><dt>요금</dt><dd>' + esc(b.priceTxt) + '</dd></div><div><dt>영업</dt><dd>' + esc(b.time) + '</dd></div><div><dt>추천일</dt><dd>' + esc(b.day) + '</dd></div><div><dt>장점</dt><dd>' + esc(b.pros) + '</dd></div><div><dt>주의</dt><dd>' + esc(b.note) + "</dd></div></dl>" +
        '<div class="links"><a class="chip-link" target="_blank" rel="noopener" href="' + gmap(b.q) + '">' + ICON.ext + "구글 지도</a>" +
        '<a class="chip-link" target="_blank" rel="noopener" href="' + gimg(b.q) + '">' + ICON.ext + "사진</a></div></article>";
    }).join("");
    $("#fxNote").innerHTML = "환산 기준 " + esc(fx.label) + fn(fx.fn) + " · 1인 3~4만 원 ≈ " + yen(Math.round(30000 / fx.rate)) + " ~ " + yen(Math.round(40000 / fx.rate)) + " · 가온 · 라온은 12세 이상이라 성인 요금";
    /* 점심 예산 범위 막대 (1인 · 천 원) */
    var LB = T.lunchBudget, lmx = 20;
    $("#lunchChart").innerHTML = '<div class="rng">' + LB.rows.map(function (r) {
      var over = r.hi > LB.cap;
      return '<div class="rng-row' + (over ? " over" : "") + '"><span class="lb">' + esc(r.n) + (r.tip ? tip(r.tip) : "") + "<small>" + esc(r.d) + '</small></span><div class="rng-tr"><i class="rng-bar" style="left:' + (r.lo / lmx * 100) + "%;width:" + Math.max((r.hi - r.lo) / lmx * 100, 1.5) + '%"></i><b class="rng-cap" style="left:' + (LB.cap / lmx * 100) + '%"></b></div><span class="vv">' + r.lo + (r.hi !== r.lo ? "~" + r.hi : "") + "</span></div>";
    }).join("") + '</div><div class="haxis rng-ax"><span></span><div class="ticks"><span>0</span><span>5</span><span>10</span><span>15</span><span>20</span></div><span></span></div>' +
      '<p class="small muted rng-note"><i class="cap-key"></i>세로선 = 점심 원칙 상한 1인 1만 원 (약 ' + yen(Math.round(10000 / T.fx.rate / 10) * 10) + " · " + esc(T.fx.label) + ") · 단위 1인 천 원" + fn(T.fx.fn) + fn(49) + "</p>";
    /* 저녁 예산 범위 막대 */
    var B = T.dinnerBudget, mx = 20;
    $("#budgetChart").innerHTML = '<div class="rng">' + B.rows.map(function (r) {
      return '<div class="rng-row"><span class="lb">' + esc(r.n) + (r.tip ? tip(r.tip) : "") + "<small>" + esc(r.d) + '</small></span><div class="rng-tr"><i class="rng-bar" style="left:' + (r.lo / mx * 100) + "%;width:" + Math.max((r.hi - r.lo) / mx * 100, 1.5) + '%" title="' + r.lo + (r.hi !== r.lo ? " ~ " + r.hi : "") + '만 원"></i><b class="rng-cap" style="left:' + (B.cap / mx * 100) + '%"></b></div><span class="vv">' + r.lo + (r.hi !== r.lo ? "~" + r.hi : "") + "</span></div>";
    }).join("") + '</div><div class="haxis rng-ax"><span></span><div class="ticks"><span>0</span><span>5</span><span>10</span><span>15</span><span>20</span></div><span></span></div>' +
      '<p class="small muted rng-note"><i class="cap-key"></i>세로선 = 저녁 원칙 상한 4인 ' + B.cap + "만 원 (약 " + yen(Math.round(B.cap * 10000 / T.fx.rate / 100) * 100) + " · " + esc(T.fx.label) + ")" + fn(1) + fn(T.fx.fn) + "</p>";
    var sum = 0;
    var rows = T.fees.map(function (f) {
      var v = f.adult == null ? "현장 확인" : f.adult === 0 ? "무료" : yen(f.adult);
      var t = f.adult == null ? "–" : f.adult === 0 ? "0엔" : yen(f.adult * 4);
      if (f.adult && !f.opt) sum += f.adult * 4;
      return '<div class="fee-row' + (f.opt ? " opt" : "") + '"><span>' + esc(f.n) + fn(f.fn) + '</span><span class="num">' + v + '</span><b class="v num">' + t + "</b></div>";
    }).join("");
    $("#feeCard").innerHTML =
      '<div class="fee-row hd"><span>항목</span><span>1인</span><span>4인</span></div>' + rows +
      '<div class="fee-row tot"><span>합계 (선택 · 현장 확인 항목 제외)</span><span></span><b class="v num">' + yen(sum) + "</b></div>" +
      '<p class="small muted">가온 · 라온 모두 12세 이상 → 일본 철도 성인 요금 기준. 스카이라이너 요금은 게이세이 공식 표기 기준' + fn(11) + " · 탑승 전 재확인.</p>";
  }

  /* ---------- 비용 (가족 공유 장부) ----------
     기본 항목은 data.js costs.items (k = 고정 번호) · 지급 체크 · 실제 금액은 메모 컬렉션 문서 c40xx 에 JSON 저장
     직접 추가한 항목은 c41 + 숫자 문서 (text 비우면 삭제) — 기존 Firestore 규칙(ID c+숫자 · text/at) 그대로 사용 */
  var CATS_C = ["항공", "숙박", "식사", "교통", "기타"];
  var won = function (n) { return Math.round(n).toLocaleString("ko-KR") + "원"; };
  var costUI = { cat: "", st: "", sort: "date" };
  function costDefaults() {
    var rate = T.fx.rate, out = [];
    T.costs.items.forEach(function (x) {
      var amt = x.krw;
      if (x.legsDay) amt = T.legs.filter(function (l) { return l.d === x.legsDay; }).reduce(function (s, l) { return s + (l.yen || 0); }, 0) * 4 * rate;
      if (x.yen) amt = x.yen * rate;
      out.push({ id: "c40" + ("0" + x.k).slice(-2), cat: x.cat, d: x.d, n: x.n, m: x.m || "", a: Math.round(amt), p: !!x.paid, est: !!x.est, fn: x.fn, base: true, yen: x.yen || (x.legsDay ? Math.round(amt / rate) : 0) });
    });
    return out;
  }
  function costRows() {
    var rows = costDefaults().map(function (r) {
      var v = Memo.get(r.id), o = null;
      if (v && v.text) { try { o = JSON.parse(v.text); } catch (e) {} }
      if (o) {
        if (o.a != null && o.a !== "") { r.a = +o.a; r.est = false; r.edited = true; }
        if (o.p != null) r.p = !!o.p;
        if (o.d) r.d = o.d; if (o.m != null && o.m !== "") r.m = o.m;
      }
      return r;
    });
    Memo.keys().forEach(function (k) {
      if (!/^c41\d+$/.test(k)) return;
      var v = Memo.get(k), o = null; if (!v || !v.text) return;
      try { o = JSON.parse(v.text); } catch (e) {}
      if (o && o.n) rows.push({ id: k, cat: o.cat || "기타", d: o.d || "", n: o.n, m: o.m || "", a: +o.a || 0, p: !!o.p, est: false, user: true, by: o.by || "" });
    });
    return rows;
  }
  function costSave(r, patch) {
    if (r.user) {
      var o = { cat: r.cat, d: r.d, n: r.n, m: r.m, a: r.a, p: r.p }; for (var k in patch) o[k] = patch[k];
      Memo.set(r.id, JSON.stringify(o));
    } else {
      var cur = {}; var v = Memo.get(r.id); if (v && v.text) { try { cur = JSON.parse(v.text) || {}; } catch (e) {} }
      for (var j in patch) cur[j] = patch[j];
      Memo.set(r.id, JSON.stringify(cur));
    }
  }
  function md(d) { return d ? (+d.slice(5, 7)) + "/" + (+d.slice(8, 10)) : "-"; }
  function renderCost() {
    var rows = costRows();
    var total = 0, paid = 0;
    rows.forEach(function (r) { total += r.a; if (r.p) paid += r.a; });
    var estSum = rows.filter(function (r) { return r.est; }).reduce(function (s, r) { return s + r.a; }, 0);
    $("#costKpi").innerHTML =
      '<div class="card kpi"><span class="k">총 경비 (4인)</span><b class="v num">' + won(total) + '</b><span class="s">실제 입력 금액 우선 · 나머지 예상 상한</span></div>' +
      '<div class="card kpi paid"><span class="k">지출 완료</span><b class="v num">' + won(paid) + '</b><span class="s">' + rows.filter(function (r) { return r.p; }).length + "건 · 전체의 " + (total ? Math.round(paid / total * 100) : 0) + '%</span></div>' +
      '<div class="card kpi"><span class="k">남은 지출 예정</span><b class="v num">' + won(total - paid) + '</b><span class="s">그중 예상 금액 ' + won(estSum) + '</span></div>' +
      '<div class="card kpi"><span class="k">1인당</span><b class="v num">' + won(total / 4) + '</b><span class="s">4인 균등 기준</span></div>';
    var cats = CATS_C.map(function (c) {
      var rs = rows.filter(function (r) { return r.cat === c; });
      return { k: c, v: rs.reduce(function (s, r) { return s + r.a; }, 0), p: rs.filter(function (r) { return r.p; }).reduce(function (s, r) { return s + r.a; }, 0) };
    });
    var mx = Math.max.apply(null, cats.map(function (c) { return c.v; })) || 1;
    $("#costChart").innerHTML = '<div class="cbar">' + cats.map(function (c, i) {
      return '<div class="cb-row"><span class="cb-k">' + c.k + '</span><div class="cb-tr" title="지출 ' + won(c.p) + " / 전체 " + won(c.v) + '"><i class="cb-b c' + i + '" style="width:' + (c.v / mx * 100) + '%"><em style="width:' + (c.v ? c.p / c.v * 100 : 0) + '%"></em></i></div><span class="cb-v num">' + won(c.v) + "<small>" + (total ? Math.round(c.v / total * 100) : 0) + "% · 지출 " + won(c.p) + "</small></span></div>";
    }).join("") + '</div><p class="small muted cb-note"><i class="lg-paid"></i>진한 부분 = 지출 완료 · <i class="lg-rest"></i>연한 부분 = 남은 예정 · 환산 ' + esc(T.fx.label) + fn(T.fx.fn) + "</p>";
    /* 내역 */
    var f = rows.filter(function (r) { return (!costUI.cat || r.cat === costUI.cat) && (!costUI.st || (costUI.st === "p" ? r.p : !r.p)); });
    var S = { date: function (x, y) { return (x.d || "9").localeCompare(y.d || "9") || CATS_C.indexOf(x.cat) - CATS_C.indexOf(y.cat); },
      dated: function (x, y) { return (y.d || "").localeCompare(x.d || ""); },
      amt: function (x, y) { return y.a - x.a; }, amta: function (x, y) { return x.a - y.a; },
      cat: function (x, y) { return CATS_C.indexOf(x.cat) - CATS_C.indexOf(y.cat) || (x.d || "").localeCompare(y.d || ""); },
      name: function (x, y) { return x.n.localeCompare(y.n, "ko"); } };
    f.sort(S[costUI.sort] || S.date);
    var th = function (key, label, cls) { var on = costUI.sort === key || (key === "date" && costUI.sort === "dated") || (key === "amt" && costUI.sort === "amta");
      return '<th class="' + (cls || "") + (on ? " on" : "") + '"><button type="button" data-csort="' + key + '">' + label + (on ? (costUI.sort === "dated" || costUI.sort === "amt" ? " ↓" : " ↑") : "") + "</button></th>"; };
    $("#costLedger").innerHTML =
      '<div class="cl-tools"><label>구분<select id="clCat"><option value="">전체</option>' + CATS_C.map(function (c) { return '<option' + (costUI.cat === c ? " selected" : "") + ">" + c + "</option>"; }).join("") + '</select></label>' +
      '<label>상태<select id="clSt"><option value="">전체</option><option value="p"' + (costUI.st === "p" ? " selected" : "") + '>지급 완료</option><option value="u"' + (costUI.st === "u" ? " selected" : "") + '>미지급</option></select></label>' +
      '<label>정렬<select id="clSort">' + [["date", "날짜 ↑"], ["dated", "날짜 ↓"], ["amt", "금액 큰 순"], ["amta", "금액 작은 순"], ["cat", "구분"], ["name", "항목명"]].map(function (o) { return '<option value="' + o[0] + '"' + (costUI.sort === o[0] ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") + "</select></label>" +
      '<span class="cl-sum">' + f.length + "건 · " + won(f.reduce(function (s, r) { return s + r.a; }, 0)) + '</span><button class="btn primary" type="button" id="clAdd">+ 비용 추가</button></div>' +
      '<div class="cl-wrap"><table class="ctable cl-table"><thead><tr><th class="c-chk">지급</th>' + th("cat", "구분") + th("date", "날짜") + th("name", "항목") + '<th>내용</th>' + th("amt", "금액", "num") + '<th class="c-act"></th></tr></thead><tbody>' +
      f.map(function (r) {
        return '<tr class="' + (r.p ? "is-paid" : "") + (r.est ? " is-est" : "") + '"><td class="c-chk"><input type="checkbox" aria-label="' + esc(r.n) + ' 지급" data-cpaid="' + r.id + '"' + (r.p ? " checked" : "") + "></td>" +
          '<td data-l="구분"><span class="cat-tag ct-' + CATS_C.indexOf(r.cat) + '">' + esc(r.cat) + "</span></td>" +
          '<td data-l="날짜" class="num">' + md(r.d) + "</td>" +
          '<td data-l="항목" class="c-name">' + esc(r.n) + fn(r.fn) + (r.user ? '<em class="u-tag">직접 입력' + (r.by ? " · " + esc(r.by) : "") + "</em>" : "") + "</td>" +
          '<td data-l="내용" class="c-memo">' + esc(r.m) + (r.yen ? '<small>≈ ' + yen(r.yen) + "</small>" : "") + "</td>" +
          '<td data-l="금액" class="num c-amt">' + won(r.a) + (r.est ? '<small>예상</small>' : r.edited ? "<small>실제</small>" : "") + "</td>" +
          '<td class="c-act"><button class="btn" type="button" data-cedit="' + r.id + '">수정</button></td></tr>';
      }).join("") + "</tbody></table></div>";
    /* 일정 탭 · 개요 연결 */
    try { renderBrief(T.days.filter(function (d) { return d.id === curDay; })[0] || T.days[0]); } catch (e) {}
  }
  function costForm(r) {
    var isNew = !r, x = r || { cat: "식사", d: "2026-12-19", n: "", m: "", a: "", p: true, user: true };
    var m = $("#edModal");
    if (!m) { m = document.createElement("div"); m.id = "edModal"; m.className = "ed-modal"; document.body.appendChild(m);
      m.addEventListener("click", function (e) { if (e.target === m || e.target.closest("[data-close]")) { m.hidden = true; m.innerHTML = ""; document.body.classList.remove("modal-open"); } }); }
    var close = function () { m.hidden = true; m.innerHTML = ""; document.body.classList.remove("modal-open"); };
    m.innerHTML = '<div class="ed-card card" role="dialog" aria-modal="true"><h3>' + (isNew ? "비용 추가" : "비용 수정") + '</h3><p class="small muted">가족 모두에게 공유 · 저장 즉시 비용 탭 카드 · 차트 · 일정 요약에 반영</p>' +
      '<form id="cForm" class="ed-form" novalidate><div class="ed-2"><label>구분<select id="cfC"' + (x.base ? " disabled" : "") + ">" + CATS_C.map(function (c) { return "<option" + (c === x.cat ? " selected" : "") + ">" + c + "</option>"; }).join("") + '</select></label><label>날짜<input id="cfD" type="date" value="' + esc(x.d) + '"></label></div>' +
      '<label>항목<input id="cfN" value="' + esc(x.n) + '"' + (x.base ? " disabled" : "") + ' placeholder="예: 편의점 간식"></label>' +
      '<label>내용<input id="cfM" value="' + esc(x.m) + '" placeholder="예: 로손 · 음료 4개"></label>' +
      '<div class="ed-2"><label>금액<input id="cfA" type="number" inputmode="decimal" min="0" step="1" value="' + (x.a === "" ? "" : Math.round(x.a)) + '"></label><label>통화<select id="cfU"><option value="krw">원</option><option value="jpy">엔 (× ' + T.fx.rate + ')</option></select></label></div>' +
      '<label class="ed-chk"><input id="cfP" type="checkbox"' + (x.p ? " checked" : "") + "> 지급(지출) 완료</label>" +
      (x.base && x.est ? '<p class="small muted">금액을 바꾸면 "예상" → "실제" 금액으로 표시</p>' : "") +
      '<p class="ed-err" id="edErr" hidden></p><div class="ed-act">' +
      (x.user && !isNew ? '<button class="btn danger" type="button" id="cfDel">삭제</button>' : "") +
      (x.base && (x.edited || Memo.get(x.id)) ? '<button class="btn" type="button" id="cfReset">기본값</button>' : "") +
      '<button class="btn" type="button" data-close>취소</button><button class="btn primary" type="submit">저장</button></div></form></div>';
    m.hidden = false; document.body.classList.add("modal-open");
    $("#cForm").addEventListener("submit", function (ev) {
      ev.preventDefault();
      var a = $("#cfA").value, err = $("#edErr");
      if (isNew && !$("#cfN").value.trim()) { err.hidden = false; err.textContent = "항목명을 입력해 줘"; return; }
      if (a === "" || isNaN(+a) || +a < 0) { err.hidden = false; err.textContent = "금액을 숫자로 입력해 줘"; return; }
      var amt = Math.round(+a * ($("#cfU").value === "jpy" ? T.fx.rate : 1));
      if (isNew) {
        var id = "c41" + String(Date.now()).slice(-9);
        Memo.set(id, JSON.stringify({ cat: $("#cfC").value, d: $("#cfD").value, n: $("#cfN").value.trim(), m: $("#cfM").value.trim(), a: amt, p: $("#cfP").checked }));
      } else if (x.user) {
        costSave(x, { cat: $("#cfC").value, d: $("#cfD").value, n: $("#cfN").value.trim() || x.n, m: $("#cfM").value.trim(), a: amt, p: $("#cfP").checked });
      } else {
        var patch = { d: $("#cfD").value, m: $("#cfM").value.trim(), p: $("#cfP").checked };
        if (amt !== Math.round(x.a) || x.edited) patch.a = amt;
        costSave(x, patch);
      }
      close(); renderCost(); toast("비용 저장 · 가족 공유");
    });
    var del = $("#cfDel"); if (del) del.addEventListener("click", function () { Memo.set(x.id, ""); close(); renderCost(); toast("비용 항목 삭제"); });
    var rs = $("#cfReset"); if (rs) rs.addEventListener("click", function () { Memo.set(x.id, ""); close(); renderCost(); toast("기본값으로 되돌림"); });
  }
  function setupCost() {
    var root = $("#cost");
    root.addEventListener("change", function (e) {
      var t = e.target;
      if (t.id === "clCat") { costUI.cat = t.value; renderCost(); }
      else if (t.id === "clSt") { costUI.st = t.value; renderCost(); }
      else if (t.id === "clSort") { costUI.sort = t.value; renderCost(); }
      else if (t.hasAttribute("data-cpaid")) {
        var r = costRows().filter(function (x) { return x.id === t.getAttribute("data-cpaid"); })[0]; if (!r) return;
        costSave(r, { p: t.checked }); renderCost(); toast(t.checked ? "지급 완료로 표시" : "미지급으로 변경");
      }
    });
    root.addEventListener("click", function (e) {
      var s = e.target.closest("[data-csort]");
      if (s) { var k = s.getAttribute("data-csort"); costUI.sort = k === "date" ? (costUI.sort === "date" ? "dated" : "date") : k === "amt" ? (costUI.sort === "amt" ? "amta" : "amt") : k; renderCost(); return; }
      if (e.target.closest("#clAdd")) { costForm(null); return; }
      var ed = e.target.closest("[data-cedit]");
      if (ed) { var r = costRows().filter(function (x) { return x.id === ed.getAttribute("data-cedit"); })[0]; if (r) costForm(r); }
    });
    Memo.on(function (id) { if (/^c4[01]\d+$/.test(id)) renderCost(); });
  }
  function daySpend(day) {
    var dt = DATESC[day.id]; if (!dt) return null;
    var rs = costRows().filter(function (r) { return r.d === dt; });
    return { n: rs.length, all: rs.reduce(function (s, r) { return s + r.a; }, 0), paid: rs.filter(function (r) { return r.p; }).reduce(function (s, r) { return s + r.a; }, 0) };
  }
  var DATESC = { d1: "2026-12-19", d2: "2026-12-20", d3: "2026-12-21", d4: "2026-12-22" };

  /* ---------- Checklist ---------- */
  var CK = P + "checks";
  var checks = (function () { try { return JSON.parse(store.get(CK) || "{}") || {}; } catch (e) { return {}; } })();
  function renderChecks() {
    $("#checks").innerHTML = T.checklist.map(function (c) {
      return '<li class="card chk-card"><label class="chk' + (checks[c.id] ? " done" : "") + '" for="' + c.id + '"><input type="checkbox" id="' + c.id + '"' + (checks[c.id] ? " checked" : "") + ">" +
        '<div><div class="top-row"><span class="cat">[' + esc(c.cat) + "]</span><b>" + esc(c.name) + "</b></div><p>" + esc(c.detail) + "</p></div></label>" +
        '<div class="ck-memo" data-memo="' + c.id + '"><label class="sr" for="m-' + c.id + '">' + esc(c.name) + ' 메모</label>' +
        '<textarea id="m-' + c.id + '" rows="2" placeholder="메모 입력 (가족 모두에게 공유)"></textarea>' +
        '<div class="ck-memo-ft"><span class="ck-st" aria-live="polite"></span></div></div></li>';
    }).join("");
    updateProgress();
  }
  /* 체크 상태 서버 동기화 — 메모와 같은 컬렉션에 문서 ID c101~c1xx 로 저장 (text "1" = 완료)
     기존 Firestore 규칙(ID c+숫자 · text/at 필드)을 그대로 사용 */
  var ckKey = function (id) { return "c" + (100 + parseInt(id.slice(1), 10)); };
  var ckFromKey = function (k) { var n = parseInt(k.slice(1), 10); return n > 100 ? "c" + (n - 100) : null; };
  function paintCheck(id) {
    var inp = document.getElementById(id); if (!inp) return;
    inp.checked = !!checks[id]; inp.closest(".chk").classList.toggle("done", !!checks[id]);
  }
  function setupCheckSync() {
    T.checklist.forEach(function (c) { var v = Memo.get(ckKey(c.id)); if (v) checks[c.id] = v.text === "1"; paintCheck(c.id); });
    updateProgress();
    Memo.on(function (k, v) {
      var id = ckFromKey(k); if (!id || !document.getElementById(id)) return;
      checks[id] = !!(v && v.text === "1"); store.set(CK, JSON.stringify(checks)); paintCheck(id); updateProgress();
    });
    /* 최초 연결 시: 이 기기에만 체크돼 있고 서버에 기록이 없는 항목은 서버로 올림 (1회) */
    Memo.onReady(function () {
      if (store.get(P + "ckmig")) return;
      T.checklist.forEach(function (c) { if (checks[c.id] && !Memo.has(ckKey(c.id))) Memo.set(ckKey(c.id), "1"); });
      store.set(P + "ckmig", "1");
    });
  }
  function updateProgress() {
    var n = T.checklist.length, d = T.checklist.filter(function (c) { return checks[c.id]; }).length;
    $("#ckCnt").textContent = d + " / " + n; $("#ckBar").style.width = (d / n * 100) + "%";
  }

  /* ---------- 공유 메모 (서버 저장 · 실시간 동기화) ----------
     sync-config.js 의 window.FAM_SYNC 에 Firebase 설정이 있으면 Firestore 에 저장,
     없으면 이 기기에만 임시 저장 (서버 연결 후 자동 업로드) */
  var fbApp = null;
  var Memo = (function () {
    var LK = P + "memos", cache = {}, db = null, col = null, mode = "local", listeners = [], readyFns = [], firstSnap = false;
    try { cache = JSON.parse(store.get(LK) || "{}") || {}; } catch (e) { cache = {}; }
    var saveLocal = function () { store.set(LK, JSON.stringify(cache)); };
    var emit = function (id) { listeners.forEach(function (f) { f(id, cache[id]); }); };
    var load = function (src) { return new Promise(function (ok, no) { var s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); };
    function connect() {
      var S = window.FAM_SYNC;
      if (!S || !S.firebase || !S.firebase.apiKey) { setMode("local"); return; }
      var V = "https://www.gstatic.com/firebasejs/10.12.5/";
      setMode("connecting");
      load(V + "firebase-app-compat.js").then(function () { return load(V + "firebase-firestore-compat.js"); }).then(function () {
        return S.anonymousAuth ? load(V + "firebase-auth-compat.js") : null;
      }).then(function () {
        var app = firebase.initializeApp(S.firebase, "fam80"); fbApp = app;
        db = app.firestore();
        try { db.enablePersistence({ synchronizeTabs: true }).catch(function () {}); } catch (e) {}
        var cu = app.auth ? app.auth().currentUser : null;
        var ready = !S.anonymousAuth ? Promise.resolve() : new Promise(function (ok) {
          var un = app.auth().onAuthStateChanged(function (u) {
            un();
            if (u && u.isAnonymous) ok(u);
            else if (u) ok(app.auth().signOut().then(function () { return app.auth().signInAnonymously(); }));
            else ok(app.auth().signInAnonymously());
          });
        });
        return ready.then(function () {
          col = db.collection(S.collection || "fam80_trip_memos");
          Edit.attach(app, db);
          col.onSnapshot(function (snap) {
            snap.docChanges().forEach(function (ch) {
              var v = ch.doc.data() || {};
              var loc = cache[ch.doc.id];
              if (loc && loc.pending && (loc.at || 0) > (v.at || 0)) return;
              cache[ch.doc.id] = { text: v.text || "", at: v.at || 0 }; emit(ch.doc.id);
            });
            saveLocal(); setMode("server");
            if (!firstSnap) { firstSnap = true; readyFns.forEach(function (f) { f(); }); }
          }, function () { setMode("error"); });
          Object.keys(cache).forEach(function (id) { if (cache[id].pending) push(id); });
        });
      }).catch(function () { setMode("error"); });
    }
    function push(id) {
      var v = cache[id]; if (!col || !v) return;
      col.doc(id).set({ text: v.text, at: v.at }).then(function () { if (cache[id] === v) { delete v.pending; saveLocal(); emit(id); } }, function () { setMode("error"); });
    }
    function setMode(m) { mode = m; var b = $("#syncState"); if (!b) return;
      var T0 = { local: ["로컬", "서버 미연결 · 이 기기에만 저장 중"], connecting: ["연결 중", "서버 연결 중…"], server: ["동기화", "서버 저장 · 모든 기기에서 확인 가능"], error: ["오류", "서버 연결 실패 · 이 기기에 임시 저장 (재접속 시 업로드)"] }[m];
      b.className = "sync-state s-" + m; b.innerHTML = "<b>" + T0[0] + "</b><span>" + T0[1] + "</span>"; }
    return {
      init: connect,
      get: function (id) { return cache[id]; },
      set: function (id, text) { cache[id] = { text: text, at: Date.now(), pending: true }; saveLocal(); if (col) push(id); emit(id); },
      on: function (f) { listeners.push(f); },
      onReady: function (f) { readyFns.push(f); },
      has: function (id) { return Object.prototype.hasOwnProperty.call(cache, id); },
      keys: function () { return Object.keys(cache); },
      mode: function () { return mode; }
    };
  })();
  function fmtAt(t) { if (!t) return ""; var d = new Date(t); return (d.getMonth() + 1) + "/" + d.getDate() + " " + ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2); }
  function paintMemo(id) {
    var box = document.querySelector('[data-memo="' + id + '"]'); if (!box) return;
    var ta = box.querySelector("textarea"), st = box.querySelector(".ck-st"), v = Memo.get(id);
    if (document.activeElement !== ta) ta.value = v ? v.text : "";
    box.classList.toggle("has", !!(v && v.text));
    var dt = box.closest(".ev-fm"); if (dt) { var dot = dt.querySelector(".fm-dot"); if (dot) dot.hidden = !(v && v.text); }
    st.textContent = !v ? "" : v.pending ? (Memo.mode() === "server" ? "저장 중…" : "이 기기에 저장됨 · " + fmtAt(v.at)) : "서버 저장됨 · " + fmtAt(v.at);
  }
  function setupMemos() {
    T.checklist.forEach(function (c) { paintMemo(c.id); });
    Memo.on(function (id) { paintMemo(id); });
    var timers = {};
    $("#checks").addEventListener("input", function (e) {
      var box = e.target.closest("[data-memo]"); if (!box || e.target.tagName !== "TEXTAREA") return;
      var id = box.getAttribute("data-memo"), val = e.target.value;
      box.querySelector(".ck-st").textContent = "입력 중…";
      clearTimeout(timers[id]); timers[id] = setTimeout(function () { Memo.set(id, val); }, 700);
    });
    $("#checks").addEventListener("focusout", function (e) {
      var box = e.target.closest && e.target.closest("[data-memo]"); if (!box) return;
      var id = box.getAttribute("data-memo"); clearTimeout(timers[id]);
      var v = Memo.get(id); if (!v || v.text !== e.target.value) Memo.set(id, e.target.value);
    });
    ["#timeline"].forEach(function (sel) {
      var root = $(sel);
      root.addEventListener("input", function (e) {
        var box = e.target.closest("[data-memo]"); if (!box || e.target.tagName !== "TEXTAREA") return;
        var id = box.getAttribute("data-memo"), val = e.target.value;
        box.querySelector(".ck-st").textContent = "입력 중…";
        clearTimeout(timers[id]); timers[id] = setTimeout(function () { Memo.set(id, val); }, 700);
      });
      root.addEventListener("focusout", function (e) {
        var box = e.target.closest && e.target.closest("[data-memo]"); if (!box || e.target.tagName !== "TEXTAREA") return;
        var id = box.getAttribute("data-memo"); clearTimeout(timers[id]);
        var v = Memo.get(id); if ((v ? v.text : "") !== e.target.value) Memo.set(id, e.target.value);
      });
    });
    setupCheckSync();
    Memo.init();
  }

  /* ---------- Contacts & footnotes ---------- */
  function renderContacts() {
    var cards = T.contacts.map(function (c) {
      return '<div class="card"><span class="k">' + esc(c.k) + fn(c.fn) + '</span><span class="tel">' + esc(c.tel) + "</span>" +
        '<div class="actions"><a class="btn primary" href="tel:' + c.tel.replace(/[^0-9+]/g, "") + '">전화 걸기</a><button class="btn" type="button" data-copy="' + esc(c.tel) + '">번호 복사</button></div></div>';
    }).join("");
    cards += '<div class="card warn-card"><span class="k">일본 긴급</span><span class="tel">110 · 119</span><span class="small">110 경찰 (사고 · 도난) · 119 구급 · 소방 — 무료 · 24시간. 통화 시 현재 위치(역 · 건물명) 먼저 전달</span></div>';
    $("#emg").innerHTML = cards;
    $("#footnotes").innerHTML = "<ol>" + T.sources.slice().sort(function (x, y) { return x.n - y.n; }).map(function (s) {
      return '<li id="fn' + s.n + '">' + esc(s.t) + ' — <a href="' + esc(s.u) + '" target="_blank" rel="noopener">' + esc(s.u) + "</a></li>";
    }).join("") + "</ol>";
    $("#rev").textContent = "Rev. " + T.revision + " · 기준일 " + T.updated;
    $("#srcCount").textContent = T.sources.length + "건 · 눌러서 펼치기";
  }

  /* ---------- Utilities ---------- */
  function toast(msg) {
    var t = $("#toast") || document.body.appendChild(Object.assign(document.createElement("div"), { id: "toast" }));
    t.textContent = msg; t.hidden = false;
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.hidden = true; }, 1600);
  }
  function copy(text) {
    var done = function () { toast("복사됨"); };
    var fallback = function () {
      var ta = document.createElement("textarea"); ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); done(); } catch (e) { toast("길게 눌러 직접 복사 필요"); }
      ta.remove();
    };
    try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback); else fallback(); } catch (e) { fallback(); }
  }

  /* ---------- Tab pages ---------- */
  var PAGES = ["overview", "route", "schedule", "hotel", "food", "cost", "check"];
  var PLABEL = { overview: "개요", route: "교통", schedule: "일정", hotel: "숙소", food: "식사", check: "기타" };
  var curPage = null, pageScroll = {};
  function showPage(id, dir, keepScroll) {
    if (PAGES.indexOf(id) < 0) id = PAGES[0];
    var changed = id !== curPage;
    if (changed && curPage) pageScroll[curPage] = window.scrollY;
    if (changed) hideGtip();
    curPage = id;
    document.documentElement.setAttribute("data-page", id);
    $$("main > .page").forEach(function (s) {
      var on = s.getAttribute("data-page") === id;
      s.hidden = !on; s.classList.remove("in-l", "in-r");
      if (on && changed && dir && !reduceMotion) { void s.offsetWidth; s.classList.add(dir > 0 ? "in-r" : "in-l"); }
    });
    $$("[data-nav]").forEach(function (a) {
      var on = a.getAttribute("data-nav") === id;
      a.classList.toggle("on", on);
      if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    var act = $("#tabstrip .on");
    if (act) { var strip = $("#tabstrip"); strip.scrollTo({ left: act.offsetLeft - strip.clientWidth / 2 + act.clientWidth / 2, behavior: reduceMotion ? "auto" : "smooth" }); }
    renderPager();
    try { history.replaceState(null, "", "#" + id); } catch (e) {}
    store.set(P + "page", id);
    if (id === "route" && renderMap.draw) renderMap.draw();
    if (changed && !keepScroll) {
      var y = pageScroll[id] || 0, maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      window.scrollTo({ top: Math.min(y, maxY), left: 0, behavior: "instant" });
    }
  }
  function stepPage(d) { var i = PAGES.indexOf(curPage) + d; if (i < 0 || i >= PAGES.length) return; showPage(PAGES[i], d); }
  function renderPager() {
    var i = PAGES.indexOf(curPage), p = PAGES[i - 1], n = PAGES[i + 1];
    $("#pager").innerHTML =
      (p ? '<button type="button" class="pg prev" data-step="-1"><small>← 이전</small><b>' + PLABEL[p] + "</b></button>" : "<span></span>") +
      '<span class="pg-dots">' + PAGES.map(function (x) { return '<i class="' + (x === curPage ? "on" : "") + '"></i>'; }).join("") + "</span>" +
      (n ? '<button type="button" class="pg next" data-step="1"><small>다음 →</small><b>' + PLABEL[n] + "</b></button>" : "<span></span>");
  }
  function jump(id) {
    if (PAGES.indexOf(id) > -1) { showPage(id, PAGES.indexOf(id) - PAGES.indexOf(curPage)); return; }
    var el = document.getElementById(id); if (!el) return;
    var pg = el.closest(".page"); if (pg) showPage(pg.getAttribute("data-page"), 0, true);
    var d = el.closest("details"); if (d) d.open = true;
    setTimeout(function () { el.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" }); }, 30);
  }
  function setupSwipe() {
    var sx = 0, sy = 0, st = 0, ok = false, main = $("main");
    main.addEventListener("touchstart", function (e) {
      if (e.touches.length !== 1) { ok = false; return; }
      var t = e.target;
      ok = !t.closest("input, textarea, select, .gantt-wrap, .map-wrap, .tabstrip, .ctable-wrap, #wxChart, [data-noswipe]") && !$("#drawer").classList.contains("open");
      sx = e.touches[0].clientX; sy = e.touches[0].clientY; st = Date.now();
    }, { passive: true });
    main.addEventListener("touchend", function (e) {
      if (!ok) return; ok = false;
      var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.6 && Date.now() - st < 800) stepPage(dx < 0 ? 1 : -1);
    }, { passive: true });
    document.addEventListener("keydown", function (e) {
      if (e.target.closest && e.target.closest("input, textarea, select")) return;
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === "ArrowRight") stepPage(1); else if (e.key === "ArrowLeft") stepPage(-1);
    });
    $("#pager").addEventListener("click", function (e) { var b = e.target.closest("[data-step]"); if (b) stepPage(+b.getAttribute("data-step")); });
    window.addEventListener("hashchange", function () { var h = location.hash.replace("#", ""); if (h && h !== curPage) jump(h); });
  }

  /* ---------- Drawer ---------- */
  function setupMenu() {
    var drawer = $("#drawer"), scrim = $("#scrim"), btn = $("#menuBtn");
    var open = function () { scrim.hidden = false; drawer.classList.add("open"); drawer.setAttribute("aria-hidden", "false"); btn.setAttribute("aria-expanded", "true"); document.body.classList.add("lock"); setTimeout(function () { var f = $("#menuClose"); f && f.focus(); }, 50); };
    var close = function (refocus) { scrim.hidden = true; drawer.classList.remove("open"); drawer.setAttribute("aria-hidden", "true"); btn.setAttribute("aria-expanded", "false"); document.body.classList.remove("lock"); if (refocus) btn.focus(); };
    btn.addEventListener("click", open);
    $("#menuClose").addEventListener("click", function () { close(true); });
    scrim.addEventListener("click", function () { close(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && drawer.classList.contains("open")) close(true); });
    drawer.addEventListener("click", function (e) { if (e.target.closest("[data-goday], [data-jump]")) close(false); });
    $("#toTop").addEventListener("click", function () { window.scrollTo({ top: 0, behavior: "smooth" }); });
  }

  /* ---------- PWA ---------- */
  function setupPWA() {
    var standalone = (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || window.navigator.standalone === true;
    /* 설치 앱(안드로이드)은 처음 설치 당시 manifest 의 세로 고정을 계속 사용 → 실행 시 회전 잠금 해제 */
    var freeRotate = function () {
      try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock("any").catch(function () {}); } catch (e) {}
    };
    if (standalone) { freeRotate(); document.addEventListener("visibilitychange", function () { if (!document.hidden) freeRotate(); }); }
    /* 화면 진단 정보 (하단 표시) */
    var diag = function () {
      var el = $("#diag"); if (!el) return;
      var ua = navigator.userAgent || "";
      var how = /KAKAOTALK/i.test(ua) ? "카카오톡 내부 브라우저" : /NAVER\(inapp/i.test(ua) ? "네이버앱 내부 브라우저" : standalone ? "설치 앱" : "브라우저";
      var ori = (screen.orientation && screen.orientation.type) || (Math.abs(window.orientation || 0) === 90 ? "landscape" : "portrait");
      var land = innerWidth > innerHeight;
      el.textContent = "화면 " + innerWidth + "×" + innerHeight + " · " + (land ? "가로" : "세로") + " (" + ori.replace("-primary", "").replace("-secondary", "") + ") · " + how + " · 가로 레이아웃 " + (document.documentElement.classList.contains("wide") ? "켜짐" : "꺼짐");
    };
    setTimeout(diag, 600); window.addEventListener("resize", function () { setTimeout(diag, 400); }); window.addEventListener("orientationchange", function () { setTimeout(diag, 400); });
    if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
      try {
        var hadCtrl = !!navigator.serviceWorker.controller, reloaded = false;
        navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then(function (r) { r.update && r.update(); }).catch(function () {});
        navigator.serviceWorker.addEventListener("controllerchange", function () { if (hadCtrl && !reloaded) { reloaded = true; location.reload(); } });
      } catch (e) {}
    }
    var btn = $("#installBtn"), deferred = null;
    window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); deferred = e; if (!standalone) btn.hidden = false; });
    btn.addEventListener("click", function () {
      if (!deferred) return;
      deferred.prompt();
      deferred.userChoice.then(function (r) { if (r.outcome === "accepted") toast("앱 설치 진행됨"); deferred = null; btn.hidden = true; });
    });
    window.addEventListener("appinstalled", function () { btn.hidden = true; toast("홈 화면에 설치 완료"); });
    var ua = navigator.userAgent || "";
    var isIOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    var isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
    if (isIOS && isSafari && !standalone && !store.get(P + "ioshint") && location.protocol === "https:") $("#iosHint").hidden = false;
    $("#iosHintClose").addEventListener("click", function () { $("#iosHint").hidden = true; store.set(P + "ioshint", "1"); });
    var net = function () {
      var r = $("#rev"); if (!r) return;
      var tag = $("#netState");
      if (!navigator.onLine) { if (!tag) { tag = document.createElement("span"); tag.id = "netState"; tag.className = "net-state"; r.after(tag); } tag.textContent = "오프라인 · 저장된 정보 표시 중"; }
      else if (tag) tag.remove();
    };
    window.addEventListener("online", function () { net(); toast("온라인 연결됨"); });
    window.addEventListener("offline", function () { net(); toast("오프라인 · 저장된 정보로 표시"); });
    net();
  }

  /* ---------- 편집 모드 (로그인한 편집자만 · Firestore tk26_trip_edits) ---------- */
  var Edit = (function () {
    var app = null, col = null, wcol = null, user = null, editing = false, cur = null;
    var DATES = { d1: "2026-12-19", d2: "2026-12-20", d3: "2026-12-21", d4: "2026-12-22" };
    var save = function () { try { localStorage.setItem(EDK, JSON.stringify(edCache)); } catch (e) {} };
    var isEditor = function () { return !!(user && !user.isAnonymous); };
    var pad = function (n) { return ("0" + n).slice(-2); };
    var hhmm = function (iso) { return iso ? iso.slice(11, 16) : ""; };
    var dayOf = function (id) { return T.days.filter(function (d) { return d.id === id; })[0]; };
    function refresh() {
      applyEdits(); renderDay(); renderNow();
      try { renderCharts(); } catch (e) {}
    }
    function attach(a, db) {
      /* 편집자 로그인은 별도 앱 인스턴스(tk26edit) — 메모 · 체크용 익명 세션과 분리 */
      try { app = firebase.app("tk26edit"); } catch (e) { app = firebase.initializeApp(window.FAM_SYNC.firebase, "tk26edit"); }
      wcol = app.firestore().collection("tk26_trip_edits");
      col = db.collection("tk26_trip_edits");
      app.auth().onAuthStateChanged(function (u) { user = u; if (!isEditor() && editing) setEditing(false); paintBtn(); });
      col.onSnapshot(function (snap) {
        var changed = false;
        snap.docChanges().forEach(function (ch) {
          var id = ch.doc.id; if (!DATES[id]) return;
          if (ch.type === "removed") { if (edCache[id]) { delete edCache[id]; changed = true; } return; }
          var v = ch.doc.data() || {}, items = null;
          try { items = JSON.parse(v.json || "null"); } catch (e) {}
          if (!items) return;
          var old = edCache[id];
          if (!old || old.at !== v.at) { edCache[id] = { items: items, at: v.at || 0, by: v.by || "" }; changed = true; }
        });
        if (changed) { save(); refresh(); if (!editing) toast("일정이 업데이트됨"); }
      }, function () {});
      paintBtn();
    }
    function paintBtn() {
      var b = $("#editBtn"); if (!b) return;
      b.classList.toggle("on", editing);
      b.querySelector("span").textContent = editing ? "편집 중" : "편집";
      b.hidden = false;
    }
    function setEditing(v) { editing = v; document.body.classList.toggle("editing", v); paintBtn(); renderDay(); }
    function bar(day) {
      var el = $("#editBar"); if (!el) return;
      if (!editing) { el.hidden = true; el.innerHTML = ""; return; }
      var e = edCache[day.id];
      el.hidden = false;
      el.innerHTML = '<div class="eb-l"><b>편집 모드 · ' + esc(day.label) + " " + esc(day.date) + '</b><span>' + esc(user && user.email || "") +
        (e ? " · 마지막 저장 " + fmtAt(e.at) + (e.by ? " (" + esc(e.by) + ")" : "") : " · 아직 수정 없음 (기본 일정)") + "</span></div>" +
        '<div class="eb-r"><button class="btn primary" type="button" data-ed="new">+ 일정 추가</button>' +
        (e ? '<button class="btn" type="button" data-reset="1">이 날 원래대로</button>' : "") +
        '<button class="btn" type="button" data-logout="1">로그아웃</button><button class="btn" type="button" data-done="1">편집 종료</button></div>';
    }
    function modal(html) {
      var m = $("#edModal");
      if (!m) { m = document.createElement("div"); m.id = "edModal"; m.className = "ed-modal"; document.body.appendChild(m);
        m.addEventListener("click", function (e) { if (e.target === m || e.target.closest("[data-close]")) close(); }); }
      m.innerHTML = '<div class="ed-card card" role="dialog" aria-modal="true">' + html + "</div>"; m.hidden = false;
      document.body.classList.add("modal-open");
      var f = m.querySelector("input,select,textarea"); f && setTimeout(function () { f.focus(); }, 30);
      return m;
    }
    function close() { var m = $("#edModal"); if (m) { m.hidden = true; m.innerHTML = ""; } document.body.classList.remove("modal-open"); }
    function login() {
      var m = modal('<h3>편집자 로그인</h3><p class="small muted">여행 사이트 Firebase 프로젝트(jeffrey-family-trip)에 등록된 편집자 계정으로 로그인</p>' +
        '<form id="edLogin" class="ed-form" novalidate><label>이메일(ID)<input id="edEmail" type="email" autocomplete="username" required></label>' +
        '<label>비밀번호<input id="edPw" type="password" autocomplete="current-password" required></label>' +
        '<p class="ed-err" id="edErr" hidden></p><div class="ed-act"><button class="btn" type="button" data-close>취소</button><button class="btn primary" type="submit">로그인</button></div></form>');
      m.querySelector("#edLogin").addEventListener("submit", function (ev) {
        ev.preventDefault();
        var err = $("#edErr"), em = $("#edEmail").value.trim(), pw = $("#edPw").value;
        if (!app) { err.hidden = false; err.textContent = "서버 연결 전 · 잠시 후 다시 시도"; return; }
        err.hidden = true; ev.submitter && (ev.submitter.disabled = true);
        app.auth().signInWithEmailAndPassword(em, pw).then(function (r) {
          user = r.user; close(); setEditing(true); toast("편집 모드 시작");
        }).catch(function (e) {
          ev.submitter && (ev.submitter.disabled = false);
          err.hidden = false;
          err.textContent = /wrong-password|invalid-credential|user-not-found|invalid-login/.test(e && e.code || "") ? "이메일 또는 비밀번호가 맞지 않음" :
            /operation-not-allowed/.test(e && e.code || "") ? "Firebase 콘솔에서 이메일/비밀번호 로그인이 아직 꺼져 있음" :
            /too-many-requests/.test(e && e.code || "") ? "시도 횟수 초과 · 잠시 후 다시 시도" : "로그인 실패 (" + (e && e.code || "오류") + ")";
        });
      });
    }
    var CATS = [["move", "이동"], ["tour", "관광"], ["shop", "쇼핑"], ["event", "축제 · 이벤트"], ["meal", "식사"], ["rest", "숙소 · 휴식"]];
    function form(day, idx) {
      var it = idx === "new" ? { cat: "tour", tag: "", title: "", place: "", q: "", by: "", memo: "", s: DATES[day.id] + "T12:00:00+09:00", e: DATES[day.id] + "T13:00:00+09:00" } : day.items[idx];
      cur = { day: day.id, idx: idx };
      modal('<h3>' + (idx === "new" ? "일정 추가" : "일정 수정") + " · " + esc(day.label) + " " + esc(day.date) + "</h3>" +
        '<form id="edForm" class="ed-form" novalidate><div class="ed-2"><label>시작<input id="fS" type="time" value="' + hhmm(it.s) + '" required></label><label>종료<input id="fE" type="time" value="' + hhmm(it.e) + '" required></label></div>' +
        '<div class="ed-2"><label>구분<select id="fC">' + CATS.map(function (c) { return '<option value="' + c[0] + '"' + (c[0] === it.cat ? " selected" : "") + ">" + c[1] + "</option>"; }).join("") + '</select></label><label>태그 (짧게)<input id="fT" value="' + esc(it.tag) + '" maxlength="12" placeholder="예: 점심"></label></div>' +
        '<label>제목<input id="fTi" value="' + esc(it.title) + '" required></label>' +
        '<label>장소 (화면 표시)<input id="fP" value="' + esc(it.place) + '"></label>' +
        '<label>지도 검색어 (일본어 권장)<input id="fQ" value="' + esc(it.q || "") + '" placeholder="예: 浅草寺"></label>' +
        '<label>이동 · 방법<input id="fB" value="' + esc(it.by && it.by !== "-" ? it.by : "") + '" placeholder="예: 도보 10분"></label>' +
        '<label>메모 · 팁<textarea id="fM" rows="3">' + esc(it.memo || "") + "</textarea></label>" +
        (idx !== "new" && (it.base || it.info || it.ph) ? '<label class="ed-chk"><input id="fX" type="checkbox"> 기존 장소 정보 · 상세 칩 · 사진 지우기 (장소를 바꿨을 때)</label>' : "") +
        '<p class="ed-err" id="edErr" hidden></p><div class="ed-act"><button class="btn" type="button" data-close>취소</button><button class="btn primary" type="submit">저장 (가족 공유)</button></div></form>');
      $("#edForm").addEventListener("submit", function (ev) {
        ev.preventDefault();
        var s = $("#fS").value, e = $("#fE").value, ti = $("#fTi").value.trim(), err = $("#edErr");
        if (!s || !e || !ti) { err.hidden = false; err.textContent = "시작 · 종료 시각과 제목은 필수"; return; }
        if (e <= s) { err.hidden = false; err.textContent = "종료 시각이 시작보다 늦어야 함"; return; }
        var d = dayOf(cur.day), items = JSON.parse(JSON.stringify(d.items));
        var n = cur.idx === "new" ? {} : items[cur.idx];
        var hs = s.split(":"), he = e.split(":");
        n.t = s + " ~ " + e; n.s = DATES[cur.day] + "T" + s + ":00+09:00"; n.e = DATES[cur.day] + "T" + e + ":00+09:00";
        n.h = [+hs[0] + Math.round(+hs[1] / 60 * 100) / 100, +he[0] + Math.round(+he[1] / 60 * 100) / 100];
        n.cat = $("#fC").value; n.tag = $("#fT").value.trim() || CATS.filter(function (c) { return c[0] === n.cat; })[0][1];
        n.title = ti; n.place = $("#fP").value.trim() || "-"; n.q = $("#fQ").value.trim() || n.place;
        n.by = $("#fB").value.trim() || "-"; n.memo = $("#fM").value.trim();
        if ($("#fX") && $("#fX").checked) { delete n.base; delete n.info; delete n.ph; delete n.fn; delete n.fn2; delete n.desc; }
        n.ed = true; n.edBy = (user && user.email || "").split("@")[0];
        if (cur.idx === "new") items.push(n);
        items.sort(function (x, y) { return x.s < y.s ? -1 : x.s > y.s ? 1 : 0; });
        write(cur.day, items).then(close);
      });
    }
    function write(id, items) {
      if (!isEditor()) { toast("로그인 필요"); return Promise.reject(); }
      var at = Date.now(), by = user.email || "";
      edCache[id] = { items: items, at: at, by: by }; save(); refresh();
      return wcol.doc(id).set({ json: JSON.stringify(items), at: at, by: by }).then(function () { toast("저장됨 · 가족 기기에 반영"); }, function (e) {
        toast("서버 저장 실패 — 권한(보안 규칙) 확인 필요"); console.log(e);
      });
    }
    function del(day, idx) {
      var it = day.items[idx];
      var m = modal('<h3>일정 삭제</h3><p>' + esc(it.t) + " · " + esc(it.title) + '</p><p class="small muted">이 날 전체를 "원래대로" 되돌리면 복구 가능</p><div class="ed-act"><button class="btn" type="button" data-close>취소</button><button class="btn danger" type="button" id="edDelOk">삭제</button></div>');
      m.querySelector("#edDelOk").addEventListener("click", function () {
        var items = JSON.parse(JSON.stringify(day.items)); items.splice(idx, 1); write(day.id, items).then(close, close);
      });
    }
    function reset(day) {
      var m = modal('<h3>' + esc(day.label) + ' 원래대로</h3><p class="small">편집한 내용을 지우고 처음 배포된 일정으로 되돌림 (가족 기기 모두 반영)</p><div class="ed-act"><button class="btn" type="button" data-close>취소</button><button class="btn danger" type="button" id="edResetOk">되돌리기</button></div>');
      m.querySelector("#edResetOk").addEventListener("click", function () {
        delete edCache[day.id]; save(); refresh(); close();
        wcol.doc(day.id).delete().then(function () { toast("원래 일정으로 되돌림"); }, function () { toast("서버 반영 실패 — 권한 확인 필요"); });
      });
    }
    function setup() {
      $("#editBtn").addEventListener("click", function () {
        if (editing) { setEditing(false); return; }
        if (isEditor()) { setEditing(true); if (curPage !== "schedule") showPage("schedule", 1, true); return; }
        login();
      });
      document.addEventListener("click", function (e) {
        var t = e.target.closest("[data-ed],[data-del],[data-reset],[data-logout],[data-done]"); if (!t || !editing) return;
        var day = dayOf(curDay);
        if (t.hasAttribute("data-ed")) { var v = t.getAttribute("data-ed"); form(day, v === "new" ? "new" : +v); }
        else if (t.hasAttribute("data-del")) del(day, +t.getAttribute("data-del"));
        else if (t.hasAttribute("data-reset")) reset(day);
        else if (t.hasAttribute("data-done")) { setEditing(false); toast("편집 종료"); }
        else if (t.hasAttribute("data-logout")) { setEditing(false); app.auth().signOut().then(function () { toast("로그아웃됨"); }); }
      });
      document.addEventListener("keydown", function (e) { if (e.key === "Escape" && $("#edModal") && !$("#edModal").hidden) close(); });
    }
    return { attach: attach, on: function () { return editing; }, bar: bar, setup: setup };
  })();

  /* ---------- Boot ---------- */
  function boot() {
    renderHero(); tickHero();
    renderFlights(); renderMap(); renderCharts(); renderLegs();
    var auto = autoDay(); if (auto) curDay = auto;
    renderDayTabs(); renderDay();
    renderHotel(); renderFood(); renderCost(); setupCost(); renderChecks(); renderContacts(); setupMemos();
    applyTheme(theme); setupMenu(); setupPWA(); Edit.setup();

    $("#themeBtn").addEventListener("click", function () { theme = curDark() ? "light" : "dark"; store.set(P + "theme", theme); applyTheme(theme); });
    $("#dayTabs").addEventListener("click", function (e) { var b = e.target.closest(".day-tab"); if (!b) return; curDay = b.getAttribute("data-day"); store.set(P + "day", curDay); renderDay(); });
    $("#checks").addEventListener("change", function (e) {
      if (e.target.type !== "checkbox") return;
      checks[e.target.id] = e.target.checked; store.set(CK, JSON.stringify(checks));
      e.target.closest(".chk").classList.toggle("done", e.target.checked); updateProgress();
      Memo.set(ckKey(e.target.id), e.target.checked ? "1" : "");
    });
    $("#ckReset").addEventListener("click", function () { T.checklist.forEach(function (c) { if (checks[c.id]) Memo.set(ckKey(c.id), ""); }); checks = {}; store.del(CK); renderChecks(); T.checklist.forEach(function (c) { paintMemo(c.id); }); toast("체크 전체 해제됨 (가족 공유)"); });
    document.addEventListener("click", function (e) {
      var c = e.target.closest("[data-copy]"); if (c) { e.preventDefault(); copy(c.getAttribute("data-copy")); return; }
      var g = e.target.closest("[data-goday]"); if (g) { e.preventDefault(); goDay(g.getAttribute("data-goday")); return; }
      var j = e.target.closest("[data-jump]"); if (j) { e.preventDefault(); jump(j.getAttribute("data-jump")); }
    });
    window.addEventListener("scroll", function () { var tt = $("#toTop"); if (tt) tt.hidden = window.scrollY < 600; }, { passive: true });
    setupSwipe();
    document.addEventListener("click", function () { if (gtipPinned) hideGtip(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && gtipPinned) hideGtip(); });
    window.addEventListener("scroll", function () { var t = $("#gtip"); if (t && !t.hidden) hideGtip(); }, { passive: true });
    window.addEventListener("resize", hideGtip);
    var h0 = location.hash.replace("#", "");
    if (PAGES.indexOf(h0) > -1) showPage(h0, 0, true);
    else if (h0 && document.getElementById(h0)) { showPage(PAGES[0]); jump(h0); }
    else showPage(store.get(P + "page") || "overview", 0, true);
    if (window.matchMedia) {
      var mq = matchMedia("(prefers-color-scheme: dark)");
      (mq.addEventListener ? mq.addEventListener.bind(mq, "change") : mq.addListener.bind(mq))(function () { applyTheme(null); });
    }
    if (window.MutationObserver) new MutationObserver(function () { applyTheme(null); }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    renderNow();
    document.addEventListener("click", function (e) {
      var r = e.target.closest(".nn-row, .like-pick"); if (!r) return;
      var d = r.getAttribute("data-day"); if (d !== curDay) { curDay = d; store.set(P + "day", d); renderDay(); }
      if (curPage !== "schedule") showPage("schedule", 1, true);
      setTimeout(function () { goEvent(r.getAttribute("data-goev")); }, 60);
    });
    /* 가로 화면: 테마 · 앱설치 버튼을 사이드바로 이동 */
    var wideMQ = matchMedia("(orientation: landscape) and (min-width: 640px), (min-width: 1280px)");
    var moveTools = function () {
      var to = wideMQ.matches ? $("#sideTools") : $(".top-in"), before = wideMQ.matches ? null : $("#menuBtn");
      ["#installBtn", "#themeBtn"].forEach(function (s) { var el = $(s); if (el) to.insertBefore(el, before); });
      document.documentElement.classList.toggle("wide", wideMQ.matches);
    };
    moveTools();
    (wideMQ.addEventListener ? wideMQ.addEventListener.bind(wideMQ, "change") : wideMQ.addListener.bind(wideMQ))(moveTools);
    /* 일부 기기(iOS 홈 화면 앱 등)는 회전 시 media change 이벤트가 늦거나 누락 → 회전 · 크기 변경 때 재확인 */
    var rot = function () { setTimeout(function () { moveTools(); if (renderMap.draw) renderMap.draw(); }, 250); };
    window.addEventListener("orientationchange", rot);
    window.addEventListener("resize", rot);
    if (screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener("change", rot);
    setInterval(function () { tickHero(); markNow(); renderNow(); }, 30000);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
