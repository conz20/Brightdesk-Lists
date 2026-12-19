// Draws pictures that are kept on this computer. They are drawn small, so a long list stays quick.
window.BrightdeskListsPictures = (() => {
  'use strict';

  const MOST = 300;
  const WIDEST = 480;
  const small = new Map();

  async function load(id, width) {
    const file = await window.BrightdeskListsFiles.read(id);
    if (!file) throw new Error('The picture is no longer on this device.');
    const whole = await createImageBitmap(file);
    if (whole.width <= width) return whole;
    const less = await createImageBitmap(whole, {
      resizeWidth: width,
      resizeQuality: 'high'
    });
    whole.close();
    return less;
  }
  function thumbnail(id) {
    if (!small.has(id)) {
      const loading = load(id, WIDEST);
      loading.catch(() => small.delete(id));
      small.set(id, loading);
      if (small.size > MOST) small.delete(small.keys().next().value);
    }
    return small.get(id);
  }

  // Fills the whole box and cuts off what sticks out, or shows the whole picture.
  function paint(canvas, picture, isWhole) {
    const { width, height } = canvas;
    const scale = (isWhole ? Math.min : Math.max)(width / picture.width, height / picture.height);
    const [w, h] = [picture.width * scale, picture.height * scale];
    const pen = canvas.getContext('2d');
    pen.imageSmoothingQuality = 'high';
    pen.drawImage(picture, (width - w) / 2, (height - h) / 2, w, h);
  }
  function canvasFor(file, width, height) {
    const canvas = document.createElement('canvas');
    const sharp = Math.ceil(window.devicePixelRatio || 1);
    Object.assign(canvas, {
      width: width * sharp,
      height: height * sharp,
      className: 'lists-picture'
    });
    canvas.style.aspectRatio = `${width} / ${height}`;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', file.name);
    canvas.title = file.name;
    return canvas;
  }
  function draw(file, width, height, isWhole = false) {
    const canvas = canvasFor(file, width, height);
    thumbnail(file.id).then(
      picture => paint(canvas, picture, isWhole),
      () => {
        canvas.classList.add('is-missing');
        canvas.title = `${file.name} could not be shown`;
      }
    );
    return canvas;
  }
  // The picture in a window of its own, as large as fits.
  async function open(frame, file) {
    try {
      const picture = await load(file.id, 2400);
      const scale = Math.min(1, (window.innerWidth * 0.8) / picture.width, (window.innerHeight * 0.7) / picture.height);
      const canvas = canvasFor(file, Math.max(1, Math.round(picture.width * scale)), Math.max(1, Math.round(picture.height * scale)));
      canvas.style.width = `${Math.round(picture.width * scale)}px`;
      paint(canvas, picture, true);
      frame.dialog({ title: file.name, content: [canvas] }).classList.add('lists-picture-window');
    } catch (error) {
      frame.showMessage(error.message);
    }
  }
  // A file can call itself a picture without being one, so it is opened before it is kept.
  async function keep(file) {
    try {
      (await createImageBitmap(file)).close();
    } catch {
      throw new Error(`${file.name} is not a picture that can be shown. Use PNG, JPEG, GIF or WebP.`);
    }
    return window.BrightdeskListsFiles.keep(file);
  }

  return Object.freeze({ draw, open, keep });
})();
