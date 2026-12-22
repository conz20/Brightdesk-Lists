"use strict";

// Brightdesk Lists' own steps for the shared offline acceptance recorder (./network-recorder.js).
// Each step is page code run inside the Lists window, in its own block so that the helpers it
// declares do not clash with the next step's.

module.exports = {
  // Where Lists keeps lists on this device.
  storageKey: "brightdesk-docs-v3",
  // The search box is there once a list is open.
  editorId: "lists-search",
  // Makes a new list, through the New list form, to add items to.
  startNewWork: `{
    document.getElementById('lists-new-name').value = 'Offline acceptance list';
    document.getElementById('lists-new-list-form').requestSubmit();
    await wait(800);
  }`,
  // Adds an item whose title is the words, through Add new item, as a person would.
  typeWords: (words) => `{
    // After a reopen the saved list is drawn a moment later on slower machines, so wait for it.
    const findAddItem = () => [...document.querySelectorAll('button')].find(b => (b.textContent || '').trim() === 'Add new item');
    const buttonBy = Date.now() + 20000;
    while (!findAddItem() && Date.now() < buttonBy) await wait(200);
    const addItem = findAddItem();
    if (!addItem) throw new Error('The Add new item button is missing.');
    addItem.click();
    const formBy = Date.now() + 10000;
    while (!document.querySelector('#lists-record-form input[name=title]') && Date.now() < formBy) await wait(200);
    const title = document.querySelector('#lists-record-form input[name=title]');
    if (!title) throw new Error('The new item has no Title field.');
    title.value = ${JSON.stringify(words)};
    title.dispatchEvent(new Event('input', { bubbles: true }));
    document.getElementById('lists-record-form').requestSubmit();
  }`,
  // Searches the list and returns how many rows on show contain the words.
  search: (word) => `
    const search = document.getElementById('lists-search');
    search.value = ${JSON.stringify(word)};
    search.dispatchEvent(new Event('input', { bubbles: true }));
    await wait(800);
    return [...document.querySelectorAll('#lists-wrap tbody tr, [role=row]')].filter(row => (row.textContent || '').includes(${JSON.stringify(word)})).length;`,
};
