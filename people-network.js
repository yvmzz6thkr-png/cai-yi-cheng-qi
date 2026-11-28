(() => {
  'use strict';
  const el = (tag, cls, text) => { const n = document.createElement(tag); n.className = cls || ''; if (text !== undefined) n.textContent = text; return n; };
  const btn = (text, action) => { const n = el('button', '', text); n.type = 'button'; n.addEventListener('click', action); return n; };
  window.PeopleNetwork = function ({host, data, projects, onPerson, onProject, onReset}) {
    const people = new Map(data.people.map(p => [p.id, p])), projectMap = new Map(projects.map(p => [p.id, p]));
    const works = new Map();
    const workKey = w => 'work:' + (w.title === '曼生壶' ? w.title : w.url + '|' + w.title);
    data.people.forEach(p => p.works.forEach(w => { const key = workKey(w); if (!works.has(key)) works.set(key, {...w, id:key, people:[]}); works.get(key).people.push(p.id); }));
    let visible = [], focus = null, history = [], cursor = -1, nodes = [], edges = [], scale = 1, tx = 0, ty = 0, drag = null, suppressClick = false;
    const visited = new Set(), camera={x:0,y:0,scale:1};
    let viewTween=null, graphSignature=null, fitted=false, suppressUntil=0;
    const nav = el('div', 'network-navigation'), back = btn('← 上一步', () => step(-1)), forward = btn('下一步 →', () => step(1));
    const trail = el('div', 'network-trail'); trail.setAttribute('aria-label', '探索路径');
    const full = btn('全图', ()=>reset(true));full.title='清除人物选择，查看完整网络'; full.id = 'peopleNetworkAll'; back.id = 'peopleNetworkBack'; forward.id = 'peopleNetworkForward';
    nav.append(back, forward, trail);
    const context = el('div', 'network-context'); context.setAttribute('aria-live','polite');
    const viewport = el('div', 'network-viewport'); viewport.tabIndex = 0; viewport.setAttribute('aria-label','人物关系网络，可拖动空白处移动，使用缩放按钮放大，Tab选择节点');
    const world = el('div', 'network-world'), svg = document.createElementNS('http://www.w3.org/2000/svg','svg'); svg.setAttribute('viewBox','0 0 1500 650'); svg.setAttribute('aria-hidden','true');
    const layer = el('div','network-nodes'); world.append(svg,layer); viewport.append(world);
    const zoom = el('div','network-zoom');
    zoom.append(btn('＋',()=>zoomBy(1.25)),btn('−',()=>zoomBy(.8)),btn('居中',()=>fit()),full);
    zoom.children[0].setAttribute('aria-label','放大网络'); zoom.children[1].setAttribute('aria-label','缩小网络');
    const hint = el('p','network-hint','点姓名继续探索，点击空白回到未选择状态。拖动空白移动，滚轮缩放；上一步返回来时的路径。');
    host.replaceChildren(nav,context,viewport,zoom,hint);
    function label(key) { return !key ? '全体人物' : people.get(key)?.name || projectMap.get(key)?.name || works.get(key)?.title || key; }
    function navigate(key, record = true, notify = true) {
      focus = key; if (key) visited.add(key);
      if (record && history[cursor] !== key) { history = history.slice(0,cursor+1); history.push(key); cursor = history.length-1; }
      render(); if (notify && people.has(key)) onPerson(key);
    }
    function step(delta) { if(cursor+delta<0||cursor+delta>=history.length)return; cursor+=delta; navigate(history[cursor],false); }
    function stopCamera() { viewTween?.kill();tx=camera.x;ty=camera.y;scale=camera.scale; }
    function apply(animate=false) {
      viewTween?.kill();
      const paint=()=>{if(window.gsap)gsap.set(world,{x:camera.x,y:camera.y,scale:camera.scale});else world.style.transform=`translate(${camera.x}px,${camera.y}px) scale(${camera.scale})`;};
      if(animate&&window.AtlasMotion?.duration(.9))viewTween=gsap.to(camera,{x:tx,y:ty,scale,duration:.9,ease:'back.out(0.85)',overwrite:true,onUpdate:paint,onComplete(){paint();highlight(null);}});
      else {Object.assign(camera,{x:tx,y:ty,scale});paint();}
    }
    function reset(overview=false) { focus=null;history=[null];cursor=0;visited.clear();render(overview);onReset?.(); }
    function fit(overview=false) {
      if(!viewport.clientWidth||!nodes.length)return;
      let area=nodes;
      if(people.has(focus)){const ids=new Set([focus]);edges.forEach(e=>{if(e.a===focus)ids.add(e.b);if(e.b===focus)ids.add(e.a);});area=nodes.filter(n=>ids.has(n.id));}
      if(projectMap.has(focus))area=nodes.filter(n=>people.get(n.id).projects.some(p=>p.id===focus));
      if(works.has(focus))area=nodes.filter(n=>works.get(focus).people.includes(n.id));
      if(!area.length)area=nodes;
      const compact=innerWidth<=700,left=compact?16:20,top=compact?310:158;
      const bottom=(document.body.classList.contains('timeline-open')?100:28)+(focus?Math.min(context.offsetHeight+18,110):0);
      const width=viewport.clientWidth-left-(people.has(focus)&&innerWidth>900?390:compact?16:30),height=Math.max(150,viewport.clientHeight-top-bottom);
      const minX=Math.min(...area.map(n=>n.x))-55,maxX=Math.max(...area.map(n=>n.x))+55,minY=Math.min(...area.map(n=>n.y))-45,maxY=Math.max(...area.map(n=>n.y))+20;
      scale=Math.min(width/(maxX-minX),height/(maxY-minY),focus?1.7:1.35)*(focus||overview?1:1.16);if(compact&&!focus&&!overview)scale=Math.max(scale,.5);tx=left+(width-(maxX-minX)*scale)/2-minX*scale;ty=top+(height-(maxY-minY)*scale)/2-minY*scale;apply(fitted);fitted=true;
    }
    function zoomBy(factor, x=viewport.clientWidth/2, y=viewport.clientHeight/2, animate=true) { stopCamera();const next=Math.max(.18,Math.min(3,scale*factor));tx=x-(x-tx)*next/scale;ty=y-(y-ty)*next/scale;scale=next;apply(animate); }
    viewport.addEventListener('wheel',e=>{e.preventDefault();const r=viewport.getBoundingClientRect();zoomBy(Math.exp(-e.deltaY*.001),e.clientX-r.left,e.clientY-r.top,false);},{passive:false});
    viewport.addEventListener('pointerdown',e=>{
      // Mobile browsers can redirect a tap on a narrow gap to a nearby name.
      // Use the actual contact point to distinguish blank canvas from a node.
      const hit=e.pointerType==='touch'?document.elementFromPoint(e.clientX,e.clientY):e.target;
      if(hit?.closest('button,a')||e.button!==0){suppressUntil=0;return;}
      if(e.pointerType==='touch'){e.preventDefault();e.stopPropagation();}
      stopCamera();drag={x:e.clientX,y:e.clientY,tx,ty,moved:false,touch:e.pointerType==='touch'};viewport.setPointerCapture(e.pointerId);
    },true);
    viewport.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(dx,dy)>5)drag.moved=true;tx=drag.tx+dx;ty=drag.ty+dy;apply();});
    viewport.addEventListener('pointerup',()=>{suppressClick=!!drag?.moved;const touchTap=drag?.touch&&!drag.moved;if(suppressClick||touchTap)suppressUntil=performance.now()+350;drag=null;if(touchTap)reset();setTimeout(()=>suppressClick=false,0);});
    viewport.addEventListener('pointercancel',()=>{drag=null;suppressUntil=performance.now()+350;});
    viewport.addEventListener('click',e=>{if(!e.target.closest('button,a')&&!suppressClick&&performance.now()>suppressUntil)reset();});
    const frame=host.closest('.people-frame');frame?.addEventListener('click',e=>{if(e.target===frame||e.target===host||e.target.classList.contains('people-workspace'))reset();});
    viewport.addEventListener('keydown',e=>{if(e.target!==viewport)return;const d={ArrowLeft:[40,0],ArrowRight:[-40,0],ArrowUp:[0,40],ArrowDown:[0,-40]}[e.key];if(d){e.preventDefault();stopCamera();tx+=d[0];ty+=d[1];apply();}if(e.key==='Escape')reset();});
    function highlight(id) {
      id = id || focus;
      const adjacent=new Set([id]);edges.forEach(e=>{if(e.a===id)adjacent.add(e.b);if(e.b===id)adjacent.add(e.a);});
      if(projectMap.has(id))nodes.filter(n=>people.get(n.id)?.projects.some(p=>p.id===id)).forEach(n=>adjacent.add(n.id));
      if(works.has(id))works.get(id).people.forEach(id=>adjacent.add(id));
      layer.querySelectorAll('button').forEach(n=>{
        n.classList.toggle('is-dim',!!id&&!adjacent.has(n.dataset.node));n.classList.toggle('is-highlighted',n.dataset.node===id);
        const emphasis=n.dataset.node===focus?2:n.dataset.node===id?1:0;
        if(n.dataset.emphasis!==String(emphasis)){
          n.dataset.emphasis=String(emphasis);const icon=n.querySelector('.network-node-icon'),name=n.querySelector('b');
          if(window.gsap){const d=window.AtlasMotion?.duration(.75)||0;gsap.to(icon,{scale:emphasis===2?3.3:emphasis===1?1.9:1,duration:d,ease:'elastic.out(1,0.42)',overwrite:true});gsap.to(name,{y:emphasis?-4:0,scale:emphasis===2?1.1:1,duration:d,ease:'back.out(1.4)',overwrite:true});}
        }
      });
      svg.querySelectorAll('path').forEach((p,i)=>{const active=edges[i].a===id||edges[i].b===id||(!people.has(id)&&adjacent.has(edges[i].a)&&adjacent.has(edges[i].b));p.classList.toggle('is-lit',active);p.classList.toggle('is-dim',!!id&&!active);});
      if(window.gsap){const seconds=window.AtlasMotion?.duration(.3)||0;gsap.to(layer.children,{opacity:(_,n)=>n.classList.contains('is-dim')?.14:1,duration:seconds,ease:'power2.out',overwrite:true});gsap.to(svg.children,{strokeOpacity:(_,n)=>n.classList.contains('is-dim')?.025:n.classList.contains('is-lit')?.9:n.classList.contains('verified')?.65:.28,duration:seconds,ease:'power2.out',overwrite:true});}
      const relations=edges.filter(e=>e.a===id||e.b===id),pair=edges.find(e=>(e.a===id&&e.b===focus)||(e.b===id&&e.a===focus));if(id) context.querySelector('.network-hover').textContent=label(id)+(pair?' · '+pair.label:' · '+(adjacent.size-1)+' 位相关人物');else context.querySelector('.network-hover').textContent='悬停突出相关人物，点击可继续探索。关系线不表示所有人曾见面或存在师承。';
    }
    function layout() {
      const byId=new Map(nodes.map(n=>[n.id,n]));
      const categories=[...new Set(projects.map(p=>p.techniqueCategory))];
      nodes.forEach((n,i)=>{const p=projectMap.get(people.get(n.id).projects[0]?.id);const c=Math.max(0,categories.indexOf(p?.techniqueCategory));const a=c/categories.length*Math.PI*2-Math.PI/2;const j=i*2.399963;n.x=750+Math.cos(a)*560+Math.cos(j)*95;n.y=325+Math.sin(a)*220+Math.sin(j)*70;});
      // Deterministic spring layout: ordinary force distances encode no historical claim.
      for(let iteration=0;iteration<220;iteration++){
        nodes.forEach(n=>{n.dx=(750-n.x)*.0007;n.dy=(325-n.y)*.001;});
        for(let i=0;i<nodes.length;i++)for(let j=i+1;j<nodes.length;j++){const a=nodes[i],b=nodes[j];let dx=a.x-b.x,dy=(a.y-b.y)*2.4;const d2=Math.max(60,dx*dx+dy*dy),d=Math.sqrt(d2),force=Math.min(12,4200/d2);dx=dx/d*force;dy=dy/d*force;a.dx+=dx;a.dy+=dy;b.dx-=dx;b.dy-=dy;}
        edges.forEach(e=>{const a=byId.get(e.a),b=byId.get(e.b);if(!a||!b)return;const dx=b.x-a.x,dy=b.y-a.y,d=Math.max(1,Math.hypot(dx,dy)),f=(d-130)*.002;a.dx+=dx/d*f;a.dy+=dy/d*f;b.dx-=dx/d*f;b.dy-=dy/d*f;});
        const cooling=1-iteration/280;nodes.forEach(n=>{n.x+=n.dx*cooling;n.y+=n.dy*cooling;});
      }
      // Separate name labels after the springs settle; names remain individually selectable.
      for(let pass=0;pass<80;pass++)for(let i=0;i<nodes.length;i++)for(let j=i+1;j<nodes.length;j++){
        const a=nodes[i],b=nodes[j],dx=b.x-a.x,dy=b.y-a.y,w=(label(a.id).length+label(b.id).length)*8.5+16;
        if(Math.abs(dx)<w&&Math.abs(dy)<25){if((w-Math.abs(dx))/w<(25-Math.abs(dy))/25){const d=(w-Math.abs(dx))*.51*(dx<0?-1:1);a.x-=d;b.x+=d;}else{const d=(25-Math.abs(dy))*.51*(dy<0?-1:1);a.y-=d;b.y+=d;}}
      }
      return byId;
    }
    function render(overview=false) {
      const key=visible.map(p=>p.id).join('|');
      if(key!==graphSignature){
      graphSignature=key;
      const persons=visible;
      nodes=persons.map(p=>({id:p.id,type:'person'}));
      const nodeIds=new Set(nodes.map(n=>n.id));edges=[];
      for(let i=0;i<persons.length;i++)for(let j=i+1;j<persons.length;j++){const a=persons[i],b=persons[j],shared=a.projects.filter(x=>b.projects.some(y=>x.id===y.id));if(shared.length)edges.push({a:a.id,b:b.id,label:'共同关联：'+shared.map(x=>projectMap.get(x.id)?.name).join('、')+'（不代表师承）',kind:'shared',projects:shared.map(x=>x.id)});}
      data.relations.forEach(e=>{if(nodeIds.has(e.from)&&nodeIds.has(e.to))edges.push({a:e.from,b:e.to,label:e.label,kind:'verified'});});
      const byId=layout();if(window.gsap){gsap.killTweensOf([...layer.querySelectorAll('*')]);gsap.killTweensOf(svg.children);}layer.replaceChildren();svg.replaceChildren();
      edges.forEach(e=>{const a=byId.get(e.a),b=byId.get(e.b),line=document.createElementNS(svg.namespaceURI,'path');line.setAttribute('d',`M ${a.x} ${a.y} L ${b.x} ${b.y}`);line.setAttribute('class','network-edge '+e.kind);const title=document.createElementNS(svg.namespaceURI,'title');title.textContent=label(e.a)+' → '+label(e.b)+'：'+e.label;line.append(title);svg.append(line);});
      nodes.forEach(n=>{
        const p=people.get(n.id),b=btn('',()=>{if(!suppressClick&&performance.now()>suppressUntil)navigate(n.id);});b.className='network-node '+n.type+(p?' person-name':'')+(n.id===focus?' is-focus':'')+(visited.has(n.id)?' is-visited':'');b.dataset.node=n.id;if(p)b.dataset.person=p.id;
        b.style.left=n.x+'px';b.style.top=n.y+'px';b.setAttribute('aria-pressed',String(n.id===focus));b.setAttribute('aria-label',label(n.id)+'，'+(p?p.roles.join('、'):'关联'+(n.type==='project'?'技艺':'作品'))+'，点击继续探索');b.title=label(n.id)+(p?' · '+p.period+' · '+p.roles.join('、'):'');
        const icon=el('span','network-node-icon','');
        if(p)icon.classList.add(p.era==='历史人物'?'historical':'modern');b.append(el('b','',label(n.id)),icon);
        b.addEventListener('pointerdown',()=>{b.dataset.pointerFocus='true';});
        b.addEventListener('pointerenter',()=>{if(!viewTween?.isActive())highlight(n.id);});b.addEventListener('pointerleave',()=>highlight(null));b.addEventListener('focus',()=>{highlight(n.id);if(b.dataset.pointerFocus!=='true'){stopCamera();tx=viewport.clientWidth/2-n.x*scale;ty=viewport.clientHeight/2-n.y*scale;apply(true);}delete b.dataset.pointerFocus;});b.addEventListener('blur',()=>highlight(null));layer.append(b);
      });
      }
      layer.querySelectorAll('button').forEach(n=>{n.classList.toggle('is-focus',n.dataset.node===focus);n.classList.toggle('is-visited',visited.has(n.dataset.node));n.setAttribute('aria-pressed',String(n.dataset.node===focus));});
      context.hidden=!focus;
      context.replaceChildren();const intro=el('div');intro.append(el('b','',focus?label(focus):'古今人物 · 关系全图'),el('span','',` ${visible.length} 位人物 · ${edges.length} 条关联`));context.append(intro,el('p','network-hover','悬停看关联，点击展开下一层。'));
      const shortcuts=el('div','network-discover');
      if(people.has(focus)){const p=people.get(focus);p.projects.forEach(x=>{const b=btn('◇ '+projectMap.get(x.id)?.name,()=>navigate(x.id));b.dataset.networkProject=x.id;shortcuts.append(b);});p.works.forEach(w=>{const b=btn('▤ '+w.title,()=>navigate(workKey(w)));b.dataset.networkWork=workKey(w);shortcuts.append(b);});}
      if(projectMap.has(focus))visible.filter(p=>p.projects.some(x=>x.id===focus)).forEach(p=>shortcuts.append(btn(p.name,()=>navigate(p.id))));
      if(works.has(focus))works.get(focus).people.filter(id=>visible.some(p=>p.id===id)).forEach(id=>shortcuts.append(btn(people.get(id).name,()=>navigate(id))));
      context.append(shortcuts);
      if(projectMap.has(focus))context.append(btn('细读这项技艺 ↗',()=>onProject(focus)));
      if(works.has(focus)){const a=el('a','','查阅作品／著述来源 ↗');a.href=works.get(focus).url;a.target='_blank';a.rel='noreferrer';context.append(a);}
      back.disabled=cursor<=0;forward.disabled=cursor>=history.length-1;trail.replaceChildren();history.forEach((id,i)=>{const b=btn(label(id),()=>{cursor=i;navigate(id,false);});b.setAttribute('aria-current',String(i===cursor));trail.append(b);});trail.lastElementChild?.scrollIntoView({block:'nearest',inline:'nearest'});
      if(!nodes.length){context.hidden=false;context.append(el('p','','当前筛选没有人物，请在统一筛选中恢复全选。'));}
      highlight(null);requestAnimationFrame(()=>fit(overview));
    }
    new ResizeObserver(()=>{if(viewport.clientWidth)fit();}).observe(viewport);
    return {update(list){visible=list;focus=null;history=[null];cursor=0;render();},focusPerson(id){if(focus!==id)navigate(id,true,false);},reset};
  };
})();
