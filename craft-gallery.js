import {arrangeRooms} from './gallery-rooms.js?v=craft-r28';
import * as THREE from './vendor/three/three.module.min.js';
import {photoPoint,hotspotAt,detailCrop} from './craft-gallery-details.js';
import {bindSceneInput} from './scene-input.js';

// Photographs stay photographs: this room provides space for looking, never a
// fabricated back side, surface scan or documentary 360-degree panorama.
const profiles = {
  P017:{name:'东阳木雕',subtitle:'走近雕饰，读懂浮雕的前后层次。',theme:'wood',focus:[
    ['层次与景深','先找前景与远景的交叠关系，再看刀下如何留下不同深浅的层次。',.5,.5,2.2],
    ['雕饰与构图','放大原图中的山水、人物与建筑，比较近景和远景的组织；仅阅读照片确实呈现的细节。',.48,.5,3.5],
    ['作品与空间','退回展厅，比较作品全貌和它所在的建筑环境，分清作品与场景参照。',.5,.5,1]]},
  P018:{name:'徽州三雕',subtitle:'同一地方的三种材料，各有自己的刀法与表情。',theme:'stone',focus:[
    ['木、砖、石','依次看梁柁、门罩与华板，比较三种材料的表面和使用位置。',.5,.5,1],
    ['人物与留白','从整体构图进入人物细节，观察实处与空处如何组织画面。',.51,.43,2.3],
    ['建筑中的雕刻','观察边框与构件形制；这些作品原本与梁架、门窗或墙面相连。',.5,.69,1.8]]},
  P022:{name:'木构营造',subtitle:'抬头看一组斗拱，寻找层层传递的受力线索。',theme:'wood',focus:[
    ['抬头看铺作','顺着照片中的斗、拱与昂逐层观察，不把它们当作可随意堆叠的积木。',.5,.28,2],
    ['转角如何相接','观察转角处构件方向的变化，理解多向连接的建筑需求。',.54,.5,2.7],
    ['构件与整体','退回全貌，看看木构件如何与柱、梁和屋盖形成整体。',.5,.5,1]]},
  P026:{name:'德化白瓷',subtitle:'白色并不空白：在衣褶、轮廓与釉光之间细看。',theme:'porcelain',focus:[
    ['塑像的轮廓','从完整轮廓进入局部，观察瓷塑在形体转折处的处理。',.5,.43,1.8],
    ['衣褶与细节','沿着衣褶或器身纹饰缓慢移动，比较线条的疏密和起伏。',.5,.62,2.5],
    ['白釉的层次','在原图的明暗中观察釉面与形体，保留摄影光线本来的样子。',.53,.46,2.2]]},
  P028:{name:'寿山石雕',subtitle:'先看石，再看雕：材色、形势与题材互相成就。',theme:'stone',focus:[
    ['材色与形势','看石材的色泽、轮廓和天然变化，理解相石是设计之前的一次阅读。',.5,.48,1.6],
    ['印钮与雕饰','放大印钮或雕饰，观察器用功能与题材如何结合。',.5,.28,2.6],
    ['从全貌到细部','比较不同作品中的留料与去料，照片之外的结构不作补画。',.5,.52,2.1]]},
  P029:{name:'青田石雕',subtitle:'一块石的多种颜色，如何成为一件作品的构图。',theme:'stone',focus:[
    ['俏色的安排','在原图中寻找颜色交界，观察题材如何顺应材色布局。',.5,.45,2],
    ['镂空与支撑','观察实处与镂空处的关系，也留意细部与主体相连的位置。',.49,.59,2.6],
    ['四件作品对读','切换不同作品，比较人物、动物与器形题材的处理。',.5,.5,1]]},
  P030:{name:'玉雕',subtitle:'从器物到工具，理解慢慢磨出来的形。',theme:'jade',focus:[
    ['器形与纹饰','在同类玉器参照中观察器壁、口沿和纹饰的关系；不据此认定为北京项目作品。',.5,.48,1.8],
    ['磨制工具','切换到石鉈和撞钉工具参照，看看旋转磨削与钻孔需要怎样的器具。',.5,.5,2],
    ['温润的表面','放大原图观察转折处的表面明暗；这里不模拟真实玉料的内部纹理。',.55,.59,2.6]]},
  P035:{name:'藏式金属工艺',subtitle:'把刀具、刀鞘与佩带一起看，认识器物的完整语境。',theme:'metal',focus:[
    ['成套器用','先看刀具、刀鞘与佩带的组合，这张图属于同类历史器物参照。',.5,.5,1],
    ['金属与装饰','放大照片中的金属件，观察装饰、连接和材料搭配。',.47,.32,2.3],
    ['用途与形制','沿着长形器物上下移动，比较形制与佩带方式，不进行锻造操作模拟。',.52,.67,2.2]]},
  P037:{name:'扬州漆艺',subtitle:'暗色漆地上，一点螺钿为什么会发亮。',theme:'lacquer',focus:[
    ['螺钿与漆地','放大作品原图，观察嵌片与漆地之间的色差和形状关系。',.52,.48,2.5],
    ['器物的曲面','从局部退回全貌，看装饰怎样随器型展开。',.5,.5,1],
    ['古今的器用','比较漆艺实例与同地域历史器物参照，分清不同年代和来源。',.48,.6,1.8]]},
  P038:{name:'福州脱胎漆艺',subtitle:'从塑像与器形入手，阅读轻巧成器的工艺线索。',theme:'lacquer',focus:[
    ['漆塑的轮廓','优先观察福州漆艺关羽像的姿态和外轮廓。',.5,.42,1.6],
    ['衣纹与漆面','在作品原图中靠近观察衣纹、表面和装饰。',.52,.6,2.6],
    ['脱胎的工序','结合工序资料理解制胎、裱布与脱胎；不根据外观照片判断内部胎体。',.5,.5,1]]},
  P039:{name:'北京雕漆',subtitle:'层层髹漆之后，纹样才有被雕出的厚度。',theme:'lacquer',focus:[
    ['北京制作实例','先看有明确北京制作记录的雕漆桌，再与同类盒器参照比较。',.5,.5,1.4],
    ['纹样的层次','靠近观察花叶、边饰与背景的深浅关系，不以照片推算实际漆层数量。',.5,.45,2.8],
    ['器形与雕饰','沿器物边缘细看装饰如何转折，比较桌面与盒器的不同。',.48,.7,2.1]]},
  P040:{name:'平遥推光漆器',subtitle:'在屏风的全貌与细节中，认识漆面与彩绘的关系。',theme:'lacquer',focus:[
    ['屏面的节奏','先看整组屏风，观察各扇之间的构图呼应。',.5,.5,1],
    ['彩绘与漆地','放大屏面中的彩绘和装饰，留意线条与背景的对比。',.48,.46,2.5],
    ['表面与光泽','观察照片保留的高光与明暗，理解推光追求的漆面效果。',.59,.63,2.1]]}
};
const $=id=>document.getElementById(id);
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let host,stage,renderer,scene,camera,room,frames=[],raycaster;
let active=false,project='P017',extras,photos=[],selected=0,focusIndex=-1,detail=false,ended=false;
let workFocused=false,overviewLocked=false,handView='';
let drag=null,animation=0,token=0,hovered=-1,webgl=true,loading=0,failed=0,inspected=new Set();
let detailZoom=1,maxDetailZoom=4,detailPan={x:0,y:0},detailAnchor=null;
let roomStart=0,roomIndex=0,rooms=[],doors=[],collectionKind='all';
const frameFor=index=>frames.find(frame=>frame.mesh.userData.index===index);
const detailColors=['#94733d','#517561','#8d6050','#536e83'];
let curatedPromise,referencePhotos=[],loupeFrame=0,loupeTarget=null,loupeCurrent=null,activeSpot=null,pendingSpot=null,pendingSince=0;
let challenge={active:false,targetId:null,found:[],since:0,progress:0};
const detailImages=new Map();
const textureCache=new Map(),remembered=new Map();
const view={position:new THREE.Vector3(0,1.8,5.2),look:new THREE.Vector3(0,2,-4.5)};
const target={position:new THREE.Vector3(0,1.8,5.2),look:new THREE.Vector3(0,2,-4.5)};
const mouse=new THREE.Vector2();

