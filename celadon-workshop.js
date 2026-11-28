/* A small, stateful craft simulation. Raster surfaces retain photographic
   material detail; editable profile bands, immersion and placement drive them. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id), stage = $('celadonStage'), canvas = $('celadonCanvas');
  const ctx = canvas.getContext('2d'), reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const key = 'material-atlas-celadon-scroll-v1';
  const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
  const names = ['修坯','施青釉','装匣','观色'];
  const assets = {}, imageNames = ['bowl-clay','bowl-wet','bowl-fired','bowl-wet-upright','pottery-wheel','loop-trimmer','dipping-tongs','bamboo-rib','glaze-basin','saggar'];
  let active = false, engaged = false, selectedTool = 'loop', point = null, lastPoint = null, handDown = null, mode = 'mouse';
  let raf = 0, savedTimer = 0, demoFrame = 0, demoSnapshot = null, firingStart = 0, stageScale = 1, stageX = 0, stageY = 0;
  let chips = [], zoom = 1, resultPan = {x:0,y:0}, cameraObserver;
  const fresh = () => ({step:0,trim:Array(32).fill(0),trimDistance:0,glaze:0,dipped:false,glazed:false,position:{x:260,y:50},placed:false,fired:false,history:[]});
  let state = fresh();
  try {
    const value = JSON.parse(localStorage.getItem(key));
    if (value && Number.isInteger(value.step) && value.step>=0 && value.step<=3 && Array.isArray(value.trim) && value.trim.length===32 && value.trim.every(n=>Number.isFinite(n)&&n>=0&&n<=.06) && Number.isFinite(value.glaze) && value.glaze>=0 && value.glaze<=1 && Number.isFinite(value.trimDistance) && value.position && Number.isFinite(value.position.x) && Number.isFinite(value.position.y)) {
      state={...fresh(),...value,history:Array.isArray(value.history)?value.history.filter(s=>typeof s==='string').slice(-20):[]};
    }
  } catch {}
  function snapshot() { const value={...state};delete value.history;return JSON.stringify(value); }
  function checkpoint() { state.history.push(snapshot());if(state.history.length>20)state.history.shift(); }
  function saveState() { clearTimeout(savedTimer);if(demoSnapshot)return;try{localStorage.setItem(key,JSON.stringify(state));}catch{} }
  function scheduleSave() { clearTimeout(savedTimer);if(!demoSnapshot)savedTimer=setTimeout(saveState,250); }
  const say = text => { if($('celadonFeedback').textContent!==text)$('celadonFeedback').textContent=text; };
  const ready = Promise.all(imageNames.map(name=>new Promise((resolve,reject)=>{
    const image=new Image();image.onload=()=>{assets[name]=image;resolve();};image.onerror=()=>reject(Error('工坊素材未载入：'+name));image.src='images/creation/'+name+'.webp';
  }))).catch(error=>{say('工坊素材暂未载入，请刷新后重试。');console.error(error);});
  function image(name,x,y,w,h,alpha=1) {
    const asset=assets[name];if(!asset)return;
    ctx.save();ctx.globalAlpha=alpha;ctx.drawImage(asset,x,y,w,h);ctx.restore();
  }
  function bandAt(t,reverse=false) {
    const x=clamp(reverse?1-t:t,0,1)*31,i=Math.min(30,Math.floor(x)),f=x-i;
    return state.trim[i]*(1-f)+state.trim[i+1]*f;
  }
  function warpedImage(name,box,reverse=false,alpha=1,target=ctx) {
    const asset=assets[name];if(!asset)return;
    target.save();target.globalAlpha=alpha;
    const strips=80;
    for(let row=0;row<strips;row++){
      const t=row/strips,cut=bandAt(t,reverse),sy=t*asset.height,sh=asset.height/strips+.8;
      const width=box.w*(1-cut),x=box.x+(box.w-width)/2;
      target.drawImage(asset,0,sy,asset.width,Math.min(sh,asset.height-sy),x,box.y+t*box.h,width,box.h/strips+.6);
    }
    target.restore();
  }
  function uprightBowl(box,target=ctx){
    const coverage=state.glazed?.865:Math.min(.865,.10+state.glaze*.765);
    target.save();target.filter='sepia(.62) saturate(.8)';
    warpedImage('bowl-wet-upright',box,true,1,target);
    target.restore();
    if(state.glaze<=0)return;
    target.save();target.beginPath();target.rect(box.x,box.y,box.w,box.h*coverage);target.clip();
    warpedImage(state.fired&&state.placed?'bowl-fired':'bowl-wet-upright',box,true,1,target);
    target.restore();
  }
  function bowlBox() {
    if(state.step===0)return {x:190,y:40,w:620,h:425};
    if(state.step===1)return {x:state.position.x,y:state.position.y,w:355,h:244};
    if(state.step===2)return {x:state.position.x,y:state.position.y,w:300,h:205};
    return {x:255+resultPan.x,y:35+resultPan.y,w:490*zoom,h:370*zoom};
  }
  function insideBowl(q,box=bowlBox()) {
    const u=(q.x-box.x)/box.w,v=(q.y-box.y)/box.h;
    if(u<.055||u>.95||v<.055||v>.97)return false;
    if(state.step===0 || state.step===1){
      const half=.17+.31*Math.pow(clamp((v-.08)/.86,0,1),.75);
      return Math.abs(u-.5)<half;
    }
    return Math.pow((u-.5)/.47,2)+Math.pow((v-.48)/.51,2)<1.1;
  }
  function label(text,x,y,toX,toY) {
    ctx.save();ctx.font='17px KaiTi, STKaiti, serif';ctx.fillStyle='#5e765e';ctx.strokeStyle='#87947a';ctx.lineWidth=1;
    ctx.fillText(text,x,y);if(Number.isFinite(toX)){const width=ctx.measureText(text).width;ctx.beginPath();ctx.moveTo(x+width+10,y-5);ctx.lineTo(toX,toY);ctx.stroke();}ctx.restore();
  }
  function toolAt(q,gripped=false) {
    if(!q || state.step===3)return;
    const tool=state.step===0?(selectedTool==='rib'?'bamboo-rib':'loop-trimmer'):'dipping-tongs';
    const asset=assets[tool];if(!asset)return;
    const width=tool==='bamboo-rib'?180:350,height=width*asset.height/asset.width;
    ctx.save();ctx.translate(q.x,q.y);ctx.rotate(gripped?.12:-.09);
    ctx.globalAlpha=gripped?1:.84;
    ctx.drawImage(asset,-width*.04,-height*.50,width,height);ctx.restore();
  }
  function drawShavings(now) {
    chips=chips.filter(c=>now-c.time<9000);
    chips.forEach(c=>{
      const age=Math.min(1,(now-c.time)/500);
      const x=c.x+c.vx*age,y=c.y+c.vy*age+age*age*28;
      ctx.save();ctx.translate(x,y);ctx.rotate(c.angle);ctx.beginPath();ctx.moveTo(-6,0);ctx.bezierCurveTo(-12,-10,11,-13,7,-3);ctx.bezierCurveTo(4,5,-3,4,-4,1);
      ctx.strokeStyle='#b3a18b';ctx.lineWidth=3;ctx.stroke();ctx.strokeStyle='#f0e4d1';ctx.lineWidth=1.3;ctx.stroke();ctx.restore();
    });
  }
  function drawFront(name,box,fraction) {
    const asset=assets[name];if(!asset)return;
    ctx.drawImage(asset,0,asset.height*fraction,asset.width,asset.height*(1-fraction),box.x,box.y+box.h*fraction,box.w,box.h*(1-fraction));
  }
  function drawBowlGlaze(box) {
    warpedImage('bowl-clay',box);
    if(state.glazed){warpedImage('bowl-wet',box);return;}
    if(state.glaze>0) {
      ctx.save();const top=box.y+box.h*(1-state.glaze*.86);
      ctx.beginPath();ctx.rect(box.x,top,box.w,box.h);ctx.clip();warpedImage('bowl-wet',box);ctx.restore();
    }
  }
  function draw(now=performance.now(),target=ctx) {
    if(!active && target===ctx)return;
    const rect=stage.getBoundingClientRect();if(!rect.width||!rect.height)return;
    const dpr=Math.min(devicePixelRatio||1,2);
    if(canvas.width!==Math.round(rect.width*dpr)||canvas.height!==Math.round(rect.height*dpr)){canvas.width=Math.round(rect.width*dpr);canvas.height=Math.round(rect.height*dpr);}
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);
    stageScale=Math.min(rect.width/1000,rect.height/560);
    stageX=(rect.width-1000*stageScale)/2;stageY=(rect.height-560*stageScale)/2;
    ctx.setTransform(dpr*stageScale,0,0,dpr*stageScale,dpr*stageX,dpr*stageY);
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    const box=bowlBox();
    if(state.step===0) {
      image('pottery-wheel',60,335,880,235);
      warpedImage('bowl-clay',box);
      drawShavings(now);
      if(point) toolAt(point,engaged);
    } else if(state.step===1) {
      const basin={x:175,y:290,w:650,h:262};
      image('glaze-basin',basin.x,basin.y,basin.w,basin.h);
      drawBowlGlaze(box);
      if(engaged) toolAt({x:box.x+box.w*.56,y:box.y+box.h*.13},true);
      else if(point)toolAt(point);
      if(state.glazed && box.y+box.h<410) {
        for(let i=0;i<4;i++){
          const p=reduced.matches?.4:((now*.0008+i*.24)%1),x=box.x+box.w*(.25+i*.16),y=box.y+box.h*.9;
          ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+2,y+8+p*22,x+1,y+13+p*30);ctx.strokeStyle='#c8d2c5';ctx.lineWidth=3.5;ctx.stroke();
        }
        label('釉浆流退',box.x+box.w*.71,box.y+box.h*.99);
      }
      drawFront('glaze-basin',basin,.61);
      label('圈足留白',box.x-35,box.y+15,box.x+box.w*.42,box.y+box.h*.13);
    } else if(state.step===3&&!state.placed){
      uprightBowl(bowlBox());label('器坯尚未装匣，可以回到上一步继续。',290,525);
    } else if(state.step===2 || !state.fired) {
      const saggar={x:500,y:205,w:420,h:310};
      image('saggar',saggar.x,saggar.y,saggar.w,saggar.h);
      const b=state.step===3?{x:560,y:240,w:300,h:205}:box;
      uprightBowl(b);
      if(engaged)toolAt({x:b.x+b.w*.58,y:b.y+b.h*.16},true);
      ctx.save();ctx.beginPath();ctx.moveTo(500,275);ctx.bezierCurveTo(585,385,835,385,920,275);ctx.lineTo(920,515);ctx.lineTo(500,515);ctx.closePath();ctx.clip();image('saggar',saggar.x,saggar.y,saggar.w,saggar.h);ctx.restore();
      if(state.step===2){
        label(state.placed?'器坯已落稳':'对准匣钵，再张手放下。',465,550);
        if(!state.placed){ctx.save();ctx.setLineDash([5,7]);ctx.strokeStyle='#9aa58b';ctx.beginPath();ctx.ellipse(710,300,130,43,0,0,Math.PI*2);ctx.stroke();ctx.restore();}
      } else {
        const t=clamp((now-firingStart)/3000,0,1);
        ctx.fillStyle='rgba(164,101,49,'+(Math.sin(t*Math.PI)*.09)+')';ctx.fillRect(30,80,940,470);
        ctx.fillStyle='#657258';ctx.font='24px KaiTi, STKaiti, serif';ctx.fillText(t<.32?'装窑':t<.68?'烧成':'冷却',250,220);
        ctx.font='15px KaiTi, serif';ctx.fillText('以简化过渡，等一抹青。',190,255);
        if(t>=1){state.fired=true;saveState();updateUI();}
      }
    } else {
      uprightBowl(bowlBox());
      label('一件青瓷，留住你的修整痕迹。',290,525);
    }
    if(active && ((engaged&&state.step===1)||(!state.fired&&state.placed&&state.step===3)||chips.some(c=>now-c.time<550)))queue();
  }
  function queue() { if(!raf && active)raf=requestAnimationFrame(time=>{raf=0;draw(time);}); }
  function stagePoint(input) {
    const r=stage.getBoundingClientRect();
    return {x:(input.clientX-r.left-stageX)/stageScale,y:(input.clientY-r.top-stageY)/stageScale};
  }
  function updateContact(text) {
    $('celadonContact').textContent=text || (state.step===0?(engaged?'修整中':'工具已抬起'):state.step===3?'窑后观色':engaged?'器坯已拿稳':'等待拿起器坯');
    $('celadonContact').classList.toggle('engaged',engaged);
  }
  function stepComplete(step) { return step===0?state.trimDistance>12:step===1?state.glazed:step===2?state.placed:state.fired&&state.placed; }
  function tools() {
    const definitions=state.step===0?[['loop','loop-trimmer','环形修坯刀'],['rib','bamboo-rib','竹刮片']]:state.step<3?[['tongs','dipping-tongs','持坯夹']]:[];
    $('celadonTools').replaceChildren();
    definitions.forEach(def=>{
      const button=document.createElement('button');button.type='button';button.className='celadon-tool';button.dataset.tool=def[0];
      button.setAttribute('aria-pressed',String(selectedTool===def[0]));button.setAttribute('aria-label','选用'+def[2]);
      const img=new Image();img.src='images/creation/'+def[1]+'.webp';img.alt='';const span=document.createElement('span');span.textContent=def[2];button.append(img,span);
      button.addEventListener('click',()=>{if(demoSnapshot)stopDemo();cancelContact();selectedTool=def[0];tools();say('已选用'+def[2]+'。'+(state.step===0?'移到圈足，点击或握拳落刀。':'移到器坯，点击或握拳拿起。'));queue();});
      $('celadonTools').append(button);
    });
  }
  function updateUI() {
    const step=state.step;
    document.body.dataset.celadonStep=String(step);
    $('flowTitle').textContent='龙泉青瓷 · '+names[step];
    $('flowSubtitle').textContent='从一只小碗，试一段手艺。';
    Array.from($('celadonSteps').children).forEach((li,i)=>{li.classList.toggle('completed',stepComplete(i));li.firstElementChild.setAttribute('aria-current',i===step?'step':'false');});
    const content=[
      ['先修圈足','刀口贴近圈足，轻轻修去凸起。','握拳落刀 · 张手抬刀','握拳移动：控制刀口','进入施釉 →'],
      ['缓缓入釉，再提起','保留圈足，让多余釉浆流回盆中。','握拳拿起 · 张手放回','握拳移动：控制器坯','进入装匣 →'],
      ['装入匣钵，轻轻放稳','移到匣钵开口，留出四周的空隙。','握拳拿起 · 张手放下','握拳移动：对准匣钵','烧成观色 →'],
      ['等一抹青','观察器形与釉色的变化。','张掌定位 · 握拳选中','张手移动：查看局部','完成作品']
    ][step];
    $('celadonAction').textContent=content[0];$('celadonInstruction').textContent=content[1];
    $('celadonPinchHint').textContent=content[2];$('celadonMoveHint').textContent=content[3];$('celadonNext').textContent=content[4];
    $('celadonSave').hidden=!(step===3&&state.fired&&state.placed);
    $('celadonUndo').textContent=step===0?'撤销这一刀':'撤销上一步';$('celadonUndo').disabled=!state.history.length;
    $('celadonShowDemo').hidden=step===3;
    selectedTool=step===0?(selectedTool==='rib'?'rib':'loop'):'tongs';
    updateContact();tools();updateInputHint();queue();
  }
  function updateInputHint() {
    $('celadonMouseMode').setAttribute('aria-pressed',String(mode==='mouse'));
    $('celadonCameraMode').setAttribute('aria-pressed',String(mode==='camera'));
    $('celadonInputHint').textContent=mode==='camera'?(state.step===0?'握拳落刀，握拳移动操作；张手即抬刀。离开镜头会自动释放。':'握拳拿稳器坯，缓移操作；张手放下，离开镜头会自动释放。'):(state.step===0?'点击切换落刀 / 抬刀，移动鼠标控制工具。':'点击拿起 / 放下器坯，移动鼠标控制位置。');
  }
  function syncCamera() {
    if(!active)return;
    const panel=$('cameraHandsPanel'),button=$('cameraHandsToggle');if(!panel||!button)return;
    const visible=!panel.hidden;
    panel.classList.add('docked');panel.classList.remove('compact');
    if(panel.parentElement!==$('celadonCameraDock'))$('celadonCameraDock').append(panel);
    $('cameraWelcome').hidden=visible;
    if(button.getAttribute('aria-pressed')==='true')mode='camera';else if(button.getAttribute('aria-busy')!=='true')mode='mouse';
    updateInputHint();
  }
  function setMode(next) {
    cancelContact();mode=next;
    if(next==='camera'){
      const button=$('cameraHandsToggle');if(button?.getAttribute('aria-pressed')!=='true'&&button?.getAttribute('aria-busy')!=='true')button?.click();
    } else if($('cameraHandsToggle')?.getAttribute('aria-pressed')==='true')$('handsStop')?.click();
    updateInputHint();syncCamera();
  }
  function toggleContact(q) {
    if(state.step===3){zoom=zoom===1?1.35:1;queue();return;}
    if(engaged) {
      if(state.step===2){
        const b=bowlBox(),cx=b.x+b.w/2,cy=b.y+b.h*.4;
        if(cx>590&&cx<835&&cy>225&&cy<385){
          state.placed=true;state.position={x:560,y:240};say('器坯已落稳，匣钵为它留出保护空间。');
        } else say('还没对准匣钵。拿起器坯，移到开口再放下。');
      } else if(state.step===1) say(state.glazed?'釉浆已流退，圈足保持留白。':'把器身缓缓入釉，再提起看看。');
      engaged=false;saveState();updateUI();return;
    }
    if(state.step!==0&&!insideBowl(q)){say('先把持坯夹移到器坯上，再点击或握拳拿起。');queue();return;}
    checkpoint();engaged=true;lastPoint=q;
    say(state.step===0?'刀口已落下，缓慢移动，留意薄泥屑。':'器坯已拿稳，握拳缓移；再次点击或张手放下。');
    updateContact();$('celadonUndo').disabled=false;queue();
  }
  function move(q) {
    point=q;
    if(state.step===3&&state.fired){
      if(zoom>1){resultPan.x=clamp((500-q.x)*.35,-120,120);resultPan.y=clamp((280-q.y)*.25,-60,60);}
      queue();return;
    }
    if(!engaged){queue();return;}
    if(state.step===0){
      const box=bowlBox(),distance=lastPoint?Math.hypot(q.x-lastPoint.x,q.y-lastPoint.y):0;
      if(insideBowl(q,box)&&distance>.3&&distance<150){
        const band=clamp((q.y-box.y)/box.h,0,.99)*31;
        for(let i=0;i<32;i++){const weight=Math.max(0,1-Math.abs(i-band)/(selectedTool==='rib'?3:1.9));state.trim[i]=Math.min(.045,state.trim[i]+distance*.00012*weight);}
        state.trimDistance+=distance;state.fired=false;
        if(chips.length<65&&distance>2)chips.push({x:q.x,y:q.y,angle:Math.random()*2,vx:Math.random()*38-19,vy:Math.random()*20,time:performance.now()});
        say('薄泥屑已削下，器壁正在一点点收整。');
        updateContact('修整中');scheduleSave();
      } else if(!insideBowl(q,box))updateContact('刀口离坯');
    } else if(state.step===1) {
      state.position={x:clamp(q.x-177,35,610),y:clamp(q.y-33,20,310)};
      const b=bowlBox(),bottom=b.y+b.h,center=b.x+b.w/2;
      if(center>240&&center<785){
        const depth=clamp((bottom-357)/(b.h*.8),0,1);
        if(depth>state.glaze)state.fired=false;
        state.glaze=Math.max(state.glaze,depth);
        if(depth>.85){state.dipped=true;say('器身已入釉，圈足留在釉面上方。缓缓提起。');}
        if(state.dipped&&bottom<385){state.glazed=true;say('釉浆正在流退，保留圈足的留白。');}
      }
      scheduleSave();
    } else if(state.step===2) {
      state.placed=false;state.fired=false;state.position={x:clamp(q.x-150,20,700),y:clamp(q.y-70,45,335)};
      scheduleSave();
    }
    lastPoint=q;queue();
  }
  function input(phase,event,camera=false) {
    if(!active || !assets['bowl-clay'])return;
    const q=stagePoint(event);
    if(camera)mode='camera';else if(mode!=='mouse')return;
    if(phase==='move')move(q);
    else if(phase==='down'){
      if(demoSnapshot)stopDemo();
      if(camera){if(!engaged)toggleContact(q);}
      else{toggleContact(q);if(event.pointerType==='touch')stage.setPointerCapture?.(event.pointerId);}
    } else if(phase==='up'){
      if(camera){if(engaged)toggleContact(q);handDown=null;}
      else if(event.pointerType==='touch')cancelContact();
    } else if(phase==='cancel')cancelContact();
  }
  function cancelContact() { if(engaged){engaged=false;saveState();}handDown=null;point=null;lastPoint=null;updateContact();queue(); }
  function selectStep(index) {
    if(!active||!Number.isInteger(index)||!names[index])return false;
    if(demoSnapshot)stopDemo();
    if(index===state.step)return true;
    cancelContact();
    checkpoint();
    state.positions??={};
    if(state.step===1||state.step===2)state.positions[state.step]={...state.position};
    state.step=index;
    if(index===1||index===2)state.position={...(state.positions[index]||(index===1?{x:260,y:45}:state.placed?{x:560,y:240}:{x:120,y:220}))};
    if(index===3&&!state.fired)firingStart=performance.now();
    say('已切到'+names[index]+'，器形与工序进度已保留。');
    saveState();updateUI();return true;
  }
  async function next(){
    if(!active)return;
    if(state.step<3){selectStep(state.step+1);return;}
    if(!await finishArtwork()&&active)say('先试着修坯或施釉，再来完成你的小碗。');
  }
  function finishArtwork(){
    if(!active)return false;
    stopDemo();cancelContact();saveState();
    if(!state.trimDistance&&!state.glaze&&!state.placed)return false;
    return exportResult(true);
  }
  function undo() {
    if(!state.history.length)return;cancelContact();stopDemo();
    const history=state.history,value=JSON.parse(history.pop());state={...fresh(),...value,history};chips=[];saveState();updateUI();say('已撤销，保留之前的器形和工序。');
  }
  function reset() { cancelContact();stopDemo();state=fresh();chips=[];zoom=1;resultPan={x:0,y:0};saveState();updateUI();say('新的一只小碗。选好工具，先修圈足。'); }
  function stopDemo() {
    cancelAnimationFrame(demoFrame);demoFrame=0;
    if(demoSnapshot){state=JSON.parse(demoSnapshot);demoSnapshot=null;engaged=false;point=null;lastPoint=null;chips=[];saveState();updateUI();}
    $('celadonDemo').hidden=true;
  }
  function playDemo() {
    if(!active||state.step===3)return;
    stopDemo();demoSnapshot=JSON.stringify(state);$('celadonDemo').hidden=false;
    const started=performance.now(),step=state.step;engaged=true;
    const animate=now=>{
      if(!demoSnapshot||!active)return;
      const t=(now-started)/4200;
      if(t>=1){stopDemo();say('示范已结束。现在试着亲手做一遍，作品没有被示范改变。');return;}
      if(step===0){point={x:550+Math.sin(t*Math.PI*3)*75,y:115+t*85};move(point);}
      else if(step===1){move({x:470,y:90+Math.sin(t*Math.PI)*205});}
      else{state.position={x:120+t*440,y:220+t*20};queue();}
      demoFrame=requestAnimationFrame(animate);
    };
    demoFrame=requestAnimationFrame(animate);
  }
  async function exportResult(preview=false) {
    await ready;
    if(!active)return;
    const output=document.createElement('canvas');output.width=1600;output.height=1100;const c=output.getContext('2d');
    if(!assets['bowl-fired']||!assets['bowl-wet-upright'])return;
    const box={x:260,y:preview?100:140,w:1080,h:760};
    if(!preview){c.fillStyle='#f2eee2';c.fillRect(0,0,1600,1100);}
    uprightBowl(box,c);
    if(preview){
      window.CreationFlow.presentArtwork(output,'我的龙泉青瓷',state.fired&&state.placed?
        '修整后的器形、施釉范围和烧成后的釉色留在同一只碗上。':'这只碗保留了当前的修坯和施釉进度。完成装匣和烧成后可以查看釉色。');
      return true;
    }
    c.fillStyle='#354c3a';c.textAlign='center';c.font='42px KaiTi, STKaiti, serif';c.fillText('我的青瓷 · 一段手艺的痕迹',800,975);
    c.fillStyle='#7e8874';c.font='21px KaiTi, serif';c.fillText('材以成器｜龙泉青瓷数字体验作品',800,1026);
    const blob=await new Promise(resolve=>output.toBlob(resolve,'image/png'));if(!blob)return;
    const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='我的青瓷-材以成器.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);say('作品已保存，修整过的器形也保留在本机。');
  }
  async function open() {
    window.CraftLabs?.pause();active=true;
    if(state.step===3&&!state.fired)firingStart=performance.now();
    updateUI();syncCamera();
    if(!cameraObserver){
      cameraObserver=new MutationObserver(syncCamera);
      const button=$('cameraHandsToggle'),panel=$('cameraHandsPanel');
      if(button)cameraObserver.observe(button,{attributes:true,attributeFilter:['aria-pressed','aria-busy']});
      if(panel)cameraObserver.observe(panel,{attributes:true,attributeFilter:['hidden']});
    }
    await ready;if(active){draw();say(state.step===0?'选一把工具，再把刀口移到器坯上。':state.step===1?'拿起器坯，缓缓入釉，再提起。':state.step===2?'拿起器坯，对准匣钵后放下。':'你的修整痕迹，留在这件青瓷中。');}
  }
  function pause() {
    if(!active)return;cancelContact();stopDemo();active=false;cancelAnimationFrame(raf);raf=0;saveState();
    const panel=$('cameraHandsPanel');if(panel?.classList.contains('docked')){panel.classList.remove('docked');document.body.append(panel);}
  }
  const isStageControl = e => Boolean(e.target.closest('button,a,input,select'));
  stage.addEventListener('pointerdown',e=>{if(!isStageControl(e)&&e.button===0){e.preventDefault();input('down',e);}});
  stage.addEventListener('pointermove',e=>{if(!isStageControl(e))input('move',e);});
  stage.addEventListener('pointerup',e=>{if(!isStageControl(e))input('up',e);});
  stage.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch')cancelContact();});
  stage.addEventListener('pointercancel',()=>cancelContact());
  stage.addEventListener('keydown',e=>{
    if(isStageControl(e))return;
    if(e.key==='Escape'){cancelContact();stopDemo();return;}
    if(e.key===' '||e.key==='Enter'){e.preventDefault();if(!point)point=state.step===0?{x:590,y:140}:{x:bowlBox().x+bowlBox().w/2,y:bowlBox().y+80};toggleContact(point);}
    if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();const q=point||{x:590,y:140};move({x:q.x+(e.key==='ArrowLeft'?-12:e.key==='ArrowRight'?12:0),y:q.y+(e.key==='ArrowUp'?-12:e.key==='ArrowDown'?12:0)});}
  });
  stage.addEventListener('wheel',e=>{if(state.step!==3||!state.fired)return;e.preventDefault();zoom=clamp(zoom-e.deltaY*.001,1,1.65);queue();},{passive:false});
  $('celadonNext').addEventListener('click',next);$('celadonUndo').addEventListener('click',undo);
  $('celadonReset').addEventListener('click',reset);$('celadonSave').addEventListener('click',()=>exportResult());
  $('celadonShowDemo').addEventListener('click',playDemo);$('stopDemo').addEventListener('click',()=>{stopDemo();say('示范已结束，可以亲手试试。');});
  $('celadonEnableCamera').addEventListener('click',()=>setMode('camera'));$('celadonCameraMode').addEventListener('click',()=>setMode('camera'));$('celadonMouseMode').addEventListener('click',()=>setMode('mouse'));
  new ResizeObserver(queue).observe(stage);
  document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelContact();stopDemo();}});
  window.addEventListener('pagehide',()=>{cancelContact();saveState();});
  window.CeladonWorkshop={open,pause,input,cancelContact,setMode,next,finishArtwork,selectStep,reset,undo,playDemo,ready,
    get active(){return active;},get state(){return {...JSON.parse(snapshot()),engaged,tool:selectedTool,mode,historyLength:state.history.length};}};
})();
