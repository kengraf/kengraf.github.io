const $ = id => document.getElementById(id);
const tabs = $('tabs'), track = $('track'), prev = $('prev'), next = $('next');
let galleries = new Map(), photos = [], index = 0;

function start(data) {
  galleries = new Map();
  for (const item of data) {
    if (!galleries.has(item.gallery)) galleries.set(item.gallery, []);
    galleries.get(item.gallery).push(item);
  }
  tabs.replaceChildren(...[...galleries.keys()].map(name => {
    const b = document.createElement('button');
    b.textContent = name;
    b.setAttribute('role', 'tab');
    b.onclick = () => openGallery(name);
    return b;
  }));
  $('message').hidden = true;
  if (galleries.size) openGallery(galleries.keys().next().value);
  else showMessage('The JSON file has no images in it.');
}

function openGallery(name) {
  photos = galleries.get(name);
  [...tabs.children].forEach(b => b.setAttribute('aria-selected', b.textContent === String(name)));
  track.replaceChildren(...photos.map(makeSlide));
  track.style.transition = 'none';
  show(0);
  track.offsetWidth; // apply the jump before turning sliding back on
  track.style.transition = '';
}

function makeSlide(photo) {
  const figure = document.createElement('figure');
  const img = document.createElement('img');
  img.alt = photo.title || photo.caption || photo.name;
  // Try the name as given, then with common extensions.
  const urls = ['', '.jpg', '.jpeg', '.png', '.webp', '.JPG'].map(ext => photo.name + ext);
  let attempt = 0;
  img.onerror = () => {
    if (++attempt < urls.length) { img.src = "images/" + urls[attempt]; return; }
    const p = document.createElement('p');
    p.className = 'error';
    p.textContent = `Couldn’t load “${photo.name}”. Check that the file is in this folder.`;
    img.replaceWith(p);
  };
  img.dataset.src = urls[0];
  figure.append(img);
  if (photo.title || photo.caption) {
    const cap = document.createElement('figcaption');
    for (const [tag, text] of [['h2', photo.title], ['p', photo.caption]]) {
      if (!text) continue;
      const el = document.createElement(tag);
      el.textContent = text;
      cap.append(el);
    }
    figure.append(cap);
  }
  return figure;
}

function show(i) {
  index = Math.max(0, Math.min(i, photos.length - 1));
  track.style.transform = `translateX(${-100 * index}%)`;
  // Load only the current image and its neighbours.
  for (let n = index - 1; n <= index + 1; n++) {
    const img = track.children[n]?.querySelector('img');
    if (img && !img.getAttribute('src')) img.src = img.dataset.src;
  }
  prev.disabled = index === 0;
  next.disabled = index === photos.length - 1;
  $('count').textContent = `${index + 1} of ${photos.length}`;
}

function showMessage(text) {
  $('message').hidden = false;
  $('message').querySelector('p').textContent = text;
}

prev.onclick = () => show(index - 1);
next.onclick = () => show(index + 1);
addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft') show(index - 1);
  if (e.key === 'ArrowRight') show(index + 1);
});

let touchX = null;
$('stage').addEventListener('touchstart', e => touchX = e.touches[0].clientX, { passive: true });
$('stage').addEventListener('touchend', e => {
  const dx = e.changedTouches[0].clientX - touchX;
  if (Math.abs(dx) > 50) show(index + (dx < 0 ? 1 : -1));
});

$('picker').onchange = async e => {
  try { start(JSON.parse(await e.target.files[0].text())); }
  catch { showMessage('That file isn’t valid gallery JSON. Choose another.'); }
};

fetch('images.json')
  .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
  .then(start)
  .catch(() => showMessage('Couldn’t read images automatically. Choose it here.'));
