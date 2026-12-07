import { appPath } from './paths.js';
import { designPanel, styles } from './design.js';
import { defaults, encode, cropBounds, printGeometry, outputPixels, outputSize, renderArtwork, renderQR, verify } from './qr.js';

const questions = [
 ['Is Signal Press free?', 'You can create and export a PNG without an account or watermark.'],
 ['Does the QR code expire?', 'The PNG encodes your link directly. The code has no expiration date, but its destination must stay available.'],
 ['Can I change the link after printing?', 'You can change the link in the studio and export again. A QR code that is already printed keeps its original destination.'],
 ['How do I know it will scan?', 'The studio decodes a sample of your preview. It also checks the artwork export for the exact URL. Test your final print with different phones and lighting.'],
 ['Which images work best?', 'Try a clear subject and a simple, bright background. If scan verification fails, increase Scan protection or lower Image opacity.'],
 ['Where are my images processed?', 'Image processing, QR creation, verification, and PNG export all run on your device.'],
 ['Can I use my QR for business?', 'Yes. Use an image you own or have permission to use commercially.'],
];

const radio = (key, label, choices) => `<fieldset class="segments"><legend class="sr-only">${label}</legend>${
 choices.map(([value, name]) => `<label><input type="radio" data-key="${key}" name="${key}" value="${value}" ${(key === 'layout' ? value === 'full' : defaults[key] === value) ? 'checked' : ''}><span>${name}</span></label>`).join('')
 }</fieldset>`;

const section = (title, content, open = false) => `<details class="controls-section" ${open ? 'open' : ''}><summary>${title}</summary><div class="section-body">${content}</div></details>`;

