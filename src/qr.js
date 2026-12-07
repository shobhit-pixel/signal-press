import { frames, styles } from './design.js';
import QRCode from 'qrcode';
import jsQR from 'jsqr';

export const defaults = Object.freeze({
  zoom: 1, x: 0, y: 0, brightness: 100, contrast: 100, saturation: 100, opacity: 100,
  shape: 'ellipse', outline: false, fx: 0, fy: 0, width: 58, height: 70,
  feather: 35, inside: 72, outside: 92, guard: 62, format: 'card', scale: 4,
});

export function encode(value) {
  const text = value.trim();
  let url;
  try { url = new URL(text); } catch { throw new Error('Enter a complete link, starting with https:// or http://.'); }
  if (!/^https?:$/.test(url.protocol) || !url.hostname || url.username || url.password) {
    throw new Error('Use an HTTP or HTTPS link without embedded credentials.');
  }
  try {
    return { ...QRCode.create(text, { errorCorrectionLevel: 'H' }), text };
  } catch { throw new Error('This link is too long for the QR code. Try a shorter URL.'); }
}

const clamp = (value, min, max) => Math.max(min, Math.min(value, max));

export function geometry(qr, format, pixels) {
  const margin = format === 'card' ? 5 : 4;
  const total = qr.modules.size + 2 * margin;
  const unit = Math.floor(pixels / total);
  return { margin, total, unit, start: margin * unit, size: total * unit };
}

export function opacityAt(x, y, settings) {
  const u = Math.abs(x - .5 - settings.fx / 100) / (settings.width / 200);
  const v = Math.abs(y - .5 - settings.fy / 100) / (settings.height / 200);
  const distance = settings.shape === 'ellipse' ? Math.hypot(u, v) : Math.max(u, v);
  const weight = settings.shape === 'off' ? 0 : clamp((1 - distance) / Math.max(.01, settings.feather / 100), 0, 1);
  return (settings.outside * (1 - weight) + settings.inside * weight) / 100;
}

export function cropBounds(width, height, zoom) {
  const factor = Math.max(1 / width, 1 / height) * zoom;
  return { x: (width * factor - 1) * 50, y: (height * factor - 1) * 50 };
}

export function drawArtwork(ctx, image, settings, start, side) {
  const {x: boundX, y: boundY} = cropBounds(image.width, image.height, settings.zoom);
  const w = side * (1 + boundX / 50);
  const h = side * (1 + boundY / 50);
  const x = side * (clamp(settings.x, -boundX, boundX) - boundX) / 100;
  const y = side * (clamp(settings.y, -boundY, boundY) - boundY) / 100;
  ctx.save();
  ctx.beginPath();
  ctx.rect(start, start, side, side);
  ctx.clip();
  ctx.filter = `brightness(${settings.brightness}%) contrast(${settings.contrast}%) saturate(${settings.saturation}%)`;
  ctx.globalAlpha = settings.opacity / 100;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, start + x, start + y, w, h);
  ctx.restore();
}

export function renderArtwork(canvas, image, settings, pixels = 720, marginRatio = 0, contain = false) {
  canvas.width = canvas.height = pixels;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, pixels, pixels);
  const margin = Math.round(pixels * marginRatio);
  if (contain) {
    const scale = (pixels - 2*margin) / Math.max(image.width,image.height);
    const w=image.width*scale, h=image.height*scale;
    ctx.imageSmoothingQuality='high';
    ctx.drawImage(image,(pixels-w)/2,(pixels-h)/2,w,h);
  } else drawArtwork(ctx, image, settings, margin, pixels - 2 * margin);
}

export function printGeometry(qr, settings, pixels) {
  const framed = settings.frame && settings.frame !== 'none';
  const base = geometry(qr, settings.format, Math.floor(pixels * (framed ? .86 : 1)));
  const inset = framed ? Math.round(base.size * .075) : 0;
  return { ...base, inset, outer:base.size + 2 * inset,
    top: framed && settings.caption ? Math.round(inset * .47) : inset };
}

function inkFill(ctx, settings, size) {
  if (settings.ink !== 'gradient') return settings.ink === 'solid' ? settings.color : '#000';
  const mid = size / 2;
  const angle = (settings.angle || 0) * Math.PI / 180;
  const x = Math.cos(angle) * mid, y = Math.sin(angle) * mid;
  const gradient = settings.gradient === 'radial'
    ? ctx.createRadialGradient(mid,mid,0,mid,mid,mid)
    : ctx.createLinearGradient(mid-x,mid-y,mid+x,mid+y);
  gradient.addColorStop(0,settings.color || styles.color);
  gradient.addColorStop(1,settings.color2 || styles.color2);
  return gradient;
}

function squareShape(ctx, x, y, size, shape) {
  if (!shape || shape === 'square') { ctx.fillRect(x,y,size,size); return; }
  ctx.beginPath();
  const mid = size / 2;
  if (shape === 'dot' || shape === 'circle') ctx.arc(x+mid,y+mid,mid,0,Math.PI*2);
  else if (shape === 'rounded') ctx.roundRect(x,y,size,size,size*.16);
  else {
    ctx.moveTo(x+mid,y);ctx.lineTo(x+size,y+mid);ctx.lineTo(x+mid,y+size);ctx.lineTo(x,y+mid);ctx.closePath();
  }
  ctx.fill();
}

