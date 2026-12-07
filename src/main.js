import { appPath, basePath } from './paths.js';
import './style.css';
import { art } from './art.js';
import { defaults, encode, renderQR, verify } from './qr.js';
import { mountStudio } from './studio.js';
import { enterPage, enterPrint, mountExhibition } from './choreography.js';

const app = document.querySelector('#app');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let dispose = () => {};
let renderedPath;
let installPrompt;
const mark = '<span class="mark" aria-hidden="true"><i></i><i></i><i></i><i></i></span>';
const brand = `<a class="brand" href="/" data-route>${mark}<span>Signal<span class="brand-accent">Press</span></span></a>`;
const nav = (current) => `<header class="top">${brand}<nav aria-label="Main navigation">
 <a href="/" data-route ${current === 'gallery' ? 'aria-current="page"' : ''}>Gallery</a>
 <a href="/studio/" data-route ${current === 'studio' ? 'aria-current="page"' : ''}>Studio</a>
 <a href="/credits/" data-route ${current === 'credits' ? 'aria-current="page"' : ''}>Credits</a>
 </nav><button class="install" data-install>Install app <span aria-hidden="true">＋</span></button></header>`;

window.addEventListener('beforeinstallprompt', (event) => { event.preventDefault(); installPrompt = event; });
window.addEventListener('appinstalled', () => { installPrompt = undefined; });
document.addEventListener('click', async (event) => {
 const install = event.target.closest('[data-install]');
 if (install) {
   if (installPrompt) { const prompt = installPrompt; installPrompt = undefined; await prompt.prompt(); }
   else {
     const dialog = document.querySelector('#install-dialog');
     if (!dialog.open) dialog.showModal();
   }
   return;
 }
 const link = event.target.closest('a[data-route]');
 if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
 event.preventDefault();
 if (link.pathname === location.pathname) return;
 history.pushState(null, '', link.pathname);
 go(true);
});
window.addEventListener('popstate', () => { if (location.pathname !== renderedPath) go(false); });

function go(animate) {
 render();
 if (!animate || reduced.matches) return;
 const main = app.querySelector('main');
 if (!main.querySelector('.gallery')) enterPage(main);
}

function render() {
 dispose();
 dispose = () => {};
 renderedPath = location.pathname;
 window.scrollTo({top:0,behavior:'instant'});
 const path = ('/' + location.pathname.slice(basePath.length)).replace(/\/+$/, '') || '/';
 document.body.dataset.page = path === '/' ? 'gallery' : path.slice(1);
 if (path === '/') gallery();
 else if (path === '/studio') {
   document.title = 'QR Studio — Signal Press';
   app.innerHTML = nav('studio') + '<main id="studio"></main>';
   dispose = mountStudio(document.querySelector('#studio'));
 } else if (path === '/credits') credits();
 else {
   document.title = 'Page not found — Signal Press';
   app.innerHTML = nav('') + '<main class="credits"><h1>Page not found</h1><a class="primary" href="/" data-route>Back to gallery</a></main>';
 }
 for (const link of app.querySelectorAll('a[data-route]')) link.href = appPath(link.getAttribute('href'));
 app.insertAdjacentHTML('beforeend', `<dialog id="install-dialog" class="small-dialog">
 <form method="dialog"><button class="dialog-close" aria-label="Close installation help">×</button></form>
 <h2>Install Signal Press</h2><p>On iPhone, open this page in Safari, tap Share, then choose <strong>Add to Home Screen</strong>.</p>
 <p>On Android, open your browser menu and choose <strong>Install app</strong> or <strong>Add to Home screen</strong>.</p>
 <p>After the first online visit, the installed studio can work offline on supported browsers.</p></dialog>`);
}

