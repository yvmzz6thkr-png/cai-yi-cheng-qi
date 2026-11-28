(() => {
  'use strict';
  const atlas=window.AtlasNLVI, data=window.MATERIAL_DATA;
  if (!atlas) return;
  const make=(tag,attrs={},text='')=>{const n=document.createElement(tag);Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,v));n.textContent=text;return n;};
  const toggle=make('button',{type:'button',class:'nlvi-toggle','aria-expanded':'false','aria-controls':'nlviPanel'},'问图 AI');
  document.querySelector('.canvas-tools').append(toggle);
  const panel=make('section',{id:'nlviPanel',class:'nlvi-panel','aria-label':'问图，自然语言探索',hidden:''});
  panel.innerHTML=`<header><div><h2>问图</h2><small>用一句话，循材料读见百工</small></div><button type="button" data-close aria-label="收起问图">收起 ×</button></header>
    <p class="nlvi-status" id="nlviStatus">免费 AI · 在你的设备上理解问题</p>
    <div class="nlvi-model"><p>无需充值或 API Key。首次需下载约 2.5 GB 开源模型，之后优先使用浏览器缓存。问题在本机分析，结果只取自本站数据库。</p><button type="button" data-model-start>启用免费 AI</button><button type="button" data-model-stop hidden>停止并释放模型</button><progress max="1" value="0" hidden aria-label="模型加载进度"></progress><span class="nlvi-model-status" role="status">需要支持 WebGPU 的桌面版 Chrome / Edge。下载需要能连接 Hugging Face。</span></div>
    <div class="nlvi-state" aria-label="当前筛选条件"></div>
    <div class="nlvi-messages" role="log" aria-label="对话记录" aria-live="polite"></div>
    <div class="nlvi-examples"></div><form class="nlvi-form"><label for="nlviInput">描述你想探索的材料、时代或图表</label><div class="nlvi-input-row"><textarea id="nlviInput" rows="2" maxlength="2000" placeholder="例如：比较竹材和木材的历史发展"></textarea><button type="submit">探寻 ↗</button></div></form>
    <div class="nlvi-progress" role="status"></div><div class="nlvi-actions"><button type="button" data-undo disabled>撤销上次操作</button><button type="button" data-reset>清除条件</button><button type="button" data-clear>新对话</button></div>`;
  const analysis=make('section',{class:'nlvi-analysis',hidden:'','aria-label':'材料联动比较图'});
  document.body.append(panel,analysis);
  const input=panel.querySelector('textarea'), messages=panel.querySelector('.nlvi-messages'), progress=panel.querySelector('.nlvi-progress');
  const history=[], recentMaterials=[]; let hover=null, busy=false, requestController=null, undo=null, registry=[], chartSignature='',datasetRevision=null,speech=null;
  document.addEventListener('nlvi-speech-transcript',e=>{speech=e.detail;});
  const signIn=make('a',{href:'/signin-with-chatgpt?return_to=%2Fmap.html',target:'_top',class:'nlvi-signin',hidden:''},'登录后使用问图 ↗');
  panel.querySelector('#nlviStatus').after(signIn);
  // Server mode remains explicitly opt-in for maintainers; the public default never calls a paid API.
  const serverMode=new URLSearchParams(location.search).get('engine')==='server';
  const modelBox=panel.querySelector('.nlvi-model'), modelStatus=panel.querySelector('.nlvi-model-status'), modelStart=panel.querySelector('[data-model-start]'), modelStop=panel.querySelector('[data-model-stop]'), modelProgress=modelBox.querySelector('progress');
  let local=null,modelTask=null;
  const loadLocal=async()=>local||(local=await import('./nlvi-local.mjs'));
  modelBox.hidden=serverMode;
  const prepareModel=()=>{
    if(serverMode||local?.isReady())return Promise.resolve(true);
    if(modelTask)return modelTask;
    modelTask=(async()=>{
    modelBox.dataset.ready='false';modelStart.disabled=true;modelStop.hidden=false;modelProgress.hidden=false;modelProgress.value=0;
    modelStatus.textContent='正在准备免费模型，首次下载请保持页面打开…';
    try{
      const ai=await loadLocal();await ai.start(p=>{modelProgress.value=p.progress;modelStatus.textContent=`模型加载 ${Math.round(p.progress*100)}% · 请保持页面打开`;});
      modelBox.dataset.ready='true';modelStatus.textContent='免费模型已就绪 · 可以直接提问';modelStart.textContent='已启用 · 免费使用';panel.querySelector('#nlviStatus').textContent='免费 AI 已就绪 · 问题在本机分析';if(!panel.hidden)input.focus();return true;
    }catch(error){modelStatus.textContent=error.name==='AbortError'?'已停止；重试会优先读取已下载缓存。':error.message;modelStart.disabled=false;modelStop.hidden=true;modelStart.textContent='重试启用免费 AI';return false;}
    finally{modelProgress.hidden=true;}
    })().finally(()=>{modelTask=null;});return modelTask;
  };
  modelStart.onclick=prepareModel;atlas.prepareModel=prepareModel;
  modelStop.onclick=()=>{requestController?.abort();local?.cancel();modelBox.dataset.ready='false';modelStart.disabled=false;modelStart.textContent='启用免费 AI';modelStop.hidden=true;modelStatus.textContent='已释放模型，浏览器缓存保留。';panel.querySelector('#nlviStatus').textContent='免费 AI · 在你的设备上理解问题';};
  function open(value,focus=true){panel.hidden=!value;toggle.setAttribute('aria-expanded',String(value));if(value&&focus) input.focus();}
  atlas.openAsk=()=>open(true,false);
  toggle.addEventListener('click',()=>open(panel.hidden));panel.querySelector('[data-close]').onclick=()=>{open(false);toggle.focus();};
  panel.addEventListener('keydown',e=>{if(e.key==='Escape'){open(false);toggle.focus();}});
  function remember(ids){for(const id of ids){const at=recentMaterials.indexOf(id);if(at>=0)recentMaterials.splice(at,1);recentMaterials.push(id);}if(recentMaterials.length>6)recentMaterials.splice(0,recentMaterials.length-6);}
  function add(role,text,sources=[]){
    const row=make('div',{class:'nlvi-message','data-role':role},text);
    if(sources.length){const details=make('details'),summary=make('summary',{},`查看 ${sources.length} 项数据来源`);details.append(summary);sources.forEach(s=>{if(/^https?:\/\//.test(s.url))details.append(make('a',{href:s.url,target:'_blank',rel:'noreferrer'},s.name));});row.append(details);}
    messages.append(row);while(messages.children.length>30)messages.firstChild.remove();messages.scrollTop=messages.scrollHeight;return row;
  }
  add('assistant','选择材料、点选图表后，也可以问“这个呢”。每次执行会同步更新原有地图、图像与时间轴。');
  ['展示竹材的发展历史','比较竹材和木材的历史发展','显示建筑家居用途的材料','按收录技艺数显示前三名'].forEach(text=>{const b=make('button',{type:'button'},text);b.onclick=()=>{input.value=text;if(serverMode||local?.isReady())panel.querySelector('form').requestSubmit();else{modelStatus.textContent='请先启用免费 AI，问题已填入输入框。';modelStart.focus();}};panel.querySelector('.nlvi-examples').append(b);});
  const name=id=>data.materials.find(m=>m.id===id)?.name || id;
  function sync(){
    const s=atlas.snapshot();
    const chips=[...s.materials.map(name),s.province,s.technique,s.use,s.period && (s.periodMode==='exact'?'起源于 ':s.periodMode==='range'?s.periodFrom+' 至 ':'截至 ')+s.period,s.query&&'检索 '+s.query,s.topK&&'前 '+s.topK+' 名'].filter(Boolean);
    const holder=panel.querySelector('.nlvi-state');holder.replaceChildren(...(chips.length?chips:['全国 · 全部材料 · 全时期']).map(t=>make('span',{},t)));
    if(s.selection.material)remember([s.selection.material]);
    renderAnalysis(s);
  }
  function svg(tag,attrs={},text=''){const n=document.createElementNS('http://www.w3.org/2000/svg',tag);Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,v));n.textContent=text;return n;}
  function renderAnalysis(s){
    analysis.hidden=!s.analysisView;
    if(!s.analysisView){
      if(s.view==='people'){registry=[];chartSignature='';return;}
      registry=s.view==='spectrum' ? [...document.querySelectorAll('.color-sample:not(.dimmed)')].map(n=>({kind:'imageSample',hex:n.dataset.color,project:n.dataset.projectId,materials:data.projects.find(p=>p.id===n.dataset.projectId)?.materials,photo:n.dataset.photoId})) : atlas.visualRegistry();
      chartSignature='';return;
    }
    const rows=atlas.rows(),signature=JSON.stringify([s,rows]);if(signature===chartSignature)return;chartSignature=signature;
    analysis.replaceChildren();
    const header=make('header'),title=make('h2',{},s.analysisView==='history'?'材料 · 历时线索':'材料 · 同口径比较'),close=make('button',{type:'button','aria-label':'收起比较图'},'收起 ×');close.onclick=()=>atlas.closeAnalysis();header.append(title,close);analysis.append(header);
    const note=make('p',{},'每项为本库收录技艺；历史按起源文字粗分，非材料首次使用年代。点击图例或数据点后可继续提问。');analysis.append(note);
    const legend=make('div',{class:'nlvi-legend'});rows.forEach(r=>{const b=make('button',{type:'button','data-material':r.id},r.name);const swatch=make('i',{style:`--series:${r.color}`});b.prepend(swatch);b.onclick=()=>atlas.choose(r.id,null);legend.append(b);});analysis.append(legend);
    const chart=svg('svg',{viewBox:'0 0 600 205',class:'nlvi-chart',role:'img','aria-label':s.analysisView==='history'?'各材料每时期技艺起源记录数':'各材料收录技艺数'});
    registry=[];
    const max=Math.max(1,...rows.flatMap(r=>s.analysisView==='history'?r.counts:[r.count]));
    [0,1,2].forEach(i=>{const y=165-i*68;chart.append(svg('line',{x1:32,x2:580,y1:y,y2:y,stroke:'#d5cfbc','stroke-width':.5}),svg('text',{x:23,y:y+4,'text-anchor':'end'},String(max*i/2)));});
    const point=(r,x,y,value,period)=>{
      const active=s.highlight && (!s.highlight.material || s.highlight.material===r.id) && (!s.highlight.periods.length || s.highlight.periods.includes(period));
      const p=svg('circle',{cx:x,cy:y,r:3.5,fill:r.color,class:'nlvi-point'+(active?' is-highlight':''),tabindex:0,role:'button','aria-label':`${r.name} ${period||''}：${value} 项`,'data-material':r.id,'data-period':period||''});
      p.append(svg('title',{},`${r.name} · ${period||'收录技艺'}：${value} 项`));
      p.onclick=()=>atlas.choose(r.id,period);p.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();atlas.choose(r.id,period);}};
      p.onpointerenter=()=>{hover={material:r.id,period,at:Date.now()};};chart.append(p);
    };
    if(s.analysisView==='history'){
      data.periods.forEach((p,i)=>chart.append(svg('text',{x:40+i*58,y:190,'text-anchor':'middle','font-size':9},p.name==='魏晋南北朝'?'魏晋南北':p.name)));
      rows.forEach(r=>{const pts=r.counts.map((n,i)=>[40+i*58,165-n/max*136]);chart.append(svg('polyline',{points:pts.map(p=>p.join(',')).join(' '),fill:'none',stroke:r.color,'stroke-width':2.3}));pts.forEach(([x,y],i)=>point(r,x,y,r.counts[i],data.periods[i].name));registry.push({kind:'curve',material:r.id,name:r.name,hex:r.color,metric:'originCount',unit:'项收录技艺',points:data.periods.map((p,i)=>({period:p.name,value:r.counts[i]}))});});
    }else{
      const step=535/Math.max(1,rows.length);rows.forEach((r,i)=>{const x=45+step*i,h=r.count/max*136;chart.append(svg('rect',{x,y:165-h,width:Math.min(30,step*.6),height:h,fill:r.color,opacity:.8}),svg('text',{x,y:188},r.name),svg('text',{x,y:157-h},String(r.count)));point(r,x+Math.min(30,step*.6)/2,165-h,r.count,null);registry.push({kind:'bar',material:r.id,name:r.name,hex:r.color,metric:'projectCount',unit:'项收录技艺',value:r.count});});
    }
    const chartScroll=make('div',{class:'nlvi-chart-scroll',tabindex:0,'aria-label':'图表，窄屏可横向滚动'});chartScroll.append(chart);analysis.append(chartScroll);
    const table=make('table',{class:'nlvi-summary'}),thead=make('thead'),tr=make('tr');['材料','收录技艺','最早起源线索','特性（定性）'].forEach(t=>tr.append(make('th',{scope:'col'},t)));thead.append(tr);table.append(thead);const tbody=make('tbody');rows.forEach(r=>{const tr=make('tr');[r.name,String(r.count)+' 项',r.earliest===null?'未明确':data.periods[r.earliest].name,r.property].forEach(t=>tr.append(make('td',{},t)));tbody.append(tr);});table.append(tbody);analysis.append(table);
    const unknown=rows.reduce((sum,r)=>sum+r.unknown,0);if(unknown)analysis.append(make('p',{},`${unknown} 条材料关联的起源时代不明确，未归入曲线。`));
  }
  document.addEventListener('atlas-state-changed',sync);
  document.addEventListener('pointerover',e=>{const target=e.target.closest('[data-material],[data-project-id],.material-filter,[data-relation-kind]');if(!target || target.closest('#nlviPanel'))return;hover={material:target.dataset.material || (target.classList.contains('material-filter')?target.dataset.id:null),project:target.dataset.projectId,hex:target.dataset.color,at:Date.now()};});
  const clearContext=()=>{history.length=0;recentMaterials.length=0;hover=null;undo=null;speech=null;panel.querySelector('[data-undo]').disabled=true;requestController?.abort();};
  document.addEventListener('atlas-context-reset',clearContext);
  document.addEventListener('nlvi-cancel-request',()=>requestController?.abort());
  panel.querySelector('[data-reset]').onclick=()=>{atlas.reset();add('assistant','已清除条件与引用，恢复初始地图。');};
  panel.querySelector('[data-clear]').onclick=()=>{clearContext();messages.replaceChildren();add('assistant','已开始新对话；当前可视化筛选条件仍保留。');};
  panel.querySelector('[data-undo]').onclick=()=>{if(undo){requestController?.abort();atlas.restore(undo);undo=null;panel.querySelector('[data-undo]').disabled=true;add('assistant','已恢复上次执行前的视图与条件。');}};
  input.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();panel.querySelector('form').requestSubmit();}};
  panel.querySelector('form').onsubmit=async e=>{
    e.preventDefault();const text=input.value.trim();if(!text||busy)return;
    if(!serverMode&&!local?.isReady()){modelStatus.textContent='请先点击“启用免费 AI”，模型准备好后再发送。';modelStart.focus();return;}
    const before=atlas.snapshot(),userRow=add('user',text),voice=speech?.text===text?speech:null;speech=null;input.value='';busy=true;requestController=new AbortController();let reply=null,failed=false;
    panel.setAttribute('aria-busy','true');panel.querySelector('[type=submit]').disabled=true;progress.dataset.busy='true';progress.textContent=serverMode?'正在理解意图、核对数据…':'本机模型正在理解问题，首轮可能较慢。可随时停止模型。';
    document.dispatchEvent(new Event('nlvi-request-start'));
    try{
      const pinned=before.view==='spectrum'?document.querySelector('.color-sample.pinned'):null;
      const selection=pinned ? {...before.selection,project:pinned.dataset.projectId,hex:pinned.dataset.color,materials:data.projects.find(p=>p.id===pinned.dataset.projectId)?.materials} : before.selection;
      const body={message:text,history,datasetRevision,speech:voice,current:before,recentMaterials:[...recentMaterials],selection,hover:hover&&Date.now()-hover.at<60000?hover:null,
        visualScope:{view:before.view,truncated:registry.length>100},visualRegistry:registry.filter(r=>r.hex===selection.hex || r.hex===hover?.hex).concat(registry).slice(0,100)};
      let result;
      if(serverMode){
        const response=await fetch('/api/nlvi',{method:'POST',headers:{'Content-Type':'application/json'},signal:requestController.signal,body:JSON.stringify(body)});
        if(!response.headers.get('content-type')?.includes('application/json'))throw Error('当前站点未接入服务端模型。');
        result=await response.json();if(!response.ok){if(result.signIn)signIn.hidden=false;throw Error(result.error||'AI 请求失败，请重试。');}
      }else result=await local.parse(body,data,requestController.signal,message=>{progress.textContent=message;if(voice){let note=userRow.querySelector('small');if(!note){note=make('small',{class:'nlvi-understood'});userRow.append(note);}note.textContent=message;}});
      if(atlas.snapshot().revision!==before.revision){reply='分析期间你已调整视图。本次结果未执行，请基于当前视图重新提问。';add('assistant',reply);return;}
      if(result.applied){atlas.apply(result);if(!result.reset){undo=before;remember(result.state.materials);panel.querySelector('[data-undo]').disabled=false;}}
      reply=result.message;add('assistant',reply,result.sources||[]);history.push({role:'user',content:text},{role:'assistant',content:reply});if(history.length>10)history.splice(0,history.length-10);
      progress.textContent=result.applied?'已完成 · 图谱与筛选已同步':'等待补充条件 · 视图保持不变';
      if(result.applied&&result.state?.analysisView&&innerWidth<=700&&panel.dataset.voiceConversation!=='true')open(false);
    }catch(error){failed=true;if(error.name!=='AbortError'){reply=error.message;add('error',reply);}progress.textContent=error.name==='AbortError'?'已取消分析':'未执行 · 原有交互仍可使用';}
    finally{busy=false;requestController=null;panel.setAttribute('aria-busy','false');panel.querySelector('[type=submit]').disabled=false;progress.dataset.busy='false';if(!serverMode&&!local?.isReady()){modelBox.dataset.ready='false';modelStart.disabled=false;modelStart.textContent='启用免费 AI';modelStop.hidden=true;panel.querySelector('#nlviStatus').textContent='免费 AI 待启用';modelStatus.textContent='模型已释放，请重新启用；已下载缓存会保留。';}document.dispatchEvent(new CustomEvent('nlvi-request-end',{detail:{message:reply,error:failed}}));}
  };
  fetch('./nlvi-dataset.json',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(info=>{datasetRevision=info?.revision||null;}).catch(()=>{});
  if(serverMode)fetch('/api/health').then(async r=>{if(!r.ok)throw Error();const status=await r.json();signIn.hidden=!status.ready||!status.requiresSignIn||status.signedIn;panel.querySelector('#nlviStatus').textContent=status.ready?(signIn.hidden?'服务端 AI 已连接':'登录即可使用服务端 AI'):'服务端模型待配置；默认免费入口不需要此配置';}).catch(()=>{panel.querySelector('#nlviStatus').textContent='服务端模式暂未连接';});
  else loadLocal().then(ai=>ai.supported()).then(ok=>{if(!ok){modelStatus.textContent='此设备暂不支持 WebGPU，请用桌面版 Chrome / Edge 并开启图形加速。图谱仍可手动探索。';modelStart.disabled=true;}}).catch(()=>{modelStatus.textContent='免费模型组件未能加载，请刷新重试。';});
  sync();
  if(new URLSearchParams(location.search).get('ask')==='1'&&new URLSearchParams(location.search).get('voice')!=='1')open(true);
})();
