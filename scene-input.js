// Mouse, touch and pen share the same drag path; two fingers adjust distance.
export function bindSceneInput(stage,input,zoom){
 const points=new Map();let distance=0,pinching=false;
 const span=()=>{const [a,b]=[...points.values()];return Math.hypot(a.x-b.x,a.y-b.y);};
 stage.addEventListener('pointerdown',e=>{
  if(e.button!==0||e.target.closest('button,a,input'))return;
  e.preventDefault();stage.setPointerCapture(e.pointerId);points.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(points.size>1){input('cancel',e);pinching=true;distance=span();}else input('down',e);
 });
 stage.addEventListener('pointermove',e=>{
  if(points.has(e.pointerId))points.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(points.size>1){const next=span();zoom((next-distance)*.012);distance=next;}else if(!pinching)input('move',e);
 });
 const release=e=>{if(!points.has(e.pointerId))return;points.delete(e.pointerId);input(pinching||e.type!=='pointerup'?'cancel':'up',e);if(!points.size)pinching=false;};
 ['pointerup','pointercancel','lostpointercapture'].forEach(type=>stage.addEventListener(type,release));
 stage.addEventListener('wheel',e=>{if(e.target.closest('button,a,input'))return;e.preventDefault();zoom(-e.deltaY*.002);},{passive:false});
 return ()=>{points.clear();pinching=false;input('cancel',{});};
}
