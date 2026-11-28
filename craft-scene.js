import * as THREE from './vendor/three/three.module.min.js';
import {bindSceneInput} from './scene-input.js';
const $=id=>document.getElementById(id),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let host,stage,renderer,scene,camera,project,steps=[],stations=[],active=false,selected=-1,drag=null,resetInput;
let yaw=.55,pitch=.72,distance=19;
let workers=[],animation=0,lastFrame=0,motionPaused=false;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const ray=new THREE.Raycaster(),pointer=new THREE.Vector2();
const focus=new THREE.Vector3(0,0,0);
function mount(){
 if(host)return;
 host=document.createElement('section');host.id='sceneWorkbench';host.className='craft-scene-workbench';
 host.innerHTML=`<div class="scene-layout"><div class="scene-space"><div class="scene-heading"><span>循料成纸 · 工艺场景</span><span id="sceneCount"></span></div><div id="sceneStage" class="scene-stage" tabindex="0" role="group" aria-label="造纸三维场景，拖动环视，滚轮或双指缩放，点击工作台查看工序"><canvas id="sceneCanvas"></canvas><div id="sceneLabels" class="scene-labels"></div><p id="sceneFallback" hidden>当前设备无法显示三维场景，可通过右侧工序列表了解完整流程。</p></div><div class="scene-controls"><button type="button" id="sceneZoomOut" aria-label="缩小场景">−</button><button type="button" id="sceneReset">全景</button><button type="button" id="sceneZoomIn" aria-label="放大场景">＋</button></div><p class="scene-hint">拖动环视 · 滚轮 / 双指缩放 · 悬停工作台读工序</p></div><aside class="scene-reading"><p class="gallery-kicker">一方纸的来处</p><h2 id="sceneTitle"></h2><p id="sceneMaterial"></p><ol id="sceneSteps" class="scene-steps"></ol><div class="scene-description" aria-live="polite"><small id="sceneStepNumber">全流程</small><h3 id="sceneStepTitle">从原料到成纸</h3><p id="sceneStepBody">每一座工作台是一段工序。悬停或点选，沿着材料变化慢慢看。</p></div><button type="button" id="sceneDIY" class="primary">体验技艺 DIY →</button><a id="sceneSource" target="_blank" rel="noreferrer">工序资料来源 ↗</a></aside></div><p class="scene-disclosure">依据站内工序资料搭建的三维流程示意，按主要阶段展示；器具与空间为示意建模。</p>`;
 $('experienceView').insertBefore(host,$('experienceView').querySelector('.experience-note'));stage=$('sceneStage');
 $('sceneDIY').onclick=()=>window.CreationFlow.enterWorkshop();
 $('sceneReset').onclick=wide;$('sceneZoomIn').onclick=()=>zoom(1);$('sceneZoomOut').onclick=()=>zoom(-1);
 const motionButton=document.createElement('button');motionButton.id='sceneMotion';motionButton.type='button';motionButton.onclick=()=>{motionPaused=!motionPaused;syncMotion();};host.querySelector('.scene-controls').append(motionButton);
 resetInput=bindSceneInput(stage,input,zoom);
 stage.addEventListener('pointerleave',()=>{if(!drag)stage.style.cursor='grab';});
 stage.addEventListener('keydown',e=>{
  if(e.target.closest('button,a'))return;
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-','Escape','Home'].includes(e.key))e.preventDefault();
  if(e.key==='ArrowLeft')yaw-=.12;if(e.key==='ArrowRight')yaw+=.12;
  if(e.key==='ArrowUp')pitch=clamp(pitch+.08,.24,1.35);if(e.key==='ArrowDown')pitch=clamp(pitch-.08,.24,1.35);
  if(e.key==='+')zoom(1);if(e.key==='-')zoom(-1);if(['Escape','Home'].includes(e.key))wide();render();
 });
 new ResizeObserver(resize).observe(stage);
 try{
  renderer=new THREE.WebGLRenderer({canvas:$('sceneCanvas'),antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.outputColorSpace=THREE.SRGBColorSpace;
  camera=new THREE.PerspectiveCamera(42,1,.1,120);
 }catch{$('sceneCanvas').hidden=true;$('sceneFallback').hidden=false;}
}
function mesh(parent,geometry,color,x,y,z){
 const object=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color,roughness:.88}));object.position.set(x,y,z);parent.add(object);return object;
}
const box=(g,w,h,d,c,x=0,y=0,z=0)=>mesh(g,new THREE.BoxGeometry(w,h,d),c,x,y,z);
const cylinder=(g,r,h,c,x=0,y=0,z=0)=>mesh(g,new THREE.CylinderGeometry(r,r,h,24),c,x,y,z);
function addWorker(station,kind,tool){
 const person=new THREE.Group();person.position.set(0,.18,1.4);station.add(person);
 for(const x of [-.17,.17]){box(person,.2,.56,.23,'#555d54',x,.3);box(person,.23,.12,.4,'#4b4b40',x,.06,-.06);}
 const body=new THREE.Group();body.position.y=.65;person.add(body);
 mesh(body,new THREE.CylinderGeometry(.27,.34,.72,10),'#6d857f',0,.33,0);
 box(body,.43,.58,.06,'#b4a385',0,.25,-.28);
 mesh(body,new THREE.SphereGeometry(.22,12,10),'#c99a73',0,.96,-.04);
 mesh(body,new THREE.SphereGeometry(.23,12,8,0,Math.PI*2,0,Math.PI/2),'#4c4940',0,1.02,-.02);
 const arms=[];
 for(const x of [-.31,.31]){
  const shoulder=new THREE.Group();shoulder.position.set(x,.62,0);body.add(shoulder);
  box(shoulder,.18,.36,.18,'#6d857f',0,-.18,0);
  const elbow=new THREE.Group();elbow.position.y=-.36;shoulder.add(elbow);
  box(elbow,.13,.34,.13,'#c99a73',0,-.17,0);mesh(elbow,new THREE.SphereGeometry(.085,8,6),'#c99a73',0,-.36,0);arms.push({shoulder,elbow});
 }
 let sheet;
 if(kind==='dry'){sheet=box(station,1.1,.02,.85,'#f2ecd5',0,1.15,.3);}
 workers.push({person,body,arms,kind,tool,sheet,phase:workers.length*1.9});
}
function poseWorkers(time){
 workers.forEach(w=>{
  const wave=Math.sin(time*1.65+w.phase),lift=(wave+1)/2;
  w.body.rotation.x=-.12+wave*.045;
  w.arms.forEach(({shoulder,elbow},i)=>{shoulder.rotation.x=(w.kind==='dry'?1.7:1.05)+wave*.2;elbow.rotation.x=.65+(w.kind==='pulp'?wave*.25:wave*.12);shoulder.rotation.z=(i?1:-1)*.08;});
  if(w.kind==='pulp'&&w.tool){w.tool.position.y=1.25+lift*.36;w.tool.rotation.z=.25+wave*.18;}
  if(w.kind==='scoop'&&w.tool){w.tool.position.y=.08+lift*.22;w.tool.rotation.x=wave*.12;}
  if(w.sheet){w.sheet.position.y=1.25+lift*.45;w.sheet.rotation.x=.35+lift*.9;w.sheet.position.z=.3-lift*.4;}
 });
}
function animate(time){
 animation=0;if(!active||!renderer||document.hidden||motionPaused||reduced.matches)return;
 if(time-lastFrame>=1000/30){lastFrame=time;poseWorkers(time/1000);render();}
 animation=requestAnimationFrame(animate);
}
function syncMotion(){
 cancelAnimationFrame(animation);animation=0;
 if(!host)return;const paused=motionPaused||reduced.matches;
 $('sceneMotion').textContent=reduced.matches?'人物静态展示':paused?'播放人物动作':'暂停人物动作';$('sceneMotion').setAttribute('aria-pressed',String(!paused));$('sceneMotion').disabled=reduced.matches||!renderer;
 if(active&&renderer&&!document.hidden&&!paused)animation=requestAnimationFrame(animate);
}
document.addEventListener('visibilitychange',syncMotion);reduced.addEventListener('change',syncMotion);
function build(){
 if(scene)scene.traverse(o=>{o.geometry?.dispose();if(o.material)o.material.dispose();});
 stations=[];workers=[];scene=new THREE.Scene();scene.background=new THREE.Color('#e5e2d5');scene.fog=new THREE.Fog('#e5e2d5',28,65);
 scene.add(new THREE.HemisphereLight('#fff5da','#7b8372',3));const sun=new THREE.DirectionalLight('#fff4d7',3);sun.position.set(-4,12,6);scene.add(sun);
 box(scene,16,.28,11,'#aeb29a',0,-.3,0);box(scene,16,.12,11,'#d4c8aa',0,-.1,0);
 // An open workshop keeps every stage visible from the initial view.
 for(const x of [-7.5,7.5])for(const z of [-4.5,4.5]){cylinder(scene,.1,3.5,'#766047',x,1.6,z);}
 box(scene,15.3,.16,.18,'#766047',0,3.25,-4.5);
 steps.forEach((step,i)=>{
  const g=new THREE.Group(),cols=Math.ceil(steps.length/2),x=(i%cols-(cols-1)/2)*3.5,z=i<cols?-2.8:2.4;g.position.set(x,0,z);g.userData.step=i;scene.add(g);stations.push(g);
  box(g,2.7,.12,2,'#b39a72',0,.12,0);
  const text=step.action;
  if(/浸|漂|处理|加工/.test(text)){
   box(g,2.1,.18,1.5,'#73958d',0,.65,0);for(const dz of [-.8,.8])box(g,2.3,.75,.12,'#807359',0,.45,dz);for(const dx of [-1.1,1.1])box(g,.12,.75,1.7,'#807359',dx,.45,0);
   for(let j=0;j<6;j++)box(g,.09,.05,1.1,'#c8b574',-.8+j*.3,.77,0);
  }else if(/制浆|打料/.test(text)){
   cylinder(g,.85,.7,'#8e8872',0,.5);cylinder(g,.72,.04,'#c6c4a4',0,.88);const tool=box(g,.2,1.4,.2,'#785e40',.2,1.35,0);tool.rotation.z=.5;
   addWorker(g,'pulp',tool);
  }else if(/抄|捞/.test(text)){
   box(g,2.35,.7,1.5,'#806f51',0,.5);box(g,2.15,.05,1.3,'#83a59b',0,.88);const frame=new THREE.Group();g.add(frame);box(frame,1.7,.05,.95,'#d9d7b5',0,1.06,0);
   for(let j=0;j<12;j++)box(frame,.025,.02,1,'#a79c6a',-.8+j*.14,1.11,0);
   for(const dz of [-.52,.52])box(frame,1.85,.08,.09,'#695a3b',0,1.12,dz);
   addWorker(g,'scoop',frame);
  }else if(/压/.test(text)){
   for(const dx of [-.95,.95])box(g,.16,2,.18,'#685c45',dx,1,0);box(g,2.15,.2,.4,'#685c45',0,2,0);box(g,1.6,.3,1,'#e6dec2',0,.55);box(g,1.9,.18,1.2,'#81704e',0,.85);cylinder(g,.09,1,'#625a48',0,1.4);
  }else if(/干|晒/.test(text)){
   box(g,2.3,2,.18,'#a59c80',0,1.05,-.4);for(let j=0;j<3;j++)box(g,.6,1.15,.02,'#f4efda',-.75+j*.75,1.2,-.29);
   addWorker(g,'dry');
  }else{
   box(g,2.1,.13,1.3,'#927953',0,.9);for(const dx of [-.9,.9])for(const dz of [-.5,.5])box(g,.12,.8,.12,'#796449',dx,.45,dz);
   if(/选|竹|削|切断/.test(text)&&!(/分拣|裁切|检选/.test(text))){for(let j=0;j<7;j++){const b=cylinder(g,.07,1.6,'#6e8454',-.75+j*.23,1.04,0);b.rotation.x=Math.PI/2;}}
   else for(let j=0;j<6;j++)box(g,1.5,.025,1,'#f1ead1',j*.025,1.01+j*.03,0);
  }
 });
}
function wide(){yaw=.55;pitch=.72;distance=19;focus.set(0,0,0);selected=-1;if(host){host.querySelectorAll('[data-scene-step]').forEach(b=>b.setAttribute('aria-pressed','false'));$('sceneStepNumber').textContent='全流程';$('sceneStepTitle').textContent='从原料到成纸';$('sceneStepBody').textContent='每一座工作台是一段工序。悬停或点选，沿着材料变化慢慢看。';}render();}
function describe(index){
 if(index<0||!steps[index])return;selected=index;
 $('sceneStepNumber').textContent=String(index+1).padStart(2,'0')+' / '+String(steps.length).padStart(2,'0');
 $('sceneStepTitle').textContent=steps[index].action;$('sceneStepBody').textContent=steps[index].description;
 host.querySelectorAll('[data-scene-step]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.sceneStep)===index)));render();
}
function render(){
 if(!active||!renderer||!scene)return;
 camera.position.set(focus.x+Math.sin(yaw)*Math.cos(pitch)*distance,focus.y+Math.sin(pitch)*distance,focus.z+Math.cos(yaw)*Math.cos(pitch)*distance);camera.lookAt(focus);camera.updateMatrixWorld();renderer.render(scene,camera);
 const b=stage.getBoundingClientRect();stations.forEach((g,i)=>{const v=g.position.clone().add(new THREE.Vector3(0,2.4,0)).project(camera),label=$('sceneLabels').children[i];if(!label)return;label.hidden=v.z>1||Math.abs(v.x)>1||Math.abs(v.y)>1;label.style.left=(v.x+1)*b.width/2+'px';label.style.top=(1-v.y)*b.height/2+'px';label.classList.toggle('selected',i===selected);});
}
function resize(){if(!renderer||!active)return;const b=stage.getBoundingClientRect();if(!b.width||!b.height)return;renderer.setSize(b.width,b.height,false);camera.aspect=b.width/b.height;camera.updateProjectionMatrix();render();}
function zoom(amount){if(!active)return;distance=clamp(distance-amount,7,29);render();}
function pick(event){if(!renderer||!scene)return -1;const b=stage.getBoundingClientRect();pointer.set((event.clientX-b.left)/b.width*2-1,-(event.clientY-b.top)/b.height*2+1);ray.setFromCamera(pointer,camera);const hit=ray.intersectObjects(stations,true)[0];let o=hit?.object;while(o&&!Number.isInteger(o.userData.step))o=o.parent;return o?.userData.step??-1;}
function cameraLook(dx,dy){
 if(!active||!renderer)return;
 yaw-=dx*.008;pitch=clamp(pitch+dy*.006,.24,1.35);render();
}
function input(phase,e){
 if(!active)return;
 if(phase==='cancel'){drag=null;return;}
 if(phase==='down'){drag={x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,moved:false};return;}
 if(phase==='move'){
  if(drag){drag.moved ||= Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>6;cameraLook(e.clientX-drag.x,e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY;}
  else {const i=pick(e);stage.style.cursor=i>=0?'pointer':'grab';if(i>=0&&i!==selected)describe(i);}
 }
 if(phase==='up'&&drag){const moved=drag.moved;drag=null;if(!moved)describe(pick(e));}
}
async function open(id){
 mount();project=window.MATERIAL_DATA.projects.find(p=>p.id===id);if(!project)throw Error('未找到工艺');
 steps=project.process.length?project.process.map(s=>({...s})):project.techniques.map(action=>({action,description:action==='选料'?'以当地适用的嫩竹作为原料，开始竹纸制作。':action==='制浆'?'原料经处理，分散成为可供抄取的纤维浆。':action==='抄纸'?'用纸帘抄取分散的纤维，沥去水分，形成湿纸层。':'湿纸经脱水、干燥和整理，成为可使用的纸张。'}));
 active=true;host.hidden=false;host.dataset.sceneReady='false';$('sceneTitle').textContent=window.CraftExperienceCatalog[id].shortName;$('sceneMaterial').textContent=project.rawMaterial+' → '+project.intermediate;$('sceneCount').textContent=steps.length+' 个主要阶段';$('sceneSource').href=project.sourceUrl;
 $('sceneSteps').replaceChildren();$('sceneLabels').replaceChildren();steps.forEach((s,i)=>{
  const li=document.createElement('li'),b=document.createElement('button');b.type='button';b.dataset.sceneStep=i;b.textContent=String(i+1).padStart(2,'0')+'  '+s.action;b.onpointerenter=()=>describe(i);b.onfocus=()=>describe(i);b.onclick=()=>describe(i);li.append(b);$('sceneSteps').append(li);
  const label=b.cloneNode(true);label.onpointerenter=()=>describe(i);label.onfocus=()=>describe(i);label.onclick=()=>describe(i);$('sceneLabels').append(label);
 });
 build();poseWorkers(0);wide();resize();syncMotion();host.dataset.sceneReady='true';
}
function pause(){if(!host)return;resetInput?.();active=false;cancelAnimationFrame(animation);animation=0;host.hidden=true;drag=null;}
function cameraSelection(point){
 const index=pick(point),step=steps[index];
 if(!active||!step)return null;
 return {label:step.action,activate(){if(active&&steps[index]===step){describe(index);return true;}return false;}};
}
window.CraftScene={open,pause,input,cameraSelection,cameraLook,get active(){return active;},get state(){return {projectId:project?.id,stepCount:steps.length,selected,webgl:!!renderer,yaw,pitch,distance,workerCount:workers.length,animating:!!animation,workerPose:workers.map(w=>w.arms[0].shoulder.rotation.x)};}};
