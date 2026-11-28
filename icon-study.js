(() => {
  'use strict';
  const data=window.MATERIAL_DATA,icons=window.CRAFT_ICONS;
  const byId=new Map(icons.map(icon=>[icon.id,icon]));
  const materialById=new Map(data.materials.map(material=>[material.id,material]));
  const projects=new Map(icons.map(icon=>[icon.id,window.CraftAtlas.projectsForIcon(icon)]));
  const groups={material:{name:'识材',number:'壹',note:'从材料的来处，读懂成器的可能。'},technique:{name:'知艺',number:'贰',note:'从工具与动作，辨识手艺的门径。'},use:{name:'成器',number:'叁',note:'从日常器物，想见材料的去向。'}};
  const search=document.getElementById('iconSearch'),dialog=document.getElementById('iconDialog');
  const initial=new URLSearchParams(location.search);
  let group='all',query=initial.get('q')||'',active=null,visibleIcons=[...icons];
  const buttons=new Map(),sections=new Map();
  const element=(tag,text,className)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(className)node.className=className;return node;};
  const unique=values=>[...new Set(values)];
  const index=new Map(icons.map(icon=>{
    const material=materialById.get(icon.id),related=projects.get(icon.id);
    return [icon.id,[icon.name,icon.clue,material?.category,material?.origin,material?.property,material?.intermediate,...(material?.techniques||[]),...(material?.uses||[]),...related.flatMap(p=>[p.name,p.province,p.city,p.rawMaterial,p.techniqueCategory,...p.techniques,...p.uses])].filter(Boolean).join(' ').toLocaleLowerCase()];
  }));
  for(const [key,entry] of Object.entries(groups)){
    const section=element('section',undefined,'icon-section');section.setAttribute('aria-labelledby',key+'Heading');
    const heading=element('div',undefined,'section-heading'),title=element('h2');title.id=key+'Heading';title.append(element('span',entry.number),document.createTextNode(entry.name));
    const count=element('small');count.dataset.groupCount=key;heading.append(title,element('p',entry.note),count);
    const grid=element('div',undefined,'icon-grid');grid.dataset.group=key;section.append(heading,grid);document.getElementById('iconSections').append(section);sections.set(key,section);
    for(const icon of icons.filter(icon=>icon.group===key)){
      const button=element('button',undefined,'icon-cell');button.type='button';button.dataset.id=icon.id;button.style.setProperty('--cell-color',icon.color);button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-label',`${icon.name}，查看符号释义与相关技艺`);
      const glyph=element('span',undefined,'glyph');glyph.innerHTML=window.craftIconSvg(icon.id);
      button.append(glyph,element('span',icon.name,'name'),element('span',icon.clue,'clue'),element('span','↗','card-arrow'));
      button.addEventListener('click',()=>openIcon(icon.id));buttons.set(icon.id,button);grid.append(button);
    }
  }
  document.querySelectorAll('[data-icon]').forEach(node=>{node.innerHTML=window.craftIconSvg(node.dataset.icon);});
  function render(){
    const words=query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
    visibleIcons=icons.filter(icon=>(group==='all'||icon.group===group)&&words.every(word=>index.get(icon.id).includes(word)));
    const visibleIds=new Set(visibleIcons.map(icon=>icon.id));
    buttons.forEach((button,id)=>{button.hidden=!visibleIds.has(id);});
    for(const [key,section] of sections){const count=visibleIcons.filter(icon=>icon.group===key).length;section.hidden=count===0;section.querySelector('[data-group-count]').textContent=`${count} 枚`;}
    document.getElementById('resultCount').textContent=`${query.trim()?'找到':'共'} ${visibleIcons.length} 枚符号 · 点击展开释义`;
    document.getElementById('emptyState').hidden=visibleIcons.length>0;
    document.getElementById('clearIconSearch').hidden=!query;
    document.querySelectorAll('[data-group-filter]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.groupFilter===group)));
  }
  function setUrlIcon(id){const url=new URL(location.href);if(id)url.searchParams.set('icon',id);else url.searchParams.delete('icon');history.replaceState(null,'',url);}
  function fact(label,value){if(!value)return;document.getElementById('detailFacts').append(element('dt',label),element('dd',value));}
  function openIcon(id){
    const icon=byId.get(id);if(!icon)return;active=id;
    const related=projects.get(id),material=materialById.get(id),regions=unique(related.map(p=>p.province));
    dialog.style.setProperty('--detail-color',icon.color);
    document.getElementById('detailCategory').textContent=`百工小谱 · ${groups[icon.group].name}`;
    document.getElementById('detailSymbol').innerHTML=window.craftIconSvg(id);
    document.getElementById('detailClue').textContent=icon.clue;
    document.getElementById('detailName').textContent=icon.name;
    document.getElementById('detailKicker').textContent=material?material.category:icon.group==='technique'?'技艺大类 · 工具与动作':'用途场景 · 器物与生活';
    document.getElementById('detailMeaning').textContent=material
      ?`以“${icon.clue}”概括材料特征。图标沿用地图中的${icon.name}材料色，可以顺着同一颜色寻找相关技艺。`
      :icon.group==='technique'?`以“${icon.clue}”代表${icon.name}这一工艺大类。地图中同类的细分动作共用此符号，具体名称可在关系节点中查看。`
      :`以“${icon.clue}”代表${icon.name}这一用途场景。同一项技艺可以用于多个场景，因此也可能关联多个用途符号。`;
    document.getElementById('detailFacts').replaceChildren();
    if(material){fact('材料来源',material.origin);fact('材料性情',material.property);fact('中间形态',material.intermediate);fact('相关技法',material.techniques.join('、'));fact('常见去向',material.uses.join('、'));}
    else{fact('关联收录',`${related.length} 项技艺，分布于 ${regions.length} 个省级地区`);fact('地域线索',regions.slice(0,6).join('、')+(regions.length>6?'等':''));fact(icon.group==='technique'?'细分技法':'具体用途',unique(related.flatMap(p=>icon.group==='technique'?p.techniques:p.uses.filter(use=>window.CraftAtlas.useGroup(use)===icon.name))).slice(0,12).join('、'));fact('相关材料',unique(related.flatMap(p=>p.materials)).map(id=>materialById.get(id).name).join('、'));}
    const params=new URLSearchParams({[icon.group==='material'?'material':icon.group==='technique'?'technique':'use']:icon.group==='material'?icon.id:icon.name});
    document.getElementById('exploreIcon').href='map.html?'+params;
    const download=document.getElementById('downloadIcon');download.href='icons/'+icon.id+'.svg';download.download=icon.id+'-'+icon.name+'.svg';
    const relatedList=document.getElementById('relatedProjects');relatedList.replaceChildren();
    document.getElementById('relatedCount').textContent=`共 ${related.length} 项 · 先读 ${Math.min(6,related.length)} 项`;
    related.slice(0,6).forEach(project=>{
      const link=element('a');link.href='map.html?project='+encodeURIComponent(project.id);link.append(element('b',project.name),element('small',`${project.province} · ${project.techniqueCategory} ↗`));relatedList.append(link);
    });
    buttons.forEach((button,key)=>button.classList.toggle('selected',key===id));
    const paging=visibleIcons.some(icon=>icon.id===id)?visibleIcons:icons;
    document.getElementById('detailPosition').textContent=`${paging.findIndex(icon=>icon.id===id)+1} / ${paging.length}`;
    setUrlIcon(id);if(!dialog.open)dialog.showModal();dialog.scrollTop=0;
  }
  function moveIcon(offset){const paging=visibleIcons.some(icon=>icon.id===active)?visibleIcons:icons;const at=paging.findIndex(icon=>icon.id===active);openIcon(paging[(at+offset+paging.length)%paging.length].id);}
  document.querySelectorAll('[data-group-filter]').forEach(button=>button.addEventListener('click',()=>{group=button.dataset.groupFilter;render();}));
  search.value=query;search.addEventListener('input',()=>{query=search.value;render();});
  document.querySelector('.lexicon-search').addEventListener('submit',event=>{event.preventDefault();if(visibleIcons.length)openIcon(visibleIcons[0].id);});
  document.getElementById('clearIconSearch').addEventListener('click',()=>{query='';search.value='';render();search.focus();});
  document.getElementById('resetCatalogue').addEventListener('click',()=>{group='all';query='';search.value='';render();search.focus();});
  document.getElementById('closeIconDialog').addEventListener('click',()=>dialog.close());
  document.getElementById('previousIcon').addEventListener('click',()=>moveIcon(-1));
  document.getElementById('nextIcon').addEventListener('click',()=>moveIcon(1));
  dialog.addEventListener('keydown',event=>{if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();moveIcon(event.key==='ArrowRight'?1:-1);}});
  dialog.addEventListener('close',()=>setUrlIcon(null));
  dialog.addEventListener('click',event=>{const box=dialog.getBoundingClientRect();if(event.target===dialog&&(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom))dialog.close();});
  render();if(byId.has(initial.get('icon')))openIcon(initial.get('icon'));
})();
