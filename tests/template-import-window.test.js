"use strict";

// The window side of imported templates in Lists: an Excel template opens in the "New list from a file" dialog.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const read = (file) =>
  fs.readFileSync(path.join(__dirname, "..", "src", file), "utf8");

test("an imported template is drawn in a frame that runs nothing and fetches nothing", () => {
  const gallery = read("frame/template-gallery.js");
  assert.match(gallery, /frame\.setAttribute\(['"]sandbox['"], ['"]['"]\)/);
  assert.match(
    gallery,
    /default-src 'none'; img-src data:; style-src 'unsafe-inline'; font-src data:/,
  );
  assert.doesNotMatch(gallery, /allow-scripts|allow-same-origin/);
});

test("the File page passes the imported templates to the gallery and closes before opening one", () => {
  assert.match(
    read("frame/file-area.js"),
    /own: product\.templates\.own && \{ \.\.\.product\.templates\.own, open: id => then\(\(\) => product\.templates\.own\.open\(id\)\)\(\) \}/,
  );
});

test("an Excel template opens in the same dialog as a chosen file, so its columns can be checked first", () => {
  assert.match(
    read("lists-window.js"),
    /open: id => starter\.importFile\(\(\) => window\.brightdesk\.templates\.open\(id\)\)/,
  );
  const starter = read("lists-new.js");
  assert.match(
    starter,
    /async function importFile\(load = \(\) => window\.brightdesk\.readTableFile\(\)\)/,
  );
  assert.match(starter, /file = await load\(\);/);
  const main = read("main.js");
  assert.match(main, /families: \[['"]sheet['"]\]/);
  assert.match(
    main,
    /open: file => require\(['"]\.\/table-file['"]\)\.readTableFile\(file\)/,
  );
  assert.match(
    main,
    /sheetPreview\(\{ cells: table\.sheets\[0\]\?\.rows \|\| \[\] \}\)/,
  );
  assert.match(
    main,
    /withoutTitleLines\(table\)/,
    "title lines above the column names are left out",
  );
});

test("the window reaches imported templates only by id, never by a file path", () => {
  const preload = read("preload.js");
  const start = preload.indexOf("templates: Object.freeze({");
  assert.ok(start > 0);
  assert.doesNotMatch(
    preload.slice(start, preload.indexOf("}),", start)),
    /path|file/i,
  );
});

test("the kept copy of an Excel template is read by the same table reader as any chosen file", async () => {
  const { readTableFile } = require("../src/table-file");
  const ExcelJS = require("exceljs");
  const os = require("node:os");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "lists-template-"));
  const file = path.join(dir, "template.xlsx");
  const book = new ExcelJS.Workbook();
  const sheet = book.addWorksheet("Budget");
  sheet.addRows([
    ["Item", "Cost"],
    ["Rent", 1200],
    ["Food", 300],
  ]);
  await book.xlsx.writeFile(file);
  try {
    const table = await readTableFile(file);
    assert.equal(table.sheets[0].name, "Budget");
    assert.deepEqual(
      table.sheets[0].rows
        .slice(0, 2)
        .map((row) => row.slice(0, 2).map(String)),
      [
        ["Item", "Cost"],
        ["Rent", "1200"],
      ],
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