function credits() {
 document.title = 'Artwork Credits — Signal Press';
 app.innerHTML = nav('credits') + `<main class="credits">
 <p class="eyebrow"><span></span> THE COLLECTION</p><h1>Artwork credits<span>.</span></h1>
 <p class="lede">The Signal Press collection contains 24 original, procedurally illustrated prints. Each print encodes a link related to its subject.</p>
 <div class="credits-list">${art.map(item => `<article><img src="${item.image}" alt="" loading="lazy"><h2>${item.title}</h2>
 <span>${item.type} · Signal Press</span><a href="${item.url}" target="_blank" rel="noopener noreferrer">Open QR destination <span class="sr-only">for ${item.title}</span></a></article>`).join('')}</div></main>`;
}

const featured = art.map((_,index) => index);
const artworks = new Map();

async function printSource(index) {
 if (artworks.has(index)) return artworks.get(index);
 const item = art[index];
 const promise = (async () => {
   const image = new Image();
   image.src = item.image;
   await image.decode();
   const canvas = document.createElement('canvas');
   const qr = encode(item.url);
   const options = { ...defaults, inside: 82, shape: 'off', format: 'stamp' };
   const attempts = [[72,100], [90,100], [100,92], [100,76], [100,56]];
   const passed = attempts.some(([guard, opacity]) => {
     renderQR(canvas, qr, image, { ...options, guard, opacity }, 500);
     return verify(canvas, qr.text);
   });
   if (!passed) renderQR(canvas, qr, image, options, 500, true);
   return canvas.toDataURL('image/webp', .92);
 })();
 artworks.set(index, promise);
 promise.catch(() => artworks.delete(index));
 return promise;
}