function mount(){
 if(host)return;
 host=document.createElement('div');host.id='galleryWorkbench';host.className='craft-gallery-workbench';host.hidden=true;
 host.innerHTML='<div class="gallery-exhibition"><div class="gallery-space"><div class="gallery-space-heading"><span id="galleryRoomLabel">数字展厅</span><span id="galleryPosition"></span></div><div id="galleryStage" class="gallery-stage" tabindex="0" role="application" aria-label="沉浸观展，拖动环视，点击作品走近，方向键环视，空格查看细部"><canvas id="galleryCanvas" aria-label="作品照片组成的立体展厅"></canvas><div id="galleryFallback" class="gallery-fallback" hidden><img id="galleryFallbackImage" alt=""></div><div id="galleryDetailView" class="gallery-detail-view" hidden><img id="galleryDetailImage" alt="" draggable="false"><button id="galleryDetailBack" class="gallery-original-label" type="button" aria-label="退出原图细读，退回全景">← 退回全景</button></div><p id="galleryLoading" class="gallery-loading" role="status">正在布置展厅…</p><div class="gallery-reticle" aria-hidden="true"></div><span id="galleryHoverTitle" class="gallery-hover-title" hidden></span></div><div class="gallery-walk-controls" aria-label="展厅视角"><button id="galleryPrevious" type="button">上一件</button><button id="galleryApproach" type="button">走近作品</button><button id="galleryInspect" type="button">放大细读</button><button id="galleryWide" type="button">退回全景</button><button id="galleryNext" type="button">下一件</button></div><div id="galleryDetailControls" class="gallery-detail-controls" hidden><button id="galleryZoomOut" type="button" aria-label="缩小原图">缩小</button><output id="galleryZoomValue">100%</output><button id="galleryZoomIn" type="button" aria-label="放大原图">放大</button><button id="galleryDetailReset" type="button">完整原图</button></div><p id="galleryNavigationHint" class="gallery-navigation-hint">拖动环视 · 点作品走近 · 滚轮向前 / 后退</p></div><aside class="gallery-reading"><p class="gallery-kicker">入境观艺</p><h2 id="galleryCraftTitle"></h2><p id="galleryCraftSubtitle" class="gallery-craft-subtitle"></p><p id="galleryPhotoKind" class="gallery-photo-kind"></p><h3 id="galleryPhotoTitle"></h3><p id="galleryPhotoRelation" class="gallery-photo-relation"></p><div id="galleryFocusList" class="gallery-focus-list" role="group" aria-label="选择观察线索"></div><p id="galleryFocusText" class="gallery-focus-text" role="status"></p><div class="gallery-source"><span id="galleryCredit"></span><a id="gallerySourceLink" target="_blank" rel="noreferrer">原图与来源 ↗</a><a id="galleryLicenseLink" target="_blank" rel="noreferrer">图像许可 ↗</a></div><details class="gallery-process"><summary>看过作品，再读工序</summary><p id="galleryProcessText"></p></details><div class="gallery-session"><p id="gallerySessionStatus">慢慢走近，留一点时间给细节。</p><button id="galleryFinish" type="button" class="outline-button">结束本次观展</button><button id="galleryContinue" type="button" class="text-button" hidden>继续观看</button></div></aside></div><p class="gallery-disclosure">以真实作品与场景图像布展，走近作品，细读纹样与材料。</p>';
 $('experienceView').insertBefore(host,$('experienceView').querySelector('.experience-note'));
 stage=$('galleryStage');
 const halls=document.createElement('nav');halls.id='galleryRooms';halls.className='gallery-room-nav';halls.setAttribute('aria-label','按类型选择展厅');stage.before(halls);
 const workshop=document.createElement('button');workshop.id='galleryWorkshop';workshop.className='primary';workshop.type='button';workshop.textContent='亲手试一段工艺 →';workshop.addEventListener('click',()=>window.CreationFlow?.enterWorkshop());$('galleryFinish').before(workshop);
 const loupe=document.createElement('div');loupe.id='galleryLoupe';loupe.className='gallery-loupe';loupe.hidden=true;
 loupe.innerHTML='<div class="gallery-loupe-heading"><span id="galleryLoupeTitle">光标细读</span><small id="galleryLoupeScale">局部放大</small></div><canvas id="galleryLoupeCanvas" aria-label="光标位置的作品放大细节"></canvas>';
 stage.append(loupe);
 const marker=document.createElement('span');marker.id='galleryDetailMarker';marker.className='gallery-detail-marker';marker.hidden=true;marker.setAttribute('aria-hidden','true');stage.append(marker);
 const list=document.createElement('div');list.id='galleryWorkList';list.className='gallery-work-list';list.setAttribute('role','group');list.setAttribute('aria-label','选择这门技艺的作品');
 host.querySelector('.gallery-walk-controls').before(list);
 const heading=document.createElement('h4');heading.id='galleryDetailHeading';heading.className='gallery-detail-heading';heading.textContent='把光标移到作品上';$('galleryFocusText').before(heading);
 const find=document.createElement('div');find.className='gallery-find-detail';
 find.innerHTML='<button type="button" id="galleryFindDetail">找一处细节</button><p id="galleryChallengeHint" role="status">也可以随光标自在细看。</p><progress id="galleryChallengeProgress" max="900" value="0" aria-label="在正确细节上停留" hidden></progress>';
 $('galleryFocusText').after(find);$('galleryFindDetail').addEventListener('click',startChallenge);
 const interpretation=document.createElement('section');interpretation.id='galleryInterpretation';interpretation.className='gallery-interpretation';interpretation.setAttribute('aria-label','作品细节讲解');
 interpretation.innerHTML='<div class="gallery-interpretation-label"><span id="galleryInterpretationLabel">细节讲解</span><output id="galleryDetailNumber" aria-label="当前细节编号">选一处细节</output></div>';
 $('galleryFocusList').before(interpretation);[$('galleryFocusList'),heading,$('galleryFocusText'),find].forEach(node=>interpretation.append(node));
 const annotations=document.createElement('div');annotations.id='galleryAnnotations';annotations.className='gallery-annotations';annotations.setAttribute('aria-label','作品上有讲解的细节位置');
 annotations.innerHTML='<svg class="gallery-region-svg" aria-hidden="true"><polygon id="galleryRegionOutline" hidden></polygon></svg><div id="galleryHotspotDots"></div><span id="galleryAnnotationHint" class="gallery-annotation-hint">微光处可读细节</span>';stage.append(annotations);
 const references=document.createElement('div');references.id='galleryReferenceLinks';references.className='gallery-reference-links';$('galleryProcessText').after(references);
 bindSceneInput(stage,input,amount=>{if(detail||!webgl)setDetailZoom(detailZoom+amount*.35);else walk(amount*1.5);});
 stage.addEventListener('dblclick',event=>{
  if(!active||event.target.closest('button,a,input,#cameraHandsPanel'))return;
  const image=detail?$('galleryDetailImage'):!webgl?$('galleryFallbackImage'):null;
  const bounds=image?.getBoundingClientRect();
  const overArt=bounds?event.clientX>=bounds.left&&event.clientX<=bounds.right&&event.clientY>=bounds.top&&event.clientY<=bounds.bottom:pick(event)!==null;
  if(!overArt){event.preventDefault();input('cancel',{});wide();save();}
 });
 stage.addEventListener('pointerleave',()=>{if(!drag){setHover(-1);clearLoupe();}});
 stage.addEventListener('keydown',event=>{
  if(!active||event.target.closest('button,a,input'))return;
  const key=event.key.toLowerCase();
  if(['arrowleft','arrowright','arrowup','arrowdown','w','a','s','d',' ','enter','escape'].includes(key))event.preventDefault();
  if(key==='escape'){if(detail)showRoom();else wide();return;}
  if(key===' '){inspect();return;}if(key==='enter'){approach();return;}
  if(!webgl&&!detail&&['arrowleft','arrowright','arrowup','arrowdown','w','a','s','d'].includes(key))inspect();
  if(detail){const amount=35;detailAnchor=null;if(key==='arrowleft'||key==='a')detailPan.x+=amount;if(key==='arrowright'||key==='d')detailPan.x-=amount;if(key==='arrowup'||key==='w')detailPan.y+=amount;if(key==='arrowdown'||key==='s')detailPan.y-=amount;renderDetail();return;}
  if(key==='a'||key==='arrowleft')turn(.12,0);if(key==='d'||key==='arrowright')turn(-.12,0);
  if(key==='w'||key==='arrowup')walk(.5);if(key==='s'||key==='arrowdown')walk(-.5);
 });
 $('galleryPrevious').addEventListener('click',()=>select(selected-1,true));
 $('galleryNext').addEventListener('click',()=>select(selected+1,true));
 $('galleryApproach').addEventListener('click',approach);$('galleryInspect').addEventListener('click',inspect);
 $('galleryWide').addEventListener('click',wide);
 $('galleryDetailBack').addEventListener('click',()=>wide({lockCamera:true}));
 const fullscreen=document.createElement('button');fullscreen.id='galleryFullscreen';fullscreen.type='button';fullscreen.textContent='沉浸全屏';fullscreen.setAttribute('aria-pressed','false');fullscreen.hidden=!host.requestFullscreen;
 $('galleryWide').after(fullscreen);
 const directory=document.createElement('button');directory.id='galleryCollection';directory.type='button';directory.textContent='作品目录';$('galleryWide').after(directory);
 const collection=document.createElement('dialog');collection.id='galleryCollectionDialog';collection.className='gallery-collection-dialog';
 collection.innerHTML='<div class="gallery-collection-heading"><h2 id="galleryCollectionTitle">作品目录</h2><button type="button" id="galleryCollectionClose" aria-label="关闭作品目录">关闭 ×</button></div><p class="gallery-collection-note">作品与相关工艺参照分列；每条保留作者、出处与原始版权说明。</p><div class="gallery-collection-tools"><input type="search" id="galleryCollectionSearch" aria-label="搜索作品、作者、题材" placeholder="搜索作品、作者、题材"><div role="group" aria-label="作品归属"><button type="button" data-collection-kind="all">全部</button><button type="button" data-collection-kind="craft_example">本项目作品</button><button type="button" data-collection-kind="reference">相关参照</button></div></div><p id="galleryCollectionCount" role="status"></p><div id="galleryCollectionGrid" class="gallery-collection-grid"></div>';
 host.append(collection);directory.addEventListener('click',()=>{clearLoupe();collectionKind='all';$('galleryCollectionSearch').value='';renderCollection();collection.showModal();$('galleryCollectionGrid').scrollTop=0;['handCursor','handsPresence'].forEach(id=>{if($(id))collection.append($(id));});});
 collection.addEventListener('close',()=>{['handCursor','handsPresence'].forEach(id=>{if($(id)?.parentElement===collection)document.body.append($(id));});});
 $('galleryCollectionClose').addEventListener('click',()=>collection.close());$('galleryCollectionSearch').addEventListener('input',renderCollection);
 collection.querySelectorAll('[data-collection-kind]').forEach(button=>button.addEventListener('click',()=>{collectionKind=button.dataset.collectionKind;renderCollection();}));
 fullscreen.addEventListener('click',async()=>{
  try{if(document.fullscreenElement===host)await document.exitFullscreen();else await host.requestFullscreen();}
  catch{$('galleryNavigationHint').textContent='当前浏览器未允许全屏，展厅仍可在页面中环视与细读。';}
 });
 document.addEventListener('fullscreenchange',()=>{
  const full=document.fullscreenElement===host;fullscreen.textContent=full?'退出全屏':'沉浸全屏';fullscreen.setAttribute('aria-pressed',String(full));resize();
 });
 $('galleryZoomIn').addEventListener('click',()=>setDetailZoom(detailZoom+.35));
 $('galleryZoomOut').addEventListener('click',()=>setDetailZoom(detailZoom-.35));
 $('galleryDetailReset').addEventListener('click',()=>{detailZoom=1;detailPan={x:0,y:0};detailAnchor=null;renderDetail();});
 $('galleryFinish').addEventListener('click',finish);
 $('galleryContinue').addEventListener('click',()=>{ended=false;updateSession();});
  $('galleryFallbackImage').addEventListener('error',()=>{if(!active)return;$('galleryLoading').hidden=false;$('galleryLoading').textContent='图像暂未载入，请打开原图来源，或返回后重试。';});
 new ResizeObserver(resize).observe(stage);
 document.addEventListener('visibilitychange',()=>{if(document.hidden){drag=null;cancelAnimationFrame(animation);animation=0;}else if(active)queue();});
 window.addEventListener('pagehide',pause);
}
function init(){
 if(renderer||!webgl)return;
 try{
  renderer=new THREE.WebGLRenderer({canvas:$('galleryCanvas'),alpha:false,antialias:true,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.NoToneMapping;raycaster=new THREE.Raycaster();
  scene=new THREE.Scene();scene.background=new THREE.Color('#e5e0d2');scene.fog=new THREE.Fog('#e5e0d2',15,32);
  camera=new THREE.PerspectiveCamera(52,1,.05,60);
  scene.add(new THREE.HemisphereLight(0xfff8ea,0x7d7768,2.4));
  const sun=new THREE.DirectionalLight(0xfff1da,2);sun.position.set(-4,7,4);scene.add(sun);
 }catch(error){
  renderer?.dispose();renderer=null;camera=null;scene=null;raycaster=null;
  webgl=false;$('galleryCanvas').hidden=true;$('galleryFallback').hidden=false;
  $('galleryNavigationHint').textContent='点击放大细读 · 拖动查看局部 · 原图与来源可随时打开';
 }
}
function box(parent,w,h,d,x,y,z,color){
 const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color,roughness:.86}));
 mesh.position.set(x,y,z);parent.add(mesh);return mesh;
}
function clearRoom(){
 doors.forEach(door=>door.material.map?.dispose());doors=[];
 if(room){room.traverse(n=>{n.geometry?.dispose();if(n.material){const materials=Array.isArray(n.material)?n.material:[n.material];materials.forEach(m=>m.dispose());}});scene?.remove(room);}
 room=null;frames=[];
}
function enterRoom(index){
 if(!rooms[index]?.indices.length)return;
 input('cancel',{});showRoom();select(rooms[index].indices[0]);wide({lockCamera:true});save();
 $('galleryNavigationHint').textContent='已进入'+rooms[index].name+'，共 '+rooms[index].indices.length+' 件作品。点墙上的门可继续逛。';
}
function renderRoomNavigation(){
 const nav=$('galleryRooms');if(!nav)return;nav.replaceChildren();nav.hidden=rooms.length<2;
 rooms.forEach((hall,i)=>{const b=document.createElement('button');b.type='button';b.textContent=hall.name+' · '+hall.indices.length+' 件';b.setAttribute('aria-current',i===roomIndex?'page':'false');b.addEventListener('click',()=>enterRoom(i));nav.append(b);});
 $('galleryRoomLabel').textContent=rooms.length?rooms[roomIndex]?.name+' · 第 '+(roomIndex+1)+' / '+rooms.length+' 厅':'作品展厅';
}
function addDoor(destination,x,direction){
 const canvas=document.createElement('canvas');canvas.width=384;canvas.height=768;const c=canvas.getContext('2d');
 c.fillStyle='#655d49';c.fillRect(0,0,384,768);c.strokeStyle='#c5b491';c.lineWidth=16;c.strokeRect(16,16,352,736);
 c.fillStyle='#eee5ce';c.textAlign='center';c.font='28px serif';c.fillText(direction,192,160);c.font='bold 30px serif';
 const name=rooms[destination].name;for(let i=0;i<name.length;i+=6)c.fillText(name.slice(i,i+6),192,260+i/6*44);
 c.font='25px serif';c.fillText(rooms[destination].indices.length+' 件作品',192,420);c.fillText('点击 / 握拳进入 →',192,540);
 c.beginPath();c.arc(325,465,10,0,Math.PI*2);c.fill();
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
 const door=new THREE.Mesh(new THREE.PlaneGeometry(1.65,3.3),new THREE.MeshBasicMaterial({map:texture}));door.position.set(x,1.65,-5.29);door.userData.hall=destination;room.add(door);doors.push(door);
}
function buildRoom(){
 if(!webgl||!scene)return;
 clearRoom();room=new THREE.Group();scene.add(room);
 const theme=profiles[project].theme;
 const wallColor=theme==='lacquer'?'#ddd2bd':theme==='jade'?'#dce1d4':theme==='porcelain'?'#e8e4d9':'#e3ddcf';
 box(room,11,.14,14,0,-.07,.1,'#c9bea8');
 box(room,11,5.5,.16,0,2.75,-5.5,wallColor);
 box(room,.16,5.5,14,-5.5,2.75,.1,wallColor);box(room,.16,5.5,14,5.5,2.75,.1,wallColor);
 // Thin floor joints and the ceiling opening establish a quiet, readable space.
 for(let x=-5;x<=5;x+=1)box(room,.012,.004,14,x,.004,.1,'#b9ad98');
 box(room,11,.035,.12,0,.12,-5.39,'#b1a58e');
 box(room,.12,.035,14,-5.39,.12,.1,'#b1a58e');box(room,.12,.035,14,5.39,.12,.1,'#b1a58e');
 for(let x=-4;x<=4;x+=4){box(room,.065,5.2,.07,x,2.6,-5.38,'#b7aa90');box(room,.65,.035,.25,x,5.15,-4.4,'#eee7d8');}
 // An actual work belongs on the central wall; context photos stay side exhibits.
 const buildToken=token;roomIndex=Math.max(0,rooms.findIndex(h=>h.indices.includes(selected)));const hall=rooms[roomIndex];roomStart=hall?.indices[0]??0;const roomPhotos=(hall?.indices||[]).map(i=>photos[i]);loading=roomPhotos.length;showLoad();
 renderRoomNavigation();
 if(rooms.length>1){addDoor((roomIndex+rooms.length-1)%rooms.length,-3.9,'上一厅');addDoor((roomIndex+1)%rooms.length,3.9,roomIndex===rooms.length-1?'返回首厅':'下一厅');}
 roomPhotos.forEach((photo,i)=>{
  const group=new THREE.Group();group.userData.index=hall.indices[i];
  let location,normal;
  if(i===0){location=new THREE.Vector3(0,2.45,-5.28);normal=new THREE.Vector3(0,0,1);}
  else if(i%2){location=new THREE.Vector3(-5.28,2.25,3.2-(i-1)*2.1);normal=new THREE.Vector3(1,0,0);group.rotation.y=Math.PI/2;}
  else{location=new THREE.Vector3(5.28,2.25,3.2-(i-2)*2.1);normal=new THREE.Vector3(-1,0,0);group.rotation.y=-Math.PI/2;}
  group.position.copy(location);room.add(group);
  const material=new THREE.MeshBasicMaterial({color:'#eee8db'});
  const photoMesh=new THREE.Mesh(new THREE.PlaneGeometry(4,2.6),material);photoMesh.position.z=.062;photoMesh.userData.index=hall.indices[i];group.add(photoMesh);
  const mat=new THREE.Mesh(new THREE.PlaneGeometry(4.16,2.76),new THREE.MeshBasicMaterial({color:'#f4f0e5'}));mat.position.z=.045;group.add(mat);
  const frame=box(group,4.27,2.87,.07,0,0,0,theme==='lacquer'?'#544231':'#71624c');
  const outline=new THREE.LineSegments(new THREE.EdgesGeometry(frame.geometry),new THREE.LineBasicMaterial({color:'#a08b64',transparent:true,opacity:.6}));frame.add(outline);
  box(group,1.15,.15,.04,0,-1.72,.06,'#ede6d7');
  const entry={group,mesh:photoMesh,mat,frame,outline,location,normal,width:4,height:2.6,photo};
  frames.push(entry);loadTexture(photo).then(texture=>{
   if(!active||buildToken!==token||!frames.includes(entry))return;
   loading--;if(!texture)failed++;showLoad();
   if(texture){
    const image=texture.image,ratio=image.naturalWidth/image.naturalHeight;
    const h=Math.min(i===0?2.9:2.5,(i===0?4.8:3.1)/ratio),w=h*ratio;
    entry.width=w;entry.height=h;
    photoMesh.geometry.dispose();photoMesh.geometry=new THREE.PlaneGeometry(w,h);
    mat.geometry.dispose();mat.geometry=new THREE.PlaneGeometry(w+.18,h+.18);
    frame.geometry.dispose();frame.geometry=new THREE.BoxGeometry(w+.3,h+.3,.07);
    outline.geometry.dispose();outline.geometry=new THREE.EdgesGeometry(frame.geometry);
    photoMesh.material.map=texture;photoMesh.material.color.set('#ffffff');photoMesh.material.needsUpdate=true;
   }
   queue();
  });
 });
}
function loadTexture(photo){
 const cached=textureCache.get(photo.file);if(cached){textureCache.delete(photo.file);textureCache.set(photo.file,cached);return cached;}
 const pending=new Promise(resolve=>{
  new THREE.TextureLoader().load(photo.file,texture=>{
   texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=renderer?.capabilities.getMaxAnisotropy()||1;
   resolve(texture);
  },undefined,()=>resolve(null));
 });
 textureCache.set(photo.file,pending);
 // Keep the current room crisp without accumulating every project on the GPU.
 while(textureCache.size>16){const key=[...textureCache.keys()].find(candidate=>!(rooms[roomIndex]?.indices||[]).some(i=>photos[i].file===candidate));if(!key)break;const old=textureCache.get(key);textureCache.delete(key);old.then(texture=>texture?.dispose());}
 pending.then(texture=>{if(!texture&&textureCache.get(photo.file)===pending)textureCache.delete(photo.file);});
 return pending;
}
function showLoad(){
 if(!host)return;const el=$('galleryLoading');
 el.hidden=loading===0&&failed===0;el.textContent=loading?'正在布置展厅…':failed?'部分图像暂未载入，可打开原图来源。':'';
}
function setView(position,look,instant=false){
 target.position.copy(position);target.look.copy(look);
 if(instant||reduced.matches){view.position.copy(position);view.look.copy(look);}
 queue();
}
function limitRoom(){target.position.x=clamp(target.position.x,-4.6,4.6);target.position.z=clamp(target.position.z,-4.5,6.5);target.position.y=clamp(target.position.y,1,3.7);}
function updateNavigationHint(){
 const hint=$('galleryNavigationHint');
 let text=detail?(detailZoom>=maxDetailZoom-.001?'已到原图清晰度上限 · 拖动查看局部 · 退回全景返回展厅':'原图细读 · 拖动平移 · 滚轮缩放 · 退回全景返回展厅')
  :workFocused?'悬停作品细看 · 放大位置与讲解跟随光标'
  :webgl?'拖动环视 · 点作品走近 · 双击空白回到主视角':'悬停作品放大细节 · 双击空白回到主视角';
 if((workFocused||overviewLocked)&&window.CameraHands?.active){
  text=handView==='arming'?(detail?'双掌停稳，正在返回全景…':'双掌停稳，正在解锁视角…')
   :handView==='unlocked'?(webgl?'双掌同向移动可转视角 · 放下一只手锁定':'已回到作品全貌 · 握拳选择下方作品')
   :detail?'单掌找细节 · 双掌停稳返回全景'
   :workFocused?'视角已锁定 · 再握拳看原图 · 双掌停稳可转视角':'全景已锁定 · 双掌停稳可转视角 · 握拳走近作品';
 }
 if(hint.textContent!==text)hint.textContent=text;
}
function setHandView(mode){handView=mode;if(active&&photos.length)updateNavigationHint();}
function wide({lockCamera=false}={}){
 clearLoupe();
 workFocused=false;overviewLocked=lockCamera;handView='';detail=false;focusIndex=-1;detailZoom=1;detailPan={x:0,y:0};detailAnchor=null;
 $('galleryDetailView').hidden=true;$('galleryDetailControls').hidden=true;
 updateNavigationHint();
 setView(new THREE.Vector3(0,1.8,5.2),new THREE.Vector3(0,2,-5.2),lockCamera);
 updateFocusButtons();updateSession();setHover(-1);
}
function approach(){
 if(!active)return;
 clearLoupe();
 if(!webgl){inspect();return;}
 detail=false;$('galleryDetailView').hidden=true;$('galleryDetailControls').hidden=true;
 const frame=frameFor(selected);if(!frame)return;
 workFocused=true;handView='';
 const distance=frameDistance(frame,1.08);
 const position=frame.location.clone().addScaledVector(frame.normal,distance);position.y=frame.location.y;
 setView(position,frame.location);
 updateNavigationHint();
 inspected.add(photos[selected].id);updateSession();
}
function frameDistance(frame,margin){
 const b=stage.getBoundingClientRect(),aspect=Math.max(.3,b.width/Math.max(1,b.height)),tan=Math.tan(THREE.MathUtils.degToRad(52/2));
 return Math.max((frame.height+.3)/(2*tan),(frame.width+.3)/(2*tan*aspect))*margin;
}
function inspect(focus=null){
 if(!active||!photos[selected])return;
 if(!Array.isArray(focus))focus=null;
 workFocused=true;handView='';detail=true;$('galleryDetailView').hidden=false;$('galleryDetailControls').hidden=false;
 clearLoupe();
 const image=$('galleryDetailImage');image.src=detailFile(photos[selected]);image.alt=photos[selected].title+' · 原图细读';
 if(!image.complete){$('galleryLoading').hidden=false;$('galleryLoading').textContent='正在打开清晰原图…';}
 const inspectToken=token,photoId=photos[selected].id;
 image.onerror=()=>{if(active&&inspectToken===token&&photos[selected]?.id===photoId){$('galleryLoading').hidden=false;$('galleryLoading').textContent='原图暂未载入，请查看来源链接。';}};
 image.onload=()=>{if(active&&detail&&inspectToken===token&&photos[selected]?.id===photoId){showLoad();renderDetail();}};
 if(focus){detailZoom=focus[4];detailAnchor={x:focus[2],y:focus[3]};}
 else{detailZoom=1.8;detailPan={x:0,y:0};detailAnchor=null;}
 renderDetail();inspected.add(photos[selected].id);updateSession();
}
function showRoom(){detail=false;handView='';$('galleryDetailView').hidden=true;$('galleryDetailControls').hidden=true;updateNavigationHint();queue();updateSession();}
function renderDetail(){
 const b=stage.getBoundingClientRect(),image=$('galleryDetailImage'),width=image.naturalWidth||b.width,height=image.naturalHeight||b.height;
 const fit=Math.min(1,b.width/width,b.height/height),displayWidth=width*fit,displayHeight=height*fit;
 image.style.width=displayWidth+'px';image.style.height=displayHeight+'px';image.style.maxWidth='none';image.style.maxHeight='none';
 const knownResolution=image.complete&&image.naturalWidth>0&&image.naturalHeight>0;
 maxDetailZoom=knownResolution?Math.max(1,Math.min(4,1/Math.max(.001,fit))):4;
 detailZoom=clamp(Number.isFinite(detailZoom)?detailZoom:1,1,maxDetailZoom);
 if(detailAnchor){detailPan.x=(.5-detailAnchor.x)*displayWidth*detailZoom;detailPan.y=(.5-detailAnchor.y)*displayHeight*detailZoom;}
 const limitX=Math.max(0,(displayWidth*detailZoom-b.width)/2),limitY=Math.max(0,(displayHeight*detailZoom-b.height)/2);
 detailPan.x=clamp(detailPan.x,-limitX,limitX);detailPan.y=clamp(detailPan.y,-limitY,limitY);
 $('galleryDetailImage').style.transform='translate('+detailPan.x+'px,'+detailPan.y+'px) scale('+detailZoom+')';
 const atLimit=detailZoom>=maxDetailZoom-.001;
 $('galleryZoomValue').textContent=Math.round(detailZoom*100)+'%'+(atLimit?' · 原图上限':'');
 $('galleryZoomValue').title='原图 '+Math.round(width)+' × '+Math.round(height)+' 像素；达到原始像素大小后停止放大。';
 $('galleryZoomOut').disabled=detailZoom<=1;$('galleryZoomIn').disabled=atLimit;
 updateNavigationHint();
 renderAnnotations();
}
function setDetailZoom(value){if(!detail)inspect();detailZoom=clamp(value,1,4);renderDetail();}
function select(index,close=false){
 if(!photos.length)return;selected=clamp(index,0,photos.length-1);focusIndex=-1;ended=false;
 const nextRoom=rooms.findIndex(h=>h.indices.includes(selected));if(nextRoom!==roomIndex){roomIndex=nextRoom;if(webgl)buildRoom();}renderRoomNavigation();
 clearLoupe();resetChallenge();renderCaption();renderWorks();updateFocusButtons();if(detail)inspect();else if(close)approach();queue();save();
}
function sourceUrl(photo){
 const raw=photo.sourceUrl||(photo.commonsTitle?'https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(photo.commonsTitle):'');
 try{const url=new URL(raw);return ['https:','http:'].includes(url.protocol)?url.href:'';}catch{return '';}
}
function loadCuratedWorks(){
 if(!curatedPromise)curatedPromise=fetch('craft-gallery-works.json').then(response=>response.ok?response.json():null).catch(()=>null);
 return curatedPromise;
}
function normalizeWorks(rows){
 return (Array.isArray(rows)?rows:[]).filter(work=>work&&typeof work.id==='string'&&typeof work.title==='string'&&typeof work.file==='string').map(work=>({
  ...work,hotspots:(Array.isArray(work.hotspots)?work.hotspots:[]).filter(spot=>spot&&Number.isFinite(spot.x)&&Number.isFinite(spot.y)&&spot.x>=0&&spot.x<=1&&spot.y>=0&&spot.y<=1&&typeof spot.title==='string'&&typeof spot.body==='string').map((spot,i)=>({...spot,id:String(spot.id||'detail-'+i),r:clamp(Number(spot.r)||.13,.035,.5)}))
 }));
}
function hotspotsFor(photo=photos[selected]){
 if(!photo)return [];
 if(photo?.hotspots?.length)return photo.hotspots;
 // Observation prompts supplement unannotated photos without inventing object-specific facts.
 return [
  {id:'composition',x:.5,y:.45,r:.18,title:'构图与形态',body:photo.relation||profiles[project].subtitle},
  {id:'surface',x:.38,y:.6,r:.13,title:'表面与纹理',body:'观察这一带的线条、色彩与明暗变化，再与周围区域对照。这是观察引导；材质与技法的判断请结合原图来源。'},
  {id:'rhythm',x:.64,y:.38,r:.13,title:'疏密与留白',body:'从局部退回全貌，比较线条和色块的疏密，以及它们与留白的关系。点击此点可打开原图细看。'}
 ];
}
function detailFile(photo){return photo.detailFile||(photo.id==='PH129'?'images/creation/p017-woodcarving-detail.webp':photo.file);}
function detailImage(photo){
 const key=detailFile(photo);let image=detailImages.get(key);
 if(image){detailImages.delete(key);detailImages.set(key,image);return image;}
 image=new Image();image.decoding='async';image.src=key;image.onload=()=>{if(active&&loupeTarget?.index!==undefined&&detailFile(photos[loupeTarget.index])===key)queueLoupe();};
 detailImages.set(key,image);
 while(detailImages.size>4){const first=detailImages.keys().next().value;if(first===key)break;detailImages.delete(first);}
 return image;
}
function renderWorks(){
 $('galleryCollection').textContent='作品目录 · '+photos.length;
 const list=$('galleryWorkList');list.replaceChildren();
 photos.forEach((photo,i)=>{
  const button=document.createElement('button');button.type='button';button.dataset.galleryWork=photo.id;button.setAttribute('aria-label','观看作品：'+photo.title);button.setAttribute('aria-current',String(i===selected));
  const image=new Image();image.src=photo.file;image.alt='';image.loading='lazy';
  const title=document.createElement('span');title.textContent=photo.title;
  button.append(image,title);button.addEventListener('click',()=>select(i,true));list.append(button);
 });
}
function renderCollection(){
 const query=$('galleryCollectionSearch').value.trim().toLowerCase();
 $('galleryCollectionTitle').textContent=profiles[project].name+' · 作品目录';
 const filtered=photos.map((photo,index)=>({photo,index})).filter(({photo})=>{
  const kind=photo.kind||extras.photoLinkTypes?.[photo.id];
  return (collectionKind==='all'||collectionKind==='craft_example'&&kind==='craft_example'||collectionKind==='reference'&&kind!=='craft_example')&&[photo.title,photo.credit,photo.relation].join(' ').toLowerCase().includes(query);
 });
 const originals=photos.filter(photo=>(photo.kind||extras.photoLinkTypes?.[photo.id])==='craft_example').length;
 $('galleryCollectionCount').textContent='共收录 '+photos.length+' 项 · 本工艺作品 '+originals+' 项 · 当前显示 '+filtered.length+' 项';
 host.querySelectorAll('[data-collection-kind]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.collectionKind===collectionKind)));
 const grid=$('galleryCollectionGrid');grid.replaceChildren();
 filtered.forEach(({photo,index})=>{
  const button=document.createElement('button');button.type='button';button.className='gallery-collection-card';button.dataset.collectionWork=photo.id;
  const image=new Image();image.src=photo.file;image.alt='';image.loading='lazy';
  const title=document.createElement('strong');title.textContent=photo.title;
  const kind=document.createElement('small');kind.textContent=({craft_example:'本工艺作品',material_application:'材料应用作品'})[photo.kind||extras.photoLinkTypes?.[photo.id]]||'相关工艺参照';
  const credit=document.createElement('span');credit.textContent=photo.credit||'署名见原始出处';
  button.append(image,kind,title,credit);button.addEventListener('click',()=>{select(index,true);$('galleryCollectionDialog').close();});grid.append(button);
 });
 if(!filtered.length){const empty=document.createElement('p');empty.textContent='没有匹配的作品，试试其他题材或作者。';grid.append(empty);}
}
function resetChallenge(){
 challenge={active:false,targetId:null,found:[],since:0,progress:0};
 $('galleryChallengeHint').textContent='在作品上悬停，放大与讲解会跟随光标。';
 $('galleryFindDetail').textContent='找一处细节';$('galleryChallengeProgress').hidden=true;
}
function startChallenge(){
 const spots=hotspotsFor(),next=spots.find(spot=>!challenge.found.includes(photos[selected].id+':'+spot.id));
 if(!next){resetChallenge();$('galleryChallengeHint').textContent='这件作品的观察线索都找到了。也可以换一件作品继续细看。';return;}
 challenge.active=true;challenge.targetId=next.id;challenge.since=0;challenge.progress=0;
 $('galleryFindDetail').textContent='换一处线索';$('galleryChallengeHint').textContent=next.clue||'找到「'+next.title+'」，让光标在那处稍作停留。';
 $('galleryChallengeProgress').hidden=false;$('galleryChallengeProgress').value=0;
 queueLoupe();
}
function clearLoupe(){
 cancelAnimationFrame(loupeFrame);loupeFrame=0;loupeTarget=null;loupeCurrent=null;pendingSpot=null;activeSpot=null;
 if(!host)return;$('galleryLoupe').hidden=true;$('galleryDetailMarker').hidden=true;host.dataset.galleryHover='false';
 challenge.since=0;challenge.progress=0;if($('galleryChallengeProgress'))$('galleryChallengeProgress').value=0;
}
function hover(point){
 if(!photos.length){clearLoupe();return;}
 if(!point){clearLoupe();return;}
 if(!active||drag||!Number.isFinite(point.clientX)||!Number.isFinite(point.clientY))return;
 const control=document.elementFromPoint(point.clientX,point.clientY)?.closest('button,a,input,#cameraHandsPanel');
 if(control&&!control.matches('[data-detail-spot]')){clearLoupe();return;}
 const b=stage.getBoundingClientRect();
 if(point.clientX<b.left||point.clientX>b.right||point.clientY<b.top||point.clientY>b.bottom){clearLoupe();return;}
 let mapped,index=selected;
 if(detail){
  const image=$('galleryDetailImage');mapped=photoPoint(point,b,image.naturalWidth,image.naturalHeight,detailZoom,detailPan);
 }else if(!webgl){
  const image=$('galleryFallbackImage');const fit=Math.min(b.width/(image.naturalWidth||1),b.height/(image.naturalHeight||1));
  mapped=photoPoint(point,b,(image.naturalWidth||b.width)*fit,(image.naturalHeight||b.height)*fit);
 }else{
  const hit=pickHit(point);if(hit?.object.userData.hall!==undefined){setHover(-1);clearLoupe();return;}if(hit){index=hit.object.userData.index;mapped={x:hit.uv.x,y:1-hit.uv.y,displayWidth:projectedWidth(frameFor(index))};}
 }
 if(!mapped||point.pointerType==='camera'&&workFocused&&index!==selected){setHover(-1);clearLoupe();return;}
 if(index!==selected){selected=index;focusIndex=-1;renderCaption();renderWorks();}
 setHover(index);loupeTarget={...mapped,index,clientX:point.clientX,clientY:point.clientY};
 if(!loupeCurrent||loupeCurrent.index!==index)loupeCurrent={...loupeTarget};
 const marker=$('galleryDetailMarker');marker.hidden=false;marker.style.left=point.clientX-b.left+'px';marker.style.top=point.clientY-b.top+'px';
 $('galleryLoupe').hidden=false;
 host.dataset.galleryHover='true';detailImage(photos[index]);queueLoupe();
}
function projectedWidth(frame){
 if(!frame||!camera)return stage.clientWidth;
 frame.mesh.updateWorldMatrix(true,false);
 const left=new THREE.Vector3(-frame.width/2,0,0).applyMatrix4(frame.mesh.matrixWorld).project(camera);
 const right=new THREE.Vector3(frame.width/2,0,0).applyMatrix4(frame.mesh.matrixWorld).project(camera);
 return Math.max(80,Math.abs(right.x-left.x)*stage.clientWidth/2);
}
function queueLoupe(){if(active&&loupeTarget&&!loupeFrame)loupeFrame=requestAnimationFrame(renderLoupe);}
function renderLoupe(now){
 loupeFrame=0;if(!active||!loupeTarget)return;
 const target=loupeTarget,photo=photos[target.index];if(!photo)return;
 const weight=reduced.matches?1:.24;
 loupeCurrent.x+=(target.x-loupeCurrent.x)*weight;loupeCurrent.y+=(target.y-loupeCurrent.y)*weight;loupeCurrent.displayWidth=target.displayWidth;
 const spots=hotspotsFor(photo),candidate=hotspotAt(spots,target,activeSpot?.id);
 if(candidate?.id!==pendingSpot?.id){pendingSpot=candidate;pendingSince=now;}
 if(candidate?.id!==activeSpot?.id&&now-pendingSince>=110){
  activeSpot=candidate;focusIndex=activeSpot?spots.findIndex(spot=>spot.id===activeSpot.id):-1;
  $('galleryDetailHeading').textContent=activeSpot?.title||'随光标，读一处细节';
  $('galleryFocusText').textContent=activeSpot?.body||'这里保留作品原貌。沿着可见纹样、轮廓与材料肌理移动，寻找标出的观察线索。';
  updateFocusButtons();
 }
 $('galleryLoupeTitle').textContent=activeSpot?.title||'光标所在的细节';
 const canvas=$('galleryLoupeCanvas'),b=canvas.getBoundingClientRect(),image=detailImage(photo),ratio=Math.min(2,devicePixelRatio||1);
 const w=Math.max(100,b.width),h=Math.max(70,b.height);
 if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);}
 const c=canvas.getContext('2d');c.setTransform(ratio,0,0,ratio,0,0);c.clearRect(0,0,w,h);
 if(image.complete&&image.naturalWidth){
  const crop=detailCrop(image.naturalWidth,image.naturalHeight,w,h,target.displayWidth,loupeCurrent.x,loupeCurrent.y,3);
  c.drawImage(image,crop.x,crop.y,crop.width,crop.height,0,0,w,h);
  $('galleryLoupeScale').textContent='随光标放大';inspected.add(photo.id);
 }else{
  const preview=frameFor(target.index)?.mesh.material.map?.image||$('galleryFallbackImage');
  if(preview?.naturalWidth){const crop=detailCrop(preview.naturalWidth,preview.naturalHeight,w,h,target.displayWidth,loupeCurrent.x,loupeCurrent.y,3);c.drawImage(preview,crop.x,crop.y,crop.width,crop.height,0,0,w,h);}
  $('galleryLoupeScale').textContent='清晰图载入中…';
 }
 if(challenge.active){
  const correct=hotspotAt(spots,target)?.id===challenge.targetId;
  if(correct){if(!challenge.since)challenge.since=now;challenge.progress=clamp((now-challenge.since)/900,0,1);}
  else{challenge.since=0;challenge.progress=0;}
  $('galleryChallengeProgress').value=challenge.progress*900;
  if(challenge.progress===1){
   const spot=spots.find(item=>item.id===challenge.targetId);challenge.active=false;challenge.found.push(photo.id+':'+spot.id);
   $('galleryChallengeHint').textContent='找到了 · '+spot.title+'。'+spot.body;$('galleryFindDetail').textContent='再找一处';$('galleryChallengeProgress').hidden=true;
   updateSession();
  }
 }
 const moving=Math.abs(loupeCurrent.x-target.x)+Math.abs(loupeCurrent.y-target.y)>.00015;
 if(moving||challenge.active||candidate?.id!==activeSpot?.id||!image.complete)queueLoupe();
}
function renderCaption(){
 const photo=photos[selected],profile=profiles[project];if(!photo)return;
 $('galleryCraftTitle').textContent=profile.name;$('galleryCraftSubtitle').textContent=profile.subtitle;
 const type=photo.kind||extras.photoLinkTypes?.[photo.id];
 $('galleryPhotoKind').textContent=({craft_example:'作品实例',material_application:'材料应用作品',type_reference:'同类作品参照',category_reference:'同类作品参照'})[type]||photo.workType||'作品 / 同类器物参照';
 $('galleryPhotoTitle').textContent=photo.title;$('galleryPhotoRelation').textContent=photo.relation||'图像与具体项目的关系以原始资料为准。';
 $('galleryCredit').textContent=(photo.credit||'摄影署名见来源')+' · '+(photo.license||'许可见来源')+(photo.id==='PH129'?' · 图像经尺寸适配':'');
 const url=sourceUrl(photo);$('gallerySourceLink').hidden=!url;if(url)$('gallerySourceLink').href=url;
 let license='';try{const parsed=new URL(photo.licenseUrl);if(['https:','http:'].includes(parsed.protocol))license=parsed.href;}catch{}
 $('galleryLicenseLink').hidden=!license;$('galleryLicenseLink').textContent=/^CC|public domain|公有领域/i.test(photo.license||'')?'图像许可 ↗':'版权与出处 ↗';if(license)$('galleryLicenseLink').href=license;
 $('galleryPosition').textContent=String(selected+1).padStart(2,'0')+' / '+String(photos.length).padStart(2,'0');
 $('galleryPrevious').disabled=selected===0;$('galleryNext').disabled=selected===photos.length-1;
 $('galleryFallbackImage').src=photo.file;$('galleryFallbackImage').alt=photo.title;
 const list=$('galleryFocusList');list.replaceChildren();
 hotspotsFor(photo).forEach((spot,i)=>{const button=document.createElement('button');button.type='button';button.dataset.galleryFocus=i;button.textContent=(photo.hotspots?.length?String(i+1).padStart(2,'0')+' ':'')+spot.title;button.style.setProperty('--detail-color',detailColors[i%detailColors.length]);button.setAttribute('aria-pressed','false');button.addEventListener('pointerenter',()=>revealSpot(i));button.addEventListener('focus',()=>revealSpot(i));button.addEventListener('click',()=>focusOn(i));list.append(button);});
 $('galleryDetailHeading').textContent='把光标移到作品上';
 $('galleryFocusText').textContent=photo.hotspots?.length?'悬停微光点查看说明，点击走近细节。':photo.relation||'微光点提供观察引导；悬停查看，点击放大原图。';
 renderAnnotationDots();updateFocusButtons();
 $('galleryWorkList').querySelectorAll('button').forEach((button,i)=>button.setAttribute('aria-current',String(i===selected)));
 const data=window.MATERIAL_DATA?.projects.find(p=>p.id===project);
 $('galleryProcessText').textContent=(data?.techniques||[]).join(' → ')+'。'+(project==='P038'?'脱胎结构需结合工序理解，不能只凭外观照片判断。':'这里以作品与资料观察这些工序留下的痕迹，不代替真实工艺训练。');
 const references=$('galleryReferenceLinks');references.replaceChildren();
 referencePhotos.forEach(photo=>{const url=sourceUrl(photo);if(!url)return;const link=document.createElement('a');link.href=url;link.target='_blank';link.rel='noreferrer';link.textContent=photo.title+' · 工序 / 场景参照 ↗';references.append(link);});
 updateSession();
}
function focusOn(index){
 const spot=hotspotsFor()[index];if(!spot)return;
 focusIndex=index;inspect([spot.title,spot.body,spot.x,spot.y,clamp(spot.zoom||.55/(spot.r||.13),1.8,4)]);
 $('galleryDetailHeading').textContent=spot.title;$('galleryFocusText').textContent=spot.body;updateFocusButtons();
 updateSession();
}
function revealSpot(index){
 const spot=hotspotsFor()[index];if(!spot)return;
 focusIndex=index;$('galleryDetailHeading').textContent=spot.title;$('galleryFocusText').textContent=spot.body;updateFocusButtons();
}
function updateFocusButtons(){
 $('galleryFocusList').querySelectorAll('button').forEach((n,i)=>n.setAttribute('aria-pressed',String(i===focusIndex)));
 $('galleryHotspotDots').querySelectorAll('button').forEach((n,i)=>n.setAttribute('aria-pressed',String(i===focusIndex)));
 const regional=Boolean(photos[selected]?.hotspots?.length);
 $('galleryInterpretationLabel').textContent=regional?'细节讲解':'作品导读';
 $('galleryDetailNumber').textContent=regional?(focusIndex>=0?String(focusIndex+1).padStart(2,'0')+' / '+String(hotspotsFor().length).padStart(2,'0'):'选一处高亮点'):'全貌与出处';
 $('galleryInterpretation').style.setProperty('--detail-color',detailColors[Math.max(0,focusIndex)%detailColors.length]);
 renderAnnotations();
}
function renderAnnotationDots(){
 const holder=$('galleryHotspotDots');holder.replaceChildren();
 hotspotsFor().forEach((spot,index)=>{
  const dot=document.createElement('button');dot.type='button';dot.className='gallery-hotspot-dot';dot.dataset.detailSpot=index;dot.style.setProperty('--detail-color',detailColors[index%detailColors.length]);dot.setAttribute('aria-label','细节 '+(index+1)+'：'+spot.title);dot.title=spot.title;
  dot.addEventListener('pointerenter',()=>{clearLoupe();revealSpot(index);});dot.addEventListener('focus',()=>revealSpot(index));dot.addEventListener('click',()=>focusOn(index));holder.append(dot);
 });
 renderAnnotations();
}
function annotationPoint(x,y){
 const b=stage.getBoundingClientRect();
 if(detail){
  const image=$('galleryDetailImage');if(!image.complete||!image.naturalWidth)return null;
  const rect=image.getBoundingClientRect();return{x:rect.left-b.left+x*rect.width,y:rect.top-b.top+y*rect.height};
 }
 if(!webgl){
  const image=$('galleryFallbackImage');if(!image.naturalWidth)return null;
  const fit=Math.min(b.width/image.naturalWidth,b.height/image.naturalHeight),w=image.naturalWidth*fit,h=image.naturalHeight*fit;
  return{x:(b.width-w)/2+x*w,y:(b.height-h)/2+y*h};
 }
 const frame=frameFor(selected);if(!frame||!camera)return null;
 frame.mesh.updateWorldMatrix(true,false);
 const point=new THREE.Vector3((x-.5)*frame.width,(.5-y)*frame.height,.003).applyMatrix4(frame.mesh.matrixWorld);
 const direction=camera.position.clone().sub(frame.location);if(direction.dot(frame.normal)<=0)return null;
 point.project(camera);if(point.z< -1||point.z>1)return null;
 return{x:(point.x+1)*b.width/2,y:(1-point.y)*b.height/2};
}
function renderAnnotations(){
 if(!$('galleryAnnotations'))return;
 const spots=hotspotsFor(),b=stage.getBoundingClientRect();let visible=0;
 $('galleryHotspotDots').querySelectorAll('button').forEach((dot,index)=>{
  const spot=spots[index],p=spot?annotationPoint(spot.x,spot.y):null;
  dot.hidden=!p||p.x<13||p.x>b.width-13||p.y<13||p.y>b.height-13;
  if(!dot.hidden){dot.style.left=p.x+'px';dot.style.top=p.y+'px';visible++;}
 });
 $('galleryAnnotationHint').hidden=!visible;
 const outline=$('galleryRegionOutline'),spot=spots[focusIndex];outline.setAttribute('hidden','');
 if(!spot)return;
 const rx=spot.rx||spot.r||.13,ry=spot.ry||spot.r||.13;
 const corners=[[spot.x-rx,spot.y-ry],[spot.x+rx,spot.y-ry],[spot.x+rx,spot.y+ry],[spot.x-rx,spot.y+ry]].map(([x,y])=>annotationPoint(clamp(x,0,1),clamp(y,0,1)));
 if(corners.some(p=>!p))return;
 outline.removeAttribute('hidden');outline.setAttribute('points',corners.map(p=>p.x+','+p.y).join(' '));outline.style.setProperty('--detail-color',detailColors[focusIndex%detailColors.length]);
}
function updateSession(){
 if(!host)return;
 $('galleryFinish').hidden=ended;$('galleryContinue').hidden=!ended;
 $('gallerySessionStatus').textContent=ended?'本次观展已收好，停在「'+(photos[selected]?.title||profiles[project].name)+'」。':inspected.size?'已细看 '+inspected.size+' 幅图像，继续寻找材料与工序的线索。':'慢慢走近，留一点时间给细节。';
 host.dataset.galleryEnded=String(ended);host.dataset.galleryDetail=String(detail);host.dataset.project=project;host.dataset.gallerySelected=photos[selected]?.id||'';
 save();
}
function finish(){
 if(!active)return;drag=null;clearLoupe();challenge.active=false;ended=true;updateSession();save();
 return {title:profiles[project].name+' · 观展收卷',message:(inspected.size?'这次已走近 '+inspected.size+' 幅图像。':'这次停在展厅全景。')+'当前位置「'+(photos[selected]?.title||profiles[project].name)+'」已保留，可以随时回来继续细看。',project,photoId:photos[selected]?.id,inspected:inspected.size,detail};
}
function save(){if(!host)return;remembered.set(project,{selected,focusIndex,detail,detailZoom,detailPan:{...detailPan},detailAnchor:detailAnchor?{...detailAnchor}:null,position:target.position.toArray(),look:target.look.toArray(),inspected:[...inspected]});}
function resize(){
 if(!active)return;const b=stage.getBoundingClientRect();if(!b.width||!b.height)return;
 if(webgl&&renderer&&camera){renderer.setSize(b.width,b.height,false);camera.aspect=b.width/b.height;camera.updateProjectionMatrix();queue();}
 if(detail)renderDetail();
}
function render(){
 if(!active||!webgl||!renderer||!camera||!scene||document.hidden)return;
 camera.position.copy(view.position);camera.lookAt(view.look);renderer.render(scene,camera);renderAnnotations();
}
function queue(){
 if(!active||!webgl||animation||document.hidden)return;
 animation=requestAnimationFrame(animate);
}
function animate(){
 animation=0;if(!active||document.hidden)return;
 const moving=view.position.distanceToSquared(target.position)>.00002||view.look.distanceToSquared(target.look)>.00002;
 if(reduced.matches){view.position.copy(target.position);view.look.copy(target.look);}
 else{view.position.lerp(target.position,.16);view.look.lerp(target.look,.16);}
 render();if(moving&&!reduced.matches)queue();
}
function pick(point){
 return pickHit(point)?.object.userData.index??null;
}
function cameraSelection(point){
 if(!active)return null;
 const hit=!detail&&webgl?pickHit(point):null;
 if(hit?.object.userData.hall!==undefined){const destination=hit.object.userData.hall;return {label:'进入'+rooms[destination].name,activate(){if(!active||detail)return false;enterRoom(destination);return true;}};}
 const index=detail||!webgl?selected:hit?.object.userData.index,photo=photos[index];
 if(!photo)return null;
 if(!detail&&(!workFocused||index!==selected)){
  return {label:photo.title,activate(){if(!active||photos[index]!==photo||detail)return false;select(index,true);return true;}};
 }
 const image=$('galleryDetailImage');
 const mapped=detail?photoPoint(point,stage.getBoundingClientRect(),image.naturalWidth,image.naturalHeight,detailZoom,detailPan)
  :hit?{x:hit.uv.x,y:1-hit.uv.y}:null;
 if(!mapped)return null;
 const spots=hotspotsFor(photo),spot=hotspotAt(spots,mapped);
 return {label:spot?'细节 · '+spot.title:'原图细读',activate(){
  if(!active||photos[selected]!==photo)return false;
  if(spot)focusOn(spots.indexOf(spot));
  else{
   if(!detail)inspect();else clearLoupe();
   detailAnchor={x:mapped.x,y:mapped.y};
   setDetailZoom(Math.max(1.8,detailZoom));save();
  }
  return true;
 }};
}
function pickHit(point){
 if(!webgl||!renderer||!camera||!raycaster)return null;
 const b=stage.getBoundingClientRect();mouse.set((point.clientX-b.left)/b.width*2-1,-(point.clientY-b.top)/b.height*2+1);
 raycaster.setFromCamera(mouse,camera);return raycaster.intersectObjects([...frames.map(frame=>frame.mesh),...doors],false)[0]||null;
}
function setHover(index){
 if(hovered===index)return;hovered=index;
 frames.forEach(frame=>frame.outline.material.color.set(frame.mesh.userData.index===index?'#d3ab61':'#a08b64'));
 $('galleryHoverTitle').hidden=index<0;
 if(index>=0)$('galleryHoverTitle').textContent=photos[index].title+' · 悬停细看 / 点此走近';
 stage.classList.toggle('over-artwork',index>=0);queue();
}
function turn(yaw,pitch,instant=false){
 const direction=target.look.clone().sub(target.position),radius=direction.length(),spherical=new THREE.Spherical().setFromVector3(direction);
 spherical.theta+=yaw;spherical.phi=clamp(spherical.phi+pitch,.55,2.3);
 direction.setFromSpherical(spherical);target.look.copy(target.position).add(direction.setLength(radius));
 if(instant){view.look.copy(target.look);render();}
 else queue();
}
function cameraExitDetail(){
 if(!active||!detail)return false;
 wide({lockCamera:true});return true;
}
function cameraLook(dx,dy,dual=false){
 if(active&&webgl&&!detail&&!drag&&(dual||!workFocused&&!overviewLocked))turn(-dx*.0055,-dy*.0045,true);
}
function walk(distance){
 const direction=target.look.clone().sub(target.position);direction.y=0;direction.normalize();target.position.addScaledVector(direction,distance);target.look.addScaledVector(direction,distance);limitRoom();queue();
}
function input(phase,event){
 if(!active||!photos.length)return;
 if(phase==='cancel'){drag=null;setHover(-1);clearLoupe();return;}
 if(phase==='down'){
  clearLoupe();
  if(!webgl&&!detail)inspect();
  drag={x:event.clientX,y:event.clientY,lastX:event.clientX,lastY:event.clientY,moved:false,hit:detail?null:pick(event),hall:detail?undefined:pickHit(event)?.object.userData.hall,pan:{...detailPan}};
  return;
 }
 if(phase==='move'){
  if(!drag){hover(event);return;}
  const dx=event.clientX-drag.lastX,dy=event.clientY-drag.lastY;
  drag.moved ||= Math.hypot(event.clientX-drag.x,event.clientY-drag.y)>6;
  if(detail){detailAnchor=null;detailPan.x=drag.pan.x+event.clientX-drag.x;detailPan.y=drag.pan.y+event.clientY-drag.y;renderDetail();}
  else turn(-dx*.0055,-dy*.0045);
  drag.lastX=event.clientX;drag.lastY=event.clientY;return;
 }
 if(phase==='up'&&drag){
  const current=drag;drag=null;
  if(!current.moved&&current.hall!==undefined){enterRoom(current.hall);return;}
  if(!current.moved&&current.hit!==null){select(current.hit);approach();}
  if(event.pointerType==='touch'||event.pointerType==='camera')hover(event);
  save();
 }
}
async function open(id,archive){
 mount();active=true;host.hidden=false;host.dataset.galleryReady='false';project=id;extras=archive;ended=false;failed=0;loading=0;drag=null;
 const experience=window.CraftExperienceCatalog[id];
 if(!profiles[id])profiles[id]={name:experience?.shortName||id,subtitle:experience?.intent||'从作品认识材料与工序。',theme:['clay','celadon'].includes(experience?.family)?'porcelain':'wood'};
 $('galleryWorkshop').hidden=false;
 $('galleryWorkshop').textContent=experience?.family==='weave'?'试一段经纬交织 →':experience?.id==='P008'?'亲手绞扎染布 →':experience?.family==='cut'?'亲手剪一张纸 →':experience?.mode==='joinery'?'走进榫卯工作台 →':experience?.mode==='celadon'?'修坯与施青釉 →':'亲手试一段工艺 →';
 const currentToken=++token;
 const original=archive?.photos?.filter(p=>p.projectId===id)||[];
 const curated=await loadCuratedWorks();if(currentToken!==token||!active)return;
 const preferred={P017:'PH129',P018:'PH131',P022:'PH022',P026:'PH026',P028:'PH149',P029:'PH029',P030:'PH030',P035:'PH035',P037:'PH037',P038:'PH166',P039:'PH169',P040:'PH170'}[id];
 const works=normalizeWorks(curated?.projects?.[id]?.works);
 const isContext=photo=>(archive.photoLinkTypes?.[photo.id]!=='craft_example'&&/工具|织机|工序|现场|斩竹|煮楻|荡料|研究|教学|制作展示|建筑外观|用木版/.test(photo.title))||['process_record','process_documentation','place_reference'].includes(archive.photoLinkTypes?.[photo.id]);
 referencePhotos=original.filter(photo=>!works.some(work=>work.id===photo.id)&&isContext(photo));
 photos=works.length?works:original.filter(photo=>!referencePhotos.includes(photo));
 host.dataset.galleryEmpty=String(!photos.length);
 photos.sort((a,b)=>(a.id===preferred?-1:b.id===preferred?1:0));
 rooms=arrangeRooms(photos);roomIndex=0;renderRoomNavigation();
 selected=0;workFocused=false;overviewLocked=false;handView='';detail=false;focusIndex=-1;detailZoom=1;detailPan={x:0,y:0};detailAnchor=null;inspected=new Set();clearLoupe();resetChallenge();
 $('galleryCraftTitle').textContent=profiles[id].name;$('galleryCraftSubtitle').textContent=profiles[id].subtitle;
 renderRoomNavigation();
 $('galleryCanvas').hidden=!webgl;$('galleryFallback').hidden=webgl;$('galleryDetailView').hidden=true;$('galleryDetailControls').hidden=true;
 $('gallerySourceLink').parentElement.hidden=!photos.length;$('galleryFindDetail').disabled=!photos.length;
 ['galleryPrevious','galleryNext','galleryApproach','galleryInspect','galleryWide'].forEach(key=>$(key).disabled=!photos.length);
 if(!photos.length){
  clearRoom();$('galleryCanvas').hidden=true;$('galleryFallback').hidden=true;
  $('galleryWorkList').replaceChildren();$('galleryFocusList').replaceChildren();
  $('galleryPhotoKind').textContent='作品档案待补充';$('galleryPhotoTitle').textContent='先了解这门手艺';$('galleryPhotoRelation').textContent='现有资料为工序记录，未将其计作实物作品。';
  $('galleryDetailHeading').textContent='材料与工序';$('galleryFocusText').textContent=experience?.intent||'';
  $('galleryPosition').textContent='0 件实物作品';$('galleryLoading').hidden=false;$('galleryLoading').textContent='尚无可核实的实物作品图片。可先阅读工序资料，或进入材料台体验。';
  $('galleryProcessText').textContent=(window.MATERIAL_DATA.projects.find(p=>p.id===id)?.techniques||[]).join(' → ');
  const links=$('galleryReferenceLinks');links.replaceChildren();referencePhotos.forEach(photo=>{const url=sourceUrl(photo);if(!url)return;const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noreferrer';a.textContent=photo.title+' · 工序资料 ↗';links.append(a);});
  $('galleryProcessText').closest('details').open=true;
  updateSession();resize();host.dataset.galleryReady='true';return;
 }
 $('galleryProcessText').closest('details').open=false;
 const saved=remembered.get(id);if(saved)inspected=new Set(saved.inspected);
 init();buildRoom();renderWorks();renderCaption();wide();resize();
 // Wait for the initial work; the room remains usable while side exhibits load.
 if(webgl)await Promise.all([loadTexture(photos[0]),loadTexture(photos[selected])]);
 if(currentToken!==token||!active)return;
 setView(new THREE.Vector3(0,1.8,5.2),new THREE.Vector3(0,2,-5.2),true);
 showLoad();resize();host.dataset.galleryReady='true';
}
function pause(){
 if($('galleryCollectionDialog')?.open)$('galleryCollectionDialog').close();
 if(!host||!active)return;save();clearLoupe();active=false;drag=null;token++;cancelAnimationFrame(animation);animation=0;
 if(document.fullscreenElement===host)document.exitFullscreen().catch(()=>{});
 host.hidden=true;setHover(-1);
}
window.CraftGallery={open,pause,input,hover,finish,cameraSelection,cameraLook,cameraExitDetail,setHandView,get active(){return active;},get cameraFocus(){return !active?null:workFocused?project+'/'+photos[selected]?.id+'/'+detail:overviewLocked?project+'/overview':null;},get state(){return {project,selected,photoId:photos[selected]?.id,photoCount:photos.length,roomStart,roomIndex,rooms:rooms.map(h=>({name:h.name,workIds:h.indices.map(i=>photos[i].id)})),roomWorkIds:frames.map(frame=>frame.photo.id),works:photos.map(photo=>({id:photo.id,title:photo.title})),hotspots:hotspotsFor(),hover:loupeTarget?{x:loupeTarget.x,y:loupeTarget.y,hotspotId:activeSpot?.id||null,workId:photos[loupeTarget.index]?.id}:null,challenge:{...challenge,found:[...challenge.found]},detail,handView,zoom:detailZoom,maxNativeZoom:maxDetailZoom,originalWidth:$('galleryDetailImage')?.naturalWidth||0,originalHeight:$('galleryDetailImage')?.naturalHeight||0,focusIndex,ended,inspected:[...inspected],webgl,position:target.position.toArray(),look:target.look.toArray()};}};
