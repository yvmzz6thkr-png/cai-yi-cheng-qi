import * as THREE from './vendor/three/three.module.min.js';

// Three real interlocking profiles, assembled from solids; no flat puzzle targets.
const $=id=>document.getElementById(id), stage=$('joineryStage');
const presets={
 P019:{name:'直榫入卯',axis:'z',note:'榫肩抵住卯口，榫头穿入矩形卯眼。此处是无胶的配合演示，顺榫向仍可拆出。',tip:'榫肩保留，两侧余料去掉，矩形榫头才会露出。',start:[1.2,.8,3.3],target:[0,0,.2]},
 P020:{name:'燕尾锁合',axis:'z',note:'梯形榫下宽上窄，沿槽可以滑入，向上提起会被两侧斜壁挡住。',tip:'沿斜墨线去料，留下下宽上窄的燕尾。',start:[1.3,.8,3.8],target:[0,0,0]},
 P021:{name:'十字搭接',axis:'y',note:'两件各去半厚，交叉后上下面齐平。横向受肩部约束，向上提起可拆开。',tip:'凿掉中央的半厚余料，和另一件的缺口相向。',start:[1.3,2,1],target:[0,0,0]}
};
let renderer,scene,camera,assembly,male,female,waste,marks,material,lightWood,endWood,raycaster;
let active=false,project='P019',step=0,cuts=[0,0],cleared=false,rotation=270,depth=0,tested=false,fitted=false,fitPosition=null;
let tool='saw',drag=null,section=false,exploded=false,frame=0,particles=[],last=0;
let keyboardCut=0;
const heldTool=new Image();heldTool.id='joineryHeldTool';heldTool.alt='';heldTool.hidden=true;stage.append(heldTool);
const cutLabels=[0,1].map(i=>{const n=document.createElement('span');n.className='joinery-cut-label';n.textContent='墨线'+(i+1);stage.append(n);return n;});
let orbit={theta:.72,phi:1.05,radius:11.5}, dockObserver;
const pickables=[],cutTargets=[],v=new THREE.Vector3(),pointer=new THREE.Vector2();
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const config=()=>presets[project];
const say=text=>{$('joineryFeedback').textContent=text;};
const isControl=e=>e.target.closest('button,input,a');
const guide=document.createElement('div');guide.className='joinery-live-guide';guide.setAttribute('role','status');stage.append(guide);
const guideSvg=document.createElementNS('http://www.w3.org/2000/svg','svg');guideSvg.classList.add('joinery-live-arrow');guideSvg.setAttribute('aria-hidden','true');stage.append(guideSvg);
function renderGuide(){
 const missing=!cleared?'开榫':!fitted?'试合':depth<1?'敲合':'';
 const text=step===0?(cleared?'开榫完成 · 进入第 2 步试合':cuts.every(n=>n>=1)?'换平凿 → 点击木件去掉余料':'手锯已备好 · 按住墨线圆点来回移动，锯开两侧')
 :step===1?(!cleared?'还没去料：先回第 1 步开榫':rotation%360?'先点「转件 90°」，让榫头朝向卯口':aligned()?'已对齐！点「试合」将榫头推入':'抓左侧活动木件，拖向绿色圆圈；靠近会吸附对齐')
 :step===2?(!fitted?'先回第 2 步试合，榫头对准才能敲':depth>=1?'肩缝已收齐 · 第 4 步可以试拉验榫':'直接点木件落槌 · 还需 '+Math.ceil((1-depth)*4)+' 槌')
 :missing?'尚未完成'+missing+'，请先回到前面的工序':'在木件上按住向外拉，试验接合处如何受约束';
 guide.textContent=config().name+' · '+text;
 if(!male||!camera)return;
 const a=male.getWorldPosition(new THREE.Vector3()).project(camera),targetPoint=new THREE.Vector3(...config().target).project(camera);
 const x=(targetPoint.x*.5+.5)*stage.clientWidth,y=(-targetPoint.y*.5+.5)*stage.clientHeight;
 guideSvg.setAttribute('viewBox','0 0 '+stage.clientWidth+' '+stage.clientHeight);
 guideSvg.innerHTML=step===1?'<circle cx="'+x+'" cy="'+y+'" r="32" fill="#72966a22" stroke="#52755b" stroke-width="3" stroke-dasharray="6 5"/><path d="M '+((a.x*.5+.5)*stage.clientWidth)+' '+((-a.y*.5+.5)*stage.clientHeight)+' L '+x+' '+y+'" stroke="#52755b" stroke-width="3" stroke-dasharray="8 6"/>':'';
}
function init(){
 if(renderer)return true;
 try{
  renderer=new THREE.WebGLRenderer({canvas:$('joineryCanvas'),alpha:true,antialias:true,preserveDrawingBuffer:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.2;
 }catch(error){$('joineryUnsupported').hidden=false;console.error(error);return false;}
 scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(36,1,.1,80);
 scene.add(new THREE.HemisphereLight(0xfff6df,0x665c4b,2.6));
 const sun=new THREE.DirectionalLight(0xffedcd,3.8);sun.position.set(-4,8,6);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-9;sun.shadow.camera.right=9;sun.shadow.camera.top=9;sun.shadow.camera.bottom=-9;sun.shadow.normalBias=.035;scene.add(sun);
 const fill=new THREE.DirectionalLight(0xe2edf3,1.2);fill.position.set(6,3,-6);scene.add(fill);
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(60,60),new THREE.ShadowMaterial({opacity:.16}));ground.rotation.x=-Math.PI/2;ground.position.y=-1.05;ground.receiveShadow=true;scene.add(ground);
 const texture=new THREE.TextureLoader().load('images/creation/wood-grain.webp',()=>render());texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.anisotropy=renderer.capabilities.getMaxAnisotropy();
 const endgrain=new THREE.TextureLoader().load('images/creation/wood-endgrain.webp',()=>render());endgrain.colorSpace=THREE.SRGBColorSpace;endgrain.anisotropy=texture.anisotropy;
 material=new THREE.MeshStandardMaterial({map:texture,roughness:.74,color:0xfff5e1});
 lightWood=material.clone();lightWood.color.set(0xfff4d9);
 endWood=new THREE.MeshStandardMaterial({map:endgrain,roughness:.85,color:0xf1dfc4});
 raycaster=new THREE.Raycaster();return true;
}
function solid(parent,w,h,d,x=0,y=0,z=0,m=material){
 const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),[endWood,endWood,m,m,m,m]);
 mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);
 const edges=new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry,24),new THREE.LineBasicMaterial({color:0x775434,transparent:true,opacity:.22}));mesh.add(edges);return mesh;
}
function prism(parent,coords,depth,z,mat=material){
 const shape=new THREE.Shape();coords.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath();
 const mesh=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:1,steps:1}),mat);
 mesh.position.z=z;mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);
 const edges=new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry,35),new THREE.LineBasicMaterial({color:0x775434,transparent:true,opacity:.24}));mesh.add(edges);return mesh;
}
function disposeGroup(group){
 if(!group)return;
 group.traverse(n=>{n.geometry?.dispose();if(n.isLine)n.material.dispose();});
 scene.remove(group);
}
function build(){
 disposeGroup(assembly);particles=[];pickables.length=0;cutTargets.length=0;
 assembly=new THREE.Group();scene.add(assembly);male=new THREE.Group();female=new THREE.Group();waste=new THREE.Group();marks=new THREE.Group();
 assembly.add(female,male);male.add(waste,marks);
 if(project==='P019'){
  solid(female,1.05,3.6,1.2,-1.025);solid(female,1.05,3.6,1.2,1.025);
  solid(female,1,1.35,1.2,0,1.125);solid(female,1,1.35,1.2,0,-1.125);
  solid(male,1.55,1.42,2.9,0,0,1.85,lightWood);solid(male,.92,.8,1.6,0,0,-.4,lightWood);
  for(const side of [-1,1])solid(waste,.3,1.42,1.6,side*.62,0,-.4,lightWood);
  solid(waste,.94,.29,1.6,0,.56,-.4,lightWood);solid(waste,.94,.29,1.6,0,-.56,-.4,lightWood);
 }else if(project==='P020'){
  solid(female,3,.4,2.4,0,-.6);
  prism(female,[[-1.5,-.4],[-.68,-.4],[-.38,.6],[-1.5,.6]],2.4,-1.2);
  prism(female,[[.68,-.4],[1.5,-.4],[1.5,.6],[.38,.6]],2.4,-1.2);
  prism(male,[[-.64,-.34],[.64,-.34],[.34,.6],[-.34,.6]],2.35,-1.175,lightWood);
  solid(male,1.55,.6,2.35,0,.91,0,lightWood);
  prism(waste,[[-.78,-.34],[-.64,-.34],[-.34,.6],[-.78,.6]],2.35,-1.175,lightWood);
  prism(waste,[[.64,-.34],[.78,-.34],[.78,.6],[.34,.6]],2.35,-1.175,lightWood);
 }else{
  solid(female,1.85,.9,1,-1.525,-.2);solid(female,1.85,.9,1,1.525,-.2);solid(female,1.2,.43,1,0,-.435);
  solid(male,1,.9,1.85,0,-.2,-1.525,lightWood);solid(male,1,.9,1.85,0,-.2,1.525,lightWood);solid(male,1,.43,1.2,0,.035,0,lightWood);
  solid(waste,1,.45,1.16,0,-.425,0,lightWood);
 }
 // Visible ink lines are cuttable geometry, kept on the near face of the blank.
 for(let i=0;i<2;i++){
  let a,b;
  if(project==='P019'){const x=i? .48:-.48;a=[x,-.7,-1.215];b=[x,.7,-1.215];}
  else if(project==='P020'){const sign=i?1:-1;a=[sign*.64,-.34,1.205];b=[sign*.34,.6,1.205];}
  else{const z=i?.6:-.6;a=[-.505,.26,z];b=[.505,.26,z];}
  const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...a),new THREE.Vector3(...b)]),new THREE.LineBasicMaterial({color:0x494739}));marks.add(line);
  const midpoint=new THREE.Vector3(...a).add(new THREE.Vector3(...b)).multiplyScalar(.5);
  const sphere=new THREE.Mesh(new THREE.SphereGeometry(.18,12,8),new THREE.MeshBasicMaterial({color:0x81947a,transparent:true,opacity:.35}));sphere.position.copy(midpoint);sphere.userData.cut=i;marks.add(sphere);cutTargets.push(sphere);
 }
 male.traverse(n=>{if(n.isMesh)pickables.push(n);});female.traverse(n=>{if(n.isMesh)n.userData.fixed=true;});
 updatePose();updateUI();render();
}
function updatePose(){
 const cfg=config();male.rotation.y=THREE.MathUtils.degToRad(rotation);
 if(step===0){male.position.set(-1.65,.05,1);male.rotation.y=project==='P019'?Math.PI+.25:project==='P020'?-.25:.5;female.position.set(1.8,0,-1.3);female.rotation.y=-.15;}
 else{female.position.set(0,0,0);female.rotation.y=0;if(step>=2){male.position.fromArray(cfg.target);male.position[cfg.axis]+=(1-depth)*.75+(exploded?2.6:0);male.rotation.y=0;}}
 waste.visible=step===0&&!cleared;marks.visible=step===0&&!cleared;
 cutTargets.forEach((n,i)=>{n.material.opacity=cuts[i]>=1?.1:.4;n.material.color.set(cuts[i]>=1?0x5b7959:0x81947a);});
}
function resize(){
 if(!renderer)return;const b=stage.getBoundingClientRect();if(!b.width||!b.height)return;
 renderer.setSize(b.width,b.height,false);camera.aspect=b.width/b.height;camera.updateProjectionMatrix();render();
}
function cameraPose(){
 const {theta,phi,radius}=orbit;camera.position.set(Math.sin(theta)*Math.sin(phi)*radius,Math.cos(phi)*radius,Math.cos(theta)*Math.sin(phi)*radius);
 camera.lookAt(0,0,.6);
}
function render(){
 if(!active||!renderer)return;cameraPose();renderer.render(scene,camera);renderGuide();
 cutLabels.forEach((n,i)=>{
  n.hidden=step!==0||cleared;
  if(!n.hidden&&cutTargets[i]){cutTargets[i].getWorldPosition(v);v.project(camera);n.style.left=(v.x*.5+.5)*stage.clientWidth+'px';n.style.top=(-v.y*.5+.5)*stage.clientHeight+'px';n.classList.toggle('complete',cuts[i]>=1);}
 });
}
function animate(now){
 frame=0;if(!active)return;const dt=Math.min((now-last)/1000,.04);last=now;
 particles.forEach(n=>{n.position.y-=dt*2;n.rotation.x+=dt*.8;n.material.opacity=Math.max(0,n.material.opacity-dt*.5);});
 render();if(particles.some(n=>n.material.opacity>0))frame=requestAnimationFrame(animate);
 else{particles.forEach(n=>{assembly.remove(n);n.material.dispose();});particles=[];render();}
}
function queue(){render();if(particles.length&&!frame){last=performance.now();frame=requestAnimationFrame(animate);}}
function selected(next){tool=next;heldTool.src='images/creation/joinery-'+next+'.webp';$('joineryTools').querySelectorAll('button').forEach(n=>n.setAttribute('aria-pressed',String(n.dataset.jtool===next)));say(next==='saw'?'把锯口放到墨线圆点，按住沿线来回走锯。':next==='chisel'?'先锯到墨线，再用平凿点去余料。':'木槌只敲榫肩；逐次敲合，观察肩缝收小。');}
function cut(index,amount){
 if(step!==0||cleared)return;
 if(tool==='chisel'){removeWaste();return;}
 if(tool!=='saw'){say('先用手锯沿两条墨线开口，再用平凿清去余料。');return;}
 cuts[index]=clamp(cuts[index]+amount,0,1);updatePose();updateUI();queue();
 say(cuts.every(n=>n>=1)?'两侧已锯到墨线。换平凿，点去中间余料。':'正在锯第 '+(index+1)+' 条墨线，深度 '+Math.round(cuts[index]*100)+'%。');
}
function removeWaste(){
 if(!cuts.every(n=>n>=1)){say('还有墨线没锯到位。先锯开两侧，避免把榫肩劈裂。');return;}
 if(cleared)return;cleared=true;
 waste.children.forEach(n=>{if(!n.isMesh)return;const p=n.clone();p.material=lightWood.clone();p.material.transparent=true;male.updateMatrixWorld(true);p.applyMatrix4(n.matrixWorld);assembly.add(p);particles.push(p);});
 updatePose();updateUI();queue();say('余料落下，榫肩和接合面已经露出。现在试合，看看结构是否对向。');
}
function aligned(){
 const p=male.position,t=config().target;
 if(project==='P021')return Math.abs(p.x-t[0])<.095&&Math.abs(p.z-t[2])<.095;
 return Math.abs(p.x-t[0])<.035&&Math.abs(p.y-t[1])<(project==='P019'?.045:.025);
}
function tryFit(){
 if(step!==1)return;
 if(!cleared){say('先开榫并凿去余料，再试合这两件木料。');return;}
 if(rotation%360!==0){say(project==='P021'?'缺口朝向不对。转动木件，让上下缺口相向。':'榫头方向不对，会撞到卯口。先转件 90°，观察接合面。');return;}
 if(!aligned()){say('榫头偏离卯口，已经碰壁。拖动木件或用方向键微调，让接合面居中。');return;}
 fitted=true;selectStep(2);say('榫头已经试入，可以用木槌观察肩缝变化。');
}
function strike(){
 if(step!==2)return;
 if(!fitted){say('先把榫头对准卯口试合，再用木槌收紧接缝。');return;}
 depth=clamp(depth+.25,0,1);updatePose();updateUI();queue();
 say(depth===1?'榫肩齐平，接缝闭合。现在试拉，观察哪个方向受约束。':'一槌落下，肩缝收小至 '+((1-depth)*7.5).toFixed(1)+' mm（示意）。');
}
function rotate(){
 if(!active||step!==1)return;rotation=(rotation+90)%360;male.rotation.y=THREE.MathUtils.degToRad(rotation);updateUI();queue();say('木件已转到 '+rotation+'°。观察榫头、卯口和木纹方向，再沿榫向试推。');
}
function selectStep(index){
 if(!active||!male||!Number.isInteger(index)||index<0||index>3)return false;
 if(index===step)return true;
 drag=null;heldTool.hidden=true;
 if(step===1)fitPosition=male.position.toArray();
 step=index;tool=step===2?'mallet':'saw';exploded=false;
 if(step===1)male.position.fromArray(fitPosition||config().start);
 updatePose();updateUI();save();queue();
 say('已切换工序，之前的开榫和敲合进度已保留。');
 return true;
}
function next(){
 if(!active)return;
 if(step<3){selectStep(step+1);return;}
 if(!finishArtwork())say('先试着开榫或组装，再来完成你的榫卯。');
}
function finishArtwork(){
 if(!active||!renderer)return false;
 if(!cuts.some(n=>n>0)&&!cleared&&!fitted&&!depth)return false;
 input('cancel',{});
 renderFinished(canvas=>window.CreationFlow.presentArtwork(canvas,'我的'+config().name,
  cleared&&fitted&&depth===1?'榫头与卯眼已经合拢，保留了你的开榫和敲合结果。':'保留当前的开榫和组装进度，完成试合与敲合后可以查看合拢的结构。'));
 return true;
}
function renderFinished(useImage){
 const previous={step,exploded,section};
 const editingPosition=male.position.clone();
 try{
  for(const chip of particles)chip.visible=false;
  step=cleared&&fitted?3:0;
  exploded=false;section=false;updatePose();
  if(previous.section)applySection();
  render();useImage(renderer.domElement);
 }finally{
  for(const chip of particles)chip.visible=true;
  ({step,exploded,section}=previous);updatePose();
  if(step===1)male.position.copy(editingPosition);
  if(section)applySection();else render();
 }
}
function testJoint(){
 if(step!==3)return;
 if(!cleared||!fitted||depth<1){say('可旋转或拆开查看结构。完成开榫、试合与敲合后，再试拉自己的榫卯。');return;}
 tested=true;exploded=false;updatePose();updateUI();
 say(project==='P020'?'向上试拉：燕尾斜面抵住槽壁，没有脱出。沿槽方向拆卸则可滑出。':project==='P021'?'横向试拉：两侧榫肩相抵。上提可以拆开，承压方向要与结构配合。':'横向试拉：榫肩与卯壁限制侧移。无胶、无销时，顺榫向仍能拆出。');
 // Small physical displacement against the blocking face, then elastic return.
 male.position.x+=.07;render();setTimeout(()=>{if(active&&step===3){updatePose();render();}},220);
}
function toggleExplode(){
 if(step!==3)return;exploded=!exploded;updatePose();updateUI();queue();
 say(exploded?'沿允许拆卸的方向展开。转动视角，看清榫头和卯壁如何接触。':'结构已复合。接合面贴合，榫肩收齐。');
}
function updateUI(){
 $('joineryWorkbench').dataset.step=String(step);
 const titles=['循墨开榫','对向，才能入卯','轻敲，收齐榫肩','一榫一卯，何以相持'];
 const instructions=[config().tip,'转件 90° 对正接合面；拖动木件定位，再沿榫向试推。','选木槌，在木件上落槌或点“敲合一槌”，留意肩缝变化。','拖空白转动观察，试拉或拆开，理解不同方向的约束。'];
 $('joineryAction').textContent=titles[step];$('joineryInstruction').textContent=instructions[step];$('joineryKind').textContent=config().name;
 $('joineryDetail').textContent=step===0?'墨线一 '+Math.round(cuts[0]*100)+'%　／　墨线二 '+Math.round(cuts[1]*100)+'%'+(cleared?'　· 已去料':'　· 尚未去料'):step===1?'木件转向 '+rotation+'°　· '+(aligned()?'位置已对正':'尚未对正卯口'):step===2?'榫肩接缝 '+((1-depth)*7.5).toFixed(1)+' mm（结构示意）':config().note;
 const completed=[cleared,fitted,depth===1,tested];
 Array.from($('joinerySteps').children).forEach((n,i)=>{n.firstElementChild.setAttribute('aria-current',i===step?'step':'false');n.classList.toggle('completed',completed[i]);});
 $('joineryAlign').hidden=step!==1;$('joineryStrike').hidden=step!==2;$('joineryTest').hidden=step!==3;$('joineryExplode').hidden=step!==3;
 $('joineryExplode').setAttribute('aria-pressed',String(exploded));$('joineryExplode').textContent=exploded?'合回结构':'拆开看咬合';
 $('joineryRotate').disabled=step!==1;
 $('joineryNext').textContent=['进入试合 →','进入敲合 →','进入验榫 →','完成作品'][step];
 $('joinerySave').hidden=step!==3;
 $('joineryNudge').hidden=step!==1;
 if(step===1){const axis=config().axis==='y'?'z':'y';$('joineryOffset').textContent='横向 '+(male.position.x*10).toFixed(1)+' · '+(axis==='z'?'前后 ':'高度 ')+(male.position[axis]*10).toFixed(1)+' mm（示意）';}
 $('joineryTools').querySelectorAll('button').forEach(n=>{n.disabled=step===1||step===3;n.setAttribute('aria-pressed',String(n.dataset.jtool===tool));});
 renderGuide();
 $('joineryContact').textContent=drag?(drag.kind==='orbit'?'转动观察中':'工具已落手'):'拖木件定位 · 拖空白转动观察';
 save();
}
function save(){
 try{localStorage.setItem('material-atlas-joinery-'+project,JSON.stringify({step,cuts,cleared,rotation,depth,tested,fitted,fitPosition:step===1?male?.position.toArray():fitPosition}));}catch{}
}
function reset(){step=0;cuts=[0,0];cleared=false;rotation=270;depth=0;tested=false;fitted=false;fitPosition=null;tool='saw';section=false;exploded=false;orbit={theta:.72,phi:1.05,radius:11.5};heldTool.hidden=true;build();applySection();say('先看两条墨线。用手锯按住圆点、来回走锯，再换凿子去料。');}
function nudge(direction){
 if(step!==1)return;
 const axis=config().axis==='y'?'z':'y';
 male.position.x=clamp(male.position.x+(direction==='left'?-.1:direction==='right'?.1:0),-3,3);
 male.position[axis]=clamp(male.position[axis]+(direction==='up'?(axis==='y'?.1:-.1):direction==='down'?(axis==='y'?-.1:.1):0),-3,3);
 updateUI();render();
}
function applySection(){
 female.traverse(n=>{if(n.isMesh){
  if(!n.userData.baseMaterials)n.userData.baseMaterials=n.material;
  else if(n.material!==n.userData.baseMaterials)(Array.isArray(n.material)?n.material:[n.material]).forEach(m=>m.dispose());
  const originals=n.userData.baseMaterials;
  n.material=section?(Array.isArray(originals)?originals.map(m=>{const clone=m.clone();clone.transparent=true;clone.opacity=.22;clone.depthWrite=false;return clone;}):originals):originals;
 }});
 $('joinerySection').setAttribute('aria-pressed',String(section));queue();
}
function hitAt(point){
 const b=stage.getBoundingClientRect();pointer.set((point.clientX-b.left)/b.width*2-1,-(point.clientY-b.top)/b.height*2+1);
 raycaster.setFromCamera(pointer,camera);return raycaster.intersectObjects(pickables.concat(cutTargets),false)[0];
}
function input(phase,event){
 if(!active||!renderer)return;
 if(phase==='cancel'){drag=null;heldTool.hidden=true;updateUI();return;}
 if(phase==='move'||phase==='down'){
  const b=stage.getBoundingClientRect();heldTool.style.left=(event.clientX-b.left)+'px';heldTool.style.top=(event.clientY-b.top)+'px';
  heldTool.hidden=!(step===0||step===2);heldTool.src='images/creation/joinery-'+(step===2?'mallet':tool)+'.webp';
 }
 if(phase==='down'){
  const hit=hitAt(event);drag={x:event.clientX,y:event.clientY,lastX:event.clientX,lastY:event.clientY,moved:0,kind:'orbit',start:male.position.clone()};
  if(hit){
   if(step===0){
    drag.kind='cut';const b=stage.getBoundingClientRect();
    const distances=cutTargets.map(n=>{n.getWorldPosition(v);v.project(camera);return Math.hypot(event.clientX-b.left-(v.x*.5+.5)*b.width,event.clientY-b.top-(-v.y*.5+.5)*b.height);});
    drag.cut=hit.object.userData.cut??(distances[0]<distances[1]?0:1);
    if(tool==='chisel')removeWaste();else cut(drag.cut,.08);
   }
   else if(step===1)drag.kind='piece';
   else if(step===2){drag.kind='strike';strike();}
   else if(step===3)drag.kind='test';
  }
  updateUI();return;
 }
 if(phase==='move'&&drag){
  const dx=event.clientX-drag.lastX,dy=event.clientY-drag.lastY;drag.moved+=Math.hypot(dx,dy);
  if(drag.kind==='orbit'){orbit.theta-=dx*.008;orbit.phi=clamp(orbit.phi+dy*.008,.3,1.75);}
  else if(drag.kind==='piece'){
   const scale=orbit.radius/stage.clientHeight*.5,allX=(event.clientX-drag.x)*scale,allY=(event.clientY-drag.y)*scale;
   if(config().axis==='y'){male.position.x=clamp(drag.start.x+allX,-3,3);male.position.z=clamp(drag.start.z+allY,-3,3);}
   else{male.position.x=clamp(drag.start.x+allX,-3,3);male.position.y=clamp(drag.start.y-allY,-2,3);}
  if(rotation%360===0){const t=config().target,axis=config().axis==='y'?'z':'y';if(Math.abs(male.position.x-t[0])<.3&&Math.abs(male.position[axis]-t[axis==='z'?2:1])<.3){male.position.x=t[0];male.position[axis]=t[axis==='z'?2:1];say('已吸附到卯口中心，点试合推入。');}}
  }else if(drag.kind==='test'&&drag.moved>28){testJoint();drag.kind='tested';}else if(drag.kind==='cut'&&tool==='saw'){cut(drag.cut,Math.hypot(dx,dy)/180);}
  drag.lastX=event.clientX;drag.lastY=event.clientY;updateUI();queue();
 }
 if(phase==='up'){drag=null;heldTool.hidden=true;updateUI();queue();}
}
function syncCamera(){
 if(!active)return;const panel=$('cameraHandsPanel');if(!panel)return;
 if(!panel.hidden){panel.classList.add('docked');panel.classList.remove('compact');if(panel.parentElement!==$('joineryCameraDock'))$('joineryCameraDock').append(panel);}
}
function open(id){
 project=id;active=true;if(!init())return;
 let savedValue=null;try{savedValue=localStorage.getItem('material-atlas-joinery-'+id);}catch{}
 reset();
 try{
  const saved=JSON.parse(savedValue||'null');
  if(saved&&Number.isInteger(saved.step)&&saved.step>=0&&saved.step<=3&&Array.isArray(saved.cuts)&&saved.cuts.length===2&&saved.cuts.every(Number.isFinite)&&Number.isFinite(saved.rotation)&&Number.isFinite(saved.depth)){
   step=saved.step;cuts=saved.cuts.map(n=>clamp(n,0,1));cleared=Boolean(saved.cleared);rotation=saved.rotation%360;depth=clamp(saved.depth,0,1);tested=Boolean(saved.tested);tool=step===2?'mallet':'saw';
   fitted=saved.fitted??step>=2;
   const position=saved.fitPosition||(step===1?saved.position:null);
   if(Array.isArray(position)&&position.length===3&&position.every(Number.isFinite))fitPosition=position;
   if(step===1)male.position.fromArray(fitPosition||config().start);
   updatePose();updateUI();
  }
 }catch{}
 resize();syncCamera();
 if(!dockObserver){dockObserver=new MutationObserver(syncCamera);dockObserver.observe($('cameraHandsPanel'),{attributes:true,attributeFilter:['hidden']});}
}
function pause(){
 if(!active)return;active=false;drag=null;cancelAnimationFrame(frame);frame=0;
 save();
 const panel=$('cameraHandsPanel');if(panel?.parentElement===$('joineryCameraDock')){panel.classList.remove('docked');document.body.append(panel);}
}
function exportImage(){
 renderFinished(canvas=>{const a=document.createElement('a');a.download='我的榫卯-'+config().name+'.png';a.href=canvas.toDataURL('image/png');a.click();});
 say('当前榫卯结构已保存。');
}
stage.addEventListener('pointerdown',e=>{if(e.button!==0||isControl(e))return;e.preventDefault();stage.setPointerCapture(e.pointerId);input('down',e);});
stage.addEventListener('pointermove',e=>input('move',e));stage.addEventListener('pointerup',e=>input('up',e));stage.addEventListener('pointercancel',e=>input('cancel',e));
stage.addEventListener('pointerleave',()=>{if(!drag)heldTool.hidden=true;});
stage.addEventListener('wheel',e=>{if(!active)return;e.preventDefault();orbit.radius=clamp(orbit.radius+e.deltaY*.008,7,18);render();},{passive:false});
stage.addEventListener('keydown',e=>{
 if(!active||isControl(e))return;
 if(e.key.toLowerCase()==='r'){e.preventDefault();rotate();}
 if(e.key==='Escape'){input('cancel',{});return;}
 if(step===0&&['1','2'].includes(e.key)){keyboardCut=Number(e.key)-1;say('已选墨线 '+e.key+'，按空格走锯；换平凿后按空格去料。');}
 if(step===0&&e.key===' '){e.preventDefault();tool==='chisel'?removeWaste():cut(keyboardCut,.15);}
 if(step===1&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();nudge(e.key.slice(5).toLowerCase());}
 if(e.key==='Enter'){e.preventDefault();step===2?strike():next();}
});
$('joineryTools').querySelectorAll('button').forEach(n=>n.addEventListener('click',()=>selected(n.dataset.jtool)));
$('joineryNudge').querySelectorAll('button').forEach(n=>n.addEventListener('click',()=>nudge(n.dataset.nudge)));
$('joineryRotate').addEventListener('click',rotate);$('joineryAlign').addEventListener('click',tryFit);$('joineryStrike').addEventListener('click',strike);$('joineryTest').addEventListener('click',testJoint);$('joineryExplode').addEventListener('click',toggleExplode);$('joineryNext').addEventListener('click',next);$('joineryReset').addEventListener('click',reset);$('joinerySave').addEventListener('click',exportImage);
$('joinerySection').addEventListener('click',()=>{section=!section;applySection();});
$('joineryView').addEventListener('click',()=>{orbit={theta:.72,phi:1.05,radius:11.5};render();});
$('joineryCamera').addEventListener('click',()=>{if($('cameraHandsToggle')?.getAttribute('aria-pressed')!=='true')$('cameraHandsToggle')?.click();});
new ResizeObserver(resize).observe(stage);
document.addEventListener('visibilitychange',()=>{if(document.hidden)input('cancel',{});});
window.addEventListener('pagehide',pause);
window.JoineryWorkshop={open,pause,input,reset,next,finishArtwork,selectStep,rotate,tryFit,strike,testJoint,toggleExplode,get active(){return active;},get state(){return {project,step,cuts:[...cuts],cleared,rotation,depth,tested,section,exploded,position:male?.position.toArray(),target:config().target};}};
