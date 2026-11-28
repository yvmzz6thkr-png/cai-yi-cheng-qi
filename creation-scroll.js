(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const projects = window.MATERIAL_DATA.projects;
  let joineryReady, atelierReady, galleryReady, sceneReady;
  const catalog=window.CraftExperienceCatalog;
  const profile=p=>catalog[p?.id]||{};
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const shelf = $('scrollShelf'), carousel = $('craftCarousel');
  const escape = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const poems = {纺织:'一经一纬，织出自己的纹样',纺织染整:'纺染织绣，丝缕相生',染整:'让留白，在染色中显现',编织:'竹篾交错，平面渐成器',造纸:'一帘纤维，留下一方纸',印刷:'墨过木纹，揭纸见印',纸艺:'一折一剪，展开成花',雕刻:'因材施刀，让纹理显现',木作:'方寸之间，榫入卯合',营造:'层木相承，构筑屋宇',陶瓷:'泥土成器，各有其法。',金属珐琅:'以丝为界，以釉为色',金工:'一丝一錾，细处成饰',锻造:'火与锤之间，材料渐变',髹漆:'一层一髹，磨显温润'};
  const specific = {P007:['安排防染版','刮浆浸染','揭版显纹'],P008:['绞扎布面','浸染','拆线显纹'],P009:['蜡线绘纹','浸染','脱蜡显纹'],P023:['拍打泥片','镶接身筒','修光成器'],P024:['拉坯成型','画坯','成作'],P025:['修整器形','施青釉','装匣观色'],P026:['捏塑轮廓','修整','烧成观察'],P027:['塑出盏形','施含铁釉','窑变观察']};
  const shortNames = {P023:'宜兴紫砂',P024:'景德镇制瓷',P025:'龙泉青瓷',P026:'德化白瓷',P027:'建窑建盏'};
  let categories = [], extras, galleryWorks={}, category = '陶瓷', index = 2, view = 'categories', expanded = null;
  let closeTimer, hoverTimer, shelfFrame, hoverFrame, settleTimer, inertiaFrame;
  let drag = null, suppressUntil = 0, busy = false, trackCategory = '', cameraHoverKey = '';
  let glideFrame=0,glideSpeed=0;
  const remembered = new Map([['陶瓷', 'P025']]);
  const list = () => projects.filter(p => p.techniqueCategory === category);
  const current = () => list()[index] || list()[0];
  const actions = p => profile(p).actions || specific[p.id] || (p.techniques || []).slice(0,3);
  const bestPhoto = p => {
    const work=galleryWorks[p.id]?.works?.[0];
    if(profile(p).mode==='gallery'&&work)return work;
    const photos = extras.photos.filter(photo => photo.projectId === p.id);
    const preferred = {P023:'PH137',P024:'PH139',P025:'PH143',P026:'PH145',P027:'PH148'}[p.id];
    return photos.find(photo => photo.id === preferred) || photos.find(photo => extras.photoLinkTypes?.[photo.id] === 'craft_example') || photos[0];
  };
  function setCategory(name) {
    if (!categories.some(c => c.name === name)) return false;
    category = name;
    const rememberedId = remembered.get(name);
    index = Math.max(0, list().findIndex(p => p.id === rememberedId));
    return true;
  }
  function shelfRange() {
    shelf.dataset.overflow=String(shelf.scrollWidth>shelf.clientWidth+1);
  }
  function closeRoll() {
    if (!expanded || view !== 'categories') return;
    expanded.classList.remove('is-expanded');
    expanded.querySelector('.roll-spine').setAttribute('aria-expanded','false');
    expanded = null;
    cancelAnimationFrame(shelfFrame); shelfRange();
  }
  function previewRoll(name, keepCenter = true) {
    clearTimeout(closeTimer);
    const card = Array.from($('shelfTrack').children).find(el => el.dataset.category === name);
    if (!card || card === expanded || view !== 'categories') return;
    const box = card.getBoundingClientRect(), anchor = box.left + box.width / 2;
    if (expanded) {
      expanded.classList.remove('is-expanded');
      expanded.querySelector('.roll-spine').setAttribute('aria-expanded','false');
    }
    setCategory(name); expanded = card;
    card.classList.add('is-expanded');
    card.querySelector('.roll-spine').setAttribute('aria-expanded','true');
    cancelAnimationFrame(shelfFrame);
    if (keepCenter && !reduced.matches) {
      const until = performance.now() + 620;
      const stabilize = () => {
        if (expanded !== card || view !== 'categories') return;
        const next = card.getBoundingClientRect();
        const sb=shelf.getBoundingClientRect(),safeAnchor=Math.max(sb.left+next.width/2+12,Math.min(sb.right-next.width/2-12,anchor));
        shelf.scrollLeft += next.left + next.width / 2 - safeAnchor;
        shelfRange();
        if (performance.now() < until) shelfFrame = requestAnimationFrame(stabilize);
      };
      shelfFrame = requestAnimationFrame(stabilize);
    } else {
      requestAnimationFrame(() => {
        const b = card.getBoundingClientRect(), sb = shelf.getBoundingClientRect();
        if (b.right > sb.right - 12) shelf.scrollLeft += b.right - sb.right + 12;
        else if (b.left < sb.left + 12) shelf.scrollLeft -= sb.left - b.left + 12;
        shelfRange();
      });
      setTimeout(()=>{if(expanded!==card)return;const b=card.getBoundingClientRect(),sb=shelf.getBoundingClientRect();if(b.right>sb.right-12)shelf.scrollLeft+=b.right-sb.right+12;else if(b.left<sb.left+12)shelf.scrollLeft-=sb.left-b.left+12;shelfRange();},620);
    }
  }
  function renderShelf() {
    $('shelfTrack').replaceChildren();
    categories.forEach(entry => {
      const count = projects.filter(p => p.techniqueCategory === entry.name).length;
      const el = document.createElement('article');
      el.className = 'craft-roll'; el.dataset.category = entry.name; el.setAttribute('role','listitem');
      el.innerHTML = '<img class="roll-cylinder left" src="images/creation/scroll-roll.png" alt="" aria-hidden="true">' +
        '<img class="roll-cylinder right" src="images/creation/scroll-roll.png" alt="" aria-hidden="true">' +
        '<button type="button" class="roll-spine" aria-label="查看' + escape(entry.name) + '，' + count + '项技艺" aria-expanded="false"><img src="icons/' + entry.id + '.svg" alt=""><strong>' + escape(entry.name) + '</strong><small>' + entry.id + '</small></button>' +
        '<div class="roll-sheet"><div class="roll-cover"><img src="icons/' + entry.id + '.svg" alt=""><h2 class="' + (entry.name.length > 2 ? 'long' : '') + '">' + escape(entry.name) + '</h2></div>' +
        '<div class="roll-summary"><p class="roll-count">' + count + '项技艺</p><p class="roll-poem">' + escape(poems[entry.name] || '') + '</p><button type="button" class="outline-button expand-roll">展开这卷 →</button></div></div>';
      el.addEventListener('pointerenter', event => {
        if (event.pointerType !== 'mouse') return;
        clearTimeout(closeTimer);clearTimeout(hoverTimer);
        hoverTimer = setTimeout(() => {if(el.matches(':hover'))previewRoll(entry.name);}, expanded ? 650 : 500);
      });
      el.addEventListener('pointerleave', () => {
        clearTimeout(hoverTimer);
        closeTimer = setTimeout(() => { if (expanded === el && !el.contains(document.activeElement)) closeRoll(); }, 900);
      });
      el.addEventListener('focusin', () => previewRoll(entry.name, false));
      el.querySelector('.roll-spine').addEventListener('click', () => previewRoll(entry.name, false));
      el.querySelector('.expand-roll').addEventListener('click', () => { setCategory(entry.name); show('projects'); });
      $('shelfTrack').append(el);
    });
    requestAnimationFrame(shelfRange);
  }
  function updateUrl(replace = false) {
    const url = new URL(location.href); url.search = '';
    if (view !== 'categories' && current()) url.searchParams.set('project', current().id);
    if (view === 'experience'){url.searchParams.set('step','experience');if(!['gallery','scene'].includes(document.body.dataset.experienceMode))url.searchParams.set('mode','workshop');}
    const next = url.pathname + url.search;
    if (next !== location.pathname + location.search) history[replace ? 'replaceState' : 'pushState']({view},'',next);
  }
  function show(next, options = {}) {
    if (!['categories','projects','experience'].includes(next)) return;
    if (next !== 'experience') pauseWorkshops();
    cancelAnimationFrame(glideFrame);glideFrame=0;glideSpeed=0;
    clearTimeout(hoverTimer); clearTimeout(closeTimer); cancelAnimationFrame(inertiaFrame); drag = null;
    view = next; document.body.dataset.createView = next;
    document.querySelectorAll('[data-flow]').forEach(button=>{button.setAttribute('aria-current',button.dataset.flow===next?'step':'false');button.disabled=button.dataset.flow==='experience'&&next==='categories';});
    $('categoryView').hidden = next !== 'categories';
    $('projectView').hidden = next !== 'projects';
    $('experienceView').hidden = next !== 'experience';
    $('flowBack').hidden = next === 'categories';
    $('flowBack').textContent = next === 'experience' ? '← 返回选技艺' : '← 返回工艺';
    $('craftIntroButton').hidden = next !== 'experience';
    if(next!=='experience'&&$('craftIntroDialog').open)$('craftIntroDialog').close();
    $('flowBack').after($('craftIntroButton'));
    $('flowTitle').textContent = next === 'categories' ? '选一门工艺' : next === 'projects' ? category + ' · 选一项技艺' : (profile(current()).shortName||current().name);
    $('flowSubtitle').textContent = next === 'categories' ? '收卷为脊，展卷见艺。' : next === 'projects' ? '一卷数艺，各有其法。' : (profile(current()).title||'让工具落手，让材料成器。');
    $('flowContext').innerHTML = next === 'categories' ? '十五种工艺，<br>承载日用之美与山河之材。' : next === 'projects' ? '悬停细看，<br>滑动寻找想亲手尝试的一项。' : '鼠标与摄像头，<br>都能留下你的操作痕迹。';
    if (next === 'projects') renderCarousel(true);
    if (next === 'categories') requestAnimationFrame(shelfRange);
    document.dispatchEvent(new Event('creation-view-changed'));
    if (options.focus !== false) $('flowTitle').focus({preventScroll:true});
    if (options.url !== false) updateUrl(options.replace);
  }
  function imageFor(p, photo) {
    // Derived cutouts are labelled in the source viewer; originals remain available.
    const derived = ['P023','P025','P027'].includes(p.id);
    const image = new Image(); image.draggable = false;
    image.src = derived ? 'images/creation/project-' + p.id.toLowerCase() + '.webp' : photo.file;
    image.alt = (derived ? '作品去背示意：' : '作品原图：') + photo.title;
    if (!derived) image.className = 'photo-original';
    image.addEventListener('error', () => {
      if (image.dataset.fallback) { image.alt = '作品图像暂未载入'; return; }
      image.dataset.fallback = 'true'; image.className = 'photo-original'; image.src = photo.file;
    });
    return image;
  }
  function renderCarousel(center) {
    if (!extras || !current()) return;
    const items = list();
    if (trackCategory !== category) {
      trackCategory = category; $('carouselTrack').replaceChildren();
      items.forEach((p,i) => {
        const card = document.createElement('button'); card.type = 'button'; card.className = 'work-card'; card.dataset.project = p.id;
        card.setAttribute('aria-label','查看' + p.name);
        const art=document.createElement('span');art.className='work-art';const photo=bestPhoto(p);if(photo)art.append(imageFor(p,photo));card.append(art);
        const name = document.createElement('strong'); name.textContent = profile(p).shortName || shortNames[p.id] || p.name.replace(/(制作|烧制|织造)?技艺.*$/,'').replace('手工',''); card.append(name);
        const mode=document.createElement('span');mode.className='work-kind';mode.textContent=p.techniqueCategory==='造纸'?'点击还原工艺场景':'点击走进作品展厅';card.append(mode);
        card.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') queuePreview(i, 90); });
        card.addEventListener('pointerleave', () => clearTimeout(hoverTimer));
        card.addEventListener('focus', () => { if (!drag) selectIndex(i, false); });
        card.addEventListener('click', () => { if (performance.now() >= suppressUntil) { selectIndex(i, true); enter(); } });
        $('carouselTrack').append(card);
      });
    }
    const width=carousel.clientWidth,desktop=innerWidth>760,gap=desktop?Math.min(24,Math.max(12,width*.022)):14;
    $('carouselTrack').style.setProperty('--carousel-width',width+'px');
    const desired=desktop?Math.min(items.length<=2?340:270,(width-gap*(items.length-1))/items.length):Math.min(220,width*.68);
    const cardWidth=Math.max(desktop?70:145,desired);
    $('carouselTrack').style.setProperty('--work-width',cardWidth+'px');
    $('carouselTrack').style.setProperty('--work-gap',gap+'px');
    $('carouselTrack').style.setProperty('--work-count',items.length);
    $('carouselTrack').style.setProperty('--collection-width',items.length*cardWidth+gap*(items.length-1)+'px');
    carousel.classList.toggle('all-visible',desktop||items.length*cardWidth+gap*(items.length-1)<=width+1);
    renderProjectDetail();
    if (center) requestAnimationFrame(() => centerIndex(index, false));
  }
  function renderProjectDetail() {
    const p = current(); if (!p) return;
    $('carouselTrack').querySelectorAll('.work-card').forEach((card,i) => card.setAttribute('aria-current', String(i === index)));
    $('projectName').textContent = p.name;
    $('projectActions').textContent = p.techniqueCategory==='造纸'?'工序场景 · 亲手体验':'作品全览 · 放大细读 · 亲手体验';
    $('startProject').textContent='体验技艺 DIY →';
    $('projectPosition').textContent = String(index + 1).padStart(2,'0') + ' / ' + String(list().length).padStart(2,'0');
    $('previousProject').disabled = index === 0; $('nextProject').disabled = index === list().length - 1;
    remembered.set(category,p.id);
  }
  function centerIndex(i, smooth = true) {
    const card = $('carouselTrack').children[i]; if (!card) return;
    if(carousel.classList.contains('all-visible')){carousel.scrollLeft=0;return;}
    const b=card.getBoundingClientRect(),cb=carousel.getBoundingClientRect();
    const left = carousel.scrollLeft+b.left-cb.left+b.width/2-carousel.clientWidth/2;
    carousel.scrollTo({left, behavior:smooth && !reduced.matches ? 'smooth' : 'instant'});
  }
  function selectIndex(i, center = false) {
    if (!list().length) return;
    index = Math.max(0,Math.min(list().length - 1,i)); renderProjectDetail();
    if (center) centerIndex(index);
    if (view === 'projects') updateUrl(true);
  }
  function queuePreview(i, delay) {
    clearTimeout(hoverTimer);
    if (drag || performance.now() < suppressUntil) return;
    hoverTimer = setTimeout(() => { if (!drag && performance.now() >= suppressUntil) selectIndex(i,false); }, delay);
  }
  function nearestIndex() {
    const bounds=carousel.getBoundingClientRect(),center=bounds.left+bounds.width/2;
    let best = 0, distance = Infinity;
    Array.from($('carouselTrack').children).forEach((el,i) => { const b=el.getBoundingClientRect(),d = Math.abs(b.left+b.width/2-center); if (d < distance) { distance=d; best=i; } });
    return best;
  }
  function finishScroll() {
    carousel.classList.remove('dragging');
    if (view !== 'projects') return;
    if(!carousel.classList.contains('all-visible'))selectIndex(nearestIndex(),true);
  }
  function carouselInput(phase, point) {
    if (view !== 'projects') return;
    if (phase === 'down') {
      cancelAnimationFrame(inertiaFrame); clearTimeout(settleTimer); clearTimeout(hoverTimer);
      drag = {x:point.x,y:point.y,scroll:carousel.scrollLeft,lastX:point.x,lastTime:performance.now(),velocity:0,moved:false};
      carousel.classList.add('dragging');
    } else if (phase === 'move' && drag) {
      const now = performance.now(), dx = point.x - drag.x;
      drag.moved ||= Math.abs(dx) > 6;
      drag.velocity = (drag.lastX - point.x) / Math.max(8,now-drag.lastTime);
      drag.lastX=point.x; drag.lastTime=now;
      carousel.scrollLeft=drag.scroll-dx;
    } else if ((phase === 'up' || phase === 'cancel') && drag) {
      const ended = drag; drag = null;
      if (ended.moved) {
        suppressUntil=performance.now()+500;
        let speed=ended.velocity*16, steps=0;
        const coast=() => {
          carousel.scrollLeft+=speed; speed*=.86;
          if (!reduced.matches && Math.abs(speed)>.5 && ++steps<28 && phase!=='cancel') inertiaFrame=requestAnimationFrame(coast);
          else finishScroll();
        };
        coast();
      } else {
        carousel.classList.remove('dragging');
        const card=point.target?.closest('.work-card');
        if (phase==='up' && card) { selectIndex(list().findIndex(p=>p.id===card.dataset.project),true); suppressUntil=performance.now()+350; enter(); }
      }
    }
  }
  function pauseWorkshops(){
    window.CraftLabs?.pause();window.CeladonWorkshop?.pause();window.JoineryWorkshop?.pause();window.CraftAtelier?.pause();window.CraftGallery?.pause();window.CraftScene?.pause();
  }
  async function enter(options = {}) {
    if (busy || !current()) return;
    const p=current(),mode=options.workshop?(profile(p).mode==='gallery'?'atelier':profile(p).mode):(p.techniqueCategory==='造纸'?'scene':'gallery');
    busy=true; $('startProject').disabled=true;
    try {
      await window.CraftLabs.ready;
      if(mode==='joinery')await (joineryReady ||= import('./joinery-workshop.js?v=craft-r28'));
      if(mode==='atelier')await (atelierReady ||= import('./craft-atelier.js?v=craft-r28'));
      if(mode==='gallery')await (galleryReady ||= import('./craft-gallery.js?v=craft-r28'));
      if(mode==='scene')await (sceneReady ||= import('./craft-scene.js?v=craft-r15'));
      if(current()?.id!==p.id)return;
      pauseWorkshops();show('experience',{url:false,focus:options.focus});
      ['celadonWorkbench','joineryWorkbench','legacyWorkbench','atelierWorkbench','galleryWorkbench','sceneWorkbench'].forEach(id=>{if($(id))$(id).hidden=true;});
      document.body.dataset.celadon=String(mode==='celadon');document.body.dataset.experienceMode=mode;
      if(mode==='celadon'){$('celadonWorkbench').hidden=false;await window.CeladonWorkshop.open();}
      else if(mode==='joinery'){$('joineryWorkbench').hidden=false;await window.JoineryWorkshop.open(p.id);}
      else if(mode==='atelier')await window.CraftAtelier.open(p.id,extras);
      else if(mode==='gallery'){
        await window.CraftGallery.open(p.id,extras);
        if(view==='experience')$('galleryCraftTitle').after($('craftIntroButton'));
      }
      else if(mode==='scene')await window.CraftScene.open(p.id);
      else if(mode==='legacy'){$('legacyWorkbench').hidden=false;window.CraftLabs.open(p.id);}
      else throw Error('这项技艺的体验尚未配置');
      const viewing=['gallery','scene'].includes(mode);
      $('flowTitle').textContent=profile(p).shortName+(mode==='gallery'?' · 作品展厅':mode==='scene'?' · 工艺场景':' · DIY');
      $('flowSubtitle').textContent=mode==='gallery'?'从全厅出发，走近一件作品。':mode==='scene'?'循着材料的变化，读懂从原料到成纸的过程。':$('flowSubtitle').textContent;
      if(options.url!==false)updateUrl(options.replace);
      $('flowContext').textContent=profile(p).intent||'';
      const note=document.querySelector('.experience-note');note.hidden=viewing;note.textContent='一段材料与工序的数字体验 · 进度保存在本机';
      document.dispatchEvent(new Event('creation-view-changed'));
    } catch (error) { $('creationStatus').hidden=false; $('creationStatus').textContent='体验载入失败，请返回重试。'; console.error(error); }
    finally { busy=false; $('startProject').disabled=false; }
  }
  const artworkDialog=$('diyResult'),artworkCanvas=$('diyResultCanvas');
  for(const dialog of [artworkDialog,$('sessionSummary')]){
    let startedOutside=false;
    const outside=event=>{
      if(event.target!==dialog)return false;
      const box=dialog.getBoundingClientRect();
      return event.clientX<box.left||event.clientX>=box.right||event.clientY<box.top||event.clientY>=box.bottom;
    };
    dialog.addEventListener('pointerdown',event=>{startedOutside=outside(event);});
    dialog.addEventListener('click',event=>{
      if(startedOutside&&outside(event))dialog.close();
      startedOutside=false;
    });
  }
  function presentArtwork(source,title,caption){
    const c=artworkCanvas.getContext('2d'),fit=Math.min(1440/source.width,875/source.height);
    const width=source.width*fit,height=source.height*fit;
    c.fillStyle='#f0eadb';c.fillRect(0,0,1600,1100);
    c.strokeStyle='#baab86';c.strokeRect(40,40,1520,1020);
    c.drawImage(source,(1600-width)/2,55+(875-height)/2,width,height);
    c.textAlign='center';c.fillStyle='#3b5141';c.font='40px KaiTi,STKaiti,serif';c.fillText(title,800,969);
    c.fillStyle='#777b64';c.font='22px KaiTi,STKaiti,serif';c.fillText('材以成器 · 数字试作',800,1014);
    artworkCanvas.setAttribute('aria-label',title);
    $('diyResultTitle').textContent=title;$('diyResultCaption').textContent=caption;
    if(!artworkDialog.open)artworkDialog.showModal();
    for(const id of ['handCursor','handsPresence'])if($(id))artworkDialog.append($(id));
  }
  $('diyResultEdit').addEventListener('click',()=>artworkDialog.close());
  artworkDialog.addEventListener('close',()=>{
    for(const id of ['handCursor','handsPresence'])if($(id)?.parentElement===artworkDialog)document.body.append($(id));
  });
  $('diyResultDownload').addEventListener('click',()=>{
    const filename=$('diyResultTitle').textContent+'.png';
    artworkCanvas.toBlob(blob=>{
      if(!blob)return;
      const url=URL.createObjectURL(blob),link=document.createElement('a');
      link.href=url;link.download=filename;link.click();setTimeout(()=>URL.revokeObjectURL(url),15000);
    },'image/png');
  });
  async function finishSession(){
    if(await stepWorkshop()?.finishArtwork())return;
    let result={title:'这一段体验已保留',message:'当前进度已留在本机，可以继续用鼠标操作。'};
    if(window.CraftAtelier?.active)result=await window.CraftAtelier.finish()||result;
    else if(window.CraftGallery?.active)result=await window.CraftGallery.finish()||result;
    else if(window.CeladonWorkshop?.active){window.CeladonWorkshop.cancelContact();result={title:'青瓷进度已保留',message:'已保留当前器形和工序。尚未完成的步骤，可以下次接着做。'};}
    else if(window.JoineryWorkshop?.active){window.JoineryWorkshop.input('cancel',{});result={title:'榫卯进度已保留',message:'已保留开榫、试合与验榫的位置，未完成的工序可以继续操作。'};}
    $('sessionTitle').textContent=result.title||'当前进度已保留';$('sessionMessage').textContent=result.message||'可以继续用鼠标体验。';
    if(!$('sessionSummary').open)$('sessionSummary').showModal();
    return result;
  }
  function syncSharedCameraDock(){
    const panel=$('cameraHandsPanel');if(!panel)return;
    const stage=view==='experience'?(window.CraftAtelier?.active?$('atelierStage'):window.CraftGallery?.active?$('galleryStage'):window.CraftScene?.active?$('sceneStage'):null):null;
    if(stage){
      let dock=stage.querySelector('.creation-camera-dock');
      if(!dock){dock=document.createElement('div');dock.className='creation-camera-dock';stage.append(dock);}
      if(panel.parentElement!==dock)dock.append(panel);
      panel.classList.add('docked');panel.classList.remove('compact');
    }else if(panel.parentElement?.classList.contains('creation-camera-dock')){
      panel.classList.remove('docked');document.body.append(panel);
    }
  }
  document.addEventListener('creation-view-changed',()=>requestAnimationFrame(syncSharedCameraDock));
  document.addEventListener('DOMContentLoaded',()=>{
    const panel=$('cameraHandsPanel');if(panel)new MutationObserver(syncSharedCameraDock).observe(panel,{attributes:true,attributeFilter:['hidden']});
    syncSharedCameraDock();
  });
  function appendLink(host,label,url) {
    try { const parsed=new URL(url,location.href); if(!['http:','https:'].includes(parsed.protocol)) return; const a=document.createElement('a'); a.href=parsed.href; a.target='_blank'; a.rel='noreferrer'; a.textContent=label; host.append(a); } catch {}
  }
  const craftIntroDialog=$('craftIntroDialog');
  const craftOrigins={
    P018:'徽州三雕是古徽州建筑中木雕、砖雕和石雕的合称。明清时期，工匠把人物故事和纹样刻进梁架、门罩与石构件，装饰当地的民居、宗祠和牌坊。',
    P013:'安徽泾县的造纸人把当地的青檀皮和沙田稻草制成纸浆，再经捞纸、压纸、晒纸等工序做成宣纸。宣纸能呈现墨色的浓淡变化，常用于书画和典籍印刷。'
  };
  $('craftIntroButton').addEventListener('click',()=>{
    const p=current();if(!p||view!=='experience'||craftIntroDialog.open)return;
    $('craftIntroTitle').textContent=p.name;
    $('craftIntroText').textContent=craftOrigins[p.id]||extras.stories?.[p.id]?.intro||
      '这门技艺以'+p.rawMaterial+'为主要材料，常用'+p.techniques.slice(0,4).join('、')+'等技法。常见用途或场景包括'+p.uses.join('、')+'。';
    const facts=$('craftIntroFacts');facts.replaceChildren();
    for(const [label,value] of [
      ['传承地域',[...new Set([p.province,p.city].filter(Boolean))].join(' · ')],
      ['起源或形成',p.originPeriod],['兴盛或延续',p.flourishPeriod]
    ]){
      if(!value)continue;
      const term=document.createElement('dt'),description=document.createElement('dd');
      term.textContent=label;description.textContent=value;facts.append(term,description);
    }
    const source=$('craftIntroSource');source.replaceChildren();
    appendLink(source,'资料来源 · '+p.sourceName+' ↗',p.sourceUrl);
    craftIntroDialog.showModal();
    for(const id of ['handCursor','handsPresence'])if($(id))craftIntroDialog.append($(id));
  });
  craftIntroDialog.addEventListener('close',()=>{
    for(const id of ['handCursor','handsPresence'])if($(id)?.parentElement===craftIntroDialog)document.body.append($(id));
  });
  function showMedia() {
    const p=current(), host=$('mediaContent'); if(!p)return; host.replaceChildren(); $('mediaTitle').textContent=p.name+' · 工序与来源';
    const intro=document.createElement('p'); intro.textContent=p.description || p.introduction || (p.province+' · '+p.city+'｜'+p.rawMaterial); host.append(intro);
    const line=document.createElement('p');line.textContent=profile(p).mode==='gallery'?'资料所载工序：'+p.techniques.join(' → '):'本次体验：'+actions(p).join(' → ');host.append(line);
    if (p.id==='P025') { const note=document.createElement('p'); note.textContent='数字体验从修坯开始，经历施青釉、装匣和窑后观色。烧成表现为简化演示；这里的器形变化与釉色不替代真实烧制。'; host.append(note); appendLink(host,'龙泉青瓷烧制技艺 · 中国非物质文化遗产网','https://www.ihchina.cn/project_details/20103.html'); }
    const derived=['P023','P025','P027'].includes(p.id);
    if(derived){const note=document.createElement('p');note.textContent='卷面作品为原图衍生的去背示意；作品细节、作者和许可请以以下原图与来源为准。';host.append(note);}
    appendLink(host,'在探索图谱中查看完整资料','map.html?project='+p.id);
    const photos=extras.photos.filter(photo=>photo.projectId===p.id);
    photos.slice(0,10).forEach(photo=>{
      const figure=document.createElement('figure'),image=new Image(),caption=document.createElement('figcaption');
      image.src=photo.file;image.alt=photo.title;image.loading='lazy';
      caption.textContent=photo.title+' · '+(photo.credit||'来源档案')+' · '+(photo.license||'许可见原页')+' ';
      appendLink(caption,'查看来源',photo.sourceUrl);figure.append(image,caption);host.append(figure);
    });
    $('craftMediaDialog').showModal();
  }
  function cameraHover(point) {
    const hit=document.elementFromPoint(point.x,point.y);
    if(view==='categories'){
      const card=hit?.closest('.craft-roll');
      if(card) { if(cameraHoverKey!==card.dataset.category){cameraHoverKey=card.dataset.category;clearTimeout(closeTimer);clearTimeout(hoverTimer);hoverTimer=setTimeout(()=>previewRoll(card.dataset.category,false),650);} }
      else {cameraHoverKey='';clearTimeout(hoverTimer);}
    } else if(view==='projects' && !drag){
      const card=hit?.closest('.work-card'); const key=card?.dataset.project||'';
      if(key!==cameraHoverKey){cameraHoverKey=key;clearTimeout(hoverTimer);if(key)queuePreview(list().findIndex(p=>p.id===key),500);}
    }
  }
  shelf.addEventListener('wheel', e=>{if(Math.abs(e.deltaY)+Math.abs(e.deltaX)<1)return;e.preventDefault();shelf.scrollLeft+=(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)*(e.deltaMode===1?18:1);shelfRange();},{passive:false});
  shelf.addEventListener('scroll',shelfRange,{passive:true});
  shelf.addEventListener('pointerenter',()=>clearTimeout(closeTimer));
  shelf.addEventListener('pointerleave',()=>{clearTimeout(hoverTimer);clearTimeout(closeTimer);closeTimer=setTimeout(()=>{if(!expanded?.contains(document.activeElement))closeRoll();},900);});
  shelf.addEventListener('keydown',e=>{
    if(e.key==='Escape'){closeRoll();return;}
    if(!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();
    const cards=Array.from($('shelfTrack').children),active=e.target.closest('.craft-roll');
    const i=Math.max(0,cards.indexOf(active)),next=Math.max(0,Math.min(cards.length-1,i+(e.key==='ArrowRight'?1:-1)));
    cards[next].querySelector('.roll-spine').focus({preventScroll:true});previewRoll(cards[next].dataset.category,false);
  });
  carousel.addEventListener('pointerdown',e=>{if(e.button!==0)return;carousel.setPointerCapture(e.pointerId);carouselInput('down',{x:e.clientX,y:e.clientY});});
  carousel.addEventListener('pointermove',e=>{if(drag)carouselInput('move',{x:e.clientX,y:e.clientY});});
  carousel.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse'||drag||carousel.classList.contains('all-visible')||reduced.matches)return;
    const b=carousel.getBoundingClientRect(),x=(e.clientX-b.left)/b.width;
    glideSpeed=x<.16?-(.16-x)*45:x>.84?(x-.84)*45:0;
    if(!glideSpeed){cancelAnimationFrame(glideFrame);glideFrame=0;return;}
    const glide=()=>{if(view!=='projects'||drag||!glideSpeed){glideFrame=0;return;}carousel.scrollLeft+=glideSpeed;glideFrame=requestAnimationFrame(glide);};
    if(!glideFrame)glideFrame=requestAnimationFrame(glide);
  });
  carousel.addEventListener('pointerleave',()=>{glideSpeed=0;cancelAnimationFrame(glideFrame);glideFrame=0;});
  carousel.addEventListener('pointerup',e=>{carouselInput('up',{x:e.clientX,y:e.clientY,target:document.elementFromPoint(e.clientX,e.clientY)});if(carousel.hasPointerCapture(e.pointerId))carousel.releasePointerCapture(e.pointerId);});
  carousel.addEventListener('pointercancel',e=>carouselInput('cancel',{x:e.clientX,y:e.clientY}));
  carousel.addEventListener('wheel',e=>{
    e.preventDefault();
    if(carousel.classList.contains('all-visible')){if(performance.now()>=suppressUntil){selectIndex(index+(e.deltaY+e.deltaX>0?1:-1),false);suppressUntil=performance.now()+180;}return;}
    cancelAnimationFrame(inertiaFrame);clearTimeout(hoverTimer);suppressUntil=performance.now()+350;
    carousel.classList.add('dragging');carousel.scrollLeft+=(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)*(e.deltaMode===1?18:1);
    clearTimeout(settleTimer);settleTimer=setTimeout(finishScroll,140);
  },{passive:false});
  carousel.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();selectIndex(e.key==='Home'?0:e.key==='End'?list().length-1:index+(e.key==='ArrowRight'?1:-1),true);}});
  $('previousProject').addEventListener('click',()=>selectIndex(index-1,true));$('nextProject').addEventListener('click',()=>selectIndex(index+1,true));
  $('startProject').addEventListener('click',()=>enter({workshop:true}));$('projectMedia').addEventListener('click',showMedia);
  $('closeCraftMedia').addEventListener('click',()=>$('craftMediaDialog').close());
  document.querySelector('.session-close').addEventListener('click',()=>$('sessionSummary').close());
  $('craftMediaDialog').addEventListener('click',e=>{if(e.target===$('craftMediaDialog')){const b=e.target.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)e.target.close();}});
  $('flowBack').addEventListener('click',()=>show(view==='experience'?'projects':'categories'));
  function stepWorkshop(){
    if(view!=='experience')return null;
    const mode=document.body.dataset.experienceMode;
    const workshop=mode==='atelier'?window.CraftAtelier:mode==='joinery'?window.JoineryWorkshop:mode==='celadon'?window.CeladonWorkshop:null;
    return workshop?.active?workshop:null;
  }
  function selectStep(index){return stepWorkshop()?.selectStep(index)||false;}
  $('experienceView').addEventListener('click',event=>{
    const button=event.target.closest('button[data-diy-step]');
    if(!button)return;
    const index=Number(button.dataset.diyStep),list=button.closest('ol');
    const focused=document.activeElement===button;
    if(selectStep(index)&&focused)list?.querySelector('button[data-diy-step="'+index+'"]')?.focus({preventScroll:true});
  });
  document.querySelectorAll('[data-flow]').forEach(button=>button.addEventListener('click',()=>button.dataset.flow==='experience'?enter():show(button.dataset.flow)));
  $('toggleTools')?.addEventListener('click',e=>{$('craftTools').hidden=!$('craftTools').hidden;e.currentTarget.setAttribute('aria-expanded',String(!$('craftTools').hidden));});
  new ResizeObserver(()=>{if(view==='projects'){renderCarousel(true);}shelfRange();}).observe(carousel);
  async function applyUrl() {
    const params=new URLSearchParams(location.search),id=params.get('project'),p=projects.find(p=>p.id===id);
    if(!p){show('categories',{focus:false,url:false});return;}
    setCategory(p.techniqueCategory);index=list().findIndex(item=>item.id===id);
    show('projects',{focus:false,url:false});
    if(params.get('step')==='experience')await enter({focus:false,url:false,workshop:params.get('mode')==='workshop'});
  }
  window.CreationFlow={get state(){return {view,category,index,projectId:current()?.id,mode:view==='experience'?document.body.dataset.experienceMode:profile(current()).mode};},show,enter,enterWorkshop:()=>enter({workshop:true}),carouselInput,cameraHover,finishSession,presentArtwork,selectStep,canSelectSteps:()=>Boolean(stepWorkshop()),
    previewCategory:previewRoll,expand(name){if(name)setCategory(name);show('projects');},
    select(id){const p=projects.find(item=>item.id===id);if(!p)return;setCategory(p.techniqueCategory);index=list().findIndex(item=>item.id===id);show('projects');},
    onHandLost(){cameraHoverKey='';clearTimeout(hoverTimer);window.CeladonWorkshop?.cancelContact();window.JoineryWorkshop?.input('cancel',{});window.CraftAtelier?.input('cancel',{});window.CraftGallery?.input('cancel',{});window.CraftScene?.input('cancel',{});if(drag)carouselInput('cancel',{x:drag.lastX,y:drag.y});}};
  Promise.all([fetch('enrichment.json').then(r=>{if(!r.ok)throw Error('图像档案未载入');return r.json();}),fetch('icons/manifest.json').then(r=>{if(!r.ok)throw Error('工艺图标未载入');return r.json();}),fetch('craft-gallery-works.json').then(r=>r.ok?r.json():{}).catch(()=>({}))]).then(async data=>{
    extras=data[0];categories=data[1].filter(item=>/^T\d{2}$/.test(item.id));galleryWorks=data[2].projects||{};
    renderShelf();$('creationStatus').hidden=true;document.body.dataset.creationReady='true';await applyUrl();
  }).catch(error=>{$('creationStatus').textContent='创作图谱暂未载入，请刷新重试。';console.error(error);});
  window.addEventListener('popstate',()=>{if(extras)applyUrl();});
})();
