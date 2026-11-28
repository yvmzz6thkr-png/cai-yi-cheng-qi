import {textileGuides,textileWork,textileStart,textileMove,drawTextileTools,drawLiPreparation,drawLiGuide} from './textile-workshop.js?v=craft-r28';
import {materialExercises,currentMaterial,materialContains,placeMaterial,normalizeMaterialMarks,drawMaterial,drawFinishedMaterial} from './craft-materials.js?v=craft-r28';
import {paperProjects,paperWork,paperAction,paperContact,movePaper,drawPaperWorkshop} from './paper-workshop.js?v=craft-r28';

(() => {
  'use strict';
  const $=id=>document.getElementById(id), clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
  const TAU=Math.PI*2, W=1000,H=620, palette=['#31566b','#a3523c','#bf9d52','#71836c','#dfd5b9','#473e35'];
  const catalog=window.CraftExperienceCatalog, projects=window.MATERIAL_DATA.projects;
  const host=document.createElement('div');host.id='atelierWorkbench';host.className='unrolled-scroll experience-scroll atelier-workbench';host.hidden=true;
  host.innerHTML='<img class="scroll-end scroll-end-left" src="images/creation/scroll-roll.png" alt="" aria-hidden="true"><div class="scroll-paper atelier-paper"><div class="atelier-main"><ol id="atelierSteps" class="celadon-steps" aria-label="体验工序"></ol><p class="diy-step-hint">比 1、2、3 切换工序 · 也可点选编号</p><div id="atelierStage" class="atelier-stage" tabindex="0" role="application" aria-label="工艺数字材料台，可按住拖动操作；空格执行当前工具动作"><canvas id="atelierCanvas"></canvas><span id="atelierMaterial" class="atelier-material"></span><span id="atelierContact" class="atelier-contact">工具已抬起</span></div><div id="atelierControls" class="atelier-controls"></div><div class="atelier-bottom"><div id="atelierPalette" class="atelier-palette" role="group" aria-label="选择材料色"></div><div class="atelier-edit"><button type="button" id="atelierUndo">撤销</button><button type="button" id="atelierReset">重做</button><button type="button" id="atelierReference">看实物与出处</button></div></div></div><aside class="atelier-guide"><p id="atelierEyebrow" class="atelier-eyebrow"></p><h2 id="atelierTitle"></h2><p id="atelierInstruction" class="atelier-instruction"></p><p id="atelierFeedback" class="atelier-feedback" role="status"></p><div id="atelierReadout" class="atelier-readout"></div><div class="atelier-guide-bottom"><button type="button" id="atelierCamera" class="text-button">摄像头手势 ↗</button><p class="atelier-input-hint">按住拖动 · 握拳拿稳，张手释放</p><button type="button" id="atelierNext" class="primary"></button><button type="button" id="atelierSave" class="text-button" hidden>保存我的试作 ↓</button></div></aside></div><img class="scroll-end scroll-end-right" src="images/creation/scroll-roll.png" alt="" aria-hidden="true"><dialog id="atelierReferenceDialog" class="atelier-reference-dialog"><div class="atelier-reference-heading"><h2 id="atelierReferenceTitle"></h2><button type="button" id="atelierCloseReference">关闭 ×</button></div><img id="atelierLargeReference" alt=""><p id="atelierReferenceCredit"></p><a id="atelierReferenceSource" target="_blank" rel="noreferrer">查看图像原始出处 ↗</a><p id="atelierProjectContext"></p><a id="atelierProjectSource" target="_blank" rel="noreferrer">阅读技艺资料 ↗</a></dialog>';
  $('experienceView').insertBefore(host,$('experienceView').querySelector('.experience-note'));
  const stage=$('atelierStage'),canvas=$('atelierCanvas');
  let ctx=canvas.getContext('2d'),presenting=false,keyboardPoint=null;
  const hitContext=document.createElement('canvas').getContext('2d');
  let active=false,id='P001',profile,project,extras,state,history=[],drag=null,frame=0,scale=1,offset={x:0,y:0},reference=null;
  let stroke=null,dirty=false,lastSave=0;
  const images={};for(const name of ['paper-grain','wood-grain']){const im=new Image();im.src='images/creation/'+name+'.webp';im.onload=queue;images[name]=im;}
  function initial(projectId){
    const family=catalog[projectId].family,seed=Number(projectId.slice(1));
    const base={id:projectId,phase:0,color:0,prepared:0,strokes:[],complete:false,variant:0};
    if(materialExercises[projectId])return {...base,marks:[[],[],[]]};
    if(family==='weave')return {...base,warp:0,rows:[],edge:0,embroidery:[],shed:0,pendingWeft:null,tension:.65};
    if(family==='resist')return {...base,knots:[],stencils:[],wax:[],dye:0,oxygen:0,revealed:false};
    if(family==='bamboo')return {...base,splits:0,horizontal:[],vertical:[],tightness:0};
    if(family==='paper')return {...base,dispersion:0,drainage:0,pressed:0,fiberMix:seed===13?.65:.2,fibers:Array.from({length:170},(_,i)=>({x:130+((i*179+seed*17)%740),y:125+((i*83+seed*13)%360),a:(i*2.399)%TAU,l:(i%4===0?33:12)+(seed===13?13:0)}))};
    if(family==='print')return {...base,offset:{x:42,y:-24},ink:[],rubbing:[],plates:0,revealed:false,brush:0};
    if(family==='cut')return {...base,folds:2,cuts:[],unfolded:false};
    if(family==='clay')return {...base,flatten:0,seam:0,radii:Array.from({length:24},(_,i)=>projectId==='P023'?145+Math.sin(i/23*Math.PI)*18:projectId==='P024'?62+Math.sin(i/23*Math.PI)*86:70+110*Math.cos(i/23*Math.PI/2)),paint:[],glaze:0,iron:.6,atmosphere:.5,fired:false,polish:0};
    if(family==='enamel')return {...base,wires:0,fills:{},firing:0};
    if(family==='filigree')return {...base,wires:[],joins:[],gems:[]};
    if(family==='chase')return {...base,dents:[],engraved:[],polish:0};
    if(family==='gold')return {...base,hits:[0,0,0,0],spread:1,cut:false,laid:false};
    return {...base,incisions:[],fills:[],polish:0};
  }
  function checkpoint(){if(!state)return;history.push(JSON.stringify(state));if(history.length>30)history.shift();$('atelierUndo').disabled=false;}
  function save(){if(!state)return;try{localStorage.setItem('material-atlas-atelier-'+id,JSON.stringify(state));}catch{}lastSave=performance.now();dirty=false;}
  function say(text){$('atelierFeedback').textContent=text;}
  function pathLength(paths){return paths.reduce((sum,p)=>sum+p.slice(1).reduce((a,q,i)=>a+Math.hypot(q.x-p[i].x,q.y-p[i].y),0),0);}
  function canAdvance(p=state.phase){
    const f=profile.family;
    if(f==='material')return state.marks[p].length>0;
    if(f==='weave')return p===0?state.warp>=30:p===1?state.rows.length>=(id==='P006'?12:id==='P002'||id==='P004'?24:16):id==='P006'?state.embroidery.length>=3||pathLength(textileWork(state).stitches)>100:state.edge>=2;
    if(f==='resist')return p===0?id==='P007'?state.stencils.length>=2:id==='P008'?state.knots.length>=3:pathLength(state.wax)>170:p===1?state.dye>=.7&&state.oxygen>0:state.revealed;
    if(f==='bamboo')return p===0?state.splits>=6:p===1?state.horizontal.length>=3&&state.vertical.length>=3:state.tightness>=.9;
    if(f==='paper')return p===0?state.dispersion>=.8:p===1?state.drainage>=.9:state.pressed>=.9;
    if(f==='print')return id==='P014'?(p===0?Math.hypot(state.offset.x,state.offset.y)<7:p===1?state.ink.length>=7:state.plates>=3):(p===0?state.ink.length>=8:p===1?state.rubbing.length>=8:state.revealed);
    if(f==='cut')return p===0?state.prepared>0:p===1?pathLength(state.cuts)>150:state.unfolded;
    if(f==='clay')return id==='P023'?(p===0?state.flatten>=.8:p===1?state.seam>=.9:state.polish>.6||pathLength(state.paint)>130):id==='P024'?(p===0?state.prepared>=4:p===1?pathLength(state.paint)>160:state.glaze>.8&&state.fired):(p===0?state.prepared>=4:p===1?state.glaze>=.8:state.fired);
    if(f==='enamel')return p===0?state.wires>=cellCount():p===1?Object.keys(state.fills).length>=Math.ceil(cellCount()*.75):state.firing>=3;
    if(f==='filigree')return p===0?state.wires.length>=4&&pathLength(state.wires)>500:p===1?state.joins.length>=3:state.gems.length>=3;
    if(f==='chase')return p===0?state.dents.length>=12&&new Set(state.dents.map(d=>Math.floor(d.x/100)+':'+Math.floor(d.y/100))).size>=6:p===1?pathLength(state.engraved)>170:state.polish>=.85;
    if(f==='gold')return p===0?state.hits.every(n=>n>=1):p===1?state.hits.every(n=>n>=3):state.laid;
    return p===0?state.incisions.length>=2&&pathLength(state.incisions)>170:p===1?new Set(state.fills.map(f=>f.index)).size>=state.incisions.length:state.polish>=.85;
  }
  const action=(label,fn,key,disabled=false)=>({label,fn,key,disabled});
  function actions(){
    const f=profile.family,p=state.phase;
    if(f==='material')return [];
    if(f==='weave')return [];
    if(f==='resist')return p===0?[action(id==='P007'?'放置一块防染版':id==='P008'?'扎起一束布':'绘一段蜡线',()=>prepareResist({x:220+(state.stencils.length+state.knots.length+state.wax.length)%4*165,y:230+Math.floor((state.stencils.length+state.knots.length+state.wax.length)/4)*130}),'resist'),action(id==='P008'?'换扎结松紧':'更换纹样方向',()=>{state.variant=(state.variant+1)%3;say(id==='P008'?'下一处扎结改用不同松紧，观察留白圈的变化。':'下一处防染纹样改变方向，布面由你安排。');},'variation')]:p===1?[action('入靛浸染一次',()=>{state.dye=clamp(state.dye+.24);say('布面正在吸染，防染处暂不着色。');},'dye'),action('提起晾氧',()=>{if(state.dye>0){state.oxygen++;state.dye=clamp(state.dye+.08);say('布面提起，蓝色由湿浅逐渐显出。');}else say('先把布面入染，再提起晾氧。');},'oxygen')]:[action(id==='P007'?'揭浆见白':id==='P008'?'拆线展布':'脱蜡显纹',()=>{state.revealed=true;say('防染痕迹已显现。位置、线条与松紧都保留在这块布上。');},'reveal')];
    if(f==='bamboo')return p===0?[action('顺纹劈开一篾',()=>{state.splits++;say('顺着竹材纹理劈开，得到一条可编织的篾。');},'split')]:p===1?[action('压挑一条横篾',()=>{state.horizontal.push(state.horizontal.length);say('横篾交替压过、挑过竖篾。');},'horizontal'),action('加入一条竖篾',()=>{state.vertical.push(state.vertical.length);say('竖篾穿过横篾，交点的上下关系逐个改变。');},'vertical')]:[action('收紧一圈',()=>{state.tightness=clamp(state.tightness+.25);say('交点逐渐收拢，编面保持交错关系。');},'tighten')];
    if(f==='paper'){
      const tools=[action(paperProjects[id].tools[p],()=>{paperAction(id,state);say('这次动作已保留，可以继续操作或换下一步。');},['stir','drain','press'][p])];
      if(id==='P013'&&p===0)tools.push(action('调整皮草配比',()=>{state.fiberMix=state.fiberMix>=.8?.35:state.fiberMix+.25;say('皮浆占比已调到 '+Math.round(state.fiberMix*100)+'%，长纤维会留在成纸中。');},'mix'));
      return tools;
    }
    if(f==='print')return id==='P014'?(p===0?[action('向套准靠拢',()=>{state.offset.x*=.48;state.offset.y*=.48;say('色版向角规收准。也可以直接拖动版面微调。');},'register')]:p===1?[action('刷过一遍色版',()=>addInk(), 'ink'),action('换下一色',()=>{state.color=(state.color+1)%3;say('查看另一色版，最终三版共同构成画面。');},'plate')]:[action('套印这一色',()=>{state.plates=Math.min(3,state.plates+1);say('第 '+state.plates+' 色印入纸面，色版之间保留独立的边界。');},'impress')]):p===0?[action('刷过一遍墨',()=>addInk(),'ink')]:p===1?[action('用刷子压印一遍',()=>{for(let i=0;i<3;i++)state.rubbing.push({x:250+((state.rubbing.length*83)%500),y:170+((state.rubbing.length*57)%260)});say('纸背被压实，墨从版面转印到纸上。');},'rub')]:[action('揭起纸页',()=>{state.revealed=true;say('纸页揭起，墨色覆盖与刷印痕迹一并留下。');},'reveal')];
    if(f==='cut')return p===0?[action('再对折一次',()=>{state.prepared++;state.folds=state.folds===8?2:state.folds*2;say('当前 '+state.folds+' 折对称示意。剪去一处，会在展开后重复出现。');},'fold')]:p===1?[action('剪一个透空',()=>{const n=state.cuts.length;state.cuts.push([{x:510+n%3*28,y:190+n%4*50},{x:590+n%3*22,y:230+n%4*50},{x:535+n%3*22,y:255+n%4*50}]);say('这一片纸已被剪去，透空会随折叠重复。');},'cut')]:[action('展开纸面',()=>{state.unfolded=true;say('折痕打开，剪去的空白组成对称纹样。');},'unfold')];
    if(f==='clay')return clayActions();
    if(f==='enamel')return p===0?[action('掐出一段丝界',()=>{state.wires=Math.min(cellCount(),state.wires+1);say('丝界多了一段，封闭后可分别点入釉色。');},'wire')]:p===1?[action('向下一格点蓝',()=>{let cell=0;while(state.fills[cell]!==undefined&&cell<cellCount())cell++;if(cell<cellCount()){state.fills[cell]=state.color;say('釉色停留在铜丝围成的第 '+(cell+1)+' 格内。');}},'fill')]:[action(state.firing===0?'烧蓝观察':state.firing===1?'补蓝一遍':'磨光丝界',()=>{state.firing=Math.min(3,state.firing+1);say(['','烧后釉面略低于丝界，下一步补入釉色。','补蓝后，釉面重新接近丝界。','磨光后，铜丝与釉面共同显出纹样。'][state.firing]);},'fire')];
    if(f==='filigree')return p===0?[action('盘一段细丝',()=>{const n=state.wires.length,cx=320+n%4*110,cy=240+Math.floor(n/4)*100,points=[];for(let i=0;i<=45;i++){const a=i/45*TAU*1.4,r=37*(1-i/55);points.push({x:cx+Math.cos(a)*r,y:cy+Math.sin(a)*r,color:state.color});}state.wires.push(points);say('细丝盘成曲线，空隙也是结构的一部分。');},'coil')]:p===1?[action('连接一处丝结',()=>{const line=state.wires[state.joins.length%state.wires.length];if(line){state.joins.push({...line[0]});say('丝结被固定，独立曲线开始形成整体。');}},'join')]:[action('镶入一颗饰石',()=>{state.gems.push({x:350+state.gems.length%3*140,y:310+Math.floor(state.gems.length/3)*80,color:state.color});say('饰石与丝工共同构成成品，保留通透的空隙。');},'gem')];
    if(f==='chase')return p===0?[action('落槌起一处弧面',()=>{for(let i=0;i<3;i++)state.dents.push({x:270+((state.dents.length*71)%470),y:190+((state.dents.length*43)%260),r:18+state.dents.length%4*3});say('银片的起伏逐步改变，下一步在表面留錾痕。');},'raise')]:p===1?[action('錾一段纹线',()=>{const y=220+state.engraved.length*28;state.engraved.push([{x:280,y},{x:420,y:y-25},{x:560,y:y+16},{x:700,y}]);say('錾线压入金属表面，和捶揲的体积起伏不同。');},'chase')]:[action('推光一遍',()=>{state.polish=clamp(state.polish+.24);say('高处逐渐明亮，凹入的錾痕保留较深的色调。');},'polish')];
    if(f==='gold')return p<2?[action(p===0?'轮换落槌':'均匀延展一轮',()=>{const index=state.hits.indexOf(Math.min(...state.hits));state.hits[index]++;state.spread=1+state.hits.reduce((a,b)=>a+b,0)*.085;say('薄片向外延展。四个区域需要轮流受力，避免只打一边。');},'beat')]:[action(state.cut?'贴入饰面':'切齐箔边',()=>{if(!state.cut){state.cut=true;say('箔边已切齐，下一步把薄片贴入饰面。');}else{state.laid=true;say('薄箔已贴入饰面，延展的金片转为装饰层。');}},'lay')];
    return p===0?[action('针刻一段纹线',()=>{const y=210+state.incisions.length*45;state.incisions.push([{x:260,y},{x:400,y:y-35},{x:560,y:y+25},{x:730,y}]);say('刻槽进入漆层，稍后颜色只留在这些凹线内。');},'incise')]:p===1?[action('沿一条刻槽填彩',()=>{const n=state.fills.length%Math.max(1,state.incisions.length);state.fills.push({index:n,color:state.color});say('彩色填入刻槽，漆面的底色保持在槽外。');},'fill')]:[action('推光显纹',()=>{state.polish=clamp(state.polish+.24);say('表面推光，刻槽里的色线和漆地开始分明。');},'polish')];
  }
  function clayActions(){
    const p=state.phase;
    if(id==='P023')return p===0?[action('拍片一遍',()=>{state.flatten=clamp(state.flatten+.25);say('泥片的厚薄正在收匀，准备围出身筒。');},'slab')]:p===1?[action('围合并压紧接缝',()=>{state.seam=clamp(state.seam+.25);say('泥片向身筒围合，接缝被一点点压紧。');},'seam')]:[action('修光一遍',()=>{state.polish=clamp(state.polish+.24);say('粗糙处被修光。也可以在身筒上留下自己的陶刻。');},'polish'),action('换陶刻 / 修光',()=>{state.variant=1-state.variant;say(state.variant?'陶刻：按住器面留下线痕。':'修光：在器面上轻缓移动。');},'carve')];
    if(id==='P024')return p===0?[action('陶轮转一圈',()=>{state.prepared++;const i=(state.prepared*5)%24;state.radii[i]=clamp(state.radii[i]+(state.prepared%2?9:-5),42,185);say('转动中收放器壁，拖动轮廓可进一步改变器形。');},'turn')]:p===1?[action('画一笔青花',()=>{const n=state.paint.length,y=205+n%5*45;state.paint.push([{x:425,y,color:state.color},{x:470,y:y-25},{x:520,y:y+25},{x:575,y}]);say('青花笔迹已留在坯面。按住器面可以自由画坯。');},'paint')]:[action(state.glaze<.8?'施一遍透明釉':'烧成观作',()=>{if(state.glaze<.8){state.glaze=clamp(state.glaze+.3);say('透明釉逐步罩住坯面，青花仍保留在釉下。');}else{state.fired=true;say('器形与青花一同保留。这里呈现的是数字烧成效果。');}},'glaze')];
    return p===0?[action('修整一圈盏壁',()=>{state.prepared++;const i=(state.prepared*3)%24;state.radii[i]=clamp(state.radii[i]-4,40,185);say('盏壁正在收整，敞口与圈足的比例由你调整。');},'form')]:p===1?[action('施一遍含铁釉',()=>{state.glaze=clamp(state.glaze+.24);say('釉层逐步覆盖盏内，圈足保留不施釉的边界。');},'glaze')]:[action('观察这次窑变',()=>{fireKiln();},'fire'),action('换一组观察参数',()=>{state.atmosphere=(state.atmosphere+.25)%1;state.iron=clamp(state.iron+.13,.25,.95);state.fired=false;say('参数已改变。再次观色，比较数字示意中的结晶表现。');},'atmosphere')];
  }
  function prepareResist(q){
    if(id==='P007')state.stencils.push({x:clamp(q.x,150,850),y:clamp(q.y,140,490),r:55,variant:state.variant});
    else if(id==='P008')state.knots.push({x:clamp(q.x,150,850),y:clamp(q.y,140,490),r:32+state.variant*13});
    else{const points=[],angle=state.variant*Math.PI/6;for(let i=0;i<=30;i++){const x=i*6,y=Math.sin(i/30*TAU)*35;points.push({x:q.x+x*Math.cos(angle)-y*Math.sin(angle),y:q.y+x*Math.sin(angle)+y*Math.cos(angle)});}state.wax.push(points);}
    say(id==='P007'?'防染版已经刮上浆，版下区域将保留浅色。':id==='P008'?'这一束布已扎起，紧处留白，边缘会出现染色过渡。':'蜡线已经凝在布面，线下的区域将防染。');
  }
  function addInk(){for(let i=0;i<3;i++)state.ink.push({x:250+state.ink.length%6*90,y:170+Math.floor(state.ink.length/6)%5*70,plate:state.color});say(id==='P014'?'颜色已刷入当前色版，空白处不受色。':'墨已刷在凸起的版面，凹处保持留白。');}
  function cellCount(){return id==='P031'?10:8;}
  function updateControls(){
    const controls=$('atelierControls');controls.replaceChildren();
    if(['weave','resist'].includes(profile.family)||id==='P013'&&state.phase===0)return;
    actions().forEach(a=>{const b=document.createElement('button');b.type='button';b.textContent=a.label;b.dataset.atelierAction=a.key;b.disabled=a.disabled;b.addEventListener('click',()=>{checkpoint();a.fn();changed();});controls.append(b);});
    if((id==='P013'&&state.phase===0)||(id==='P027'&&state.phase===2)){
      const label=document.createElement('label'),range=document.createElement('input');range.type='range';range.min='0';range.max='100';range.value=String(Math.round((id==='P027'?state.iron:state.fiberMix)*100));range.setAttribute('aria-label',id==='P027'?'铁釉表现参数':'青檀皮浆占比');
      label.append(document.createTextNode(id==='P027'?'铁釉表现':'皮浆配比'));label.append(range);range.addEventListener('pointerdown',checkpoint);range.addEventListener('input',()=>{if(id==='P027'){state.iron=Number(range.value)/100;state.fired=false;}else state.fiberMix=Number(range.value)/100;dirty=true;updateReadout();queue();});range.addEventListener('change',save);controls.append(label);
    }
  }
  function updateReadout(){
    const f=profile.family,p=state.phase;let text='';
    if(f==='material')text='当前工具 · '+profile.recipe.steps[p].tool+'　已记录 '+state.marks[p].length+' 次操作';
    if(f==='weave')text=p===0?'经线 '+state.warp+' 束':p===1?'已织 '+state.rows.length+' 纬段':id==='P006'?'绣线 '+(state.embroidery.length+textileWork(state).stitches.length)+' 笔':'边线 '+state.edge+' 道';
    if(f==='resist')text=p===0?id==='P007'?'防染版 '+state.stencils.length+' 处':id==='P008'?'绞扎 '+state.knots.length+' 束':'蜡线 '+Math.round(pathLength(state.wax))+' 线长单位':p===1?'染色层次 '+Math.round(state.dye*100)+'% · 晾氧 '+state.oxygen+' 次':state.revealed?'留白已显现':'等待展开';
    if(f==='bamboo')text=p===0?'已劈 '+state.splits+' 条篾':p===1?'横篾 '+state.horizontal.length+' · 竖篾 '+state.vertical.length:'收口 '+Math.round(state.tightness*100)+'%';
    if(f==='paper')text=paperProjects[id].steps[p]+' '+Math.round(state[['dispersion','drainage','pressed'][p]]*100)+'%'+(id==='P013'&&p===0?' · 青檀皮浆 '+Math.round(state.fiberMix*100)+'%':'');
    if(f==='print')text=id==='P014'?(p===0?'套准偏移 '+Math.round(Math.hypot(state.offset.x,state.offset.y))+' 示意单位':p===1?'刷色 '+state.ink.length+' 道':'已套 '+state.plates+' 色'):(p===0?'刷墨 '+state.ink.length+' 道':p===1?'刷印 '+state.rubbing.length+' 道':state.revealed?'纸页已揭起':'等待揭纸');
    if(f==='cut')text=state.folds+' 折对称 · '+state.cuts.length+' 个镂空'+(state.unfolded?' · 已展开':' · 右侧实时预览');
    if(f==='weave'&&p===1)text+=' · '+(state.pendingWeft?'等待打纬':'在梭口两端抓梭')+' · 张力 '+Math.round((state.tension??.65)*100)+'%';
    if(f==='clay')text=id==='P023'?(p===0?'泥片匀度 '+Math.round(state.flatten*100)+'%':p===1?'接缝收合 '+Math.round(state.seam*100)+'%':'修光 '+Math.round(state.polish*100)+'% · 陶刻 '+state.paint.length+' 笔'):id==='P024'?(p===0?'陶轮 '+state.prepared+' 圈':p===1?'青花 '+state.paint.length+' 笔':'透明釉 '+Math.round(state.glaze*100)+'%'+(state.fired?' · 已观作':'')):(p===0?'修壁 '+state.prepared+' 圈':p===1?'釉层 '+Math.round(state.glaze*100)+'%':'铁釉 '+Math.round(state.iron*100)+' · 气氛 '+Math.round(state.atmosphere*100)+'（示意）');
    if(f==='enamel')text=p===0?'已掐 '+state.wires+' 段丝界':p===1?'点蓝 '+Object.keys(state.fills).length+' / '+cellCount()+' 格':['待烧蓝','烧后待补蓝','补蓝后待磨光','丝釉齐平'][state.firing];
    if(f==='filigree')text=p===0?'盘丝 '+state.wires.length+' 段':p===1?'连接 '+state.joins.length+' 处':'镶石 '+state.gems.length+' 颗';
    if(f==='chase')text=p===0?'起形 '+state.dents.length+' 处':p===1?'錾线 '+state.engraved.length+' 笔':'推光 '+Math.round(state.polish*100)+'%';
    if(f==='gold')text=p<2?'四区受力 '+state.hits.join(' · ')+' · 相对厚度 '+(1/(state.spread*state.spread)).toFixed(2):state.laid?'薄箔已贴饰':state.cut?'箔边已切齐':'准备切箔';
    if(f==='lacquer')text=p===0?'针刻 '+state.incisions.length+' 笔':p===1?'填彩 '+state.fills.length+' 处':'推光 '+Math.round(state.polish*100)+'%';
    $('atelierReadout').textContent=text;
  }
  function updateUI(){
    host.dataset.project=id;host.dataset.family=profile.family;host.dataset.phase=String(state.phase);host.dataset.complete=String(state.complete);
    $('atelierSteps').replaceChildren();profile.actions.forEach((name,i)=>{
      const li=document.createElement('li'),button=document.createElement('button'),number=document.createElement('span');
      button.type='button';button.dataset.diyStep=i;number.textContent=String(i+1).padStart(2,'0');
      button.append(number,name);li.append(button);
      if(i===state.phase)button.setAttribute('aria-current','step');
      li.classList.toggle('completed',canAdvance(i));$('atelierSteps').append(li);
    });
    $('atelierEyebrow').textContent=profile.shortName+' · 亲手试作';$('atelierTitle').textContent=profile.actions[state.phase];
    $('atelierInstruction').textContent=instruction();
    stage.setAttribute('aria-label',profile.shortName+'数字材料台。'+instruction()+(profile.recipe||profile.family==='weave'?'方向键移动工具，空格落手或抬起。':'空格执行当前工具动作。')+'回车进入下一步或完成作品。');
    $('atelierMaterial').textContent=materialName();$('atelierNext').textContent=state.phase<2?'下一步 · '+profile.actions[state.phase+1]+' →':'完成作品';
    $('atelierSave').hidden=!state.complete;$('atelierSave').textContent='查看我的作品 ↗';$('atelierUndo').disabled=!history.length;
    $('flowTitle').textContent=profile.shortName+' · '+profile.actions[state.phase];$('flowSubtitle').textContent=profile.intent;
    updateControls();updateReadout();
    const pal=$('atelierPalette');pal.replaceChildren();pal.hidden=!(['enamel','lacquer'].includes(profile.family)||profile.family==='filigree'&&state.phase===2||id==='P024'&&state.phase===1||id==='P014');
    const colors=id==='P024'?['#244c83','#386ca6','#567a9f']:id==='P014'?palette.slice(0,3):palette;
    colors.forEach((color,i)=>{const b=document.createElement('button');b.type='button';b.style.setProperty('--atelier-color',color);b.setAttribute('aria-label','选择第 '+(i+1)+' 种材料色');b.setAttribute('aria-pressed',String(state.color===i));b.addEventListener('click',()=>{state.color=i;updateUI();save();queue();});pal.append(b);});
  }
  function instruction(){
    const f=profile.family,p=state.phase;
    if(f==='material')return profile.recipe.steps[p].instruction;
    if(f==='weave')return textileGuides[id][p];
    if(f==='resist')return p===0?id==='P007'?'点布面排防染版；每块版都会改变后续的留白。':id==='P008'?'按住布面向外牵拉绞扎，拉动幅度决定扎结大小与松紧。':'在布面按住绘蜡，自己的线条会成为防染痕迹。':p===1?'按住布面向下浸入靛液，在水中缓移；再向上提到水线外晾氧。反复操作可加深蓝色。':'按住布面向一侧拉开展布，显露刮浆、扎结或蜡线留下的留白。';
    if(f==='paper')return paperProjects[id].guides[p];
    if(f==='bamboo')return p===0?'顺着竹材方向劈篾。每一条篾会进入下一步的编面。':p===1?'在材料区横拖加入横篾，竖拖加入竖篾，观察交点的压挑。':'收紧交点，观察平篾如何形成稳定的编面。';
    if(f==='print')return id==='P014'?(p===0?'拖动色版，让两组角规重合；套准后再刷色。':p===1?'按住刷过版面，把颜色留在凸起部分。':'逐色套印，比较三块色版如何合成一幅画面。'):(p===0?'按住刷墨，让凸起版面均匀受墨。':p===1?'覆纸后按住刷过纸背，让墨印转到纸上。':'从一侧揭起纸页，观察墨色与留白。');
    if(f==='cut')return p===0?'双掌分开再合拢，对折一次；也可点下方按钮。选择折叠次数，预想一刀在展开后会出现几处。':p===1?'只在红色折纸上落剪，画出轮廓后松开，闭合部分成为镂空。右侧同步显示展开纹样；撤销可恢复被剪去的纸。':'展开看完整纹样，剪口随折叠逐片镜像。';
    if(f==='clay')return id==='P023'?(p===0?'双掌分开再合拢，拍压泥片一次；也可在泥片上来回拍压，把厚薄收匀。':p===1?'泥片围合后，沿竖向接缝缓慢压合。':'修光器面，或切换陶刻，在身筒上留下线痕。'):id==='P024'?(p===0?'按住器壁轮廓向内收、向外展，改变器形。':p===1?'在器面按住画坯，笔迹随器形保留。':'施透明釉后观作，保留自己的器形与青花。'):(p===0?'按住盏壁轮廓修整开口、弧线与圈足。':p===1?'在盏内缓慢刷釉，圈足保留留白。':'拖动窑炉右侧风门改变进风，再点窑门烧一炉。左边保留上一炉，右边显示这一炉，比较条纹与斑点。这里是简化烧成示意。');
    if(f==='enamel')return p===0?'顺着丝界逐段掐丝，把色区围合。':p===1?'选色后点封闭格，颜色被丝界隔开。':'观察烧后釉面下降、补蓝和磨光的不同。';
    if(f==='filigree')return p===0?'按住盘出曲线，或逐段盘丝，保留丝与丝之间的空隙。':p===1?'点在丝工接点附近固定连接；独立曲线需要成整体。':'点饰面镶石，比较细丝与饰石的疏密关系。';
    if(f==='chase')return p===0?'点按银片，捶揲让片材逐渐产生起伏。':p===1?'按住錾出细线，凹痕与起形的体积不同。':'在银面上按住缓移，明亮的高处与深色錾痕同时保留。';
    if(f==='gold')return p===0?'轮换敲击四区，先让金片均匀受力。':p===1?'继续在四区交替落槌，让金片向外延展。':'先切齐薄箔的边，再把它贴入饰面。';
    return p===0?'按住针刻，留下可以填彩的凹线。':p===1?'选色后点近刻槽，颜色进入槽内，保留漆地。':'在漆面上缓慢推磨，观察填彩与漆地的对比。';
  }
  function materialName(){return profile.recipe?currentMaterial(profile.recipe,state.phase).material:{weave:id==='P006'?'棉线与织带 · 组织示意':'丝线与经纬 · 组织示意',resist:id==='P007'?'棉布 · 防染浆':id==='P008'?'棉布 · 绞扎线':'棉布 · 防染蜡',bamboo:'竹材与薄篾 · 交织示意',paper:paperProjects[id]?.materials[state.phase],print:id==='P014'?'木版 · 水色 · 纸':'木版 · 墨 · 纸',cut:'折纸 · 剪镂示意',clay:id==='P023'?'紫砂泥片 · 身筒示意':id==='P024'?'瓷坯 · 青花料':'盏坯 · 含铁釉示意',enamel:'铜胎 · 铜丝 · 珐琅釉色',filigree:'金银细丝 · 饰石示意',chase:'银片 · 錾痕示意',gold:'金片 · 相对延展示意',lacquer:'漆胎 · 刻槽与填彩示意'}[profile.family];}
  function changed(){dirty=true;if(state.complete&&!profile.actions.every((_,i)=>canAdvance(i)))state.complete=false;updateUI();queue();if(performance.now()-lastSave>350)save();}
  function selectStep(index){
    if(!active||!Number.isInteger(index)||!profile.actions[index])return false;
    if(index!==state.phase){
      input('cancel',{});keyboardPoint=null;checkpoint();state.phase=index;
      say(profile.recipe?'在材料上选个位置，试一试这一步的工具。':'');
      changed();save();
    }
    return true;
  }
  function next(){
    if(!active)return;
    if(state.phase<2){selectStep(state.phase+1);return;}
    if(!finishArtwork())say('先在材料上做一点自己的操作，再完成作品。');
  }
  function point(event){const b=stage.getBoundingClientRect();return {x:(event.clientX-b.left-offset.x)/scale,y:(event.clientY-b.top-offset.y)/scale};}
  function within(q){return q.x>=120&&q.x<=880&&q.y>=100&&q.y<=530;}
  function input(phase,event){
    if(!active)return;
    if(phase==='cancel'){drag=null;stroke=null;$('atelierContact').textContent='工具已抬起';if(dirty)save();queue();return;}
    if(!event.keyboard)keyboardPoint=null;
    const q=point(event);
    if(phase==='down'){
      const step=profile.recipe?.steps[state.phase];
      if(step&&!materialContains(hitContext,profile.recipe,state,q)){say(step.instruction);return;}
      if(step&&state.marks[state.phase].length>=80){say('这一面已经留下很多痕迹，可以撤销一笔或完成作品。');return;}
      if(profile.family==='cut'&&state.phase===1&&!cutContains(q)){say('剪刀要落在红色折纸上；右侧是展开预览，不会落剪。');return;}
      if(!within(q))return;checkpoint();drag={start:q,last:q,distance:0,acted:false};stroke=null;$('atelierContact').textContent='工具已落手';
      startContact(q);queue();
    }else if(phase==='move'&&drag){
      const d=Math.hypot(q.x-drag.last.x,q.y-drag.last.y);
      if(d<.5||d>160)return;
      drag.distance+=d;moveContact(q,d);drag.last=q;dirty=true;updateReadout();queue();
    }else if(phase==='up'&&drag){
      endContact(q);drag=null;stroke=null;$('atelierContact').textContent='工具已抬起';changed();save();
    }
  }
  function startContact(q){
    const f=profile.family,p=state.phase;
    if(f==='material'){
      const step=profile.recipe.steps[p];
      if(step.motion==='tap'||step.motion==='sweep'){
        if(profile.recipe.shape==='jadeDisc'&&step.effect==='hole')state.marks[p]=[];
        stroke=[q];state.marks[p].push(stroke);dirty=true;
        say(step.motion==='tap'?'已在你选择的位置留下痕迹。':'拖动的路线会留在作品上。');
      }
      updateReadout();
      return;
    }
    if(f==='weave'){const msg=textileStart(id,state,drag,q);if(msg)say(msg);dirty=true;return;}
    if(f==='paper'){paperContact(id,state,q,drag);dirty=true;}
    else if(id==='P027'&&p===2){if(q.x<350&&q.y>390){fireKiln();}else if(q.x>775){drag.kilnAir=true;}return;}
    else if(f==='resist'&&p===0){if(id==='P009'){stroke=[q];state.wax.push(stroke);}else{prepareResist(q);if(id==='P008')drag.knot=state.knots.at(-1);}}
    else if(f==='cut'&&p===1){stroke=[q];state.cuts.push(stroke);}
    else if(f==='clay'&&p===1&&id==='P024'||f==='clay'&&p===2&&id==='P023'&&state.variant){stroke=[{...q,color:state.color}];state.paint.push(stroke);}
    else if(f==='enamel'){if(p===0)state.wires=Math.min(cellCount(),state.wires+1);else if(p===1){const n=cellAt(q);if(n!==null)state.fills[n]=state.color;}}
    else if(f==='filigree'){if(p===0){stroke=[q];state.wires.push(stroke);}else if(p===1){const points=state.wires.flat();if(points.some(a=>Math.hypot(a.x-q.x,a.y-q.y)<30))state.joins.push(q);else say('把接点落在丝工附近，才能固定两段细丝。');}else state.gems.push({...q,color:state.color});}
    else if(f==='chase'){if(p===0)state.dents.push({...q,r:22});else if(p===1){stroke=[q];state.engraved.push(stroke);}}
    else if(f==='gold'&&p<2){const cell=(q.x>500?1:0)+(q.y>310?2:0);state.hits[cell]++;state.spread=1+state.hits.reduce((a,b)=>a+b,0)*.085;}
    else if(f==='lacquer'){if(p===0){stroke=[q];state.incisions.push(stroke);}else if(p===1){let nearest=-1,d=50;state.incisions.forEach((line,i)=>line.forEach(a=>{const v=Math.hypot(a.x-q.x,a.y-q.y);if(v<d){d=v;nearest=i;}}));if(nearest>=0)state.fills.push({index:nearest,color:state.color});else say('颜色需要填入已经刻出的凹线，请靠近刻槽。');}}
    else if(f==='print'&&id==='P015'&&p===2)state.revealed=true;
  }
  function moveContact(q,d){
    const f=profile.family,p=state.phase;
    if(f==='material'){
      const step=profile.recipe.steps[p];
      if(step.motion!=='sweep'||!stroke)return;
      const last=stroke.at(-1);
      if(Math.hypot(q.x-last.x,q.y-last.y)<2)return;
      if(!materialContains(hitContext,profile.recipe,state,q,step.effect==='hole'?last:q)){
        if(step.effect==='hole'){stroke=null;say('已到石材边缘。松手后，可以从石面内继续镂刻。');}
        return;
      }
      if(stroke.length===180)stroke.splice(1,stroke.length-2,...stroke.slice(1,-1).filter((_,i)=>i%2===0));
      stroke.push(q);
      return;
    }
    if(stroke&&within(q)&&(f!=='cut'||cutContains(q)))stroke.push(q);
    if(f==='weave'){const msg=textileMove(id,state,drag,q,d);if(msg)say(msg);}else if(f==='resist'){
      if(p===0&&drag.knot){drag.knot.r=clamp(24+Math.hypot(q.x-drag.start.x,q.y-drag.start.y)*.45,24,88);drag.knot.tightness=clamp(1-drag.knot.r/100,.2,.9);}
      if(p===1){if(q.y>330)state.dye=clamp(state.dye+d/950);else if(drag.start.y>330&&!drag.acted&&state.dye>0){state.oxygen++;drag.acted=true;say('布面离开染液，晾氧后蓝色加深；再次下移可继续浸染。');}}
    }else if(f==='paper'){
      movePaper(id,state,q,drag.last,drag);
    }else if(f==='print'){
      if(id==='P014'&&p===0){state.offset.x=clamp(state.offset.x+(q.x-drag.last.x),-90,90);state.offset.y=clamp(state.offset.y+(q.y-drag.last.y),-70,70);}
      else if(p===(id==='P014'?1:0)&&Math.floor(drag.distance/35)!==Math.floor((drag.distance-d)/35))state.ink.push({...q,plate:state.color});
      else if(id==='P015'&&p===1&&Math.floor(drag.distance/35)!==Math.floor((drag.distance-d)/35))state.rubbing.push(q);
    }else if(f==='clay'){
      if(id==='P023'){if(p===0)state.flatten=clamp(state.flatten+d/700);else if(p===1)state.seam=clamp(state.seam+d/600);else if(!state.variant)state.polish=clamp(state.polish+d/650);}
      else if(p===0){const i=Math.floor(clamp((q.y-(id==='P027'?230:120))/(id==='P027'?210:370))*23),r=Math.abs(q.x-500);if(Math.abs(r-state.radii[i])<55){state.radii[i]=clamp(r,40,185);for(const j of [i-1,i+1])if(j>=0&&j<24)state.radii[j]=(state.radii[j]*2+state.radii[i])/3;state.prepared=Math.max(state.prepared,Math.floor(drag.distance/65));}}
      else if(p===1&&id==='P027')state.glaze=clamp(state.glaze+d/650);
      else if(p===2&&id==='P027'&&drag.kilnAir){state.atmosphere=clamp((q.y-200)/230);state.fired=false;}
    }else if(f==='chase'&&p===2)state.polish=clamp(state.polish+d/700);
    else if(f==='lacquer'&&p===2)state.polish=clamp(state.polish+d/700);
  }
  function endContact(q){
    if(profile.recipe){
      const step=profile.recipe.steps[state.phase];
      if(step.motion==='fit'||step.motion==='lift'){
        if(placeMaterial(profile.recipe,state,drag.start,q))say('已保留你这次操作的位置。');
        else say(step.instruction);
      }
      return;
    }
    if(profile.family==='bamboo'){
      if(state.phase===0)state.splits++;
      if(state.phase===1){if(Math.abs(q.x-drag.start.x)>=Math.abs(q.y-drag.start.y))state.horizontal.push(state.horizontal.length);else state.vertical.push(state.vertical.length);}
      if(state.phase===2)state.tightness=clamp(state.tightness+.25);
    }
    if(profile.family==='gold'&&state.phase===2){if(!state.cut)state.cut=true;else state.laid=true;}
    if(profile.family==='resist'&&state.phase===2&&drag.distance>60)state.revealed=true;
    if(profile.family==='cut'&&state.phase===2)state.unfolded=true;
  }
  function resize(){
    const b=stage.getBoundingClientRect();if(!b.width||!b.height)return;const ratio=Math.min(devicePixelRatio||1,2);
    const width=Math.round(b.width*ratio),height=Math.round(b.height*ratio);
    if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
    canvas.style.width=b.width+'px';canvas.style.height=b.height+'px';
    scale=Math.min(b.width/W,b.height/H);offset={x:(b.width-W*scale)/2,y:(b.height-H*scale)/2};draw();
  }
  function queue(){if(!active||frame)return;frame=requestAnimationFrame(()=>{frame=0;draw();});}
  function draw(){
    if(!active||!state)return;
    const ratio=Math.min(devicePixelRatio||1,2);ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.setTransform(scale*ratio,0,0,scale*ratio,offset.x*ratio,offset.y*ratio);
    if(profile.recipe)drawMaterial(ctx,profile.recipe,state,drag,images['wood-grain']);
    else drawFamily();
    if(keyboardPoint&&document.activeElement===stage){
      ctx.strokeStyle='#4b6952';ctx.lineWidth=2;ctx.beginPath();ctx.arc(keyboardPoint.x,keyboardPoint.y,11,0,TAU);ctx.stroke();
    }
    ctx.fillStyle='#8a8a75';ctx.font='13px KaiTi,STKaiti,serif';ctx.textAlign='center';ctx.fillText(state.complete?'这次试作已收好 · 可以保存或继续细看':materialName(),500,590);
  }
  function drawFamily(){
    ({weave:drawWeave,resist:drawResist,bamboo:drawBamboo,paper:drawPaper,print:drawPrint,cut:drawCut,clay:drawClay,enamel:drawEnamel,filigree:drawFiligree,chase:drawChase,gold:drawGold,lacquer:drawLacquer}[profile.family])();
  }
  function line(points,color,width=3){if(points.length<2)return;ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineJoin='round';ctx.lineCap='round';ctx.stroke();}
  function paperRect(x=140,y=110,w=720,h=410,color='#e9e1c9'){
    ctx.fillStyle=color;ctx.fillRect(x,y,w,h);
    if(images['paper-grain'].complete&&images['paper-grain'].naturalWidth){ctx.save();ctx.globalAlpha=.22;ctx.drawImage(images['paper-grain'],x,y,w,h);ctx.restore();}
  }
  function text(label,x,y,size=18,color='#6f7866'){if(presenting)return;ctx.fillStyle=color;ctx.font=size+'px KaiTi,STKaiti,serif';ctx.textAlign='center';ctx.fillText(label,x,y);}
  function drawWeave(){
    if(id==='P006'&&state.phase===0&&!presenting){drawLiPreparation(ctx,state,palette,drag);return;}
    const tw=textileWork(state),isBand=id==='P006',left=isBand?270:175,right=isBand?730:825,top=presenting?150:270;
    const rowCount=Math.max(1,...state.rows.map(r=>r.row+1));
    const rowHeight=presenting?Math.min(isBand?23:id==='P002'||id==='P004'?30:18,320/rowCount):Math.min(isBand?10:id==='P002'||id==='P004'?12:7,125/rowCount);
        const bottom=presenting?500:425;
    const warp=presenting?(state.warp||36):state.phase===0?state.warp:36;
    const columns=36,columnX=col=>left+col*(right-left)/(columns-1);
    const wood=(x,y,w,h)=>{ctx.fillStyle='#967550';ctx.fillRect(x,y,w,h);if(images['wood-grain'].complete&&images['wood-grain'].naturalWidth){ctx.save();ctx.globalAlpha=.72;ctx.drawImage(images['wood-grain'],x,y,w,h);ctx.restore();}ctx.strokeStyle='#8c704d';ctx.lineWidth=1;ctx.strokeRect(x,y,w,h);};
    if(presenting)paperRect(left,top,right-left,bottom-top,id==='P005'?'#775a48':'#d9ca9e');
    else{
      ctx.save();ctx.shadowColor='#524a2b24';ctx.shadowBlur=12;ctx.shadowOffsetY=7;wood(left-38,top-28,right-left+76,28);wood(left-38,bottom+1,right-left+76,24);ctx.restore();
      wood(left-32,top-25,18,bottom-top+50);wood(right+14,top-25,18,bottom-top+50);
    }
    for(let col=0;col<columns;col++){const x=columnX(col);if(!presenting){ctx.fillStyle='#705a3c';ctx.fillRect(x-2,top-20,4,9);}ctx.beginPath();ctx.moveTo(x,top-3);ctx.lineTo(x,bottom+5);ctx.lineWidth=col<warp?3.2:1.3;ctx.strokeStyle=col<warp?(id==='P001'||id==='P003')?palette[tw.warpColors[Math.floor(col/6)]??2]:id==='P005'?'#563e32':'#c3aa73':'#94886c99';ctx.stroke();
      if(col<warp){ctx.strokeStyle='#f2dfb166';ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(x-.8,top);ctx.lineTo(x-.8,bottom);ctx.stroke();}}
    if(state.phase===0){wood(left-18,top+125,right-left+36,10);for(let i=0;i<warp;i++){const x=left+i*(right-left)/35;line([{x,y:top+105},{x:x+3,y:top+145},{x,y:top+170}],'#c9b382',3);}}
    // shortcut: repeat the user's sampled weave into a display swatch; use full-scale weaving for a loom simulator.
    const visibleRows=presenting&&state.rows.length?[0,...(id==='P002'||id==='P004'?[1,2]:[])].flatMap(region=>{const rows=state.rows.filter(r=>r.region===region);return rows.length?Array.from({length:Math.max(rows.length,Math.ceil((bottom-top-28)/rowHeight))},(_,i)=>({...rows[i%rows.length],row:i})):[];}):state.rows;
    visibleRows.forEach((row,n)=>{
      const y=top+22+row.row*rowHeight;
      if(y>bottom-5)return;
      const color=palette[row.color%palette.length],region=id==='P002'||id==='P004'?row.region:0,segments=id==='P002'||id==='P004'?3:1;
      const slack=(1-(row.tension??.65))*12;
      const bounds=id==='P004'?[0,...tw.bounds,1]:[0,1/3,2/3,1];
      const a=left+(segments===3?bounds[region]:0)*(right-left)+Math.sin(n*1.7)*slack,b=left+(segments===3?bounds[region+1]:1)*(right-left)-Math.cos(n*1.7)*slack;
      ctx.strokeStyle=color;ctx.lineWidth=Math.min(11,rowHeight*.8);ctx.beginPath();ctx.moveTo(a,y);ctx.lineTo(b,y);ctx.stroke();
      for(let c=0;c<columns;c++){
        const x=columnX(c);if(x<a||x>b)continue;
        let over;
        if(id==='P001')over=(row.lift??0)%2?((c+n)%4<2):((c+Math.floor(n/2))%6<3)^(Math.floor(c/6)%2===0);
        else if(id==='P002')over=(c+n)%4===0||region===1&&Math.abs(c-18)<Math.abs(5-n%10);
        else if(id==='P003')over=(c+n)%3!==0;
        else if(id==='P004')over=(c+n)%2===0;
        else if(id==='P005'){over=row.picks?.length?row.picks.includes(c):(Math.abs(c-17.5)+Math.abs(n%16-7.5))%8<4;if(!presenting&&!tw.front)over=!over;}
        else over=(c+n)%4<2;
        if(over){ctx.strokeStyle=id==='P001'||id==='P003'?palette[tw.warpColors[Math.floor(c/6)]??2]:id==='P005'?'#6d473a':'#d6c7a0';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x,y-7);ctx.lineTo(x,y+7);ctx.stroke();}
      }
    });
    if(state.phase===2&&id!=='P006'&&state.edge){ctx.strokeStyle='#aa8552';ctx.lineWidth=8;for(const y of [top+8,bottom-10]){ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(right,y);ctx.stroke();}}
    if(presenting||state.phase===2)state.embroidery.forEach(p=>{
      const x=presenting?clamp(p.x,left+14,right-14):p.x,y=presenting?clamp(p.y,top+14,bottom-14):p.y;
      ctx.strokeStyle=palette[p.color];ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(x-12,y-12);ctx.lineTo(x+12,y+12);ctx.moveTo(x+12,y-12);ctx.lineTo(x-12,y+12);ctx.stroke();
    });
    if(presenting||state.phase===2)tw.stitches.forEach(path=>{const points=path.map(p=>({...p,y:presenting?150+(p.y-270)/(425-270)*Math.max(155,bottom-150):p.y}));line(points,palette[path[0]?.color??0],4);});
    if(state.phase===1&&!presenting){
      const segments=id==='P002'||id==='P004'?3:1,a=left+(segments===3?(id==='P004'?[0,...tw.bounds,1]:[0,1/3,2/3,1])[tw.region]:0)*(right-left),b=segments===3?left+(id==='P004'?[0,...tw.bounds,1]:[0,1/3,2/3,1])[tw.region+1]*(right-left):right;
      const from=state.rows.length%2?b:a,to=state.rows.length%2?a:b,y=450;
      line([{x:from,y},{x:to,y}],palette[state.pendingWeft?.color??state.color],state.pendingWeft?5:1);
      for(let i=0;i<36;i++){const x=left+i*(right-left)/35;if(i%2===(state.shed||0))line([{x,y:410},{x,y:430},{x,y:470}],'#f2dcad',2);}
      const x=drag?.tool==='shuttle'?clamp(drag.last.x,a,b):from;
      ctx.save();ctx.translate(x,y);ctx.fillStyle='#896241';ctx.beginPath();ctx.ellipse(0,0,39,13,0,0,TAU);ctx.fill();ctx.fillStyle=palette[state.color];ctx.fillRect(-17,-7,34,14);ctx.restore();
      wood(left-12,493,right-left+24,16);text(state.pendingWeft?'↓ 抓筘下拉，压紧这一纬':'从'+(from===a?'左':'右')+'侧抓梭，横穿至另一端',500,551,15);
    }
    if(!presenting){drawTextileTools(ctx,id,state,palette,drag);if(id==='P006')drawLiGuide(ctx,state);}

  }
  function drawResist(){
    const blue=state.phase===0?'#e6dfcb':state.revealed?'#284e67':'#3c6578';paperRect(135,105,730,420,blue);
    if(state.phase!==0){ctx.save();ctx.globalAlpha=1-state.dye*.87;ctx.fillStyle='#c4d1c9';ctx.fillRect(135,105,730,420);ctx.restore();}
    ctx.save();ctx.beginPath();ctx.rect(135,105,730,420);ctx.clip();
    const white=state.revealed?'#f1e8ce':'#c8b99a';
    state.stencils.forEach(p=>{ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.variant*Math.PI/4);ctx.strokeStyle=white;ctx.lineWidth=15;for(let i=0;i<6;i++){ctx.rotate(TAU/6);ctx.beginPath();ctx.ellipse(22,0,32,13,0,0,TAU);ctx.stroke();}ctx.beginPath();ctx.arc(0,0,12,0,TAU);ctx.stroke();ctx.restore();});
    state.knots.forEach(p=>{
      const tight=p.tightness??.35+Math.min(2,Math.round((p.r-32)/13))*.25;
      if(state.revealed){
        for(let band=0;band<6;band++){const radius=p.r*(.28+band*.18);ctx.beginPath();for(let i=0;i<=180;i++){const a=i/180*TAU,r=radius*(1+.045*Math.sin(a*17+p.x)+.025*Math.cos(a*31+p.y));const x=p.x+Math.cos(a)*r,y=p.y+Math.sin(a)*r;i?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.closePath();ctx.strokeStyle=band%2?'#e8e8d59c':'#eee9d2e6';ctx.lineWidth=(5+tight*8)*(1-band*.08);ctx.stroke();}
      }
      ctx.strokeStyle=white;ctx.lineWidth=state.revealed?5+tight*12:5;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,TAU);ctx.stroke();
      for(let i=0;i<28;i++){const a=i/28*TAU,r=p.r*(1+.12*Math.sin(i*7));ctx.globalAlpha=state.revealed?.35:.2;line([{x:p.x+Math.cos(a)*p.r*.3,y:p.y+Math.sin(a)*p.r*.3},{x:p.x+Math.cos(a)*r,y:p.y+Math.sin(a)*r}],state.revealed?'#f4efda':'#8c7f5d',1.5);}
      ctx.globalAlpha=1;if(!state.revealed)for(let j=-1;j<=1;j++)line([{x:p.x-p.r,y:p.y+j*5},{x:p.x+p.r,y:p.y+j*5}],'#8c7f5d',2);
    });
    state.wax.forEach(p=>line(p,white,state.revealed?7:9));
    if(!presenting&&state.phase===1){line([{x:135,y:330},{x:865,y:330}],'#9dbfc4',4);text('靛液水线 · 下移浸染 / 上提晾氧',500,315,17);}
    if(id==='P008'){ctx.save();ctx.globalAlpha=.12;for(let i=0;i<160;i++){const x=135+i*4.6;line([{x,y:105},{x:x+Math.sin(i)*1.5,y:525}],'#eae7d6',.7);}for(let i=0;i<90;i++)line([{x:135,y:105+i*4.7},{x:865,y:105+i*4.7}],'#132e45',.6);ctx.restore();}
    ctx.restore();text(id==='P008'?(state.revealed?'扎结大小与松紧，留下不同的渗染边界':state.phase===1?'下移浸入靛液 · 上提离水晾氧':'点住布面抓起一束，向外拉决定绞扎范围'):(state.revealed?'防染痕迹已展开':state.phase===1?'入染与晾氧，让蓝色逐步加深':'防染处会留下自己的形状'),500,558,17);
  }
  function drawBamboo(){
    if(state.phase===0){
      ctx.fillStyle='#a68c56';ctx.fillRect(270,100,460,420);for(let i=0;i<20;i++){line([{x:275+i*23,y:100},{x:275+i*23,y:520}],i%2?'#bba46c':'#c3b27b',2);}
      for(let i=0;i<Math.min(state.splits,14);i++){const x=280+i*31;ctx.fillStyle=i%2?'#cfbb82':'#bba36b';ctx.fillRect(x,110,24,410);ctx.strokeStyle='#867944';ctx.strokeRect(x,110,24,410);}text('顺纹劈篾 · 竹节以横线示意',500,558,16);
    }else{
      const gap=50-state.tightness*8,nv=Math.min(12,state.vertical.length+2),nh=Math.min(10,state.horizontal.length+2),x0=500-(nv-1)*gap/2,y0=310-(nh-1)*gap/2;
      const strip=presenting?28-Math.min(6,state.splits):28;
      const bounded=presenting&&state.tightness>0,x=bounded?x0-26:180,y=bounded?y0-25:110;
      const w=bounded?(nv-1)*gap+52:640,h=bounded?(nh-1)*gap+50:410;
      for(let c=0;c<nv;c++){ctx.fillStyle=c%2?'#b69b5f':'#c8ae72';ctx.fillRect(x0+c*gap-strip/2,y,strip,h);}
      for(let r=0;r<nh;r++){ctx.fillStyle=r%2?'#d0bd88':'#c3ac75';ctx.fillRect(x,y0+r*gap-strip/2,w,strip);}
      for(let r=0;r<nh;r++)for(let c=0;c<nv;c++)if((r+c)%2===0){ctx.fillStyle=c%2?'#b69b5f':'#c8ae72';ctx.fillRect(x0+c*gap-strip/2,y0+r*gap-strip/2,strip,strip);}
      if(state.tightness>0){ctx.strokeStyle='#927947';ctx.lineWidth=8;ctx.strokeRect(x0-28,y0-27,(nv-1)*gap+56,(nh-1)*gap+54);}
      text('横竖压挑 · 交点保持上下关系',500,558,16);
    }
  }
  function drawPaper(){drawPaperWorkshop(ctx,id,state,presenting,drag);}
  function printMotif(x=0,y=0,layer=0){
    ctx.save();ctx.translate(x,y);
    if(id==='P015'){
      ctx.font='38px KaiTi,STKaiti,serif';ctx.textAlign='center';
      ['一方水土','一脉手艺','以材成器','以手传心'].forEach((s,i)=>s.split('').forEach((ch,j)=>ctx.fillText(ch,280+i*145,170+j*85)));
      ctx.lineWidth=3;ctx.strokeRect(220,110,560,390);
    }else{
      ctx.lineWidth=5;ctx.lineCap='round';
      if(layer===0){line([{x:290,y:450},{x:380,y:340},{x:430,y:230},{x:520,y:180}],ctx.fillStyle,8);line([{x:380,y:340},{x:570,y:330},{x:680,y:270}],ctx.fillStyle,5);}
      if(layer===1){for(let i=0;i<6;i++){ctx.save();ctx.translate(520,190);ctx.rotate(i/6*TAU);ctx.beginPath();ctx.ellipse(24,0,38,16,0,0,TAU);ctx.fill();ctx.restore();}for(let i=0;i<5;i++){ctx.save();ctx.translate(675,275);ctx.rotate(i/5*TAU);ctx.beginPath();ctx.ellipse(18,0,27,13,0,0,TAU);ctx.fill();ctx.restore();}}
      if(layer===2){for(const [x1,y1,a]of [[400,320,-.7],[450,270,-1.2],[530,330,.2],[590,310,-.4]]){ctx.beginPath();ctx.ellipse(x1,y1,45,14,a,0,TAU);ctx.fill();}}
    }ctx.restore();
  }
  function drawPrint(){
    const p=state.phase,isColor=id==='P014';paperRect(170,80,660,460,'#efe6cc');
    if(p===0||p===1&&isColor){
      ctx.fillStyle='#9d7c4c';ctx.fillRect(205,105,590,405);
      if(images['wood-grain'].complete&&images['wood-grain'].naturalWidth){ctx.save();ctx.globalAlpha=.65;ctx.drawImage(images['wood-grain'],205,105,590,405);ctx.restore();}
      ctx.fillStyle=isColor?palette[state.color%3]:'#3f3a2d';
      ctx.save();if(isColor)ctx.translate(state.offset.x,state.offset.y);if(!isColor)ctx.globalAlpha=.25+Math.min(1,state.ink.length/10)*.75;printMotif(0,0,isColor?state.color%3:0);ctx.restore();
      for(const a of state.ink){if(isColor&&a.plate!==undefined&&a.plate!==state.color)continue;ctx.fillStyle=isColor?palette[state.color%3]+'33':'#242d2a22';ctx.fillRect(clamp(a.x,220,720)-35,clamp(a.y,130,450)-22,75,45);}
      if(isColor){ctx.strokeStyle='#527863';ctx.lineWidth=3;ctx.strokeRect(205,105,590,405);ctx.strokeStyle='#a45540';ctx.strokeRect(205+state.offset.x,105+state.offset.y,590,405);}
    }else{
      if(isColor){
        const plates=Array.from({length:state.plates},(_,i)=>i);
        if(presenting&&!plates.length)plates.push(...new Set(state.ink.map(q=>q.plate??0)));
        for(const i of plates){
          const ink=state.ink.filter(q=>q.plate===undefined||q.plate===i);
          ctx.fillStyle=palette[i%3];ctx.save();ctx.globalAlpha=Math.min(.95,.36+ink.length*.04);
          const x=state.offset.x*i/3,y=state.offset.y*i/3;
          printMotif(x,y,i);ctx.restore();
          for(const q of ink){
            ctx.save();ctx.beginPath();ctx.ellipse(q.x+x,q.y+y,58,40,0,0,TAU);ctx.clip();ctx.globalAlpha=.22;printMotif(x,y,i);ctx.restore();
          }
        }
      }
      else if(presenting){
        ctx.fillStyle='#30382f';ctx.save();ctx.globalAlpha=Math.min(.68,state.rubbing.length*.035+state.ink.length*.02);printMotif();ctx.restore();
        for(const q of [...state.ink,...state.rubbing]){
          ctx.save();ctx.beginPath();ctx.ellipse(q.x,q.y,60,44,0,0,TAU);ctx.clip();ctx.globalAlpha=.22;printMotif();ctx.restore();
        }
      }else{ctx.save();ctx.globalAlpha=state.revealed?1:Math.min(.8,state.rubbing.length/10);ctx.fillStyle='#30382f';printMotif();ctx.restore();if(!state.revealed){ctx.fillStyle='#f4edda66';ctx.fillRect(205,105,590,405);}}
    }
    text(isColor?'三块色版各司其色，角规帮助套准':'凸起版面受墨，纸背刷压完成转印',500,567,16);
  }
  function cutContains(q){const a=Math.atan2(q.y-310,q.x-500);return Math.hypot(q.x-500,q.y-310)<218&&a>=-Math.PI/2&&a<=-Math.PI/2+TAU/state.folds;}
  const cutSurface=document.createElement('canvas');cutSurface.width=W;cutSurface.height=H;
  function cutPattern(unfolded){
    const c=cutSurface.getContext('2d');c.clearRect(0,0,W,H);c.save();c.translate(500,310);
    const angle=TAU/state.folds;c.fillStyle='#ad4434';c.beginPath();if(unfolded)c.arc(0,0,218,0,TAU);else{c.moveTo(0,0);c.arc(0,0,218,-Math.PI/2,-Math.PI/2+angle);c.closePath();}c.fill();
    c.globalCompositeOperation='destination-out';
    for(let i=0;i<(unfolded?state.folds:1);i++){
      c.save();if(i%2){c.rotate((i+1)*angle);c.scale(-1,1);}else c.rotate(i*angle);
      // Clip to the original folded sector so an off-paper gesture cannot cut elsewhere.
      c.beginPath();c.moveTo(0,0);c.arc(0,0,218,-Math.PI/2,-Math.PI/2+angle);c.closePath();c.clip();
      state.cuts.forEach(points=>{if(points.length<2)return;c.beginPath();points.forEach((q,j)=>j?c.lineTo(q.x-500,q.y-310):c.moveTo(q.x-500,q.y-310));if(points.length>=3){c.closePath();c.fill();}c.lineWidth=5;c.lineCap='round';c.lineJoin='round';c.stroke();});c.restore();
    }
    c.restore();return cutSurface;
  }
  function drawCut(){
    const unfolded=state.phase===2&&state.unfolded;
    ctx.save();ctx.shadowColor='#56372e30';ctx.shadowBlur=12;ctx.shadowOffsetY=7;ctx.drawImage(cutPattern(unfolded),0,0);ctx.restore();
    if(!unfolded){ctx.drawImage(cutPattern(true),590,186,1000*.4,620*.4);text('展开预览',790,467,14);ctx.strokeStyle='#a5967566';ctx.lineWidth=1;ctx.beginPath();ctx.arc(790,310,95,0,TAU);ctx.stroke();}
    if(drag&&state.phase===1){const q=drag.last;ctx.save();ctx.translate(q.x,q.y);ctx.rotate(-.5);ctx.strokeStyle='#62715d';ctx.lineWidth=3;for(const y of [-9,9]){ctx.beginPath();ctx.arc(-16,y,7,0,TAU);ctx.moveTo(-10,y);ctx.lineTo(27,-y*.35);ctx.stroke();}ctx.restore();}
    text(unfolded?'剪口逐片镜像 · 留白来自你的轮廓':'红纸内画轮廓并松手 · 右侧同步预览',500,558,16);
  }
  function vesselPath(){
    const p=new Path2D(),top=id==='P027'?230:130,bottom=id==='P027'?440:485,height=bottom-top;p.moveTo(500-state.radii[0],top);
    const radius=(r,i)=>id==='P023'?r+(1-state.flatten)*Math.sin(i*.86)*5*Math.sin(i/23*Math.PI):r;
    state.radii.forEach((r,i)=>p.lineTo(500-radius(r,i),top+i/23*height));
    p.quadraticCurveTo(500,bottom+28,500+state.radii[23],bottom);for(let i=23;i>=0;i--)p.lineTo(500+radius(state.radii[i],i),top+i/23*height);p.closePath();return p;
  }
  let kilnDrawing=false;
  function fireKiln(){state.fired=true;state.kilnSamples??=[];state.kilnSamples.push({iron:state.iron,atmosphere:state.atmosphere,radii:[...state.radii],glaze:state.glaze});state.kilnSamples=state.kilnSamples.slice(-2);say('这一炉已烧好。左侧保留上一炉，右侧是这一炉；调整进风后可再烧一炉比较。');}
  function drawKilnRoom(){
    ctx.fillStyle='#b39270';ctx.beginPath();ctx.roundRect(125,130,630,370,[120,120,8,8]);ctx.fill();
    for(let y=150;y<500;y+=38)for(let x=135+(y%76?0:35);x<755;x+=70){ctx.strokeStyle='#79583c44';ctx.strokeRect(x,y,70,38);}
    const glow=ctx.createRadialGradient(440,430,5,440,390,260);glow.addColorStop(0,'#db9a57');glow.addColorStop(1,'#4d3b30');ctx.fillStyle=glow;ctx.fillRect(155,210,570,270);
    const live=state,samples=state.kilnSamples||[],last=samples.at(-1),previous=samples.at(-2);
    kilnDrawing=true;
    try{
      for(const [x,sample] of [[305,previous],[590,last]]){ctx.save();ctx.translate(x-500*.48,210-130*.48);ctx.scale(.48,.48);state={...live,...sample,fired:Boolean(sample)};drawClay();ctx.restore();}
    }finally{state=live;kilnDrawing=false;}
    text('窑炉里的两次烧成 · 同一器形，比较不同的釉面',500,85,24);
    text(previous?'上一炉':'烧前 / 尚无上一炉',305,190,18);text(last?'这一炉':'等待烧成',590,190,18);
    text('上一炉进风 '+Math.round((previous?.atmosphere??live.atmosphere)*100)+'%',305,445,16);text('这一炉进风 '+Math.round((last?.atmosphere??live.atmosphere)*100)+'%',590,445,16);
    ctx.fillStyle='#6e4830';ctx.fillRect(170,405,145,75);text('点窑门',242,432,21,'#f6dec0');text('烧一炉 →',242,461,21,'#f6dec0');
    line([{x:820,y:200},{x:820,y:430}],'#9b7b51',10);ctx.fillStyle='#526d55';ctx.beginPath();ctx.arc(820,200+live.atmosphere*230,20,0,TAU);ctx.fill();
    text('进风 ↕',820,170,20);text(Math.round(live.atmosphere*100)+'%',820,470,20);
    text('先拖右侧风门，再点窑门烧成；右边的新结果会与上一炉并排保留',500,551,18);
  }
  function drawClay(){
    if(id==='P027'&&state.phase===2&&!presenting&&!kilnDrawing){drawKilnRoom();return;}
    if(id==='P023'&&state.phase===0){
      const x=225,y=175,w=550,h=265;ctx.fillStyle='#876044';ctx.beginPath();ctx.moveTo(x,y);for(let i=0;i<=20;i++)ctx.lineTo(x+i*w/20,y+(1-state.flatten)*Math.sin(i*1.9)*14);ctx.lineTo(x+w,y+h);ctx.lineTo(x,y+h);ctx.closePath();ctx.fill();
      for(let i=0;i<80;i++){ctx.strokeStyle='#c59c6a33';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x+(i*71)%w,y+15);ctx.lineTo(x+(i*71)%w+10,y+h-8);ctx.stroke();}
      text('拍片后的厚薄，将进入围合的身筒',500,545,17);return;
    }
    const path=vesselPath(),gradient=ctx.createLinearGradient(310,0,690,0);
    if(id==='P023'){gradient.addColorStop(0,'#684b38');gradient.addColorStop(.4,'#aa7b50');gradient.addColorStop(1,'#694b36');}
    else if(id==='P024'){gradient.addColorStop(0,'#c9c7b8');gradient.addColorStop(.43,state.fired?'#f6f4e9':'#f2eddd');gradient.addColorStop(1,'#b3b6ad');}
    else{gradient.addColorStop(0,state.fired?'#161d1c':'#7f6b56');gradient.addColorStop(.4,state.fired?'#313834':'#c2aa85');gradient.addColorStop(1,state.fired?'#131c1c':'#70614f');}
    ctx.fillStyle=gradient;ctx.fill(path);ctx.save();ctx.clip(path);
    for(let i=0;i<34;i++){const y=140+i*10;ctx.strokeStyle=id==='P023'?'#c9a37722':'#f6efd827';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(500,y,180,12,0,0,Math.PI);ctx.stroke();}
    if(id==='P023'){
      const open=1-state.seam;
      line([{x:548+open*18,y:145},{x:548,y:475}],'rgba(62,42,31,'+(.09+open*.73)+')',1+open*7);
      if(state.polish){const light=ctx.createLinearGradient(356,0,470,0);light.addColorStop(0,'#ffe5b800');light.addColorStop(.45,'rgba(255,224,180,'+state.polish*.30+')');light.addColorStop(1,'#ffe5b800');ctx.fillStyle=light;ctx.fillRect(356,136,114,354);}
    }
    if(id==='P024')state.paint.forEach(p=>line(p,['#244c83','#386ca6','#567a9f'][(p[0]?.color||0)%3],6));
    if(id==='P023')state.paint.forEach(p=>line(p,'#483728',3));
    if(id==='P027'&&state.glaze>0){
      ctx.fillStyle='rgba(39,48,43,'+state.glaze*.74+')';ctx.fillRect(300,135,400,325);
      if(state.fired)for(let i=0;i<100;i++){const x=345+(i*47)%310,y=150+(i*71)%295;ctx.strokeStyle=i%3?'#ad8b50aa':'#d6b779a0';ctx.lineWidth=1+state.iron*2;
        if(state.atmosphere>.55){ctx.beginPath();ctx.arc(x,y,2+state.iron*4,0,TAU);ctx.stroke();}else{ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+(x-500)*.2,y+30,x+(x-500)*.35,y+65+state.iron*20);ctx.stroke();}}
    }
    if(id==='P024'&&state.glaze>0){
      const gloss=ctx.createLinearGradient(347,0,470,0);
      gloss.addColorStop(0,'#ffffff00');gloss.addColorStop(.35,'rgba(255,255,248,'+state.glaze*(state.fired?.35:.14)+')');gloss.addColorStop(1,'#ffffff00');
      ctx.fillStyle=gloss;ctx.fillRect(347,130,123,355);
    }
    ctx.restore();const foot=state.radii[23];ctx.fillStyle=gradient;ctx.beginPath();ctx.ellipse(500,id==='P027'?440:485,foot,14,0,0,TAU);ctx.fill();ctx.strokeStyle=id==='P023'?'#5c4331':'#a8a38e';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(500,id==='P027'?447:492,foot*.9,8,0,0,Math.PI);ctx.stroke();const r=state.radii[0];ctx.fillStyle=id==='P027'&&state.fired?'#202e29':id==='P023'?'#654832':'#b9b8aa';ctx.beginPath();ctx.ellipse(500,id==='P027'?230:130,r,14,0,0,TAU);ctx.fill();ctx.strokeStyle=id==='P027'?'#ab8355':'#e1d7bd';ctx.lineWidth=4;ctx.stroke();
    if(id==='P023'&&state.phase===1){ctx.fillStyle='#9c7853';ctx.beginPath();ctx.ellipse(500,485,state.radii[23],12,0,0,TAU);ctx.fill();}
    text(id==='P027'?'盏形与铁釉为数字示意，不预测真实烧成':id==='P023'?'泥片、接缝与修光，共同形成身筒':'拉坯轮廓与青花笔迹同时保留',500,558,16);
  }
  function enamelCells(){
    const cells=[],petals=id==='P031'?8:6;
    const curve=(path,a,points)=>{const rotate=([x,y])=>[500+x*Math.cos(a)-y*Math.sin(a),310+x*Math.sin(a)+y*Math.cos(a)];const p=points.map(rotate);path.moveTo(...p[0]);path.bezierCurveTo(...p[1],...p[2],...p[3]);path.bezierCurveTo(...p[4],...p[5],...p[0]);path.closePath();};
    for(let i=0;i<petals;i++){
      const p=new Path2D(),a=i/petals*TAU-Math.PI/2,points=id==='P031'?[[28,0],[63,-19],[121,-46],[178,0],[121,46],[63,19]]:[[30,0],[63,-53],[157,-57],[174,0],[157,57],[63,53]];
      curve(p,a,points);cells.push({path:p,rule:'nonzero'});
    }
    const center=new Path2D();center.arc(500,310,24,0,TAU);center.closePath();cells.push({path:center,rule:'nonzero'});
    const ground=new Path2D();ground.arc(500,310,212,0,TAU);ground.closePath();
    // The background is one actual closed compartment with the petals removed.
    for(let i=0;i<petals;i++){const a=i/petals*TAU-Math.PI/2,points=id==='P031'?[[28,0],[63,-19],[121,-46],[178,0],[121,46],[63,19]]:[[30,0],[63,-53],[157,-57],[174,0],[157,57],[63,53]];curve(ground,a,points);}
    ground.moveTo(524,310);ground.arc(500,310,24,0,TAU);ground.closePath();cells.push({path:ground,rule:'evenodd'});
    return cells;
  }
  function cellAt(q){const cells=enamelCells();for(let i=0;i<cells.length;i++)if(hitContext.isPointInPath(cells[i].path,q.x,q.y,cells[i].rule))return i;return null;}
  function drawEnamel(){
    const cells=enamelCells(),g=ctx.createRadialGradient(430,230,10,500,310,230);g.addColorStop(0,'#d9ba82');g.addColorStop(.68,'#b08a54');g.addColorStop(1,'#7e623e');
    ctx.save();ctx.shadowColor='#4d432b30';ctx.shadowBlur=17;ctx.shadowOffsetY=10;ctx.fillStyle=g;ctx.beginPath();ctx.arc(500,310,222,0,TAU);ctx.fill();ctx.restore();
    const order=[cells.length-1,...cells.slice(0,-1).map((_,i)=>i)];
    order.forEach(i=>{const cell=cells[i],filled=state.fills[i]!==undefined;ctx.fillStyle=filled?palette[state.fills[i]%palette.length]:g;ctx.fill(cell.path,cell.rule);
      ctx.strokeStyle=i<state.wires?'#8c6a36':'#7d6d495e';ctx.lineWidth=i<state.wires?7:1.6;ctx.stroke(cell.path);
      if(i<state.wires){ctx.strokeStyle='#e6ce92';ctx.lineWidth=3;ctx.stroke(cell.path);}
      if(state.firing===1&&filled){ctx.save();ctx.globalAlpha=.28;ctx.lineWidth=12;ctx.strokeStyle='#514331';ctx.stroke(cell.path);ctx.restore();}
    });
    ctx.strokeStyle='#7b5e34';ctx.lineWidth=9;ctx.beginPath();ctx.arc(500,310,216,0,TAU);ctx.stroke();ctx.strokeStyle='#ead399';ctx.lineWidth=3;ctx.beginPath();ctx.arc(500,310,217,0,TAU);ctx.stroke();
    if(state.firing>=3){ctx.strokeStyle='#fff2cb77';ctx.lineWidth=3;ctx.beginPath();ctx.arc(500,310,208,Math.PI,Math.PI*1.6);ctx.stroke();}
    text(id==='P031'?'莲瓣与地子各成封闭色格 · 丝界逐段掐出':'花瓣与花心各成色区 · 曲线由铜丝围合',500,562,16);
  }
  function drawFiligree(){
    ctx.save();
    ctx.strokeStyle='#a68a4c';ctx.lineWidth=6;ctx.beginPath();
    if(presenting){
      const plate=ctx.createLinearGradient(100,90,900,540);plate.addColorStop(0,'#725e40');plate.addColorStop(.55,'#514a39');plate.addColorStop(1,'#806948');
      ctx.roundRect(96,69,808,492,55);ctx.fillStyle=plate;ctx.fill();ctx.stroke();ctx.clip();
    }else{ctx.ellipse(500,310,265,190,0,0,TAU);ctx.stroke();}
    state.wires.forEach(p=>{line(p,'#bda363',5);line(p,'#ead5a0',1.5);});
    state.joins.forEach(p=>{ctx.fillStyle='#e4cd91';ctx.beginPath();ctx.arc(p.x,p.y,7,0,TAU);ctx.fill();});
    state.gems.forEach(p=>{const color=palette[p.color%palette.length];ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(p.x,p.y-24);ctx.lineTo(p.x+21,p.y);ctx.lineTo(p.x,p.y+24);ctx.lineTo(p.x-21,p.y);ctx.closePath();ctx.fill();ctx.strokeStyle='#ddc886';ctx.lineWidth=3;ctx.stroke();line([{x:p.x-12,y:p.y-8},{x:p.x+8,y:p.y+10}],'#ffffff66',2);});
    ctx.restore();
    text('空隙、丝工与饰石，共同构成轻巧的饰面',500,558,16);
  }
  function drawChase(){
    const gradient=ctx.createRadialGradient(430,230,20,500,320,300);gradient.addColorStop(0,'#e1e0d3');gradient.addColorStop(.6,'#a5aaa5');gradient.addColorStop(1,'#6d7874');
    ctx.fillStyle=gradient;ctx.beginPath();ctx.ellipse(500,310,290,205,0,0,TAU);ctx.fill();
    state.dents.forEach(p=>{const g=ctx.createRadialGradient(p.x-5,p.y-6,2,p.x,p.y,p.r);g.addColorStop(0,'#eef0df99');g.addColorStop(.7,'#8c969080');g.addColorStop(1,'#4c5c5140');ctx.fillStyle=g;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,TAU);ctx.fill();});
    state.engraved.forEach(p=>{line(p,'#4b5d55',5);line(p.map(q=>({x:q.x,y:q.y+2})),'#d1d6ca',1.5);});
    if(state.polish>0){ctx.strokeStyle='rgba(255,255,239,'+state.polish*.55+')';ctx.lineWidth=13;ctx.beginPath();ctx.ellipse(500,310,270,180,0,Math.PI,Math.PI*1.7);ctx.stroke();}
    text('体积起伏、凹入錾线与推光表面，是不同的痕迹',500,558,16);
  }
  function drawGold(){
    const size=clamp(170*state.spread,170,370),left=500-size/2,top=310-size/2;
    if(state.laid){paperRect(220,95,560,430,'#4f4c38');ctx.strokeStyle='#8d7c4e';ctx.lineWidth=2;ctx.strokeRect(231,106,538,408);}
    else if(!presenting){ctx.fillStyle='#5b594a';ctx.fillRect(235,85,530,455);}
    const foil=ctx.createLinearGradient(left,top,left+size,top+size);
    foil.addColorStop(0,'#a88337');foil.addColorStop(.44,'#e8ca74');foil.addColorStop(.74,'#b59546');foil.addColorStop(1,'#ead186');
    ctx.fillStyle=foil;ctx.beginPath();ctx.moveTo(left,top);ctx.lineTo(left+size,top+(state.cut?0:9));ctx.lineTo(left+size+(state.cut?0:12),top+size);ctx.lineTo(left-(state.cut?0:9),top+size-(state.cut?0:6));ctx.closePath();ctx.fill();
    ctx.save();ctx.clip();
    for(let i=0;i<4;i++){
      const x=500+(i%2?1:-1)*size/4,y=310+(i>=2?1:-1)*size/4,r=size/3;
      const light=ctx.createRadialGradient(x,y,0,x,y,r);
      light.addColorStop(0,'rgba(255,237,175,'+Math.min(.42,state.hits[i]*.06)+')');light.addColorStop(1,'#ffedaf00');
      ctx.fillStyle=light;ctx.fillRect(x-r,y-r,r*2,r*2);
      if(!state.laid)text(String(state.hits[i]),x,y+5,16,'#7c6a39');
    }
    ctx.restore();
    text(state.laid?'延展后的薄箔，成为饰面的金色层':state.cut?'箔边已切齐，下一步贴饰':'四区交替受力 · 观察面积与相对厚度',500,567,16);
  }
  function drawLacquer(){
    const g=ctx.createLinearGradient(250,100,700,480);g.addColorStop(0,'#273e36');g.addColorStop(.6,'#1c302a');g.addColorStop(1,'#344b3c');
    ctx.fillStyle=g;ctx.beginPath();ctx.roundRect(190,105,620,420,35);ctx.fill();ctx.strokeStyle='#849078';ctx.lineWidth=2;ctx.stroke();
    state.incisions.forEach(p=>line(p,'#0d1e19',8));
    state.fills.forEach(f=>{const p=state.incisions[f.index];if(p)line(p,palette[f.color%palette.length],5);});
    if(state.polish>0){ctx.strokeStyle='rgba(239,232,191,'+state.polish*.27+')';ctx.lineWidth=5;ctx.beginPath();ctx.roundRect(207,120,586,385,27);ctx.stroke();}
    text('色线留在凹槽，漆地留在槽外',500,563,17);
  }
  function showReference(){
    if(!reference)return;const dialog=$('atelierReferenceDialog');$('atelierReferenceTitle').textContent=profile.shortName+' · 实物与资料';$('atelierLargeReference').src=reference.file;$('atelierLargeReference').alt=reference.title;
    $('atelierReferenceCredit').textContent=reference.title+' · '+(reference.relation||'')+' · '+(reference.credit||'出处见原页')+' · '+(reference.license||'许可见原页');
    $('atelierReferenceSource').href=reference.sourceUrl;$('atelierProjectContext').textContent=project.rawMaterial+'｜'+(project.techniques||[]).join('、');$('atelierProjectSource').href=paperProjects[id]?.source||project.sourceUrl;dialog.showModal();
  }
  function reset(){state=initial(id);history=[];drag=null;stroke=null;save();updateUI();say(profile.intent+' 先从'+profile.actions[0]+'开始。');queue();}
  function undo(){if(!history.length)return;state=JSON.parse(history.pop());drag=null;stroke=null;save();updateUI();say('已撤销刚才的动作，保留之前的材料痕迹。');queue();}
  async function open(projectId,data){
    const next=catalog[projectId],recipe=materialExercises[projectId];if(!next||next.mode!=='atelier'&&!recipe)throw Error('No atelier for '+projectId);
    if(active)pause();id=projectId;profile=recipe?{...next,family:'material',recipe,actions:recipe.steps.map(step=>step.title),intent:recipe.intent}:next;project=projects.find(p=>p.id===id);extras=data;active=true;host.hidden=false;history=[];
    state=initial(id);try{const saved=JSON.parse(localStorage.getItem('material-atlas-atelier-'+id)||'null');if(saved?.id===id&&[0,1,2].includes(saved.phase))state={...state,...saved};}catch{}
    if(recipe)state.marks=normalizeMaterialMarks(recipe,state.marks);
    if(profile.family==='paper'){
      profile={...profile,actions:paperProjects[id].steps};
      paperWork(state);
    }
    if(profile.family==='weave')textileWork(state);
    keyboardPoint=null;
    const photos=(extras?.photos||[]).filter(p=>p.projectId===id);reference=photos.find(p=>extras?.photoLinkTypes?.[p.id]==='craft_example')||photos[0];
    updateUI();resize();say(state.complete?'上次的试作已经保留，可以继续创作。':profile.recipe?'位置和路线由你决定。按步骤试作，最后合成一件作品。':profile.intent);
  }
  function pause(){if(!active)return;input('cancel',{});save();active=false;cancelAnimationFrame(frame);frame=0;if($('atelierReferenceDialog').open)$('atelierReferenceDialog').close();}
  function finish(){
    if(!active)return null;input('cancel',{});state.complete=profile.actions.every((_,i)=>canAdvance(i));updateUI();queue();save();
    return {title:profile.shortName+' · '+(state.complete?'试作已收好':'进度已保留'),message:state.complete?'自己的材料痕迹已经保留，可保存图像或继续细看实物。':'已保留当前试作，下次可回到任一工序继续。',completed:state.complete,phase:state.phase,projectId:id};
  }
  function hasWork(){
    const blank=initial(id);
    return Object.keys(blank).some(key=>!['phase','complete','color','variant','revealed','unfolded'].includes(key)&&JSON.stringify(state[key])!==JSON.stringify(blank[key]));
  }
  function finishArtwork(){
    if(!active||!hasWork())return false;
    finish();showFinished();
    return true;
  }
  function showFinished(){
    const output=document.createElement('canvas');output.width=W;output.height=H;
    const liveContext=ctx,liveState=state;
    try{
      ctx=output.getContext('2d');presenting=true;
      state={...state,phase:2,unfolded:true,revealed:true};
      if(profile.recipe)drawFinishedMaterial(ctx,profile.recipe,state,images['wood-grain']);
      else drawFamily();
    }finally{ctx=liveContext;state=liveState;presenting=false;}
    const caption=profile.family==='weave'?'将你织出的配色与组织连续铺展成展示织片，保留分区、挑经与绣线。可返回继续细织。':id==='P018'?'木雕装在檐下，砖雕嵌入门罩，石雕安在侧窗。'+(state.complete?'三道工序的痕迹都留在这座门楼上。':'已留下你的雕刻，空白的部位可以回去接着做。'):'根据你在各工序留下的操作合成。可以保存作品，也可以继续创作。';
    window.CreationFlow.presentArtwork(output,'我的'+(paperProjects[id]?.name||profile.shortName),caption);
  }
  stage.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();stage.setPointerCapture(e.pointerId);input('down',e);});stage.addEventListener('pointermove',e=>input('move',e));stage.addEventListener('pointerup',e=>input('up',e));stage.addEventListener('pointercancel',()=>input('cancel',{}));
  stage.addEventListener('keydown',e=>{
    if(e.target!==stage)return;
    if(e.key==='Escape'){input('cancel',{});return;}
    if(e.key==='Enter'){e.preventDefault();next();return;}
    const arrows={ArrowLeft:[-16,0],ArrowRight:[16,0],ArrowUp:[0,-16],ArrowDown:[0,16]},delta=arrows[e.key];
    if((profile.recipe||profile.family==='weave')&&(delta||e.key===' ')){
      e.preventDefault();
      const motion=profile.recipe?.steps[state.phase].motion||'sweep';
      keyboardPoint??={x:motion==='fit'?154:500,y:315};
      if(delta){keyboardPoint.x=clamp(keyboardPoint.x+delta[0],120,880);keyboardPoint.y=clamp(keyboardPoint.y+delta[1],100,530);}
      const b=stage.getBoundingClientRect(),event={keyboard:true,clientX:b.left+offset.x+keyboardPoint.x*scale,clientY:b.top+offset.y+keyboardPoint.y*scale};
      if(delta){if(drag)input('move',event);}
      else if(!e.repeat){
        if(drag)input('up',event);
        else{input('down',event);if(motion==='tap')input('up',event);}
      }
      queue();return;
    }
    if(e.key===' '){e.preventDefault();const a=actions()[0];if(a&&!a.disabled){checkpoint();a.fn();changed();}}
  });
  $('atelierNext').addEventListener('click',next);$('atelierReset').addEventListener('click',reset);$('atelierUndo').addEventListener('click',undo);$('atelierSave').addEventListener('click',showFinished);$('atelierReference').addEventListener('click',showReference);
  $('atelierCloseReference').addEventListener('click',()=>$('atelierReferenceDialog').close());
  $('atelierCamera').addEventListener('click',()=>{if($('cameraHandsToggle')?.getAttribute('aria-pressed')!=='true')$('cameraHandsToggle')?.click();});
  new ResizeObserver(resize).observe(stage);document.addEventListener('visibilitychange',()=>{if(document.hidden&&active)input('cancel',{});});window.addEventListener('pagehide',pause);
  window.CraftAtelier={get claspAction(){return active&&state.phase===0?(id==='P016'?'对折':id==='P023'?'拍压':''):'';},clasp(){if(!this.claspAction)return false;checkpoint();actions()[0].fn();changed();save();return true;},open,pause,input,finish,finishArtwork,next,selectStep,reset,undo,get active(){return active;},get state(){return state?{...JSON.parse(JSON.stringify(state)),family:profile.family,canAdvance:canAdvance(),historyLength:history.length}:null;}};
})();
