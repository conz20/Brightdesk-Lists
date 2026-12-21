// What to photograph for the New page of Brightdesk Lists.
'use strict';

// Gives the usual name when one is asked for, like a person would.
const answer = "await new Promise(done => setTimeout(done, 400)); document.querySelector('dialog[open] form')?.requestSubmit(); await new Promise(done => setTimeout(done, 500));";

module.exports = {
  // The empty file asks for a name first: give the usual one and press Create, like a person would.
  blank: `(async () => {
    await new Promise(done => setTimeout(done, 400));
    const field = document.activeElement;
    if (field && field.matches('input[type="text"], input:not([type])') && !field.value.trim()) {
      field.value = 'New list';
      field.dispatchEvent(new Event('input', { bubbles: true }));
    }
    const go = [...document.querySelectorAll('button')].filter(b => b.checkVisibility()).reverse().find(b => /^Create( page| list| plan| form)?$/.test(b.textContent.trim()));
    if (go) go.click();
    return 1;
  })()`,
  items: require('../src/lists-templates').items,
  starts: [{ id: 'list-from-file', file: { name: 'Furniture.csv', text: ['Item,Room,Bought,Price', 'Desk,Office,2026-03-02,420', 'Lamp,Office,2026-03-09,65', 'Sofa,Lounge,2026-04-11,980', 'Bookcase,Lounge,2026-04-18,240', 'Kettle,Kitchen,2026-05-02,45'].join('\n') }, steps: `(async () => { ${answer} return 1; })()` }],
  themes: ['light', 'dark'],
  theme: () => "localStorage.setItem('brightdesk-window-theme', 'system'); 1",
  width: 1440,
  height: 1000,
  size: 1000,
  shots: number => (number > 1 ? null : { x: 238, y: 84, width: 1200, height: 600 })
};
