// 데이터 파일 검사: node tools/check.mjs
// 문구가 비어 있지 않은지, 사진 파일이 있는지, 블록 모양이 맞는지 확인해요.
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const ctx = { window: {} };
vm.createContext(ctx);
const load = (f) => vm.runInContext(fs.readFileSync(path.join(root, f), "utf8"), ctx, { filename: f });

const errors = [];
const need = (cond, msg) => { if (!cond) errors.push(msg); };
// 문구: 비어 있지 않은 문자열이어야 해요.
const text = (v, where) => need(typeof v === "string" && v.length, `${where}: 문구가 비어 있어요`);
const file = (p, where) => need(p && fs.existsSync(path.join(root, p)), `${where}: 파일이 없어요 (${p})`);
const image = (o, where, alt = true) => {
  file(o?.src, `${where}.src`);
  need(o?.w > 0 && o?.h > 0, `${where}: w·h(사진 크기)가 있어야 해요`);
  if (alt) text(o?.alt, `${where}.alt`);
};
const BLOCK_TYPES = ["p", "ask", "ba", "bars", "shots", "flow", "sheet", "note", "retro", "h", "arch", "table", "features"];

load("data/profile.js");
load("data/items.js");
const P = ctx.window.PORTFOLIO;

const pr = P.profile;
need(pr, "data/profile.js: profile이 없어요");
if (pr) {
  text(pr.name, "profile.name");
  text(pr.thesis, "profile.thesis");
  text(pr.location, "profile.location");
  (pr.can || []).forEach((c, i) => text(c, `profile.can[${i}]`));
  (pr.stack || []).forEach((s, i) => image(s, `profile.stack[${i}]`, false));
  need(Array.isArray(pr.cv) && pr.cv.length, "profile.cv: 이력이 비어 있어요");
  (pr.cv || []).forEach((r, i) => { need(r.when, `profile.cv[${i}].when이 비어 있어요`); text(r.title, `profile.cv[${i}].title`); text(r.note, `profile.cv[${i}].note`); });
}

const ids = new Set();
need(Array.isArray(P.items) && P.items.length, "data/items.js: items 목록이 비어 있어요");
for (const [i, it] of (P.items || []).entries()) {
  const where = `items[${i}] (${it.id})`;
  need(/^[a-z0-9-]+$/.test(it.id || ""), `${where}: id는 영문 소문자·숫자·-만`);
  need(!ids.has(it.id), `${where}: id가 겹쳐요`); ids.add(it.id);
  for (const k of ["name", "period", "brief", "what"]) text(it[k], `${where}.${k}`);
  (it.facts || []).forEach((f, j) => { text(f.label, `${where}.facts[${j}].label`); text(f.value, `${where}.facts[${j}].value`); });
  (it.links || []).forEach((l, j) => { text(l.label, `${where}.links[${j}].label`); need(/^https?:\/\//.test(l.url || ""), `${where}.links[${j}].url은 http(s) 주소여야 해요`); });
  if (it.hero) image(it.hero, `${where}.hero`);
  if (it.structure) {
    text(it.structure.label, `${where}.structure.label`); text(it.structure.title, `${where}.structure.title`);
    (it.structure.blocks || []).forEach((b, k) => {
      const bw = `${where}.structure.blocks[${k}] (${b.type})`;
      need(BLOCK_TYPES.includes(b.type), `${bw}: type이 맞지 않아요`);
      if (b.type === "p" || b.type === "h") text(b.text, `${bw}.text`);
      if (b.type === "arch") (b.steps || []).forEach((s, n) => (s.split || [s]).forEach((x) => { text(x.title, `${bw}.steps[${n}].title`); text(x.text, `${bw}.steps[${n}].text`); }));
      if (b.type === "table") (b.rows || []).forEach((r, n) => need(r.length === (b.head || []).length, `${bw}.rows[${n}]: 칸 수가 head와 달라요`));
      if (b.type === "features") (b.items || []).forEach((f, n) => { image(f, `${bw}.items[${n}]`); text(f.title, `${bw}.items[${n}].title`); text(f.text, `${bw}.items[${n}].text`); });
    });
  }
  need(Array.isArray(it.parts) && it.parts.length, `${where}: parts가 비어 있어요`);
  (it.parts || []).forEach((p, j) => {
    const pw = `${where}.parts[${j}]`;
    text(p.heading, `${pw}.heading`);
    (p.blocks || []).forEach((b, k) => {
      const bw = `${pw}.blocks[${k}] (${b.type})`;
      need(BLOCK_TYPES.includes(b.type), `${bw}: type은 ${BLOCK_TYPES.join(" / ")} 중 하나여야 해요`);
      if (b.type === "p" || b.type === "note") text(b.text, `${bw}.text`);
      if (b.type === "ask") (b.items || []).forEach((x, n) => text(x, `${bw}.items[${n}]`));
      if (b.type === "ba") for (const s of ["before", "after"]) { text(b[s]?.title, `${bw}.${s}.title`); (b[s]?.items || []).forEach((x, n) => text(x, `${bw}.${s}.items[${n}]`)); }
      if (b.type === "bars") (b.rows || []).forEach((r, n) => { text(r.label, `${bw}.rows[${n}].label`); text(r.value, `${bw}.rows[${n}].value`); need(r.width >= 0 && r.width <= 100, `${bw}.rows[${n}].width는 0~100`); });
      if (b.type === "shots") (b.items || []).forEach((s, n) => { image(s, `${bw}.items[${n}]`); need(!s.span || (s.span >= 1 && s.span <= 12), `${bw}.items[${n}].span은 1~12`); });
      if (b.type === "flow") { text(b.legend?.human, `${bw}.legend.human`); text(b.legend?.ai, `${bw}.legend.ai`); (b.steps || []).forEach((s, n) => { need(["human", "ai"].includes(s.who), `${bw}.steps[${n}].who는 human 또는 ai`); text(s.title, `${bw}.steps[${n}].title`); text(s.text, `${bw}.steps[${n}].text`); }); }
      if (b.type === "sheet") { for (const f of ["before", "title", "tag"]) text(b[f], `${bw}.${f}`); (b.rows || []).forEach((r, n) => need(r.length === (b.head || []).length, `${bw}.rows[${n}]: 칸 수가 head와 달라요`)); }
      if (b.type === "retro") (b.rows || []).forEach((r, n) => { text(r.label, `${bw}.rows[${n}].label`); text(r.text, `${bw}.rows[${n}].text`); });
    });
  });
}

if (errors.length) { console.error("검사 실패\n- " + errors.join("\n- ")); process.exit(1); }
console.log(`검사 통과: 작업 ${ids.size}개`);
