// 데이터 파일 검사: node tools/check.mjs
// 항목마다 상세 파일이 있는지, 사진 파일이 있는지, 한국어 문구가 비어 있지 않은지 확인해요.
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const ctx = { window: {} };
vm.createContext(ctx);
const load = (f) => vm.runInContext(fs.readFileSync(path.join(root, f), "utf8"), ctx, { filename: f });

const errors = [];
const need = (cond, msg) => { if (!cond) errors.push(msg); };
const text = (v, where) => need(v && (typeof v === "string" ? v : v.ko), `${where}: 한국어 문구가 비어 있어요`);
const file = (p, where) => need(p && fs.existsSync(path.join(root, p)), `${where}: 파일이 없어요 (${p})`);
const KINDS = ["project", "education", "career", "award"];
const SECTION_TYPES = ["stairs", "text", "points", "timeline", "flow", "eval", "ledger", "shot", "gallery"];
const YM = /^\d{4}-(0[1-9]|1[0-2])$/;

load("data/profile.js");
load("data/items.js");
const P = ctx.window.PORTFOLIO;
need(P.profile, "data/profile.js: profile이 없어요");
text(P.profile?.name, "profile.name");
text(P.profile?.pitch, "profile.pitch");
text(P.profile?.about, "profile.about");

const ids = new Set();
need(Array.isArray(P.items) && P.items.length, "data/items.js: items 목록이 비어 있어요");
for (const [i, it] of (P.items || []).entries()) {
  const where = `items[${i}] (${it.id})`;
  need(/^[a-z0-9-]+$/.test(it.id || ""), `${where}: id는 영문 소문자·숫자·-만`);
  need(!ids.has(it.id), `${where}: id가 겹쳐요`); ids.add(it.id);
  need(KINDS.includes(it.kind), `${where}: kind는 ${KINDS.join(" / ")} 중 하나여야 해요`);
  need(typeof it.year === "string" && it.year.length, `${where}: year가 비어 있어요`);
  need(YM.test(it.start || ""), `${where}: start는 "YYYY-MM" 모양이어야 해요`);
  if (it.end) need(it.end === "now" || (YM.test(it.end) && it.end >= it.start), `${where}: end는 "YYYY-MM"(start 이후) 또는 "now"여야 해요`);
  text(it.title, `${where}.title`); text(it.summary, `${where}.summary`);
  if (it.thumb) file(it.thumb, `${where}.thumb`);
  if (!it.detail) continue;

  const df = `data/items/${it.id}.js`;
  file(df, `${where} 상세 파일`);
  if (!fs.existsSync(path.join(root, df))) continue;
  load(df);
  const d = (P.details || {})[it.id];
  need(d, `${df}: details["${it.id}"]가 없어요`);
  if (!d) continue;
  text(d.lede, `${df} lede`);
  if (d.hero) file(d.hero, `${df} hero`);
  (d.sections || []).forEach((s, j) => {
    const sw = `${df} sections[${j}]`;
    need(SECTION_TYPES.includes(s.type), `${sw}: type은 ${SECTION_TYPES.join(" / ")} 중 하나여야 해요`);
    need(/^[a-z0-9-]+$/.test(s.id || ""), `${sw}: id는 영문 소문자·숫자·-만`);
    if (s.type !== "stairs") text(s.heading, `${sw}.heading`);
    if (s.aside) file(s.aside, `${sw}.aside`);
    (s.images || []).forEach((im, k) => file(im.src, `${sw}.images[${k}]`));
    if (s.type === "shot") { file(s.src, `${sw}.src`); text(s.alt, `${sw}.alt`); }
    if (s.explorer) need(P.explorers?.[s.explorer], `${sw}: explorer "${s.explorer}" 데이터가 없어요`);
  });
}

// 첫 화면 대표 카드·숫자 카드
const F = P.profile?.featured;
if (F) {
  const fi = (P.items || []).find((i) => i.id === F.id);
  need(fi, `profile.featured.id "${F.id}"가 items에 없어요`);
  (F.shots || []).forEach((p, k) => file(p, `profile.featured.shots[${k}]`));
  if (F.ladder && fi?.detail) need((P.details?.[F.id]?.sections || []).some((s) => s.id === F.ladder && s.type === "eval"), `profile.featured.ladder "${F.ladder}" eval 섹션이 없어요`);
}
(P.profile?.heroStats || []).forEach((s, k) => { text(s.label, `profile.heroStats[${k}].label`); need(s.before && s.after, `profile.heroStats[${k}]: before·after가 둘 다 있어야 해요`); });

// Fit Log 평가판: 공개한 숫자(실측 규칙 8 · 평소 사이즈 13 · 나눠 쓰기 14)와 칸이 맞는지
const E = P.explorers?.fitlogSize;
if (E) {
  const n = (f) => E.cases.filter(f).length;
  need(n((c) => c.rule) === 8 && n((c) => c.usual) === 13 && n((c) => (c.near ? c.rule : c.usual)) === 14,
    "explorers.fitlogSize: 공개한 숫자(8 · 13 · 14)와 칸이 안 맞아요");
}

if (errors.length) { console.error("검사 실패\n- " + errors.join("\n- ")); process.exit(1); }
console.log(`검사 통과: 항목 ${ids.size}개`);
