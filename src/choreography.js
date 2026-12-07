import gsap from 'gsap';
import { animate } from 'motion/mini';


export function enterPage(main) {
 if (!main || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
 gsap.fromTo(main, {opacity:.65,y:8}, {opacity:1,y:0,duration:.36,ease:'power2.out',clearProps:'opacity,transform'});
}

export function enterPrint(dialog, origin) {
 if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
 const image = dialog.querySelector('.viewer-img');
 const from = origin.getBoundingClientRect(), to = image.getBoundingClientRect();
 const x = from.x + from.width / 2 - to.x - to.width / 2;
 const y = from.y + from.height / 2 - to.y - to.height / 2;
 // Keep the preview the transform owner while the dialog handles focus.
 animate(image, {transform:[`translate3d(${x}px,${y}px,0) scale(${from.width / Math.max(1,to.width)})`,'translate3d(0,0,0) scale(1)'],opacity:[.2,1]},
   {duration:.49,ease:[.19,1,.22,1]});
}

export function mountExhibition(root) {
 const media = gsap.matchMedia();
 media.add('(prefers-reduced-motion: no-preference)', () => {
   const intro = gsap.timeline({defaults:{ease:'power3.out'}});
   intro.from('.hero .eyebrow', {opacity:0,y:9,duration:.32}, .04)
     .from('.hero-line > span', {yPercent:104,rotate:3,transformOrigin:'left bottom',duration:.78,stagger:.10}, .08)
     .from('.gallery-art', {opacity:0,scale:.96,duration:.72}, .09);
 });
 return () => media.revert();
}
