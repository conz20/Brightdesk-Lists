"use strict";
// Loaded with "electron -r". Opens the real product, makes a template, prints it to the queue called Lab, and writes what happened.
const fs = require("fs");
const { execFileSync } = require("child_process");
const { app, BrowserWindow } = require("electron");
const OUT = process.env.LAB_OUT;
const isMac = process.platform === "darwin";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (check, what, ms = 90000) => {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(250)) {
    const v = await check();
    if (v) return v;
  }
  throw new Error("waiting for " + what);
};
const showing = (f) =>
  BrowserWindow.getAllWindows().find(
    (w) =>
      !w.isDestroyed() &&
      w.webContents.getURL().includes(f) &&
      !w.webContents.isLoading(),
  );
const run = (w, code) =>
  w.webContents.executeJavaScript(
    `(async()=>{const wait=ms=>new Promise(r=>setTimeout(r,ms));${code}})()`,
    true,
  );
const READY = `const end=Date.now()+60000;while(Date.now()<end){const d=document.querySelector('.bd-print-desk');if(d&&!d.hasAttribute('aria-busy')&&d.querySelector('canvas'))break;await wait(200)}await wait(1500);`;
const PRESS = `document.querySelector('.bd-print-go').click();await wait(500);const end=Date.now()+90000;let t='';while(Date.now()<end){t=document.querySelector('.bd-print-said').textContent;if(t&&!/Sending/.test(t))break;await wait(200)}return t;`;
const label = (name) =>
  `document.querySelector('[data-choice="${name}"]')?.getAttribute('aria-label')`;
const removePrinter = () =>
  isMac
    ? execFileSync("/usr/sbin/lpadmin", ["-x", "Lab"])
    : execFileSync("powershell", [
        "-NoProfile",
        "-Command",
        "Remove-Printer -Name Lab",
      ]);
const pausePrinter = () =>
  isMac
    ? execFileSync("/usr/sbin/cupsreject", ["Lab"])
    : execFileSync("powershell", [
        "-NoProfile",
        "-Command",
        "$p=Get-CimInstance Win32_Printer -Filter \"Name='Lab'\"; Invoke-CimMethod -InputObject $p -MethodName Pause | Out-Null",
      ]);
app.whenReady().then(async () => {
  const r = { platform: process.platform };
  let w;
  try {
    const first = await until(
      () => showing("terms.html") || showing("index.html"),
      "a window",
    );
    if (first.webContents.getURL().includes("terms.html"))
      await run(
        first,
        `for(const e of document.querySelectorAll('*'))if(e.scrollHeight>e.clientHeight){e.scrollTop=e.scrollHeight;e.dispatchEvent(new Event('scroll'))}
        const t=document.querySelector('input[type=checkbox]');if(t&&!t.checked)t.click();await wait(300);document.getElementById('accept').click();`,
      );
    w = await until(() => showing("index.html"), "the product");
    await sleep(4000);
    r.template = await run(
      w,
      `const seen=e=>e.getBoundingClientRect().height>0;const more=[...document.querySelectorAll('.bd-tpl-more')].find(seen);if(more){more.click();await wait(1000);}
      const card=[...document.querySelectorAll('.bd-tpl-card')].filter(e=>seen(e)&&!e.closest('.bd-tpl-new'))[${Number(process.env.LAB_CARD || 0)}];card.click();await wait(1200);document.querySelector('.bd-tpl-go').click();await wait(3000);return card.querySelector('b').textContent;`,
    );
    w.focus();
    for (const type of ["keyDown", "keyUp"])
      w.webContents.sendInputEvent({
        type,
        keyCode: "P",
        modifiers: [isMac ? "meta" : "control"],
      });
    await sleep(1500);
    r.openedByShortcut = await run(
      w,
      `return Boolean(document.querySelector('.bd-print-desk')?.getBoundingClientRect().height)`,
    );
    if (!r.openedByShortcut)
      await run(
        w,
        `[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='File')?.click();await wait(600);[...document.querySelectorAll('.bd-file-rail button')].find(b=>b.textContent.trim()==='Print').click();`,
      );
    await run(w, READY);
    await sleep(6000);
    r.printer = await run(
      w,
      `return ${label("Printer")}+' | '+document.querySelector('[data-choice="Printer"] small')?.textContent`,
    );
    r.settings = await run(
      w,
      `return [${label("What to print")},${label("Sides")},${label("Colour")},${label("Orientation")},${label("Paper size")}].filter(Boolean).join(' | ')`,
    );
    r.sheets = await run(
      w,
      `return document.querySelector('.bd-print-bar').textContent`,
    );
    fs.writeFileSync(`${OUT}.png`, (await w.webContents.capturePage()).toPNG());
    r.said = await run(w, PRESS);
    await sleep(5000);
    if (process.env.LAB_LAST) {
      pausePrinter();
      await sleep(1000);
      r.saidStopped = await run(w, PRESS);
      removePrinter();
      await sleep(1500);
      r.saidGone = await run(w, PRESS);
    }
  } catch (e) {
    r.error = String(e?.stack || e).slice(0, 900);
    try {
      fs.writeFileSync(
        `${OUT}-error.png`,
        (
          await BrowserWindow.getAllWindows()[0].webContents.capturePage()
        ).toPNG(),
      );
    } catch {}
  }
  fs.writeFileSync(`${OUT}.json`, JSON.stringify(r, null, 1));
  app.exit(0);
});
