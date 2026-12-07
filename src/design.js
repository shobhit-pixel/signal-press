export const styles = {frame:'none', caption:'', body:'square', eye:'square', core:'square', ink:'auto', color:'#000000', color2:'#743851', gradient:'linear', angle:0, background:'#ffffff', logo:null};
export const frames = {
 none:['None','Standard','#ffffff','#000000',''],
 outline:['Outline','Standard','#f4ebf0','#58344c',''],
 label:['Scan label','Standard','#ede7f6','#45315f','Scan me'],
 ticket:['Admission','Events','#f0eafe','#553d7a','Scan for entry'],
 invite:['Invitation','Events','#fcebe4','#7a463d','You’re invited'],
 winter:['Winter','Holidays','#edf6ef','#315f4a','Happy holidays'],
 spark:['Celebration','Holidays','#fff1dd','#854431','Celebrate'],
 leaves:['Botanical','Themes','#eff5e3','#4b6435',''],
 post:['Postcard','Themes','#e8f2fb','#345571','Wish you were here'],
};
const presets={
 classic:['Classic',{}],
 rose:['Rose Studio',{frame:'outline',body:'dot',ink:'solid',color:'#7a2a52',eye:'rounded'}],
 violet:['Night Shift',{frame:'ticket',body:'square',ink:'gradient',color:'#30234e',color2:'#6b427c',angle:40}],
 pine:['Evergreen',{frame:'winter',body:'dot',ink:'solid',color:'#214a39',eye:'rounded'}],
 coral:['Sunday Post',{frame:'post',ink:'gradient',color:'#263960',color2:'#a04451',angle:120,core:'rounded'}],
 amber:['Golden Hour',{frame:'spark',ink:'solid',color:'#683719',body:'diamond',core:'diamond'}],
};
const shapes={body:[['square','Squares'],['dot','Dots'],['diamond','Diamonds']],eye:[['square','Square'],['rounded','Rounded'],['circle','Circular']],core:[['square','Square'],['rounded','Rounded'],['circle','Circular'],['diamond','Diamond']]};
const names={body:'Body',eye:'Outer eye',core:'Inner eye',scan:'Scan contrast',background:'Background'};
const keys=Object.keys(styles).filter(key=>key!=='logo');
const storage='signal-press-presets-v2';
const read=()=>{try{const data=JSON.parse(localStorage.getItem(storage)||'[]');return Array.isArray(data)?data:[];}catch{return [];}};
const safe=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export function designPanel(root,settings,refresh) {
 const panel=root.querySelector('.design-panel');
 const tabs=panel.querySelector('.design-tabs');
 const body=panel.querySelector('.design-content');
 const note=panel.querySelector('.design-note');
 const abort=new AbortController();
 const options={signal:abort.signal};
 const pages=['Templates','Frames','Shapes','Logo','My presets'];
 let tab='Templates', group='Standard', shape='body', logoUrl, generation=0;
 const button=(key,value,name,active,icon='')=>`<button type="button" data-${key}="${safe(value)}" aria-pressed="${active}">${icon}${safe(name)}</button>`;
 const glyph=(kind='square',paper='#fbf5f9',ink='#513349')=>`<i aria-hidden="true" class="design-glyph ${kind}" style="--tile-paper:${paper};--tile-ink:${ink}"><b></b><b></b><b></b></i>`;
 const color=(key,label)=>`<label class="design-field">${label}<input type="color" data-style="${key}" value="${safe(settings[key])}"></label>`;
 const menu=(key,label,items)=>`<label class="design-field">${label}<select data-style="${key}">${items.map(([value,name])=>`<option value="${value}" ${settings[key]===value?'selected':''}>${name}</option>`).join('')}</select></label>`;
 function apply(values) {
   for(const key of keys) settings[key]=values[key]??styles[key];
   settings.guard=values.guard??62;
   draw();refresh();
 }
 function draw() {
   tabs.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===tab)));
   if(tab==='Templates'){
     body.innerHTML=`<div class="design-grid">${Object.entries(presets).map(([k,[name,values]])=>{
       const frame=frames[values.frame]??frames.none;
       return button('preset',k,name,keys.every(key=>settings[key]===(values[key]??styles[key])),glyph(values.body,frame[2],values.color||frame[3]));
     }).join('')}</div>`;
   }else if(tab==='Frames'){
     body.innerHTML=`<div class="design-tabs sub">${['Standard','Holidays','Events','Themes'].map(v=>button('group',v,v,v===group)).join('')}</div>
       <div class="design-grid">${Object.entries(frames).filter(([k,f])=>k==='none'||f[1]===group).map(([k,f])=>button('frame',k,f[0],settings.frame===k,glyph('frame',f[2],f[3]))).join('')}</div>
       <label class="design-field">Frame caption<input data-style="caption" type="text" maxlength="36" value="${safe(settings.caption)}" ${settings.frame==='none'?'disabled':''}></label>`;
   }else if(tab==='Shapes'){
     body.innerHTML=`<div class="design-tabs sub">${Object.entries(names).map(([v,n])=>button('shape',v,n,v===shape)).join('')}</div>
       ${shape==='scan'?'<label class="design-field">Minimum contrast <input type="range" data-style="guard" min="62" max="100" step="1" value="'+settings.guard+'"></label>':shape==='background'?color('background','Background color'):`<div class="design-grid">${shapes[shape].map(([v,n])=>button('shape-value',v,n,settings[shape]===v,glyph(v))).join('')}</div>
       ${menu('ink','QR ink',[['auto','Black'],['solid','Single color'],['gradient','Gradient']])}${settings.ink!=='auto'?color('color','Ink color'):''}
       ${settings.ink==='gradient'?`${color('color2','Second color')}${menu('gradient','Gradient type',[['linear','Linear'],['radial','Radial']])}<label class="design-field">Angle<input type="number" min="0" max="360" data-style="angle" value="${settings.angle}" ${settings.gradient==='radial'?'disabled':''}></label>`:''}`}`;
   }else if(tab==='Logo'){
     body.innerHTML=`<label class="design-field">Center logo<input type="file" data-logo accept="image/png,image/jpeg,image/webp"></label>
       ${settings.logo?'<button type="button" class="text-button" data-remove-logo>Remove logo</button>':''}`;
   }else{
     body.innerHTML=`<form class="save-design"><label class="design-field">Preset name<input name="name" maxlength="40" required></label><button type="submit">Save design</button></form><p class="section-note">Presets save styling on this device. Select artwork and logo files separately.</p>
       ${read().map((item,i)=>`<div class="saved-design"><button type="button" data-use="${i}">${safe(item.name)}</button><button type="button" data-delete="${i}" aria-label="Delete ${safe(item.name)}">Delete</button></div>`).join('')}`;
   }
 }
 function save(items) {
   try{localStorage.setItem(storage,JSON.stringify(items));return true;}
   catch{note.textContent='Could not save presets on this device.';return false;}
 }
 tabs.innerHTML=pages.map(v=>button('tab',v,v,tab===v)).join('');
 panel.addEventListener('click',event=>{
   const d=event.target.closest('button')?.dataset;
   if(!d)return;
   note.textContent='';
   if(d.tab){tab=d.tab;draw();}
   else if(d.group){group=d.group;draw();}
   else if(d.shape){shape=d.shape;draw();}
   else if(d.preset){const values=presets[d.preset][1];apply({...values,caption:frames[values.frame]?.[4]||''});}
   else if(d.frame){settings.frame=d.frame;settings.caption=frames[d.frame][4];draw();refresh();}
   else if(d.shapeValue){settings[shape]=d.shapeValue;draw();refresh();}
   else if(d.use!==undefined){const item=read()[Number(d.use)];if(item)apply(item.settings);}
   else if(d.delete!==undefined){if(save(read().filter((_,i)=>i!==Number(d.delete))))draw();}
   else if(d.removeLogo!==undefined){generation++;if(logoUrl)URL.revokeObjectURL(logoUrl);logoUrl=undefined;settings.logo=null;draw();refresh();}
 },options);
 panel.addEventListener('input',e=>{
   const field=e.target,key=field.dataset.style;
   if(!key)return;
   settings[key]=key==='angle'||key==='guard'?Number(field.value):field.value;
   if(key==='ink'||key==='gradient')draw();
   refresh();
 },options);
 panel.addEventListener('change',async e=>{
   if(e.target.dataset.logo===undefined)return;
   const file=e.target.files[0];if(!file)return;
   const current=++generation;
   if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>10*1024*1024){note.textContent='Choose a PNG, JPEG or WebP up to 10 MB.';return;}
   const url=URL.createObjectURL(file);
   try{
     const img=new Image();img.src=url;await img.decode();
     if(abort.signal.aborted||current!==generation){URL.revokeObjectURL(url);return;}
     if(logoUrl)URL.revokeObjectURL(logoUrl);
     logoUrl=url;settings.logo=img;draw();refresh();note.textContent='Logo added.';
   }catch{URL.revokeObjectURL(url);if(current===generation)note.textContent='This logo could not be opened.';}
 },options);
 panel.addEventListener('submit',e=>{
   e.preventDefault();
   const name=String(new FormData(e.target).get('name')||'').trim();
   if(!name)return;
   const item={name,settings:Object.fromEntries([...keys,'guard'].map(key=>[key,settings[key]]))};
   if(save([...read().filter(v=>v.name!==name),item].slice(-24))){draw();note.textContent=`${name} saved.`;}
 },options);
 draw();
 return ()=>{abort.abort();if(logoUrl)URL.revokeObjectURL(logoUrl);};
}
