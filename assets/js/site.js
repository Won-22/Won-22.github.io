/*
 * 화면을 그리는 코드. 내용은 data/ 폴더에서 읽어요.
 * 순서: 언어·테마 정하기 → 페이지 그리기(홈 또는 상세) → 움직임 붙이기
 */
(function () {
  "use strict";
  var P = window.PORTFOLIO || {};
  var root = document.documentElement;
  // 상세 파일도 site.js와 같은 ?v= 값을 붙여 불러와요 (예전 파일이 보이지 않게)
  var VER = ((document.currentScript && document.currentScript.src) || "").split("?v=")[1] || "";
  root.classList.remove("no-js");

  /* ---------- 언어 ---------- */
  var LANGS = ["ko", "en"];
  var params = new URLSearchParams(location.search);
  function store(key, value) {
    try { if (value === undefined) return localStorage.getItem(key); localStorage.setItem(key, value); } catch (e) {}
    return null;
  }
  function pickLang() {
    var q = params.get("lang");
    if (LANGS.indexOf(q) >= 0) return q;
    var s = store("lang"); if (LANGS.indexOf(s) >= 0) return s;
    return (navigator.language || "ko").toLowerCase().indexOf("ko") === 0 ? "ko" : "en";
  }
  var lang = pickLang();
  root.lang = lang;

  /* ---------- 테마 (저장한 값이 있으면 그걸, 없으면 시스템 설정) ---------- */
  var savedTheme = store("theme");
  if (savedTheme === "light" || savedTheme === "dark") root.setAttribute("data-theme", savedTheme);

  // { ko, en } → 지금 언어의 문구. en이 비면 ko.
  function t(v) {
    if (v == null) return "";
    if (typeof v === "string") return v;
    return v[lang] || v.ko || "";
  }

  // 화면 고정 문구
  var UI = {
    switchTo: { ko: "English", en: "한국어" },
    theme: { ko: "테마", en: "Theme" },
    themeLabel: { ko: "밝은 화면과 어두운 화면 바꾸기", en: "Switch light and dark" },
    portfolio: { ko: "포트폴리오", en: "Portfolio" },
    listLabel: { ko: "연도별 작업과 경험", en: "Work and experience by year" },
    filterLabel: { ko: "종류별로 보기", en: "Filter by kind" },
    all: { ko: "전체", en: "All" },
    kinds: {
      project: { ko: "프로젝트", en: "Project" },
      education: { ko: "교육", en: "Education" },
      career: { ko: "경력", en: "Career" },
      award: { ko: "수상", en: "Award" }
    },
    aboutHead: { ko: "소개", en: "About" },
    stackHead: { ko: "다뤄 본 것", en: "Tools I've used" },
    contactHead: { ko: "연락", en: "Contact" },
    email: { ko: "이메일", en: "Email" },
    backHome: { ko: "← 전체 목록", en: "← All work" },
    notFound: { ko: "이 항목을 찾지 못했어요.", en: "Item not found." },
    prev: { ko: "이전", en: "Previous" },
    next: { ko: "다음", en: "Next" },
    hit: { ko: "맞힘", en: "Correct" },
    miss: { ko: "틀림", en: "Missed" },
    caseN: { ko: "문제", en: "Case" }
  };
  var KIND_ORDER = ["project", "education", "career", "award"];

  /* ---------- 작은 도구 ---------- */
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (attrs[k] == null || attrs[k] === false) continue;
      if (k === "text") n.textContent = attrs[k];
      else if (k === "class") n.className = attrs[k];
      else n.setAttribute(k, attrs[k]);
    }
    (kids || []).forEach(function (c) { if (c) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  function $(sel) { return document.querySelector(sel); }
  function withLang(url) {
    if (!url || /^(https?:|mailto:|#)/.test(url)) return url;
    var hash = "";
    var i = url.indexOf("#"); if (i >= 0) { hash = url.slice(i); url = url.slice(0, i); }
    return url + (url.indexOf("?") >= 0 ? "&" : "?") + "lang=" + lang + hash;
  }
  function external(url) { return /^https?:/.test(url) ? { target: "_blank", rel: "noopener" } : {}; }
  function linkEl(label, url, cls) {
    return el("a", Object.assign({ href: withLang(url), class: cls || "textlink" }, external(url)), [label]);
  }
  function detailUrl(item) { return "project.html?id=" + item.id; }
  function rise(node, i) { node.classList.add("rise"); node.style.setProperty("--i", i || 0); return node; }

  function langToggle() {
    var b = el("button", { type: "button", class: "navlink", lang: lang === "ko" ? "en" : "ko", "aria-label": lang === "ko" ? "Switch to English" : "한국어로 보기" }, [t(UI.switchTo)]);
    b.addEventListener("click", function () {
      var next = lang === "ko" ? "en" : "ko";
      store("lang", next);
      var u = new URL(location.href); u.searchParams.set("lang", next); location.href = u.toString();
    });
    return b;
  }
  function themeToggle() {
    var b = el("button", { type: "button", class: "navlink", "aria-label": t(UI.themeLabel) }, [t(UI.theme)]);
    b.addEventListener("click", function () {
      var cur = root.getAttribute("data-theme");
      var dark = cur ? cur === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
      var next = dark ? "light" : "dark";
      root.setAttribute("data-theme", next);
      store("theme", next);
    });
    return b;
  }

  // 두 페이지 공통 머리줄
  function siteHeader() {
    var me = P.profile || {};
    var nav = el("nav", { class: "site-nav", "aria-label": "Site" }, [
      themeToggle(),
      langToggle(),
      me.github ? el("a", Object.assign({ class: "navlink", href: me.github }, external(me.github)), ["GitHub"]) : null,
      me.email ? el("a", { class: "navlink", href: "mailto:" + me.email }, [t(UI.email)]) : null
    ]);
    return el("header", { class: "site-header" }, [
      el("a", { class: "site-name", href: withLang("index.html") }, [t(me.name) === me.wordmark ? me.wordmark : t(me.name) + " " + (me.wordmark || "")]),
      nav
    ]);
  }

  /* ---------- 홈 ---------- */
  function renderHome() {
    var me = P.profile, items = P.items || [];
    var main = $("#main"); if (!main || !me) return;
    document.title = t(me.name) + " · " + t(UI.portfolio);
    main.before(siteHeader());

    // 첫 화면: 큰 이름 + 한 줄 소개
    var hero = el("section", { class: "hero", "aria-label": t(me.name) }, [
      rise(el("h1", { class: "wordmark", text: me.wordmark }), 0),
      rise(el("p", { class: "pitch" }, [el("span", { class: "tag mono", text: t(UI.portfolio) + " · " + t(me.location) }), t(me.pitch)]), 1)
    ]);
    main.appendChild(hero);

    // 종류 필터 + 연도별 목록
    var kinds = KIND_ORDER.filter(function (k) { return items.some(function (i) { return i.kind === k; }); });
    var cur = params.get("kind");
    if (kinds.indexOf(cur) < 0) cur = "all";
    var bar = el("div", { class: "filter", role: "group", "aria-label": t(UI.filterLabel) });
    var list = el("div", { class: "ledger", id: "work", "aria-label": t(UI.listLabel), "aria-live": "polite" });
    ["all"].concat(kinds).forEach(function (k) {
      var n = k === "all" ? items.length : items.filter(function (i) { return i.kind === k; }).length;
      var b = el("button", { type: "button", "data-kind": k, "aria-pressed": String(k === cur) }, [
        k === "all" ? t(UI.all) : t(UI.kinds[k]),
        el("span", { class: "count mono", text: String(n) })
      ]);
      b.addEventListener("click", function () {
        cur = k;
        Array.prototype.forEach.call(bar.children, function (x) { x.setAttribute("aria-pressed", String(x.getAttribute("data-kind") === cur)); });
        var u = new URL(location.href);
        if (cur === "all") u.searchParams.delete("kind"); else u.searchParams.set("kind", cur);
        try { history.replaceState(null, "", u.toString()); } catch (e) {}
        drawList();
      });
      bar.appendChild(b);
    });
    function drawList() {
      list.innerHTML = "";
      var shown = items.filter(function (i) { return cur === "all" || i.kind === cur; });
      var years = [];
      shown.forEach(function (i) { if (years.indexOf(i.year) < 0) years.push(i.year); });
      years.forEach(function (y) {
        var group = shown.filter(function (i) { return i.year === y; });
        var ol = el("ol");
        group.forEach(function (i) { ol.appendChild(el("li", {}, [itemRow(i)])); });
        list.appendChild(el("section", { class: "year-group" }, [
          el("h2", { class: "year-head mono" }, [y, el("small", { text: lang === "ko" ? group.length + "건" : group.length + (group.length === 1 ? " item" : " items") })]),
          ol
        ]));
      });
    }
    drawList();
    main.appendChild(bar);
    main.appendChild(list);

    // 소개
    var facts = el("dl", { class: "facts" });
    (me.facts || []).forEach(function (f) { facts.appendChild(el("div", {}, [el("dt", { text: t(f.label) }), el("dd", { text: t(f.value) })])); });
    main.appendChild(infoRow("about", t(UI.aboutHead), [el("p", { class: "about-text", text: t(me.about) }), facts]));

    // 다뤄 본 것
    var stack = el("ul", { class: "stack mono" });
    (me.stack || []).forEach(function (s) { stack.appendChild(el("li", { text: s })); });
    main.appendChild(infoRow("stack", t(UI.stackHead), [stack]));

    // 연락
    var rows = el("div", { class: "contact" });
    if (me.email) rows.appendChild(el("a", { class: "contact-link", href: "mailto:" + me.email }, [me.email + " →"]));
    if (me.github) rows.appendChild(el("a", Object.assign({ class: "contact-link", href: me.github }, external(me.github)), [me.github.replace(/^https?:\/\//, "") + " →"]));
    (me.links || []).forEach(function (l) { rows.appendChild(el("a", Object.assign({ class: "contact-link", href: l.url }, external(l.url)), [t(l.label) + " →"])); });
    rows.appendChild(el("p", { class: "contact-place", text: t(me.location) }));
    main.appendChild(infoRow("contact", t(UI.contactHead), [rows]));

    renderFooter();
  }

  function itemRow(i) {
    var kids = [
      el("span", { class: "kind", text: t(UI.kinds[i.kind]) }),
      el("strong", { class: "title", text: t(i.title) }),
      el("span", { class: "summary", text: t(i.summary) }),
      i.thumb ? el("img", { class: "peek", src: i.thumb, alt: "", loading: "lazy" }) : el("span", { class: "peek-empty", "aria-hidden": "true" }),
      el("span", { class: "go mono", "aria-hidden": "true", text: i.detail ? "→" : "" })
    ];
    if (i.detail) return el("a", { class: "row", href: withLang(detailUrl(i)) }, kids);
    return el("div", { class: "row is-static" }, kids);
  }

  function infoRow(id, heading, kids) {
    return el("section", { class: "info", id: id, "aria-labelledby": id + "-h" }, [
      el("h2", { id: id + "-h", text: heading }),
      el("div", { class: "info-body" }, kids)
    ]);
  }

  /* ---------- 푸터 (두 페이지 공통) ---------- */
  function renderFooter() {
    var me = P.profile || {}; var f = $("#footer"); if (!f) return;
    f.className = "site-footer mono";
    f.textContent = "";
    f.appendChild(el("span", { text: "© " + new Date().getFullYear() + " " + (me.wordmark || t(me.name)) }));
    if (me.email) f.appendChild(el("a", { href: "mailto:" + me.email, text: me.email }));
  }

  /* ---------- 상세 페이지 ---------- */
  function loadDetail(id, done) {
    if (!/^[a-z0-9-]+$/.test(id || "")) return done(null);
    if (P.details && P.details[id]) return done(P.details[id]);
    var s = document.createElement("script");
    s.src = "data/items/" + id + ".js" + (VER ? "?v=" + VER : "");
    s.onload = function () { P = window.PORTFOLIO; done((P.details || {})[id] || null); };
    s.onerror = function () { done(null); };
    document.head.appendChild(s);
  }

  function renderDetail() {
    var main = $("#main"); if (!main) return;
    var me = P.profile || {};
    var items = P.items || [];
    var id = params.get("id") || "";
    main.before(siteHeader());
    var item = items.filter(function (i) { return i.id === id; })[0];
    main.appendChild(el("p", { class: "back" }, [linkEl(t(UI.backHome), "index.html#work", "back-link")]));
    if (!item || !item.detail) return notFound();
    loadDetail(id, function (c) {
      if (!c) return notFound();
      document.title = t(item.title) + " · " + t(me.name);

      var head = el("div", { class: "detail-head-text" }, [
        rise(el("p", { class: "detail-meta mono" }, [item.year + " · ", el("span", { class: "kind", text: t(UI.kinds[item.kind]) })]), 0),
        rise(el("h1", { text: t(item.title) }), 1),
        c.lede ? rise(el("p", { class: "lede", text: t(c.lede) }), 2) : null
      ]);
      if ((c.links || []).length) {
        var hl = el("p", { class: "detail-links" });
        c.links.forEach(function (l) { hl.appendChild(linkEl(t(l.label) + " →", l.url)); });
        head.appendChild(rise(hl, 3));
      }
      var hero = el("section", { class: "detail-head" + (c.hero ? " has-pic" : "") }, [head]);
      if (c.hero) hero.appendChild(el("figure", { class: "detail-pic" + (c.heroFit === "contain" ? " is-contain" : "") }, [el("img", { src: c.hero, alt: t(c.heroAlt) })]));
      main.appendChild(hero);

      if ((c.facts || []).length) {
        var facts = el("dl", { class: "detail-facts" });
        c.facts.forEach(function (f) { facts.appendChild(el("div", {}, [el("dt", { text: t(f.label) }), el("dd", { text: t(f.value) })])); });
        main.appendChild(facts);
      }

      (c.sections || []).forEach(function (s) { main.appendChild(renderSection(s)); });

      // 이전·다음 항목
      var linked = items.filter(function (i) { return i.detail; });
      var at = linked.indexOf(item);
      var pager = el("nav", { class: "pager", "aria-label": t(UI.prev) + " / " + t(UI.next) });
      var prev = linked[at - 1], next = linked[at + 1];
      pager.appendChild(prev ? el("a", { class: "pager-link", href: withLang(detailUrl(prev)) }, [el("span", { class: "mono", text: "← " + t(UI.prev) }), el("strong", { text: t(prev.title) })]) : el("span"));
      pager.appendChild(next ? el("a", { class: "pager-link is-next", href: withLang(detailUrl(next)) }, [el("span", { class: "mono", text: t(UI.next) + " →" }), el("strong", { text: t(next.title) })]) : el("span"));
      main.appendChild(pager);

      renderFooter();
      startMotion();
    });

    function notFound() {
      main.appendChild(el("p", { class: "lede", text: t(UI.notFound) }));
      renderFooter();
    }
  }

  function renderSection(s) {
    var sec = el("section", { class: "block block-" + s.type, id: s.id, "aria-labelledby": s.heading ? s.id + "-h" : null, "aria-label": s.heading ? null : s.id });
    if (s.type === "stairs") {
      var p = el("p", { class: "stairs" });
      (s.lines || []).forEach(function (line, i) { p.appendChild(rise(el("span", { text: t(line) }), i)); });
      sec.appendChild(p);
      return sec;
    }
    var side = el("div", { class: "block-side" }, [rise(el("h2", { id: s.id + "-h", text: t(s.heading) }), 0)]);
    var body = el("div", { class: "block-body" });
    sec.appendChild(side); sec.appendChild(body);
    if (s.intro) body.appendChild(rise(el("p", { class: "block-intro", text: t(s.intro) }), 1));

    if (s.type === "text") {
      (s.paragraphs || []).forEach(function (para, i) { body.appendChild(rise(el("p", { class: "para", text: t(para) }), i + 1)); });
      if (s.aside) body.appendChild(rise(el("figure", { class: "aside" }, [el("img", { src: s.aside, alt: t(s.asideAlt), loading: "lazy" })]), 2));
    } else if (s.type === "timeline") {
      var ol = el("ol", { class: "timeline" });
      s.steps.forEach(function (st, i) {
        ol.appendChild(rise(el("li", {}, [el("span", { class: "when mono", text: t(st.date) }), el("strong", { class: "what", text: t(st.title) }), el("span", { class: "detail", text: t(st.body) })]), i));
      });
      body.appendChild(ol);
    } else if (s.type === "flow") {
      var fl = el("div", { class: "flow" });
      s.lanes.forEach(function (ln, i) {
        var ul = el("ul");
        ln.boxes.forEach(function (b) { ul.appendChild(el("li", { text: t(b) })); });
        fl.appendChild(rise(el("div", { class: "lane" }, [el("h3", { class: "mono", text: t(ln.name) }), ul]), i));
      });
      body.appendChild(fl);
    } else if (s.type === "eval") {
      var max = s.max || 18;
      var ev = el("ol", { class: "evalsteps" });
      s.steps.forEach(function (st, i, arr) {
        var cls = i === arr.length - 1 ? "final" : (st.label && /기준선|Baseline/.test((st.label.ko || "") + (st.label.en || "")) ? "baseline" : "");
        ev.appendChild(rise(el("li", { class: cls }, [
          el("span", { class: "big mono" }, [String(st.score), el("small", { text: "/" + max })]),
          el("span", { class: "bar", "aria-hidden": "true" }, [el("span", { style: "width:" + Math.round(st.score / max * 100) + "%" })]),
          el("strong", { class: "label", text: t(st.label) }),
          el("span", { class: "detail", text: t(st.body) })
        ]), i));
      });
      body.appendChild(ev);
      var ex = s.explorer && P.explorers && P.explorers[s.explorer];
      if (ex) body.appendChild(evalExplorer(ex, max));
      if (s.agentNote) body.appendChild(rise(el("p", { class: "note", text: t(s.agentNote) }), 0));
    } else if (s.type === "ledger") {
      var slip = el("div", { class: "receipt" });
      (s.groups || []).forEach(function (g) {
        slip.appendChild(el("h3", { class: "mono", text: t(g.h) }));
        g.rows.forEach(function (r) {
          slip.appendChild(el("p", { class: "receipt-row" }, [el("span", { text: t(r[0]) }), el("span", { class: "dots", "aria-hidden": "true" }), el("span", { class: "val mono", text: t(r[1]) })]));
        });
      });
      if (s.total) slip.appendChild(el("p", { class: "receipt-total mono" }, [el("span", { text: t(s.total[0]) }), el("span", { text: t(s.total[1]) })]));
      body.appendChild(rise(slip, 1));
    } else if (s.type === "points") {
      var pts = el("ul", { class: "points" });
      s.items.forEach(function (it, i) {
        var kids = [el("strong", { text: t(it.title) })];
        if (it.body) kids.push(el("span", { text: t(it.body) }));
        pts.appendChild(rise(el("li", {}, kids), i));
      });
      body.appendChild(pts);
    } else if (s.type === "gallery") {
      sec.classList.add("is-wide");
      var g = el("div", { class: "gallery" });
      s.images.forEach(function (im, i) { g.appendChild(rise(el("figure", {}, [el("img", { src: im.src, alt: t(im.alt), loading: "lazy" }), el("figcaption", { text: t(im.alt) })]), i)); });
      body.appendChild(g);
      if (s.note) body.appendChild(el("p", { class: "note", text: t(s.note) }));
    }
    return sec;
  }

  /* ---------- 직접 눌러 보는 평가판 ---------- */
  function evalExplorer(E, max) {
    var wrap = el("div", { class: "explorer" });
    var head = el("div", { class: "explorer-head" }, [el("h3", { text: t(E.heading) }), el("p", { text: t(E.lead) })]);
    var score = el("p", { class: "explorer-score mono", "aria-live": "polite" });
    var pick = el("div", { class: "explorer-pick", role: "group", "aria-label": t(E.heading) });
    var cells = el("ol", { class: "cases" });
    var note = el("p", { class: "explorer-note" });
    E.cases.forEach(function (c, i) { cells.appendChild(el("li", { class: "case mono" + (c.near ? " near" : ""), text: String(i + 1) })); });
    function result(c, id) { return id === "rule" ? c.rule : id === "usual" ? c.usual : (c.near ? c.rule : c.usual); }
    function show(id) {
      var n = 0;
      E.cases.forEach(function (c, i) {
        var ok = result(c, id); if (ok) n++;
        var li = cells.children[i];
        li.classList.toggle("hit", ok); li.classList.toggle("miss", !ok);
        li.setAttribute("aria-label", t(UI.caseN) + " " + (i + 1) + ": " + (ok ? t(UI.hit) : t(UI.miss)));
      });
      score.innerHTML = "";
      score.appendChild(document.createTextNode(String(n)));
      score.appendChild(el("small", { text: "/" + max }));
      var s = E.strategies.filter(function (x) { return x.id === id; })[0];
      note.textContent = t(s.note);
      Array.prototype.forEach.call(pick.children, function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-id") === id)); });
    }
    E.strategies.forEach(function (s) {
      var b = el("button", { type: "button", "data-id": s.id, "aria-pressed": "false" }, [t(s.label)]);
      b.addEventListener("click", function () { show(s.id); });
      pick.appendChild(b);
    });
    var legend = el("p", { class: "explorer-legend" }, [
      el("span", {}, [el("i", { class: "l-hit", "aria-hidden": "true" }), t(UI.hit)]),
      el("span", {}, [el("i", { class: "l-near", "aria-hidden": "true" }), t(E.nearLabel)])
    ]);
    wrap.appendChild(head);
    wrap.appendChild(el("div", { class: "explorer-grid" }, [score, el("div", {}, [pick, cells, legend, note])]));
    show(E.defaultStrategy || E.strategies[0].id);
    return rise(wrap, 1);
  }

  /* ---------- 움직임 ---------- */
  function startMotion() {
    var items = document.querySelectorAll(".rise:not(.in)");
    if (!("IntersectionObserver" in window)) { items.forEach(function (n) { n.classList.add("in"); }); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
    items.forEach(function (n) { io.observe(n); });
  }

  /* ---------- 시작 ---------- */
  var page = document.body.getAttribute("data-page");
  if (page === "detail" || page === "case") renderDetail(); else { renderHome(); startMotion(); }
})();
