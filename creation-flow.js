(() => {
  'use strict';
  const projects = window.MATERIAL_DATA.projects, $ = id => document.getElementById(id);
  const poems = {纺织:'一经一纬，织出自己的纹样',纺织染整:'纺染织绣，丝缕相生',染整:'让留白，在染色中显现',编织:'竹篾交错，平面渐成器',造纸:'一帘纤维，留下一方纸',印刷:'墨过木纹，揭纸见印',纸艺:'一折一剪，展开成花',雕刻:'因材施刀，让纹理显现',木作:'方寸之间，榫入卯合',营造:'层木相承，构筑屋宇',陶瓷:'泥土成器，各有其法',金属珐琅:'以丝为界，以釉为色',金工:'一丝一錾，细处成饰',锻造:'火与锤之间，材料渐变',髹漆:'一层一髹，磨显温润'};
  const specific = {P007:['安排防染版','刮浆浸染','揭版显纹'],P008:['绞扎布面','浸染','拆线显纹'],P009:['蜡线绘纹','浸染','脱蜡显纹'],P023:['拍打泥片','镶接身筒','修光成器'],P024:['拉坯成型','画坯','成作'],P025:['器形成型','施青釉','烧成观察'],P026:['捏塑轮廓','修整','烧成观察'],P027:['塑出盏形','施含铁釉','窑变观察']};
  let categories = [], extras, category = '陶瓷', index = 0, view = 'categories', drag = null, suppressClick = false;
  const list = () => projects.filter(p => p.techniqueCategory === category);
  const project = () => list()[index];
  const actions = p => specific[p.id] || p.techniques.slice(0, 3);
  const bestPhoto = p => {
    const photos = extras.photos.filter(photo => photo.projectId === p.id);
    const preferred = {P023:'PH137',P024:'PH139',P025:'PH143',P026:'PH145',P027:'PH148'}[p.id];
    return photos.find(photo => photo.id === preferred) || photos.find(photo => extras.photoLinkTypes[photo.id] === 'craft_example') || photos[0];
  };
  function picture(photo, alt) {
    const img = document.createElement('img');
    img.src = photo.file; img.alt = alt || photo.title; img.draggable = false;
    img.addEventListener('error', () => { img.replaceWith(Object.assign(document.createElement('span'), {className:'photo-missing',textContent:'图像暂未载入'})); }, {once:true});
    return img;
  }
  function selectCategory(name) {
    if (!categories.some(c => c.name === name)) return;
    category = name; index = 0;
    const entry = categories.find(c => c.name === name);
    $('categoryIcon').src = `icons/${entry.id}.svg`;
    $('categoryName').textContent = name; $('categoryPoem').textContent = poems[name];
    $('categoryCount').textContent = list().length; $('expandCategory').textContent = `展开${name}技艺 →`;
    document.querySelectorAll('.category-node').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.category === name)));
  }
  function show(next, focus = true) {
    if (next !== 'experience') window.CraftLabs?.pause();
    view = next; document.body.dataset.createView = next;
    $('categoryView').hidden = next !== 'categories'; $('projectView').hidden = next !== 'projects'; $('experienceView').hidden = next !== 'experience';
    $('flowBack').hidden = next === 'categories';
    $('flowBack').textContent = next === 'experience' ? '← 返回技艺选择' : '← 返回工艺总览';
    $('flowTitle').textContent = next === 'categories' ? '选一门工艺' : next === 'projects' ? `${category} · 选一项技艺` : project().name;
    $('flowSubtitle').textContent = next === 'categories' ? '从工艺大类进入，再走近其中的一项手艺。' : next === 'projects' ? '左右滑动作品，找到想亲手尝试的一项。' : `${project().province} · ${project().rawMaterial}`;
    document.querySelectorAll('.flow-steps li').forEach((li, i) => { li.removeAttribute('aria-current'); if (i === ['categories','projects','experience'].indexOf(next)) li.setAttribute('aria-current','step'); });
    if (next === 'projects') renderCarousel();
    document.dispatchEvent(new Event('creation-view-changed'));
    if (focus) { $('flowTitle').focus({preventScroll:true}); window.scrollTo({top:0, behavior:'instant'}); }
  }
  function renderCarousel() {
    const selected = project(), items = list();
    $('carouselTrack').replaceChildren(); $('projectDots').replaceChildren();
    items.forEach((p, i) => {
      const card = document.createElement('button'); card.type = 'button'; card.className = 'work-card'; card.dataset.project = p.id;
      card.style.setProperty('--offset', i - index); card.setAttribute('aria-current',String(i === index)); card.setAttribute('aria-label',`选择${p.name}`);
      const photo = bestPhoto(p); if (photo) card.appendChild(picture(photo));
      const title = document.createElement('strong'); title.textContent = p.name.replace('烧制技艺','').replace('制作技艺','').replace('手工',''); card.appendChild(title);
      card.addEventListener('click', () => { if (!suppressClick) selectIndex(i); }); $('carouselTrack').appendChild(card);
      const dot = document.createElement('button'); dot.type = 'button'; dot.setAttribute('aria-label',`选择${p.name}`); dot.setAttribute('aria-pressed',String(i === index)); dot.addEventListener('click',() => selectIndex(i)); $('projectDots').appendChild(dot);
    });
    const photo = bestPhoto(selected);
    $('projectName').textContent = selected.name; $('projectPlace').textContent = `${selected.province} · ${selected.city}`;
    $('projectActions').textContent = `本次可体验：${actions(selected).join(' · ')}`;
    const relation = photo && extras.photoLinkTypes[photo.id];
    $('projectCaption').textContent = photo ? `${relation === 'category_reference' ? '同类工艺参照' : relation === 'process_record' ? '工序图像参照' : '作品参照'}：${photo.title}` : '此技艺暂无作品图像';
    $('projectPosition').textContent = `${String(index + 1).padStart(2,'0')} / ${String(items.length).padStart(2,'0')}`;
    $('previousProject').disabled = index === 0; $('nextProject').disabled = index === items.length - 1;
    $('startProject').textContent = `开始体验${selected.name.replace(/(烧制|制作|织造)?技艺.*$/,'')} →`;
    $('projectExplore').href = `map.html?project=${selected.id}`;
  }
  function selectIndex(i) { index = Math.max(0, Math.min(list().length - 1, i)); renderCarousel(); }
  async function enter() {
    await window.CraftLabs.ready;
    const p = project(); show('experience');
    window.CraftLabs.open(p.id);
    $('experienceExplore').href = `map.html?project=${p.id}`;
    $('sourceOrbit').replaceChildren(); $('sourceCredits').replaceChildren();
    const photos = extras.photos.filter(photo => photo.projectId === p.id);
    const contextual = extras.photos.filter(photo => photo.projectId!==p.id&&projects.some(item=>item.id===photo.projectId&&item.techniqueCategory===category));
    const ref = bestPhoto(p), ordered = ref ? [ref,...photos.filter(photo => photo !== ref),...contextual] : [...photos,...contextual];
    const shown=ordered.slice(0,18);
    shown.forEach((photo, i) => {
      const angle=(-130+i*310/Math.max(1,shown.length-1))*Math.PI/180;
      const slip = document.createElement('span'); slip.className = `source-slip${i === 0 ? ' selected' : ''}`; slip.style.setProperty('--angle',`${(i % 5 - 2)*4}deg`);slip.style.setProperty('--orbit-x',Math.cos(angle));slip.style.setProperty('--orbit-y',Math.sin(angle)); slip.appendChild(picture(photo)); $('sourceOrbit').appendChild(slip);
      const link = document.createElement('a'); link.href = photo.sourceUrl; link.target = '_blank'; link.rel = 'noreferrer'; link.textContent = `${photo.title} · ${photo.credit || '来源档案'} · ${photo.license || '许可见原页'}`; $('sourceCredits').appendChild(link);
    });
    history.replaceState(null,'',`create.html?project=${p.id}`);
  }
  // One drag path is shared by mouse, touch and tracked camera input.
  function carouselInput(phase, point) {
    if (view !== 'projects') return;
    if (phase === 'down') { drag = {x:point.x,y:point.y}; $('craftCarousel').classList.add('dragging'); $('carouselTrack').classList.add('dragging'); }
    if (phase === 'move' && drag) $('carouselTrack').style.transform = `translateX(${Math.max(-200,Math.min(200,point.x-drag.x))}px)`;
    if ((phase === 'up' || phase === 'cancel') && drag) {
      const dx = point.x - drag.x, dy = point.y - drag.y; drag = null;
      $('craftCarousel').classList.remove('dragging'); $('carouselTrack').classList.remove('dragging'); $('carouselTrack').style.transform = '';
      if (phase === 'up' && Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)*1.2) { suppressClick = true; selectIndex(index + (dx < 0 ? 1 : -1)); setTimeout(() => { suppressClick = false; }, 200); }
      else if (phase === 'up' && point.target?.closest('.work-card')) selectIndex(list().findIndex(p => p.id === point.target.closest('.work-card').dataset.project));
    }
  }
  const carousel = $('craftCarousel');
  carousel.addEventListener('pointerdown', e => { if (e.button !== 0) return; carousel.setPointerCapture(e.pointerId); carouselInput('down',{x:e.clientX,y:e.clientY}); });
  carousel.addEventListener('pointermove', e => carouselInput('move',{x:e.clientX,y:e.clientY}));
  carousel.addEventListener('pointerup', e => { carouselInput('up',{x:e.clientX,y:e.clientY,target:document.elementFromPoint(e.clientX,e.clientY)}); if (carousel.hasPointerCapture(e.pointerId)) carousel.releasePointerCapture(e.pointerId); });
  carousel.addEventListener('pointercancel', e => carouselInput('cancel',{x:e.clientX,y:e.clientY}));
  carousel.addEventListener('keydown', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); selectIndex(index + (e.key === 'ArrowLeft' ? -1 : 1)); } });
  $('previousProject').addEventListener('click',() => selectIndex(index - 1)); $('nextProject').addEventListener('click',() => selectIndex(index + 1));
  $('expandCategory').addEventListener('click',() => show('projects')); $('startProject').addEventListener('click', enter);
  $('flowBack').addEventListener('click',() => { show(view === 'experience' ? 'projects' : 'categories'); if (view === 'categories') history.replaceState(null,'','create.html'); });
  $('toggleTools').addEventListener('click', e => { $('craftTools').hidden = !$('craftTools').hidden; e.currentTarget.setAttribute('aria-expanded',String(!$('craftTools').hidden)); });
  window.CreationFlow = {carouselInput, get state() {return {view,category,index,projectId:project()?.id};}, select(id) { const p = projects.find(p => p.id === id); if (!p) return; selectCategory(p.techniqueCategory); index = list().findIndex(item => item.id === id); show('projects'); }, enter, show};
  Promise.all([fetch('enrichment.json').then(r => {if(!r.ok)throw new Error('作品图像未能载入');return r.json();}),fetch('icons/manifest.json').then(r => {if(!r.ok)throw new Error('工艺图标未能载入');return r.json();})]).then(([extra, manifest]) => {
    extras = extra; categories = manifest.filter(item => item.id.startsWith('T'));
    categories.forEach((entry,i) => {
      const angle = -Math.PI / 2 + i * Math.PI * 2 / categories.length;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'category-node'; b.dataset.category = entry.name;
      b.style.setProperty('--x', Math.cos(angle)*.47); b.style.setProperty('--y', Math.sin(angle)*.47);
      b.innerHTML = `<span class="icon-disc"><img src="icons/${entry.id}.svg" alt="" width="44" height="44"></span><b>${entry.name}</b>`;
      b.addEventListener('click', () => selectCategory(entry.name)); $('categoryRing').appendChild(b);
    });
    selectCategory('陶瓷'); $('creationStatus').hidden = true;
    const id = new URLSearchParams(location.search).get('project');
    if (id && projects.some(p => p.id === id)) window.CreationFlow.select(id);
    document.body.dataset.creationReady = 'true';
  }).catch(error => { $('creationStatus').textContent = `${error.message}，请刷新重试。`; });
})();