function gallery() {
 document.title = 'Signal Press — QR Art Studio';
 app.innerHTML = `<main id="main-content">
 <section class="gallery" aria-label="QR art gallery">
  <div class="gallery-paper" aria-hidden="true"></div>
  <header class="gallery-top">${brand}
   <div class="modes" role="group" aria-label="Gallery layout" data-active="spiral"><button data-mode="spiral" aria-pressed="true">Spiral</button><button data-mode="orbit" aria-pressed="false">Orbit</button></div>
   <a class="primary" href="/studio/" data-route>Make a QR</a>
  </header>
  <section class="hero" aria-labelledby="gallery-title"><h1 id="gallery-title"><span class="hero-line"><span>Art with a</span></span><em class="hero-line"><span>destination.</span></em></h1></section>
  <section class="stage" aria-label="Interactive artwork gallery"><div class="gallery-art">${featured.map((index, slot) => `<button class="art-card" data-slot="${slot}" data-art="${index}" aria-label="View ${art[index].title}"><img src="${art[index].image}" alt="" draggable="false"><span>View print</span></button>`).join('')}</div></section>
  <div class="gallery-edge-controls">
   <a href="/credits/" data-route>Credits</a>
   <div class="gallery-browse"><button data-step="-1" aria-label="Previous gallery position">‹</button><span>Scroll or swipe to explore</span><button data-step="1" aria-label="Next gallery position">›</button></div>
   <button type="button" class="about">About</button>
  </div>
 </section>
 </main>
 <dialog class="small-dialog" id="about"><form method="dialog"><button class="dialog-close" aria-label="Close About">×</button></form>
 <h2>About Signal Press</h2><p>Signal Press is a gallery of visual QR codes and a studio for making your own. Each of the 24 prints embeds a real link.</p>
 <a href="/credits/" data-route>See artwork credits</a></dialog>
 <dialog class="viewer" aria-labelledby="art-title"><div class="viewer-shell"><span id="art-count"></span><form method="dialog"><button class="dialog-close" aria-label="Close print">×</button></form>
 <img class="viewer-img" alt=""><h2 id="art-title"></h2><p class="viewer-credit"></p><a class="viewer-source" target="_blank" rel="noopener noreferrer">Visit QR destination</a>
 <div class="viewer-actions"><button data-art-step="-1" aria-label="Previous print">←</button><a class="primary" href="/studio/" data-route>Make your own</a><button data-art-step="1" aria-label="Next print">→</button></div></div></dialog>`;
 const stage = app.querySelector('.stage');
 const cards = [...app.querySelectorAll('.art-card')];
 const viewer = app.querySelector('.viewer');
 const about = app.querySelector('#about');
 const signal = new AbortController();
 const options = { signal: signal.signal };
 const unmountMotion = mountExhibition(app);
 let frame = 0, mode = 0, mix = 0, angle = 0, target = 0, active = -1, drag, origin, draggedUntil = 0, previousTime;
 const FADE = Math.PI * 2 / cards.length;
 const mobile = matchMedia('(max-width: 729px)');
 const approach = (delta, speed, dt) => delta * (1 - Math.exp(-speed * dt));
 cards.forEach((card, index) => {
   const image = card.querySelector('img');
   // Stagger higher-cost QR rendering, beginning with the visible arc.
   const due = Math.min(index, cards.length - index) * 52;
   const timer = setTimeout(() => {
     printSource(index).then(src => { if (!signal.signal.aborted) image.src = src; }).catch(() => {});
   }, due);
   signal.signal.addEventListener('abort', () => clearTimeout(timer), { once:true });
 });
 function paint(time) {
   const elapsed = previousTime === undefined ? 16 : Math.min(38,time - previousTime);
   previousTime = time;
   if (document.hidden || viewer.open || about.open) return;
   const still = reduced.matches;
   angle = still ? target : angle + approach(target - angle, drag ? 17 : 8, elapsed / 1000);
   mix = still ? mode : mix + approach(mode - mix, 6.2, elapsed / 1000);
   const width = stage.clientWidth;
   const height = stage.clientHeight;
   const compact = mobile.matches;
   const centerX = width * .5;
   const centerY = height * .5;
   const rx = width * (compact ? .48 : .46);
   const ry = height * (compact ? .43 : .49);
   for (let i = 0; i < cards.length; i++) {
     const card = cards[i];
     const t = i * FADE + angle;
     const lane = i % 2 === 0 ? 1 : -1;
     const depth = (1 + Math.cos(t * 2)) / 2;
     const radius = .76 + lane * .21;
     const spiralX = Math.cos(t) * rx * radius;
     const spiralY = Math.sin(t) * ry * radius + lane * height * .10 * Math.sin(t + .8);
     const orbitX = Math.cos(t) * rx * (.82 + lane * .15);
     const orbitY = Math.sin(t) * ry * (.78 + lane * .22) + Math.cos(t) * ry * .18 * lane;
     const x = centerX + spiralX * (1 - mix) + orbitX * mix;
     const y = centerY + spiralY * (1 - mix) + orbitY * mix;
     const scale = .54 + .52 * depth;
     const opacity = .54 + depth * .46;
     card.style.opacity = opacity;
     card.style.zIndex = String(Math.round(depth * 100));
     card.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(-50%,-50%) rotate(${(Math.sin(t) * (12 - mix * 6)).toFixed(1)}deg) scale(${scale.toFixed(3)})`;
   }
 }
 function tick(time) {
   if (signal.signal.aborted) return;
   paint(time);
   frame = requestAnimationFrame(tick);
 }
 frame = requestAnimationFrame(tick);
 function step(direction) { target = (Math.round(target / FADE) - direction) * FADE; }
 app.querySelector('.gallery').addEventListener('wheel', event => {
   if (viewer.open || about.open || app.querySelector('#install-dialog')?.open || event.ctrlKey) return;
   const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
   if (!delta) return;
   event.preventDefault();
   const normalized = delta * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 90 : 1);
   target -= Math.max(-120, Math.min(120, normalized)) * .0026;
 }, { ...options, passive:false });
 stage.addEventListener('pointermove', event => {
   if (event.pointerType !== 'mouse' || reduced.matches) return;
   const bounds = stage.getBoundingClientRect();
   stage.style.setProperty('--light-x', (event.clientX - bounds.x) + 'px');
   stage.style.setProperty('--light-y', (event.clientY - bounds.y) + 'px');
 }, options);
 stage.addEventListener('pointerdown', event => {
   if (event.button !== 0) return;
   drag = {id:event.pointerId, x:event.clientX, y:event.clientY, target, moved:false};
 }, options);
 window.addEventListener('pointermove', event => {
   if (drag?.id !== event.pointerId) return;
   const dx = event.clientX - drag.x;
   const dy = event.clientY - drag.y;
   if (!drag.moved && Math.max(Math.abs(dx),Math.abs(dy)) < 8) return;
   if (!drag.moved) stage.setPointerCapture(event.pointerId);
   drag.moved = true;
   stage.classList.add('is-grabbing');
   const distance = Math.abs(dx) >= Math.abs(dy) ? dx : dy;
   target = drag.target + distance * (mobile.matches ? .007 : .0045);
 }, options);
 const release = event => {
   if (drag?.id !== event.pointerId) return;
   if (drag.moved) {
     draggedUntil = performance.now() + 220;
     target = Math.round(target / FADE) * FADE;
   }
   drag = undefined;
   stage.classList.remove('is-grabbing');
 };
 window.addEventListener('pointerup', release, options);
 window.addEventListener('pointercancel', release, options);
 function showPrint(index) {
   active = (index + art.length) % art.length;
   const item = art[active];
   const i = active;
   viewer.querySelector('#art-count').textContent = `${active + 1} / ${art.length}`;
   viewer.querySelector('#art-title').textContent = item.title;
   viewer.querySelector('.viewer-credit').textContent = `${item.type} · Signal Press`;
   viewer.querySelector('.viewer-source').href = item.url;
   const image = viewer.querySelector('.viewer-img');
   image.alt = `Scannable QR artwork for ${item.title}`;
   image.removeAttribute('src');
   printSource(i).then(src => { if (active === i) { image.src = src; if (!reduced.matches) image.animate([{opacity:.45},{opacity:1}],{duration:170}); } }).catch(() => { image.alt = 'Artwork could not load.'; });
 }
 app.addEventListener('click', event => {
   const target = event.target.closest('button');
   if (!target) return;
   if (target.dataset.mode) {
     mode = Number(target.dataset.mode === 'orbit');
     target.parentElement.dataset.active = target.dataset.mode;
     app.querySelectorAll('[data-mode]').forEach(button => button.setAttribute('aria-pressed', String(button === target)));
   }
   if (target.dataset.step) step(Number(target.dataset.step));
   if (target.dataset.artStep) showPrint(active + Number(target.dataset.artStep));
   if (target.matches('.about')) about.showModal();
   if (target.dataset.art && performance.now() > draggedUntil) {
     origin = target;
     showPrint(Number(target.dataset.art));
     viewer.showModal();
     enterPrint(viewer, origin);
   }
 }, options);
 viewer.addEventListener('close', () => { active = -1; origin?.focus(); }, options);
 let viewerTouch;
 viewer.addEventListener('touchstart', event => { viewerTouch = event.touches[0].clientX; }, options);
 viewer.addEventListener('touchend', event => {
   const dx = event.changedTouches[0].clientX - viewerTouch;
   if (Math.abs(dx) > 45) showPrint(active + (dx < 0 ? 1 : -1));
 }, options);
 window.addEventListener('keydown', event => {
   if (!['ArrowLeft', 'ArrowRight'].includes(event.key) || event.target.matches?.('input,textarea,select') || about.open || app.querySelector('#install-dialog')?.open) return;
   event.preventDefault();
   const direction = event.key === 'ArrowLeft' ? -1 : 1;
   if (viewer.open) showPrint(active + direction);
   else step(direction);
 }, options);
 dispose = () => { signal.abort(); cancelAnimationFrame(frame); unmountMotion(); };
}

render();
if ('serviceWorker' in navigator && import.meta.env.PROD && !window.Capacitor?.isNativePlatform()) {
 navigator.serviceWorker.register(appPath('sw.js')).catch(console.warn);
}
