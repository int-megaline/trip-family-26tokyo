/* 도쿄 가족여행 — 비공개 잠금 (가족 비밀번호 → AES-GCM 복호화 → 여행 데이터 로드)
   비밀번호는 저장하지 않고, 이 기기에서 한 번 열면 복호화 키만 기기에 보관 (오프라인에서도 열림) */
(function () {
  "use strict";
  var KEY = "tk26-key", E = window.TRIP_ENC;
  var u8 = function (s) { var b = atob(s), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
  var b64 = function (a) { var s = ""; for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s); };
  var S = window.crypto && window.crypto.subtle;
  function open(raw) {
    return S.importKey("raw", raw, "AES-GCM", false, ["decrypt"]).then(function (k) {
      return S.decrypt({ name: "AES-GCM", iv: u8(E.i) }, k, u8(E.c));
    }).then(function (pt) { return new TextDecoder().decode(pt); });
  }
  function derive(pw) {
    return S.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveBits"]).then(function (base) {
      return S.deriveBits({ name: "PBKDF2", salt: u8(E.s), iterations: E.it, hash: "SHA-256" }, base, 256);
    }).then(function (b) { return new Uint8Array(b); });
  }
  function start(text) {
    (0, eval)(text);
    var g = document.getElementById("gate"); if (g) g.remove();
    document.documentElement.classList.remove("locked");
    var s = document.createElement("script"); s.src = "app.js?v=20"; document.body.appendChild(s);
  }
  window.TK26_LOCK = function () { try { localStorage.removeItem(KEY); } catch (e) {} location.reload(); };
  function showGate(msg) {
    var g = document.getElementById("gate");
    if (!g) {
      g = document.createElement("div"); g.id = "gate"; g.setAttribute("role", "dialog"); g.setAttribute("aria-modal", "true");
      g.innerHTML = '<form class="gate-card" id="gateForm" novalidate><img src="icons/icon-192.png" alt="" width="64" height="64"><h1>도쿄 가족여행 2026</h1><p>가족 전용 페이지 · 비밀번호를 입력해 줘</p>' +
        '<label for="gatePw" class="sr">비밀번호</label><input id="gatePw" type="password" inputmode="numeric" autocomplete="current-password" placeholder="가족 비밀번호" required>' +
        '<p class="gate-err" id="gateErr" hidden></p><button type="submit" id="gateBtn">열기</button><small>한 번 열면 이 기기에서는 다시 묻지 않음 (오프라인 가능)</small></form>';
      document.body.appendChild(g);
      document.getElementById("gateForm").addEventListener("submit", function (ev) {
        ev.preventDefault();
        var pw = document.getElementById("gatePw").value.trim(), btn = document.getElementById("gateBtn"), err = document.getElementById("gateErr");
        if (!pw) return;
        btn.disabled = true; btn.textContent = "확인 중…"; err.hidden = true;
        var raw;
        derive(pw).then(function (r) { raw = r; return open(r); }).then(function (text) {
          try { localStorage.setItem(KEY, b64(raw)); } catch (e) {}
          start(text);
        }).catch(function () {
          btn.disabled = false; btn.textContent = "열기"; err.hidden = false; err.textContent = "비밀번호가 맞지 않음";
        });
      });
    }
    if (msg) { var e = document.getElementById("gateErr"); e.hidden = false; e.textContent = msg; }
    setTimeout(function () { var i = document.getElementById("gatePw"); i && i.focus(); }, 50);
  }
  function init() {
    if (!S || !E) { showGate("이 브라우저에서는 열 수 없음 (보안 연결 필요)"); return; }
    var saved = null; try { saved = localStorage.getItem(KEY); } catch (e) {}
    if (saved) open(u8(saved)).then(start, function () { try { localStorage.removeItem(KEY); } catch (e) {} showGate("비밀번호가 바뀌었음 · 새 비밀번호로 열어 줘"); });
    else showGate();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