export function mountStudio(root) {
 root.innerHTML = `
 <div class="studio-heading"><p class="eyebrow"><span></span> QR STUDIO</p><h1>Your QR studio<span>.</span></h1>
 <p>Add a link, choose an image if you like, and download your QR.</p></div>
 <div class="studio-layout">
 <aside id="editor" class="inspector" aria-label="QR editor">
 <div class="quick-editor">
  <label class="field-label" for="payload">Destination link <output id="matrix"></output></label>
  <input id="payload" type="url" value="" placeholder="https://example.com" autocomplete="url" aria-describedby="payload-error">
  <p id="payload-error" class="error" role="status"></p>
  <label class="upload"><input type="file" id="art-upload" accept="image/png,image/jpeg,image/webp"><span class="upload-icon" aria-hidden="true">↑</span>
  <strong>Choose an image</strong><small>Optional · PNG, JPEG or WebP</small></label><p id="upload-status" role="status" hidden></p>
  <div class="selected-image" hidden><img alt=""><span></span><button type="button" id="replace">Replace</button><button type="button" id="remove" aria-label="Remove image">×</button></div>
  <div class="image-actions"><button type="button" class="text-button" id="sample">Try a sample</button><button type="button" class="text-button" id="reset-crop" hidden>Reset position</button></div>
  <div class="zoom-control" hidden>
   <div class="zoom-track">
    <label for="qr-zoom">Zoom</label>
    <output for="qr-zoom"></output>
    <input id="qr-zoom" type="range" min="1" max="2.5" step="0.01" value="1.16">
   </div>
   <button type="button" id="reset-zoom" aria-label="Reset zoom" title="Reset zoom">↻</button>
  </div>
  <div class="image-layout" hidden>
    <span>Image layout</span>
    ${radio('layout','Image layout',[['full','Fit full image'],['blend','Blend into QR']])}
  </div>
  <p class="error" id="image-error" role="status"></p>
 </div>
 <details class="controls-section design-panel"><summary>Customize design</summary><div class="section-body"><div class="design-tabs" aria-label="Design categories"></div><div class="design-content"></div><p class="design-note" role="status"></p></div></details>
 ${section('PNG settings', `<div class="export-group"><span>Format</span>${radio('format','Export format',[['card','Card'],['stamp','Stamp']])}</div>
 <div class="export-group"><span>PNG scale</span>${radio('scale','PNG scale',[1,2,4,6,8].map(n=>[n,`${n}×`]))}</div>`)}
 </aside>
 <section id="qr-preview-panel" class="preview" aria-labelledby="preview-title"><div class="preview-head"><div><h2 id="preview-title">Live preview</h2><p id="scan" role="status"></p></div></div>
 <div class="preview-stage"><div class="qr-preview"><canvas id="qr" role="img" aria-label="QR preview"></canvas></div>
 <p id="crop-hint" hidden>Drag the preview to move your image. Arrow keys also work.</p></div>
 <div class="export">
 <p id="dimensions"></p><div class="export-action"><button type="button" class="primary" id="download">Download PNG</button><button type="button" class="text-button" id="repair" hidden>Improve scan</button><button type="button" class="text-button" id="plain" hidden>Export plain QR</button></div>
 </div><p id="export-status" role="status"></p></section></div>
 <section class="faq"><h2>Questions about your QR</h2>${questions.map(([q,a])=>`<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</section>`;
 const get = (selector) => root.querySelector(selector);
 const settings = { ...defaults, ...styles, layout:'full' };
 const canvas = get('#qr');
 const payload = get('#payload');
 const upload = get('#art-upload');
 const download = get('#download');
 const plain = get('#plain');
 const repair = get('#repair');
 const status = get('#scan');
 const result = get('#export-status');
 const resetCrop = get('#reset-crop');
 const imageLayout = get('.image-layout');
 const zoom = get('#qr-zoom');
 const zoomControl = get('.zoom-control');
 const openingZoom = 1.16;
 const cropHint = get('#crop-hint');
 const abort = new AbortController();
 const options = { signal: abort.signal };
 let fittedStyle;
 let qr, image, imageUrl, imageVersion = 0, checkTimer, frame, busy = false, readable = false, cropDrag;
 const native = Boolean(window.Capacitor?.isNativePlatform());
 if (native) download.textContent = 'Share PNG';

 function previewPixels() {
   return Math.max(480, Math.min(1440, Math.round(canvas.getBoundingClientRect().width * Math.max(1.5, devicePixelRatio))));
 }

 function refresh() {
   clearTimeout(checkTimer);
   cancelAnimationFrame(frame);
   result.textContent = '';
   readable = false;
   download.disabled = true;
   plain.hidden = repair.hidden = true;
   try {
     qr = encode(payload.value);
     get('#payload-error').textContent = '';
     payload.removeAttribute('aria-invalid');
   } catch (error) {
     qr = undefined;
     if (payload.value.trim()) payload.setAttribute('aria-invalid', 'true');
     else payload.removeAttribute('aria-invalid');
     get('#payload-error').textContent = payload.value.trim() ? error.message : '';
     get('#matrix').textContent = '';
     get('#dimensions').textContent = '';
     status.textContent = 'Add a destination link';
     status.dataset.state = '';
     frame = requestAnimationFrame(() => {
       if (image && settings.layout === 'full') renderArtwork(canvas, image, {...settings,zoom:1,x:0,y:0}, previewPixels(), .13, true);
       else if (image) renderArtwork(canvas, image, settings, previewPixels(), .13);
       else canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
     });
     return;
   }
   get('#matrix').textContent = `${qr.modules.size} × ${qr.modules.size} modules`;
   const dimension = outputSize(qr, settings).toLocaleString();
   get('#dimensions').textContent = `${dimension} × ${dimension} px`;
   status.textContent = 'Checking readability…';
   status.dataset.state = '';
   const pixels = previewPixels();
   frame = requestAnimationFrame(() => {
     renderQR(canvas, qr, image, fittedStyle || settings, pixels);
     checkTimer = setTimeout(() => {
       fittedStyle = findReadableStyle(qr, image, settings, pixels);
       readable = Boolean(fittedStyle);
       renderQR(canvas, qr, image, fittedStyle || settings, pixels);
       const changedEyes = fittedStyle && ['eye','core','ink','background','body'].some(key=>fittedStyle[key]!==settings[key]);
       status.textContent = readable
         ? changedEyes ? 'Scan check passed with a higher-contrast QR style' : 'Scan check passed'
         : 'This combination could not be decoded';
       status.dataset.state = readable ? 'pass' : 'warning';
       download.disabled = !readable || busy;
       plain.hidden = readable;
       repair.hidden = readable;
     }, 180);
   });
 }

 function findReadableStyle(code, artwork, chosen, pixels) {
   const probe = document.createElement('canvas');
   const standard = {eye:'square',core:'square',body:'square',ink:'auto',background:'#ffffff'};
   const candidates = [
     ...[chosen.guard,82,91,100].filter((guard,i,all)=>guard>=chosen.guard&&all.indexOf(guard)===i).map(guard=>({guard})),
     { ...standard, guard:100 },
     { ...standard, guard:100, inside:100, outside:100, scanSolid:true },
     ...(chosen.logo?[{ ...standard, guard:100, inside:100, outside:100, scanSolid:true, logo:null }]:[]),
   ];
   for (const changes of candidates) {
     const candidate = {...chosen,...changes};
     renderQR(probe, code, artwork, candidate, pixels);
     if (verify(probe, code.text)) return candidate;
   }
 }

 root.addEventListener('input', event => {
   const field = event.target;
   if (field === payload) { refresh(); return; }
   if (field === zoom) { setZoom(Number(zoom.value)); return; }
   const key = field.dataset.key;
   if (!key) return;
   settings[key] = key === 'scale' ? Number(field.value) : field.value;
   if (key === 'layout') syncImageControls();
   refresh();
 }, options);

 function moveImage(x, y) {
   if (!image) return;
   const bounds = cropBounds(image.width, image.height, settings.zoom);
   settings.x = Math.max(-bounds.x, Math.min(bounds.x, x));
   settings.y = Math.max(-bounds.y, Math.min(bounds.y, y));
   refresh();
 }

 canvas.addEventListener('pointerdown', event => {
   if (!image || settings.layout === 'full' || event.button !== 0 || cropDrag) return;
   const ratio = qr ? qr.modules.size * printGeometry(qr, settings, previewPixels()).unit / printGeometry(qr, settings, previewPixels()).outer : .74;
   cropDrag = { id:event.pointerId, x:event.clientX, y:event.clientY, sx:settings.x, sy:settings.y,
     size:canvas.getBoundingClientRect().width * ratio };
   canvas.setPointerCapture(event.pointerId);
 }, options);
 canvas.addEventListener('pointermove', event => {
   if (cropDrag?.id !== event.pointerId) return;
   moveImage(cropDrag.sx + (event.clientX - cropDrag.x) / cropDrag.size * 100,
      cropDrag.sy + (event.clientY - cropDrag.y) / cropDrag.size * 100);
 }, options);
 canvas.addEventListener('lostpointercapture', () => { cropDrag = undefined; }, options);
 canvas.addEventListener('keydown', event => {
   const arrows = {ArrowLeft:[-2,0],ArrowRight:[2,0],ArrowUp:[0,-2],ArrowDown:[0,2]};
   const direction = arrows[event.key];
   if (!image || settings.layout === 'full' || !direction) return;
   event.preventDefault();
   moveImage(settings.x + direction[0], settings.y + direction[1]);
 }, options);

 function showZoom() {
   const fraction = (settings.zoom - Number(zoom.min)) / (Number(zoom.max) - Number(zoom.min));
   zoom.value = settings.zoom;
   zoom.setAttribute('aria-valuetext', `${settings.zoom.toFixed(2)} times`);
   zoomControl.style.setProperty('--zoom-position', `${fraction * 100}%`);
   get('.zoom-track output').value = `${settings.zoom.toFixed(2)}×`;
 }

 function setZoom(value) {
   if (!image) return;
   settings.zoom = Math.max(Number(zoom.min), Math.min(Number(zoom.max), value));
   showZoom();
   moveImage(settings.x, settings.y);
 }

 function syncImageControls() {
   const canCrop = Boolean(image) && settings.layout === 'blend';
   canvas.classList.toggle('is-draggable', canCrop);
   canvas.tabIndex = canCrop ? 0 : -1;
   canvas.setAttribute('aria-label', canCrop ? 'QR preview. Drag or use arrow keys to reposition the image.' : 'QR preview');
   resetCrop.hidden = cropHint.hidden = zoomControl.hidden = !canCrop;
   imageLayout.hidden = !image;
   showZoom();
 }

 function improveScan() {
   if (!qr) return;
   const sample = document.createElement('canvas');
   const variants = [
     {guard:85},{guard:100},{guard:100,inside:94,outside:100},
     {guard:100,inside:100,outside:100,opacity:87},
     {guard:100,inside:100,outside:100,opacity:73},
     {guard:100,inside:100,outside:100,opacity:57},
   ];
   const match = variants.find(variant => {
     renderQR(sample, qr, image, {...settings,...variant}, previewPixels());
     return verify(sample, qr.text);
   });
   if (!match) { result.textContent = 'Try another image or download a plain QR.'; return; }
   Object.assign(settings,match);
   refresh();
   result.textContent = 'Scan contrast adjusted.';
 }

 async function loadImage(file) {
   if (!file) return;
   const version = ++imageVersion;
   const message = get('#image-error');
   message.textContent = '';
   get('#upload-status').hidden = true;
   delete drop.dataset.loading;
   if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 20 * 1024 * 1024) {
     message.textContent = 'Choose a PNG, JPEG, or WebP smaller than 20 MB.';
     return;
   }
   const next = URL.createObjectURL(file);
   const uploadStatus = get('#upload-status');
   uploadStatus.textContent = 'Opening artwork…';
   uploadStatus.hidden = false;
   drop.dataset.loading = 'true';
   try {
     const decoded = new Image();
     decoded.src = next;
     await decoded.decode();
     if (version !== imageVersion || abort.signal.aborted) { URL.revokeObjectURL(next); return; }
     if (imageUrl) URL.revokeObjectURL(imageUrl);
     imageUrl = next;
     image = decoded;
     fittedStyle = undefined;
     Object.assign(settings, {x:0,y:0,zoom:openingZoom,opacity:defaults.opacity,inside:defaults.inside,outside:defaults.outside});
     syncImageControls();
     get('.selected-image img').src = next;
     get('.selected-image span').textContent = file.name;
     get('.selected-image').hidden = false;
     drop.hidden = true;
     refresh();
   } catch {
     URL.revokeObjectURL(next);
     if (version === imageVersion) message.textContent = 'This image could not be opened.';
   } finally {
     if (version === imageVersion) { uploadStatus.hidden = true; delete drop.dataset.loading; }
   }
 }

 upload.addEventListener('change', () => { loadImage(upload.files[0]); upload.value = ''; }, options);
 const drop = get('.upload');
 drop.addEventListener('dragover', event => { event.preventDefault(); drop.classList.add('dragging'); }, options);
 drop.addEventListener('dragleave', () => drop.classList.remove('dragging'), options);
 drop.addEventListener('drop', event => { event.preventDefault(); drop.classList.remove('dragging'); loadImage(event.dataTransfer.files[0]); }, options);

 async function exportImage(asPlain) {
   if (!qr || busy || (!asPlain && !readable)) return;
   const code = qr;
   const requested = { ...settings };
   let chosen = { ...requested, ...fittedStyle };
   const artwork = image;
   busy = true;
   download.disabled = plain.disabled = true;
   result.textContent = 'Preparing PNG…';
   await new Promise(resolve => setTimeout(resolve, 20));
   try {
     const output = document.createElement('canvas');
     renderQR(output, code, artwork, chosen, outputPixels(chosen), asPlain);
     if (!asPlain && !verify(output, code.text)) {
       const adjusted = findReadableStyle(code, artwork, requested, outputPixels(chosen));
       if (adjusted) {
         chosen = adjusted;
         renderQR(output, code, artwork, chosen, outputPixels(chosen));
         if (code === qr) {
           fittedStyle = adjusted;
           renderQR(canvas, qr, image, adjusted, previewPixels());
           status.textContent = 'Scan check passed with export contrast adjustments';
         }
       }
     }
     if (!verify(output, code.text)) {
       if (code === qr) { plain.hidden = false; repair.hidden = false; }
       throw new Error('The PNG needs more scan contrast. Use Improve scan or export a plain QR.');
     }
     const blob = await new Promise(resolve => output.toBlob(resolve, 'image/png'));
     if (!blob) throw new Error('PNG export failed. Try a smaller scale.');
     if (abort.signal.aborted) return;
     const name = `signal-press-${chosen.format}-${chosen.scale}x.png`;
     if (native) {
       const [{ Filesystem, Directory }, { Share }] = await Promise.all([import('@capacitor/filesystem'), import('@capacitor/share')]);
       const data = await new Promise((resolve, reject) => {
         const reader = new FileReader();
         reader.onload = () => resolve(reader.result.split(',')[1]);
         reader.onerror = reject;
         reader.readAsDataURL(blob);
       });
       const { uri } = await Filesystem.writeFile({ path: name, data, directory: Directory.Cache });
       await Share.share({ title: 'Signal Press QR', files: [uri] });
       result.textContent = 'PNG ready to share.';
     } else {
       const url = URL.createObjectURL(blob);
       const link = document.createElement('a');
       link.href = url;
       link.download = name;
       document.body.append(link);
       link.click();
       link.remove();
       setTimeout(() => URL.revokeObjectURL(url), 20000);
       result.textContent = 'PNG download started.';
     }
   } catch (error) {
     result.textContent = error.message || 'PNG export failed. Try a smaller scale.';
   } finally {
     busy = false;
     download.disabled = !readable;
     plain.disabled = false;
   }
 }

 root.addEventListener('click', event => {
   const button = event.target.closest('button');
   if (!button) return;
   if (button === resetCrop) moveImage(0, 0);
   if (button.id === 'reset-zoom') setZoom(openingZoom);
   if (button.id === 'remove') {
     imageVersion++;
     get('#upload-status').hidden = true;
     delete drop.dataset.loading;
     URL.revokeObjectURL(imageUrl);
     imageUrl = image = undefined;
     get('.selected-image img').removeAttribute('src');
     get('.selected-image').hidden = true;
     drop.hidden = false;
     syncImageControls();
     get('#image-error').textContent = '';
     refresh();
   }
   if (button.id === 'replace') upload.click();
   if (button === repair) improveScan();
   if (button.id === 'sample') {
     fetch(appPath('art/04.webp')).then(response => {
       if (!response.ok) throw new Error('Sample image could not load.');
       return response.blob();
     }).then(blob => loadImage(new File([blob], 'Color junction.webp', { type: 'image/webp' })))
       .catch(() => { if (!abort.signal.aborted) get('#image-error').textContent = 'Sample image could not load.'; });
   }
   if (button === download) exportImage(false);
   if (button === plain) exportImage(true);
 }, options);

 const unmountDesign = designPanel(root,settings,refresh);
 const observer = new ResizeObserver(refresh);
 observer.observe(get('.qr-preview'));
 syncImageControls();
 refresh();
 return () => { observer.disconnect(); unmountDesign(); abort.abort(); clearTimeout(checkTimer); cancelAnimationFrame(frame); if (imageUrl) URL.revokeObjectURL(imageUrl); };
}
