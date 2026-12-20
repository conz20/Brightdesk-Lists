'use strict';

// Shows the reminders of the open window as messages of the computer. Nothing is sent anywhere.
function createDateReminders({ Notification, icon, openItem }) {
  // Messages have to be held on to, or a click on them can be lost.
  const open = new Set();
  return {
    show(note) {
      const isRight = note && ['list', 'item', 'title', 'body'].every(key => typeof note[key] === 'string');
      if (!isRight) throw new Error('This reminder could not be shown.');
      if (!Notification.isSupported()) return false;
      const message = new Notification({
        title: note.title.slice(0, 200),
        body: note.body.slice(0, 400),
        icon
      });
      const done = () => open.delete(message);
      message.on('click', () => {
        done();
        openItem({ list: note.list, item: note.item });
      });
      message.on('close', done);
      open.add(message);
      message.show();
      return true;
    }
  };
}

module.exports = { createDateReminders };