function drawFrame(ctx, settings, outer, inset, top, size) {
  const frame=frames[settings.frame];
  if (!frame || !inset) return;
  const [,group,paper,accent]=frame;
  ctx.fillStyle=paper;
  ctx.fillRect(0,0,outer,outer);
  ctx.strokeStyle=accent;
  ctx.lineWidth=Math.max(2,outer*.004);
  ctx.strokeRect(inset*.46,inset*.33,outer-inset*.92,outer-inset*.66);
  if (group!=='Standard'){
    ctx.fillStyle=accent;
    for(const x of [inset*.7,outer-inset*.7])for(const y of [inset*.59,outer-inset*.59]){
      squareShape(ctx,x-outer*.008,y-outer*.008,outer*.016,group==='Events'?'diamond':'dot');
    }
  }
  if (settings.caption) {
    ctx.font=`700 ${Math.round(outer*.037)}px system-ui,sans-serif`;
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=accent;
    ctx.fillText(settings.caption,outer/2,(top+size+outer)/2,outer*.77);
  }
}

function drawLogo(ctx, qr, n, unit, start, image, paper) {
  const count = Math.min(7,Math.max(3,Math.floor(n*.15)) | 1);
  const first = Math.floor((n-count)/2);
  const side = count*unit;
  const offset = start+first*unit;
  ctx.save();
  ctx.beginPath();
  for(let row=first;row<first+count;row++)for(let col=first;col<first+count;col++){
    if (!qr.modules.isReserved(row,col)) ctx.rect(start+col*unit,start+row*unit,unit,unit);
  }
  ctx.clip();
  ctx.fillStyle=paper;
  ctx.fillRect(offset,offset,side,side);
  const ratio=(side-2*unit*.7)/Math.max(image.width,image.height);
  const w=image.width*ratio,h=image.height*ratio;
  ctx.drawImage(image,offset+(side-w)/2,offset+(side-h)/2,w,h);
  ctx.restore();
}

export function renderQR(canvas, qr, artwork, settings, pixels, plain = false) {
  if (plain) settings = {...settings,...styles,scanSolid:false};
  const n = qr.modules.size;
  const { unit, start, size, outer, top, inset } = printGeometry(qr, settings, pixels);
  canvas.width = canvas.height = outer;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const paper=settings.background||'#fff';
  const styled = artwork && !plain;
  drawFrame(ctx,settings,outer,inset,top,size);
  ctx.save();
  ctx.translate(inset,top);
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, size, size);
  const full = styled && settings.layout === 'full';
  if (full) {
    // Fit the original image inside the module area and keep the quiet zone clear.
    const side = n * unit;
    const scale = side / Math.max(artwork.width, artwork.height);
    const w = artwork.width * scale, h = artwork.height * scale;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(artwork, start + (side-w)/2, start + (side-h)/2, w, h);
  } else if (styled) drawArtwork(ctx, artwork, settings, start, n * unit);
  const ink=inkFill(ctx, settings, size);
  const boost=clamp((settings.guard-defaults.guard)/(100-defaults.guard),0,1);
  const dotRatio = settings.scanSolid ? .76 : styled ? .30+.20*boost : .38+.20*boost;
  const dotSize=Math.max(1,Math.round(unit*dotRatio));
  const customEyes=!plain && ((settings.eye && settings.eye!=='square')||(settings.core && settings.core!=='square'));
  const finders=[[0,0],[n-7,0],[0,n-7]];
  for(let row=0;row<n;row++)for(let col=0;col<n;col++){
    const dark=qr.modules.get(row,col),reserved=qr.modules.isReserved(row,col);
    if (!styled && !dark) continue;
    if (customEyes && reserved && finders.some(([x,y])=>col>=x&&col<x+7&&row>=y&&row<y+7)) continue;
    const dot=reserved||plain?unit:dotSize, insetDot=Math.floor((unit-dot)/2);
    const fade=styled&&!reserved?(settings.outside/100-opacityAt((col+.5)/n,(row+.5)/n,settings))*2.05:0;
    ctx.globalAlpha=styled&&!reserved&&!settings.scanSolid?clamp(.88+.42*boost-fade,0,1):full&&!settings.scanSolid ? .83 + .17*boost : 1;
    ctx.fillStyle=dark?ink:paper;
    squareShape(ctx,start+col*unit+insetDot,start+row*unit+insetDot,dot,reserved||plain?'square':settings.body);
  }
  ctx.globalAlpha=1;
  if(customEyes)for(const [x,y] of finders){
    const left=start+x*unit,top=start+y*unit;
    ctx.fillStyle=paper;ctx.fillRect(left,top,7*unit,7*unit);
    ctx.fillStyle=ink;squareShape(ctx,left,top,7*unit,settings.eye);
    ctx.fillStyle=paper;squareShape(ctx,left+unit,top+unit,5*unit,settings.eye);
    ctx.fillStyle=ink;squareShape(ctx,left+2*unit,top+2*unit,3*unit,settings.core);
  }
  if(settings.logo&&!plain)drawLogo(ctx,qr,n,unit,start,settings.logo,paper);
  ctx.restore();
  return canvas;
}

export function verify(canvas, expected) {
  const sample = document.createElement('canvas');
  sample.width = sample.height = Math.min(840, canvas.width);
  const ctx = sample.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(canvas, 0, 0, sample.width, sample.height);
  const { data, width, height } = ctx.getImageData(0, 0, sample.width, sample.height);
  return jsQR(data, width, height, { inversionAttempts: 'dontInvert' })?.data === expected;
}

export const outputPixels = (settings) => 1024 * settings.scale;

export function outputSize(qr, settings) {
  return printGeometry(qr, settings, outputPixels(settings)).outer;
}
