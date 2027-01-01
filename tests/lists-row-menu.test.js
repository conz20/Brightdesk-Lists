"use strict";
// The right-click menu of an item in the table: Open, Change…, Move to folder… and Delete.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const items = fs.readFileSync(path.join(root, "src", "lists-items.js"), "utf8");
const readme = fs.readFileSync(path.join(root, "README.md"), "utf8");
const menu = items.slice(
  items.indexOf("function rowMenu"),
  items.indexOf("/* ---------- folders ---------- */"),
);

test("each item row of the table opens the menu on a right-click", () => {
  assert.match(
    items,
    /row\.addEventListener\('contextmenu', event => rowMenu\(event, list, items\[index\]\)\)/,
  );
  assert.match(menu, /event\.preventDefault\(\)/);
});

test("a right-clicked item that is not ticked becomes the only ticked item", () => {
  assert.match(
    menu,
    /if \(!chosen\.has\(item\.id\)\) \{\s*chosen\.clear\(\);\s*chosen\.add\(item\.id\);\s*render\(\);/,
  );
});

test("the menu acts through the same actions as the bar of ticked items", () => {
  assert.match(
    menu,
    /if \(chosen\.size === 1\) choices\.push\(\{ caption: 'Open', pick: \(\) => openItem\(item\) \}\)/,
  );
  assert.match(menu, /caption: 'Change…', pick: changeChosen/);
  assert.match(
    menu,
    /if \(look\.hasFolders\(list\)\) choices\.push\(\{ caption: 'Move to folder…', pick: moveChosen \}\)/,
  );
  assert.match(menu, /caption: 'Delete', pick: deleteChosen/);
});

test("the menu opens where the mouse is and is named after the item itself", () => {
  assert.match(menu, /left: event\.clientX, bottom: event\.clientY/);
  assert.match(
    menu,
    /menu\(point, titleOf\(list, item\), choices, 'lists-row-menu'\)/,
  );
});

test("every word of the menu is in every window-words file", () => {
  const dir = path.join(root, "src", "window-words");
  const files = fs.readdirSync(dir).filter((name) => name.endsWith(".json"));
  assert.ok(files.length >= 51, `${files.length} window-words files`);
  for (const name of files) {
    const words = JSON.parse(fs.readFileSync(path.join(dir, name), "utf8"));
    for (const phrase of ["Open", "Change…", "Move to folder…", "Delete"])
      assert.ok(
        typeof words[phrase] === "string" && words[phrase].trim(),
        `${name}: ${phrase}`,
      );
  }
});

test("the README describes the menu", () => {
  assert.match(readme, /\*\*Right-click an item\*\*/);
});
