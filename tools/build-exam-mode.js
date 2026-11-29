// Exam Mode's data (prompt EM4, decision 32): node tools/build-exam-mode.js [--check]
// The packs are written one file each, exam-packs/<id>.json, so no one hand-edits one huge file. exam-packs/base.json
// holds the rest (the note, the spec, the teaching order, the 17 blocks) and packOrder, the order the packs are shown in.
// This script merges them into exam-mode.json at the site's root, the one file the site loads (exam.html, the assignment
// and home pages, the teacher view) and the edge functions import (student-api, teacher-api), so nothing that loads it
// changes. --check: exit 1 if exam-mode.json isn't what the pack files build (tests/exam-mode.js runs this), so the two
// never drift.
"use strict";
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const DIR = path.join(ROOT, "exam-packs");
const OUT = path.join(ROOT, "exam-mode.json");

function build() {
  const read = (name) => JSON.parse(fs.readFileSync(path.join(DIR, name), "utf8"));
  const base = read("base.json");
  const order = base.packOrder || [];
  const files = fs.readdirSync(DIR).filter((f) => /\.json$/.test(f) && f !== "base.json").map((f) => f.replace(/\.json$/, ""));
  const missing = files.filter((id) => !order.includes(id));
  if (missing.length) throw new Error("exam-packs: " + missing.join(", ") + " not in base.json packOrder");
  const packs = order.map((id) => {
    if (!files.includes(id)) throw new Error("exam-packs: packOrder names " + id + " but there's no " + id + ".json");
    const p = read(id + ".json");
    if (p.id !== id) throw new Error("exam-packs/" + id + ".json has id " + p.id);
    return p;
  });
  const out = Object.assign({}, base, { packs });
  delete out.packOrder;
  return JSON.stringify(out, null, 1) + "\n";
}

if (require.main === module) {
  const text = build();
  if (process.argv.includes("--check")) {
    const now = fs.existsSync(OUT) ? fs.readFileSync(OUT, "utf8") : "";
    if (now !== text) { console.log("exam-mode.json is out of date: run node tools/build-exam-mode.js"); process.exit(1); }
    console.log("exam-mode.json matches exam-packs/.");
  } else {
    fs.writeFileSync(OUT, text);
    const d = JSON.parse(text);
    console.log("Wrote exam-mode.json: " + d.packs.map((p) => p.id + " (" + p.status + ", " + p.questions.length + " questions)").join(", "));
  }
}
module.exports = { build };
