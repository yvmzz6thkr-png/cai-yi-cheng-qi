(() => {
  'use strict';
  const scrollMode = document.body.classList.contains('scroll-studio');
  const createMode = scrollMode || Boolean(document.getElementById('toolStage'));
  const button = document.createElement('button'); button.type = 'button'; button.id = 'cameraHandsToggle'; button.className = 'camera-hands-toggle';
  button.setAttribute('aria-pressed', 'false'); button.setAttribute('aria-controls', 'cameraHandsPanel');
  button.setAttribute('aria-label','开启摄像头手势');
  button.innerHTML = '<span aria-hidden="true">◎</span> <span class="hands-desktop">摄像头</span>手势';
  const host = document.querySelector('.header-actions');
  if (host) host.appendChild(button); else { const note = document.querySelector('.workshop-header .header-note'); if (note) note.replaceWith(button); else document.querySelector('header')?.appendChild(button); }
  const panel = document.createElement('section'); panel.id = 'cameraHandsPanel'; panel.className = 'camera-hands-panel'; panel.hidden = true; panel.setAttribute('aria-label', '摄像头手势识别');
  panel.innerHTML = `<div class="camera-hands-heading"><b>以手问艺</b><button type="button" id="handsCompact">缩小</button><button type="button" id="handsStop">关闭 ×</button></div><div class="hands-camera"><video id="handsVideo" autoplay muted playsinline></video><canvas id="handsSkeleton" width="320" height="240"></canvas></div><p id="handsStatus" role="status">准备开启摄像头…</p><div class="hands-instructions">${createMode ? '<b>食指定位 · 捏合按下</b><p>捏住移动：拖工具、画线、塑形<br>短捏松开：点蓝、落锤、点按钮<br>保持捏合：浸染、加热、压水<br>双手拉合：调工具宽度 / 泥坯宽度</p>' : '<b>捏合旋转 · 双手缩放</b><p>拇指食指捏合并移动：旋转图阵<br>双手拉开 / 合拢：放大 / 缩小<br>握拳停留：聚拢 · 张掌停留：散开<br>材色环：食指悬停，短捏固定作品</p>'}</div><p class="hands-local-note">画面仅用于本机识别，不录制、不上传。</p><a id="handsExternal" href="${location.href}" target="_blank" rel="noreferrer" hidden>在系统浏览器打开本页 ↗</a>`;
  const finishButton=document.createElement('button');finishButton.type='button';finishButton.id='handsFinish';finishButton.className='text-button';finishButton.textContent='完成并关闭手势 · OK 1.4 秒';finishButton.disabled=true;finishButton.hidden=!scrollMode;
  panel.querySelector('#handsStatus').after(finishButton);
  document.body.appendChild(panel);
  // A docked panel may live inside a canvas stage that captures pointers.
  // Keep its native buttons and sliders out of the material/room drag handler.
  ['pointerdown','pointermove','pointerup','pointercancel'].forEach(type=>panel.addEventListener(type,event=>event.stopPropagation()));
  const cursor = document.createElement('div'); cursor.id = 'handCursor'; cursor.className = 'hand-cursor'; cursor.hidden = true; cursor.innerHTML = '<i></i><span>食指定位</span>'; document.body.appendChild(cursor);
  const video = panel.querySelector('video'), skeleton = panel.querySelector('canvas'), status = document.getElementById('handsStatus');
  let stream = null, worker = null, running = false, loading = false, epoch = 0, timer = 0, waiting = false, lastResult = 0;
  let interaction = null, hovered = null, lastPointer = null, scaleInput = null, scaleBase = null, initReject = null, initTimer = 0;
  let operationPending=false,finishing=false;
  let palmLook=null,galleryPalms=null,confirmedUntil=0,confirmation='';
  const cameraCanvas = document.createElement('canvas'); cameraCanvas.width = 320; cameraCanvas.height = 240;
  const ctx = cameraCanvas.getContext('2d', { alpha: false });
  const connections = [[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]];
  const handOverlay=document.createElement('canvas');handOverlay.id='handsPresence';handOverlay.hidden=true;handOverlay.setAttribute('aria-hidden','true');
  Object.assign(handOverlay.style,{position:'fixed',inset:'0',width:'100%',height:'100%',pointerEvents:'none',zIndex:'9997'});document.body.append(handOverlay);
  function drawPresence(hand){
    if(!scrollMode||!hand){handOverlay.hidden=true;return;}
    handOverlay.hidden=false;handOverlay.dataset.pose=hand.pressed?'grip':'open';
    if(handOverlay.width!==innerWidth||handOverlay.height!==innerHeight){handOverlay.width=innerWidth;handOverlay.height=innerHeight;}
    const c=handOverlay.getContext('2d');c.clearRect(0,0,innerWidth,innerHeight);
    const extent=Math.min(innerWidth,innerHeight)*.8;
    const points=hand.points.map(p=>({x:hand.point.x*innerWidth-(p.x-hand.center.x)*extent,y:hand.point.y*innerHeight+(p.y-hand.center.y)*extent}));
    c.lineJoin='round';c.lineCap='round';c.strokeStyle=hand.pressed?'#ad7543':'#54785b';c.lineWidth=hand.pressed?3:2;
    c.beginPath();[0,5,9,13,17].forEach((i,j)=>j?c.lineTo(points[i].x,points[i].y):c.moveTo(points[i].x,points[i].y));c.closePath();c.fillStyle=hand.pressed?'#ad754333':'#54785b1a';c.fill();c.stroke();
    connections.forEach(([a,b])=>{c.beginPath();c.moveTo(points[a].x,points[a].y);c.lineTo(points[b].x,points[b].y);c.stroke();});
    points.forEach((p,i)=>{c.beginPath();c.arc(p.x,p.y,[4,8,12,16,20].includes(i)?4:2,0,Math.PI*2);c.fillStyle='#f9f1df';c.fill();c.stroke();});
  }
  function tell(text) { if (status.textContent !== text) status.textContent = text; }
  function activeView() { return document.body.dataset.view || 'map'; }
  function compactForPeople() { if (!createMode && activeView() === 'people') { panel.classList.add('compact'); document.getElementById('handsCompact').textContent = '展开'; } }
  function updateGuide(){
    if(createMode){
      const view=document.body.dataset.createView;
      if(scrollMode){
        const gestureHint='<b>张掌移动 · 握拳选中</b><p>把光标移到目标上，握拳即可选中。张开手掌后可继续操作。';
        const action=window.CraftAtelier?.claspAction?'双掌先分开，再合拢'+window.CraftAtelier.claspAction+'一次。保持合掌不会连续触发。比 1、2、3 换工序。':view==='categories'?'握拳选卷轴或「展开这卷」。':view==='projects'?'握拳选技艺图片进入展厅，也可选「体验技艺 DIY」或左右箭头。':window.CraftGallery?.active?'握拳走近作品，再握拳看原图。细读时双掌停稳可退回全景，随后同向移动双掌转视角。':window.CraftScene?.active?'在画面上张掌移动，视角随手转动。停住后握拳选工序。':'比 1、2、3 直接切换工序。依次伸出食指、中指、无名指，稳住片刻。握拳仍可拿稳工具。';
        const finishHint=window.CreationFlow?.canSelectSteps()?'查看当前试作并关闭摄像头':'保留进度并关闭摄像头';
        panel.querySelector('.hands-instructions').innerHTML=gestureHint+'<br>'+action+'</p><p>OK 手势保持 1.4 秒可'+finishHint+'。</p>';
        return;
      }
      panel.querySelector('.hands-instructions').innerHTML=view==='categories'?'<b>食指定位 · 短捏选择</b><p>食指移到工艺图标，拇指与食指短捏选择<br>再短捏“展开技艺”，进入作品选择</p>':view==='projects'?'<b>捏住横移 · 松手切换</b><p>在作品图像上捏住，向左或向右移动<br>松手切换技艺；短捏按钮开始体验<br>也可短捏左右箭头逐项选择</p>':'<b>捏合落手 · 隔空成器</b><p>捏住移动：塑形、绘蜡、刷釉、拖工具<br>短捏松开：点蓝、扎结、落锤与点按钮<br>保持捏合：浸染、加热、压水<br>双手拉合：调工具宽度 / 泥坯宽度</p>';
      return;
    }
    const guide=panel.querySelector('.hands-instructions');
    if(activeView()==='map')guide.innerHTML='<b>捏合平移 · 双手缩放</b><p>食指定位，短捏选中技艺或地区<br>捏合并移动：拖动地图<br>双手拉开 / 合拢：放大 / 缩小<br>点击“百工图阵”可隔空旋转图像</p>';
    else if(activeView()==='spectrum')guide.innerHTML='<b>以手寻色 · 捏合固定</b><p>食指移到小图上：查看作品与色值<br>短捏松开：固定作品<br>双手拉开 / 合拢：缩放材色环<br>食指定位按钮，再短捏即可操作</p>';
    else if(activeView()==='people')guide.innerHTML='<b>以手寻人 · 捏合细读</b><p>食指定位人物节点，短捏打开人物详情<br>悬停高亮关联，短捏另一人继续探索<br>短捏“由人入艺”：访问关联技艺<br>统一筛选与详情卡也可短捏操作</p>';
    else guide.innerHTML='<b>捏合旋转 · 双手缩放</b><p>拇指食指捏合并移动：旋转图阵<br>双手拉开 / 合拢：放大 / 缩小<br>握拳停留：聚拢 · 张掌停留：散开<br>短捏不移动：打开对应作品</p>';
  }
  updateGuide();
  function hit(point) { return document.elementFromPoint(point.x, point.y); }
  function sendStage(stage, phase, point) {
    stage.dispatchEvent(new CustomEvent('atlas-hand-input', { detail: { phase, camera: true, clientX: point.x, clientY: point.y, pointerId: -101, pointerType: 'camera', button: 0, buttons: phase === 'up' || phase === 'cancel' ? 0 : 1, target: hit(point) || stage } }));
  }
  function endInteraction(cancelled = false) {
    if (!interaction) return;
    const current = interaction; interaction = null;
    const point = lastPointer || current.point;
    if (current.kind === 'stage') sendStage(current.node, cancelled ? 'cancel' : 'up', point);
    if (current.kind === 'celadon') window.CeladonWorkshop?.input(cancelled?'cancel':'up',{clientX:point.x,clientY:point.y},true);
    if (current.kind === 'joinery') window.JoineryWorkshop?.input(cancelled?'cancel':'up',{clientX:point.x,clientY:point.y});
    if (current.kind === 'atelier') window.CraftAtelier?.input(cancelled?'cancel':'up',{clientX:point.x,clientY:point.y,pointerType:'camera'});
    if (!cancelled && current.kind === 'orbit' && !current.moved && current.card?.isConnected) current.card.click();
    if (!cancelled && current.kind === 'map' && !current.moved && current.node?.isConnected) current.node.dispatchEvent(new MouseEvent('click',{bubbles:true}));
    if (!cancelled && current.kind === 'control' && Math.hypot(point.x-current.point.x,point.y-current.point.y) < 45) {
      const target = current.node;
      if (target.isConnected && !target.disabled) {
        if (target.tagName === 'SELECT') { if(target.options.length){target.selectedIndex=(target.selectedIndex+1)%target.options.length; target.dispatchEvent(new Event('change',{bubbles:true}));} }
        else target.click();
      }
    }
    cursor.classList.remove('pressed');
  }
  function clearGestureProgress(){cursor.classList.remove('dwell');cursor.style.setProperty('--dwell',0);}
  function resetGalleryPalms(){
    if(!galleryPalms)return;
    galleryPalms=null;window.CraftGallery?.setHandView('');
  }
  function followGalleryPalms(gallery,focus,input){
    if(!input.secondPalm||input.pressed||interaction||document.querySelector('dialog[open]')){
      resetGalleryPalms();return false;
    }
    const hands=[{x:input.palmX*innerWidth,y:input.palmY*innerHeight},{x:input.secondPalm.x*innerWidth,y:input.secondPalm.y*innerHeight}].sort((a,b)=>a.x-b.x);
    const [a,b]=hands;
    if(Math.hypot(b.x-a.x,b.y-a.y)<Math.min(innerWidth,innerHeight)*.12){resetGalleryPalms();return false;}
    const point={x:(a.x+b.x)/2,y:(a.y+b.y)/2,hands,now:input.now};
    const gate=galleryPalms;
    if(gate?.focus!==focus){
      resetGalleryPalms();
      galleryPalms={focus,anchor:point,last:point,unlocked:false};
      gallery.hover(null);gallery.setHandView('arming');
      return true;
    }
    if(!gate.unlocked){
      const tolerance=Math.max(18,Math.min(innerWidth,innerHeight)*.035);
      if(hands.some((hand,i)=>Math.hypot(hand.x-gate.anchor.hands[i].x,hand.y-gate.anchor.hands[i].y)>tolerance))gate.anchor=point;
      else if(point.now-gate.anchor.now>=650){
        if(gallery.cameraExitDetail())gate.focus=gallery.cameraFocus;
        gate.unlocked=true;gate.last=point;gallery.setHandView('unlocked');
      }
      return true;
    }
    const dx=point.x-gate.last.x,dy=point.y-gate.last.y;
    if(Math.hypot(dx,dy)>=Math.max(8,Math.min(innerWidth,innerHeight)*.014)){
      gallery.cameraLook(dx,dy,true);gate.last=point;
    }
    return true;
  }
  function followPalm(target,input){
    const gallery=window.CraftGallery,focus=gallery?.cameraFocus;
    if(focus){palmLook=null;return followGalleryPalms(gallery,focus,input);}
    resetGalleryPalms();
    const stage=target?.closest('#galleryStage,#sceneStage');
    if(!input.open||input.pressed||interaction||!stage||target.closest('button,a,input,summary,#cameraHandsPanel')){
      palmLook=null;
      return;
    }
    const point={x:input.palmX*innerWidth,y:input.palmY*innerHeight,stage};
    const previous=palmLook;
    if(previous?.stage!==stage){palmLook=point;return;}
    const dx=point.x-previous.x,dy=point.y-previous.y;
    if(Math.hypot(dx,dy)<Math.max(4,innerWidth*.004))return;
    palmLook=point;
    const viewer=stage.id==='galleryStage'?window.CraftGallery:window.CraftScene;
    viewer?.cameraLook(dx,dy);
  }
  function pointerInput(input) {
    if(finishing || operationPending && input.phase!=='cancel')return;
    const point = { x: input.x * innerWidth, y: input.y * innerHeight };
    lastPointer = point;
    cursor.hidden = false; cursor.style.left = `${point.x}px`; cursor.style.top = `${point.y}px`;
    const confirmed=scrollMode&&input.phase==='move'&&performance.now()<confirmedUntil;
    cursor.classList.toggle('confirmed',confirmed);
    cursor.classList.toggle('pressed',input.phase==='down'||Boolean(input.pressed));
    cursor.querySelector('span').textContent = confirmed?confirmation:scrollMode?(input.phase==='down'||input.pressed?'握拳中':'张掌移动 · 握拳选中'):(input.phase === 'down' || input.pressed ? '捏合操作' : '食指定位');
    if (input.phase === 'cancel') { palmLook=null;resetGalleryPalms();clearGestureProgress();endInteraction(true); if(scrollMode)window.CreationFlow?.onHandLost(); cursor.hidden=true; return; }
    if (input.phase === 'down') {
      palmLook=null;resetGalleryPalms();confirmedUntil=0;
      clearGestureProgress();
      endInteraction(true);
      const target = hit(point); if (!target) return;
      if(scrollMode){
        const selection=lockSelection(point,target);
        if(selection?.activate()){
          if(!running)return;
          confirmation='已选中 · '+selection.label.trim().slice(0,22);
          confirmedUntil=performance.now()+1000;
          cursor.hidden=false;cursor.classList.add('confirmed');
          cursor.querySelector('span').textContent=confirmation;tell(confirmation);
          return;
        }
      }
      if (!createMode && activeView() === 'grid' && target.closest('#galleryScene')) {
        interaction={kind:'orbit',node:target.closest('#galleryScene'),point,last:point,moved:false,card:target.closest('.gallery-card')}; window.AtlasHandControls?.begin(); return;
      }
      const control = target.closest(scrollMode?'select,input[type="range"]':'button:not(:disabled),select,input[type="range"],a[href],summary');
      if (control) { interaction={kind:control.matches('input[type="range"]')?'slider':'control',node:control,point}; return; }
      if(scrollMode && window.CeladonWorkshop?.active && target.closest('#celadonStage')){
        interaction={kind:'celadon',node:target.closest('#celadonStage'),point};
        window.CeladonWorkshop.input('down',{clientX:point.x,clientY:point.y},true);return;
      }
      if(scrollMode && window.JoineryWorkshop?.active && target.closest('#joineryStage')){
        interaction={kind:'joinery',node:target.closest('#joineryStage'),point};
        window.JoineryWorkshop.input('down',{clientX:point.x,clientY:point.y});return;
      }
      if(scrollMode && window.CraftAtelier?.active && target.closest('#atelierStage')){
        interaction={kind:'atelier',node:target.closest('#atelierStage'),point};
        window.CraftAtelier.input('down',{clientX:point.x,clientY:point.y,pointerType:'camera'});return;
      }
      const stage = target.closest('#toolStage');
      if (stage) { interaction={kind:'stage',node:stage,point}; sendStage(stage,'down',point); return; }
      if (!createMode && activeView() === 'map' && target.closest('#mapFrame') && !target.closest('.map-control')) {
        interaction={kind:'map',point,last:point,moved:false,node:target}; window.AtlasHandControls?.pan(0,0); return;
      }
    }
    if (input.phase === 'move') {
      const target=scrollMode?hit(point):null;
      const steering=scrollMode&&followPalm(target,input);
      if(scrollMode && !interaction)window.CreationFlow?.cameraHover(point);
      if(interaction?.kind==='celadon')window.CeladonWorkshop?.input('move',{clientX:point.x,clientY:point.y},true);
      if(interaction?.kind==='joinery')window.JoineryWorkshop?.input('move',{clientX:point.x,clientY:point.y});
      if(interaction?.kind==='atelier')window.CraftAtelier?.input('move',{clientX:point.x,clientY:point.y,pointerType:'camera'});
      if(scrollMode&&!interaction&&input.open&&!input.pressed&&window.CraftScene?.active&&target?.closest('#sceneStage'))window.CraftScene.input('move',{clientX:point.x,clientY:point.y,pointerType:'camera'});
      if(scrollMode&&!interaction&&window.CraftAtelier?.active&&hit(point)?.closest('#atelierStage'))window.CraftAtelier.input('move',{clientX:point.x,clientY:point.y,pointerType:'camera'});
      if(scrollMode&&!steering&&!interaction&&window.CraftGallery?.active){
        if(input.open&&!input.pressed&&target?.closest('#galleryStage'))window.CraftGallery.input('move',{clientX:point.x,clientY:point.y,pointerType:'camera'});
        else if(!target?.closest('#galleryStage'))window.CraftGallery.input('cancel',{});
      }
      if(scrollMode && !interaction && window.CeladonWorkshop?.active){
        if(hit(point)?.closest('#celadonStage'))window.CeladonWorkshop.input('move',{clientX:point.x,clientY:point.y},true);
        else window.CeladonWorkshop.cancelContact();
      }
      if (interaction?.kind === 'stage') sendStage(interaction.node,'move',point);
      if (interaction?.kind === 'orbit') { const prev=interaction.last; interaction.moved ||= Math.hypot(point.x-interaction.point.x,point.y-interaction.point.y)>10;if(interaction.moved)window.AtlasHandControls?.rotate(point.x-prev.x,point.y-prev.y); interaction.last=point; }
      if (interaction?.kind === 'map') { const prev=interaction.last;interaction.moved ||= Math.hypot(point.x-interaction.point.x,point.y-interaction.point.y)>10;if(interaction.moved)window.AtlasHandControls?.pan(point.x-prev.x,point.y-prev.y); interaction.last=point; }
      if (interaction?.kind === 'slider') { const rect=interaction.node.getBoundingClientRect(),element=interaction.node; element.value=Number(element.min)+(Number(element.max)-Number(element.min))*Math.max(0,Math.min(1,(point.x-rect.left)/rect.width));element.dispatchEvent(new Event('input',{bubbles:true})); }
      if (!interaction && activeView() === 'spectrum') {
        const sample=hit(point)?.closest('.color-sample');
        if(sample!==hovered){hovered=sample;if(sample)sample.dispatchEvent(new PointerEvent('pointerenter',{pointerType:'camera'}));}
      }
    }
    if (input.phase === 'up') endInteraction(false);
  }
  function scaleHands(input) {
    if(input.phase==='start')cursor.hidden=true;
    if (createMode) {
      if(scrollMode && window.CeladonWorkshop?.active){if(input.phase==='start')window.CeladonWorkshop.cancelContact();return;}
      if(document.body.dataset.createView && document.body.dataset.createView!=='experience')return;
      if (input.phase==='start') { endInteraction(true); scaleInput=document.getElementById('labSize');scaleBase=scaleInput?Number(scaleInput.value):null; }
      if (scaleInput && input.phase==='move') { scaleInput.value=Math.max(Number(scaleInput.min),Math.min(Number(scaleInput.max),scaleBase*input.ratio));scaleInput.dispatchEvent(new Event('input',{bubbles:true})); }
      else window.CraftBench?.scaleHands?.(input);
      if(input.phase==='end'){scaleInput=null;scaleBase=null;}
    } else window.AtlasHandControls?.scale(input);
  }
  async function finishAndStop(source='button'){
    if(!scrollMode||finishing||!running)return;
    finishing=true;finishButton.disabled=true;
    const token=epoch;
    try{
      clearGestureProgress();endInteraction(true);window.CreationFlow?.onHandLost?.();
      tell('正在保留当前进度…');
      await window.CreationFlow?.finishSession({source});
    }
    catch{tell('收尾提示未能显示，摄像头仍会关闭；可继续用鼠标查看当前页面。');}
    finally{
      if(epoch===token)stop('手势摄像头已关闭，可以继续用鼠标浏览。');
      finishing=false;
    }
  }
  function lockSelection(point,node){
    const roll=node?.closest('.craft-roll.is-expanded');
    const control=node?.closest('button,a[href],summary')||roll?.querySelector('.expand-roll');
    if(control){
      if(control.matches(':disabled,[aria-disabled="true"]'))return null;
      const label=control.getAttribute('aria-label')||control.querySelector('strong')?.textContent||control.textContent;
      return {label,activate(){
        if(!control.isConnected||!control.getClientRects().length||control.closest('[hidden],[inert]')||control.matches(':disabled,[aria-disabled="true"]'))return false;
        control.click();return true;
      }};
    }
    const event={clientX:point.x,clientY:point.y};
    if(node?.closest('#galleryStage'))return window.CraftGallery?.cameraSelection(event);
    if(node?.closest('#sceneStage'))return window.CraftScene?.cameraSelection(event);
    return null;
  }
  function operationInput(input){
    if(!scrollMode)return;
    if(input.phase==='cancel'){
      cursor.classList.remove('pressed');
      operationPending=false;clearGestureProgress();
      if(running&&!finishing)tell('已取消 · 张掌可继续定位。');
      return;
    }
    if(!running||loading||finishing)return;
    if(input.name==='step'&&input.phase==='complete'){
      operationPending=false;clearGestureProgress();
      if(window.CreationFlow?.selectStep(input.number-1)){
        confirmation='已切到第 '+input.number+' 步';
        confirmedUntil=performance.now()+1000;
        cursor.classList.add('confirmed');cursor.querySelector('span').textContent=confirmation;tell(confirmation);
      }
      return;
    }
    if(!operationPending){
      confirmedUntil=0;cursor.classList.remove('confirmed');
    }
    operationPending=true;clearGestureProgress();cursor.hidden=false;
    if(Number.isFinite(input.x)&&Number.isFinite(input.y)){cursor.style.left=(input.x*innerWidth)+'px';cursor.style.top=(input.y*innerHeight)+'px';}
    cursor.classList.add('dwell');cursor.style.setProperty('--dwell',input.progress);
    if(input.name==='step'){
      const text='切换第 '+input.number+' 步 · '+Math.round(input.progress*100)+'%';
      cursor.querySelector('span').textContent=text;tell(text);
      return;
    }
    cursor.querySelector('span').textContent='OK · 收尾 '+Math.round(input.progress*100)+'%';
    tell('OK 保持中 · '+Math.round(input.progress*100)+'% · 松开取消，走满后完成并关闭摄像头。');
    if(input.phase==='complete')void finishAndStop('ok');
  }
  const engine = window.HandGestureEngine.create({mode:scrollMode?'palm':undefined,onHand:drawPresence,onPointer:pointerInput,onScale:scaleHands,onOperation:operationInput,canSelectSteps:()=>running&&!finishing&&!document.querySelector('dialog[open]')&&window.CreationFlow?.canSelectSteps(),onPose(pose){if(!createMode&&activeView()==='grid'){window.AtlasHandControls?.gather(pose==='fist');tell(pose==='fist'?'握拳 · 图阵正在聚拢':'张掌 · 图阵正在散开');}},onStatus(text){if(!operationPending&&!finishing&&performance.now()>=confirmedUntil)tell(text);}});
  let claspGate={armed:false,apart:0,close:0,last:0,action:''};
  function processClasp(landmarks,now){
    const action=window.CraftAtelier?.claspAction;
    if(!action||document.querySelector('dialog[open]')){claspGate={armed:false,apart:0,close:0,last:0,action:''};return false;}
    if(claspGate.action!==action)claspGate={armed:false,apart:0,close:0,last:0,action};
    const hands=landmarks.filter(p=>p.length===21&&p.every(q=>Number.isFinite(q.x)&&Number.isFinite(q.y)));
    const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
    if(hands.length!==2){claspGate.armed=false;claspGate.apart=0;claspGate.close=0;return false;}
    const open=p=>[8,12,16,20].filter(t=>distance(p[t],p[0])>distance(p[t-2],p[0])*1.1).length>=2;
    if(!hands.every(open)){claspGate.armed=false;claspGate.apart=0;claspGate.close=0;return false;}
    const scale=Math.max(.03,(distance(hands[0][5],hands[0][17])+distance(hands[1][5],hands[1][17]))/2);
    const span=distance(hands[0][9],hands[1][9])/scale;
    if(span>1.3){claspGate.close=0;if(!claspGate.apart)claspGate.apart=now;if(now-claspGate.apart>180&&now-claspGate.last>850)claspGate.armed=true;tell('双掌已分开 · 合拢'+action+'一次');}
    else if(span<.8&&claspGate.armed){if(!claspGate.close)claspGate.close=now;if(now-claspGate.close>90){endInteraction(true);window.CraftAtelier.clasp();claspGate.last=now;claspGate.armed=false;claspGate.apart=0;claspGate.close=0;tell('已'+action+'一次 · 双掌分开后可再做一次');}}
    else if(span>=.8){claspGate.close=0;}
    return true;
  }
  function drawSkeleton(landmarks) {
    const c=skeleton.getContext('2d');c.clearRect(0,0,320,240);
    landmarks.forEach(points=>{c.strokeStyle='#e2cb91';c.lineWidth=2;connections.forEach(([a,b])=>{c.beginPath();c.moveTo(points[a].x*320,points[a].y*240);c.lineTo(points[b].x*320,points[b].y*240);c.stroke();});points.forEach((p,i)=>{c.beginPath();c.fillStyle=i===8||i===4?'#e9a078':'#f3e6bf';c.arc(p.x*320,p.y*240,i===8?5:2.5,0,Math.PI*2);c.fill();});});
  }
  function stop(message='摄像头已关闭') {
    claspGate={armed:false,apart:0,close:0,last:0,action:''};
    epoch++;loading=false;running=false;clearTimeout(timer);clearTimeout(initTimer);waiting=false;
    resetGalleryPalms();window.CraftGallery?.setHandView('');
    initReject?.(new Error('cancelled'));initReject=null;
    try{engine.reset();endInteraction(true);}catch{interaction=null;}
    stream?.getTracks().forEach(track=>track.stop());stream=null;
    worker?.terminate();worker=null;video.srcObject=null;cursor.hidden=true;panel.hidden=true;
    operationPending=false;confirmedUntil=0;clearGestureProgress();finishButton.disabled=true;
    document.body.classList.remove('camera-hands-active');button.setAttribute('aria-pressed','false');button.removeAttribute('aria-busy');
    if(!createMode)window.AtlasHandControls?.end();
    button.setAttribute('aria-label','开启摄像头手势');
    button.innerHTML='<span aria-hidden="true">◎</span> <span class="hands-desktop">摄像头</span>手势';tell(message);
  }
  async function capture(token) {
    if(!running||token!==epoch)return;
    engine.tick(performance.now());
    if(waiting && performance.now()-lastResult>7000){stop();panel.hidden=false;tell('识别暂时中断，请重新开启摄像头手势。');return;}
    if(!waiting&&video.readyState>=2){
      waiting=true;
      try{ctx.drawImage(video,0,0,320,240);const bitmap=await createImageBitmap(cameraCanvas);if(!running||token!==epoch){bitmap.close();return;}worker.postMessage({type:'frame',bitmap,timestamp:performance.now()},[bitmap]);}
      catch{waiting=false;}
    }
    timer=setTimeout(()=>capture(token),scrollMode?40:66);
  }
  async function start() {
    if(finishing)return;
    const token=++epoch;loading=true;panel.hidden=false;updateGuide();compactForPeople();button.setAttribute('aria-busy','true');document.getElementById('handsExternal').hidden=true;tell('请允许摄像头权限…');
    try{
      if(!navigator.mediaDevices?.getUserMedia)throw new Error('unsupported-camera');
      const media=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:480},frameRate:{ideal:scrollMode?30:15,max:30}},audio:false});
      if(token!==epoch){media.getTracks().forEach(track=>track.stop());return;}
      stream=media;video.srcObject=media;await video.play();if(token!==epoch)return;
      if(video.videoWidth&&video.videoHeight)panel.querySelector('.hands-camera').style.aspectRatio=`${video.videoWidth}/${video.videoHeight}`;
      media.getVideoTracks().forEach(track=>track.addEventListener('ended',()=>{if(stream===media){stop();panel.hidden=false;tell('摄像头连接已断开，请重新连接后开启。');}}));
      tell('正在加载本地手部识别模型…');
      await new Promise((resolve,reject)=>{
        initReject=reject;worker=new Worker('hand-worker.js');
        initTimer=setTimeout(()=>reject(new Error('model-timeout')),45000);
        worker.onerror=()=>{clearTimeout(initTimer);reject(new Error('model-load'));};
        worker.onmessage=({data})=>{
          if(token!==epoch)return;
          if(data.type==='ready'){clearTimeout(initTimer);initReject=null;resolve();}
          if(data.type==='error'){clearTimeout(initTimer);if(loading)reject(new Error('model-load'));else{stop();panel.hidden=false;tell('识别运行中断，请重新开启。');}}
          if(data.type==='result'){waiting=false;lastResult=performance.now();drawSkeleton(data.landmarks||[]);if(processClasp(data.landmarks||[],lastResult))engine.process([],lastResult);else engine.process(data.landmarks||[],lastResult);}
        };
        worker.postMessage({type:'init'});
      });
      if(token!==epoch)return;
      loading=false;running=true;lastResult=performance.now();document.body.classList.add('camera-hands-active');button.setAttribute('aria-pressed','true');button.removeAttribute('aria-busy');
      window.CraftGallery?.setHandView('');
      finishButton.disabled=false;
      button.innerHTML='<span aria-hidden="true">●</span> <span class="hands-desktop">摄像头</span>手势中';button.setAttribute('aria-label','关闭摄像头手势');tell('识别已就绪 · 请举起一只手');
      if(!createMode&&activeView()==='grid')window.AtlasHandControls?.begin();
      if(createMode&&innerWidth<=800&&document.body.dataset.createView==='experience')document.getElementById(window.CraftScene?.active?'sceneStage':window.CraftGallery?.active?'galleryStage':window.CraftAtelier?.active?'atelierStage':window.JoineryWorkshop?.active?'joineryStage':scrollMode&&window.CeladonWorkshop?.active?'celadonStage':'toolStage')?.scrollIntoView({block:'center',behavior:'smooth'});
      capture(token);
    }catch(error){
      if(token!==epoch)return;
      const name=error.name,message=error.message;stop();panel.hidden=false;
      tell(name==='NotAllowedError'?'摄像头未获授权。请在地址栏允许摄像头，或在系统浏览器打开本页。':name==='NotFoundError'?'未找到摄像头，请连接摄像头后重试。':name==='NotReadableError'?'摄像头正被其他程序占用，请释放后重试。':message==='unsupported-camera'?'当前浏览器不支持摄像头访问，请在系统浏览器打开本页。':'手部识别模型未能加载，请检查网络后重试。');
      document.getElementById('handsExternal').hidden=false;
    }
  }
  button.addEventListener('click',()=>{if(running||loading)stop();else start();});
  document.getElementById('handsStop').addEventListener('click',()=>stop());
  finishButton.addEventListener('click',()=>void finishAndStop('button'));
  document.getElementById('handsCompact').addEventListener('click',event=>{panel.classList.toggle('compact');event.currentTarget.textContent=panel.classList.contains('compact')?'展开':'缩小';});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&(running||loading))stop();});
  document.addEventListener('craft-bench-rendered',()=>{engine.reset();});
  document.addEventListener('atlas-station-changing',()=>{engine.reset();});
  document.addEventListener('creation-view-changed',()=>{engine.reset();endInteraction(true);updateGuide();if(running&&!window.CeladonWorkshop?.active){panel.classList.add('compact');document.getElementById('handsCompact').textContent='展开';}});
  document.addEventListener('atlas-view-changed',()=>{engine.reset();endInteraction(true);updateGuide();compactForPeople();if(running&&activeView()==='grid')window.AtlasHandControls?.begin();document.getElementById('handsExternal').href=location.href;});
  window.addEventListener('pagehide',()=>stop());
  window.CameraHands={stop,finish:()=>finishAndStop('button'),get active(){return running;},get finishing(){return finishing;}};
})();
