/*
 * 화면을 그리는 코드. 내용은 data/ 폴더에서 읽어요.
 * 순서: 언어·테마 정하기 → 첫 화면·작업·이력 그리기 → 스크롤 움직임 붙이기
 */
(function () {
  "use strict";
  var P = window.PORTFOLIO || {};
  var root = document.documentElement;
  root.classList.remove("no-js");
  root.classList.add("js");

  function store(key, value) {
    try { if (value === undefined) return localStorage.getItem(key); localStorage.setItem(key, value); } catch (e) {}
    return null;
  }
  root.lang = "ko";

  /* ---------- 테마 (저장한 값이 있으면 그걸, 없으면 시스템 설정) ---------- */
  var savedTheme = store("theme");
  if (savedTheme === "light" || savedTheme === "dark") root.setAttribute("data-theme", savedTheme);

  // 화면 고정 문구
  var UI = {
    theme: "밝게 / 어둡게",
    skip: "본문으로 건너뛰기",
    worksLabel: "작업 목록",
    cv: "이력",
    close: "닫기",
    zoom: "사진 크게 보기"
  };

  // 아직 공개하지 않은 부분(draft: true)은 주소에 ?draft=1 이 있을 때만 보여 줘요
  var showDraft = new URLSearchParams(location.search).get("draft") === "1";
  (P.items || []).forEach(function (it) { if (it.structure && it.structure.draft && !showDraft) delete it.structure; });

  /* ---------- 작은 도구 ---------- */
  function t(v) { return v == null ? "" : String(v); }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; });
  }
  // 글 안의 **굵게** 만 태그로 바꿔요
  function rich(v) { return esc(t(v)).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>"); }
  function list(items, fn) { return (items || []).map(fn).join(""); }
  var ARROW = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M2 8h11M9 3.5 13.5 8 9 12.5"/></svg>';

  function img(o, lazy) {
    return '<img src="' + esc(o.src) + '" width="' + o.w + '" height="' + o.h + '" alt="' + esc(t(o.alt)) + '"' + (lazy ? ' loading="lazy" decoding="async"' : "") + ">";
  }

  /* ---------- 작업 안의 블록 ---------- */
  var BLOCKS = {
    // 글에 줄바꿈(\n)을 직접 넣은 문단은 그 줄 수가 유지되게 폭 제한을 풀어요
    p: function (b) { return (t(b.text).indexOf("\n") >= 0 ? '<p class="lines">' : "<p>") + rich(b.text) + "</p>"; },
    note: function (b) { return '<p class="note">' + rich(b.text) + "</p>"; },
    ask: function (b) { return '<ul class="ask rv">' + list(b.items, function (i) { return "<li>" + rich(i) + "</li>"; }) + "</ul>"; },
    ba: function (b) {
      function side(cls, s) {
        return '<div class="' + cls + '"><b>' + rich(s.title) + "</b><ul>" + list(s.items, function (i) { return "<li>" + rich(i) + "</li>"; }) + "</ul></div>";
      }
      return '<div class="ba rv">' + side("before", b.before) + side("after", b.after) + "</div>";
    },
    bars: function (b) {
      return '<div class="bars' + (b.boxed ? " boxed" : "") + '">' + list(b.rows, function (r) {
        return "<div" + (r.on ? ' class="on"' : "") + "><span>" + rich(r.label) + '</span><i style="--v:' + Number(r.width) + '%">' + rich(r.value) + "</i></div>";
      }) + "</div>";
    },
    shots: function (b) {
      // fit: 사진의 가로세로 비율대로 칸 폭을 나눠서, 나란히 놓인 사진들의 높이가 같아지게 해요
      var cols = b.fit ? ' style="grid-template-columns:' + b.items.map(function (s) { return (s.w / s.h).toFixed(4) + "fr"; }).join(" ") + '"' : "";
      return '<div class="shots' + (b.fit ? " fit" : "") + '"' + cols + '>' + list(b.items, function (s) {
        var narrow = s.h > s.w ? " narrow" : "";
        return '<figure class="rv' + narrow + '" style="--span:' + (s.span || 12) + '"><a class="shot" href="' + esc(s.src) + '">' + img(s, true) + "</a>" +
          (s.caption ? "<figcaption>" + rich(s.caption) + "</figcaption>" : "") + "</figure>";
      }) + "</div>";
    },
    flow: function (b) {
      var steps = (b.steps || []).map(function (s) {
        var gates = s.gates ? '<div class="gates" aria-hidden="true">' + new Array(s.gates + 1).join("<i></i>") + "</div>" : "";
        return '<li class="' + (s.who === "human" ? "human" : "ai") + '"><b>' + rich(s.title) + "</b><span>" + rich(s.text) + "</span>" + gates + "</li>";
      }).join('<li class="arr" aria-hidden="true"></li>');
      return '<p class="legend"><span class="human"><i></i>' + rich(b.legend.human) + '</span><span class="ai"><i></i>' + rich(b.legend.ai) + "</span></p>" +
        '<ol class="flow">' + steps + "</ol>";
    },
    sheet: function (b) {
      return '<div class="sheet rv"><div class="old"><b>' + rich(b.before) + '</b><div class="papers" aria-hidden="true"><span></span><span></span><span></span></div></div>' +
        '<div class="xl"><div class="bar"><span>' + rich(b.title) + "</span><span>" + rich(b.tag) + "</span></div><table><thead><tr>" +
        list(b.head, function (h) { return "<th>" + rich(h) + "</th>"; }) + "</tr></thead><tbody>" +
        (b.rows || []).map(function (r, i) {
          return "<tr" + (i === b.soon ? ' class="soon"' : "") + ">" + list(r, function (c) { return "<td>" + rich(c) + "</td>"; }) + "</tr>";
        }).join("") + "</tbody></table></div></div>";
    },
    h: function (b) { return "<h3>" + rich(b.text) + "</h3>"; },
    features: function (b) {
      return '<ul class="features">' + list(b.items, function (f) {
        return '<li><a class="pic' + (f.h > f.w ? " tall" : "") + '" href="' + esc(f.src) + '">' + img(f, true) + "</a><div><b>" + rich(f.title) + "</b><p>" + rich(f.text) + "</p></div></li>";
      }) + "</ul>";
    },
    arch: function (b) {
      function box(s) { return '<div class="box"><b>' + rich(s.title) + "</b><span>" + rich(s.text) + "</span></div>"; }
      return '<ol class="arch">' + (b.steps || []).map(function (s) {
        return s.split ? '<li class="split">' + s.split.map(box).join("") + "</li>" : "<li>" + box(s) + "</li>";
      }).join("") + "</ol>";
    },
    table: function (b) {
      return '<div class="tbl"><table><thead><tr>' + list(b.head, function (h) { return "<th>" + rich(h) + "</th>"; }) + "</tr></thead><tbody>" +
        (b.rows || []).map(function (r) { return "<tr>" + list(r, function (c) { return "<td>" + rich(c) + "</td>"; }) + "</tr>"; }).join("") + "</tbody></table></div>";
    },
    retro: function (b) {
      // 줄바꿈(\n)을 직접 넣은 줄이 있으면 그 줄 수가 유지되게 폭 제한을 풀어요
      var lines = (b.rows || []).some(function (r) { return t(r.text).indexOf("\n") >= 0; });
      return '<dl class="retro rv' + (lines ? " lines" : "") + '">' + list(b.rows, function (r) { return "<div><dt>" + rich(r.label) + "</dt><dd>" + rich(r.text) + "</dd></div>"; }) + "</dl>";
    }
  };
  function block(b) { return BLOCKS[b.type] ? BLOCKS[b.type](b) : ""; }

  /* ---------- 큰 덩어리 ---------- */
  function cover(pr, items) {
    return '<header class="cover"><div class="in">' +
      '<div class="tools-row"><button type="button" id="theme">' + t(UI.theme) + "</button></div>" +
      '<div class="grid">' +
      // 이름 옆에 연락처
      '<div class="id">' +
      '<h1 class="who">' + rich(pr.name) + "</h1>" +
      '<p class="contact">' +
      (pr.email ? '<a href="mailto:' + esc(pr.email) + '">' + esc(pr.email) + "</a>" : "") +
      (pr.github ? '<a href="' + esc(pr.github) + '">' + esc(pr.github.replace(/^https?:\/\//, "")) + "</a>" : "") + "</p>" + "</div>" +
      '<p class="thesis">' + rich(pr.thesis) + "</p>" +
      '<ul class="can">' + list(pr.can, function (c) { return "<li>" + rich(c) + "</li>"; }) + "</ul>" +
      ((pr.stack || []).length ? '<div class="stack" aria-hidden="true"><div class="rig">' + pr.stack.map(function (s, i) {
        return '<img style="--i:' + i + '" src="' + esc(s.src) + '" width="' + s.w + '" height="' + s.h + '" alt="">';
      }).join("") + "</div></div>" : "") +
      "</div>" +
      '<nav aria-label="' + t(UI.worksLabel) + '"><ol class="works">' + list(items, function (it) {
        return '<li><a href="#' + esc(it.id) + '"><i></i><b>' + rich(it.name) + "</b><span>" + rich(it.brief) + "</span><time>" + rich(it.period) + "</time></a></li>";
      }) + "</ol></nav>" +
      "</div></header>";
  }

  function work(it) {
    return '<section class="work" id="' + esc(it.id) + '">' +
      '<p class="band"><span>' + rich(it.name) + "</span><span>" + rich(it.period) + "</span></p>" +
      '<div class="in">' +
      // 큰 글씨는 이름, 그 아래 파란 글씨는 무엇인지 설명
      "<h2>" + rich(it.name) + "</h2>" +
      '<p class="what">' + rich(it.what) + "</p>" +
      // 사실 표. 버튼이 있으면 표의 오른쪽 끝에 둬요
      '<div class="factbar"><dl class="facts">' + list(it.facts, function (f) { return "<div><dt>" + rich(f.label) + "</dt><dd>" + rich(f.value) + "</dd></div>"; }) + "</dl>" +
      ((it.links || []).length || it.structure ? '<p class="go">' +
        (it.structure ? '<button type="button" data-open="dlg-' + esc(it.id) + '">' + rich(it.structure.label) + "</button>" : "") +
        (it.links || []).map(function (l, i) {
          return '<a href="' + esc(l.url) + '">' + rich(l.label) + (i === 0 ? " " + ARROW : "") + "</a>";
        }).join("") + "</p>" : "") + "</div>" +
      (it.hero ? '<figure class="hero"><a class="shot" href="' + esc(it.hero.src) + '">' + img(it.hero, false) + "</a>" +
        (it.hero.caption ? "<figcaption>" + rich(it.hero.caption) + "</figcaption>" : "") + "</figure>" : "") +
      '<div class="parts">' + list(it.parts, function (p) {
        return '<div class="part"><h3>' + rich(p.heading) + '</h3><div class="body">' + list(p.blocks, block) + "</div></div>";
      }) + "</div>" +
      "</div></section>";
  }

  function cv(pr) {
    return '<footer class="cv"><div class="in"><h2>' + t(UI.cv) + '</h2><div><ol class="rows">' + list(pr.cv, function (r) {
      return "<li><time>" + esc(r.when) + "</time><div><b>" + rich(r.title) + "</b><span>" + rich(r.note) + "</span></div></li>";
    }) + "</ol>" + ((pr.tools || []).length ? '<p class="tools">' + pr.tools.map(esc).join(" · ") + "</p>" : "") + "</div></div></footer>";
  }

  // 버튼을 누르면 뜨는 창 (프로그램 구조 설명)
  function dialogFor(it) {
    var s = it.structure; if (!s) return "";
    return '<dialog class="dlg" id="dlg-' + esc(it.id) + '" aria-labelledby="dlg-' + esc(it.id) + '-t">' +
      '<div class="dlg-head"><h2 id="dlg-' + esc(it.id) + '-t">' + rich(s.title) + '</h2><button type="button" data-close>' + t(UI.close) + "</button></div>" +
      '<div class="dlg-body">' + list(s.blocks, block) + "</div></dialog>";
  }

  /* ---------- 그리기 ---------- */
  var pr = P.profile || {}, items = P.items || [];
  document.body.innerHTML =
    '<a class="skip" href="#main">' + t(UI.skip) + "</a>" +
    '<div class="prog" aria-hidden="true"></div>' +
    cover(pr, items) + '<main id="main">' + items.map(work).join("") + "</main>" + cv(pr) + items.map(dialogFor).join("") +
    '<dialog class="zoom" id="zoom" aria-label="' + t(UI.zoom) + '"><img alt=""></dialog>';

  // 창 열고 닫기: 버튼, 닫기 버튼, 창 바깥을 누르면 닫혀요. Esc는 브라우저가 처리해요
  document.addEventListener("click", function (e) {
    // 사진을 누르면 그 자리에서 크게 보이고, 한 번 더 누르거나 Esc를 누르면 닫혀요
    var zoom = document.getElementById("zoom");
    if (zoom.contains(e.target)) { zoom.close(); return; }
    var pic = e.target.closest("a.shot, a.pic");
    if (pic && zoom.showModal && !(e.metaKey || e.ctrlKey || e.shiftKey)) {
      e.preventDefault();
      var big = zoom.querySelector("img");
      big.src = pic.getAttribute("href"); big.alt = pic.querySelector("img").alt;
      zoom.showModal(); return;
    }
    var opener = e.target.closest("[data-open]");
    if (opener) { var d = document.getElementById(opener.getAttribute("data-open")); if (d && d.showModal) d.showModal(); return; }
    if (e.target.closest("[data-close]")) { e.target.closest("dialog").close(); return; }
    if (e.target.tagName === "DIALOG") e.target.close();
  });

  document.getElementById("theme").addEventListener("click", function () {
    var now = root.getAttribute("data-theme") || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    var next = now === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next); store("theme", next);
  });

  /* ---------- 스크롤 움직임 ---------- */
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function clamp(v) { return Math.max(0, Math.min(1, v)); }

  // 화면에 들어올 때 한 번 나타나기
  if ("IntersectionObserver" in window && !still) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("on"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -12% 0px" });
    document.querySelectorAll(".rv, .bars, .flow").forEach(function (e) { io.observe(e); });
  } else {
    document.querySelectorAll(".rv, .bars, .flow").forEach(function (e) { e.classList.add("on"); });
  }

  var coverEl = document.querySelector(".cover"), rig = document.querySelector(".rig");
  var heroes = Array.prototype.slice.call(document.querySelectorAll(".hero"));
  function frame() {
    var h = innerHeight, max = root.scrollHeight - h;
    root.style.setProperty("--p", max > 0 ? (scrollY / max).toFixed(4) : 0);
    if (still) return;
    // 대표 화면: 누워 있다가 스크롤에 맞춰 일어서요
    heroes.forEach(function (hero) {
      var r = hero.getBoundingClientRect(); if (r.top > h || r.bottom < 0) return;
      var q = clamp((h - r.top) / (h * 0.75)), shot = hero.querySelector(".shot");
      shot.style.setProperty("--tilt", (26 * (1 - q)).toFixed(2) + "deg");
      shot.style.setProperty("--hs", (0.86 + 0.14 * q).toFixed(3));
    });
    // 첫 화면의 겹친 화면: 내려가면 한 장으로 합쳐져요
    if (rig) {
      var c = coverEl.getBoundingClientRect(), p = clamp(-c.top / (c.height * 0.7));
      rig.style.setProperty("--rx", (54 * (1 - p)).toFixed(2) + "deg");
      rig.style.setProperty("--rz", (-34 * (1 - p)).toFixed(2) + "deg");
      rig.style.setProperty("--gap", (86 * (1 - p)).toFixed(1) + "px");
    }
  }
  var waiting = false;
  addEventListener("scroll", function () {
    if (waiting) return; waiting = true;
    requestAnimationFrame(function () { waiting = false; frame(); });
  }, { passive: true });
  addEventListener("resize", frame);
  frame();

  // 주소에 #id 가 있으면 그 작업으로 가요 (화면을 그린 뒤라서 직접 옮겨요)
  if (location.hash.length > 1) {
    var target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (target) target.scrollIntoView();
  }
})();
