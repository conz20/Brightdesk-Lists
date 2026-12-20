// The files and comments of one item, under its boxes in the side pane.
window.BrightdeskListsDetails = (() => {
  'use strict';

  const MEGABYTE = 1024 * 1024;
  const MOST = 25;
  const size = bytes =>
    bytes < MEGABYTE ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / MEGABYTE).toLocaleString(undefined, { maximumFractionDigits: 1 })} MB`;

  function create({ frame, current, replace, versions }) {
    const { make, icon } = frame;
    const service = window.BrightdeskListsService;
    const store = window.BrightdeskListsFiles;
    const part = make('div', { className: 'lists-details', hidden: true });
    let itemId = '';

    const item = () => current()?.items.find(record => record.id === itemId);
    function change(action) {
      try {
        replace(action(current()));
      } catch (error) {
        frame.showMessage(error.message);
      }
      draw();
    }
    const cross = (caption, action) => {
      const button = make('button', { type: 'button', className: 'lists-x', title: caption }, [icon('close', 15)]);
      button.setAttribute('aria-label', caption);
      button.addEventListener('click', action);
      return button;
    };

    async function attach(box) {
      const id = itemId;
      const chosen = [...box.files];
      const large = chosen.find(file => file.size > MOST * MEGABYTE);
      if (large) {
        frame.showMessage(`${large.name} is larger than ${MOST} MB`);
        return;
      }
      try {
        const kept = await Promise.all(chosen.map(store.keep));
        if (current()?.items.some(record => record.id === id)) change(list => service.addFiles(list, id, kept));
      } catch (error) {
        frame.showMessage(error.message);
      }
    }
    function drawFiles(record) {
      const rows = (record.files || []).map(file => {
        const open = make(
          'button',
          {
            type: 'button',
            className: 'lists-file',
            title: `Save ${file.name}`
          },
          [icon('page', 15), make('span', { text: file.name }), make('small', { text: size(file.size) })]
        );
        open.addEventListener('click', () => store.save(file).catch(error => frame.showMessage(error.message)));
        return make('div', { className: 'lists-line' }, [
          open,
          cross(`Take out ${file.name}`, () => change(list => service.removeFile(list, itemId, file.id)))
        ]);
      });
      const box = make('input', { type: 'file', multiple: true });
      box.setAttribute('aria-label', 'Attach files');
      box.addEventListener('change', () => void attach(box));
      return [
        make('h3', { text: 'Attachments' }),
        ...rows,
        box,
        make('small', {
          text: `Up to ${MOST} MB each. Files stay on this device.`
        })
      ];
    }
    function drawComments(record) {
      const rows = (record.comments || []).map(comment =>
        make('div', { className: 'lists-comment' }, [
          make('p', { text: comment.text }),
          make('small', {
            text: new Date(comment.at).toLocaleString(undefined, {
              dateStyle: 'medium',
              timeStyle: 'short'
            })
          }),
          cross('Delete comment', () => {
            if (window.confirm('Delete this comment?')) change(list => service.deleteComment(list, itemId, comment.id));
          })
        ])
      );
      const box = make('textarea', { rows: 2, placeholder: 'Write a comment' });
      box.setAttribute('aria-label', 'New comment');
      const add = make('button', {
        type: 'button',
        className: 'secondary',
        text: 'Add comment'
      });
      const send = () => change(list => service.addComment(list, itemId, box.value));
      add.addEventListener('click', send);
      box.addEventListener('keydown', event => {
        if (event.key !== 'Enter' || !(event.ctrlKey || event.metaKey)) return;
        event.preventDefault();
        event.stopPropagation();
        send();
      });
      return [make('h3', { text: 'Comments' }), ...rows, box, add];
    }
    function draw() {
      const record = item();
      part.hidden = !record;
      part.replaceChildren(...(record ? [...drawFiles(record), ...drawComments(record), versions(record)] : []));
    }

    return {
      part,
      show(id) {
        itemId = id || '';
        draw();
      }
    };
  }

  return Object.freeze({ create });
})();
