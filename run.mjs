// Prints from all ten products on this computer and checks the paper that came out of the queue.
import { spawnSync, execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const isMac = process.platform === "darwin";
const APPS = ["Sheets", "Pages", "Decks", "Notes", "Database", "Forms", "Lists", "Planner", "To-Do", "Workspace"];
const root = process.cwd();
const out = path.join(root, "out");
fs.mkdirSync(out, { recursive: true });
const electron = path.join(root, "apps", "Sheets", "node_modules", "electron", "dist", isMac ? "Electron.app/Contents/MacOS/Electron" : "electron.exe");
const spool = path.join(root, "spool");
const winFile = path.join(spool, "lab.pdf");
const pagesIn = (file) => (fs.readFileSync(file).toString("latin1").match(/\/Type\s*\/Page(?![s\w])/g) || []).length;
// The newest finished paper, once its size stops changing.
function takePaper(name, before) {
  const end = Date.now() + 60000;
  let last = -1;
  while (Date.now() < end) {
    const files = fs.readdirSync(spool).map((file) => path.join(spool, file)).filter((file) => fs.statSync(file).isFile() && fs.statSync(file).size > 0);
    const file = isMac ? files.find((item) => !before.has(item)) : files.find((item) => item === winFile);
    if (file && fs.statSync(file).size === last) {
      try {
        const copy = path.join(out, `${name}-paper${path.extname(file) || ".pdf"}`);
        fs.copyFileSync(file, copy);
        if (!isMac) fs.rmSync(file, { force: true });
        return { bytes: last, pages: pagesIn(copy), kind: fs.readFileSync(copy).subarray(0, 5).toString("latin1") };
      } catch { /* The queue still holds the file. */ }
    }
    last = file ? fs.statSync(file).size : -1;
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1000);
  }
  return null;
}
let bad = 0;
const rows = [];
APPS.forEach((name, at) => {
  const app = path.join(root, "apps", name);
  if (!fs.existsSync(path.join(app, "node_modules"))) fs.symlinkSync(path.join(root, "apps", "Sheets", "node_modules"), path.join(app, "node_modules"), "junction");
  const profile = path.join(root, "profile", name);
  fs.mkdirSync(profile, { recursive: true });
  const before = new Set(fs.readdirSync(spool).map((file) => path.join(spool, file)));
  const env = { ...process.env, LAB_OUT: path.join(out, name), LAB_CARD: name === "Pages" ? "4" : "0", LAB_LAST: at === APPS.length - 1 ? "yes" : "", ELECTRON_DISABLE_SECURITY_WARNINGS: "1" };
  const ran = spawnSync(electron, [`--user-data-dir=${profile}`, "-r", path.join(root, "test", "print-on-system.js"), app], { env, encoding: "utf8", timeout: 300000 });
  fs.writeFileSync(path.join(out, `${name}.log`), `${ran.stdout}\n${ran.stderr}\n${ran.error || ""}`);
  let answer = { error: "no answer" };
  try { answer = JSON.parse(fs.readFileSync(path.join(out, `${name}.json`), "utf8")); } catch {}
  const paper = takePaper(name, before);
  const isGood = answer.said === "Sent to the printer." && paper?.bytes > 1000 && !answer.error;
  if (!isGood) bad += 1;
  rows.push({ name, good: isGood, ...answer, paper });
  console.log(`${isGood ? "PASS" : "FAIL"} ${name} ${JSON.stringify({ ...answer, paper })}`);
});
fs.writeFileSync(path.join(out, "summary.json"), JSON.stringify(rows, null, 1));
try { console.log(execFileSync(isMac ? "lpstat" : "powershell", isMac ? ["-W", "all", "-o"] : ["-NoProfile", "-Command", "Get-PrintJob -PrinterName Lab | Out-String"], { encoding: "utf8" })); } catch {}
console.log(`${APPS.length - bad} of ${APPS.length} products printed.`);
process.exit(bad ? 1 : 0);
