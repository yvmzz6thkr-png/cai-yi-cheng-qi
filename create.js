(() => {
  'use strict';
  const DATA = window.MATERIAL_DATA;
  const key = 'material-craft-workbench-v2';
  const palette = [{name:'靛青',hex:'#355d78'},{name:'胭脂',hex:'#a14b48'},{name:'竹青',hex:'#627d60'},{name:'赭金',hex:'#b28a47'},{name:'玄墨',hex:'#37453e'}];
  const presets = {vase:[73,72,69,57,65,99,131,142,128,100],bowl:[157,157,151,143,130,111,91,69,47,40]};
  const potteryProfiles={P023:{mode:'slab',label:'紫砂 · 拍打镶接',finish:'修光成器',color:'#936443',preset:'vase'},P024:{mode:'paint',label:'手工制瓷 · 拉坯画坯',finish:'完成画坯',color:'#ece5d2',preset:'vase'},P025:{mode:'glaze',label:'青瓷 · 成型施釉',finish:'烧成观察',color:'#8caea3',preset:'bowl'},P026:{mode:'sculpt',label:'白瓷 · 捏塑修整',finish:'烧成观察',color:'#eee8da',preset:'vase'},P027:{mode:'glaze',label:'建盏 · 施釉观变',finish:'窑变观察',color:'#514035',preset:'bowl'}};
  let projectId=null;
  const profile=()=>potteryProfiles[projectId]||potteryProfiles.P025;
  const potteryGeometry=()=>projectId&&profile().preset==='bowl'?{top:292,step:21}:{top:176,step:30};
  const fresh = () => ({craft:'weave',weave:{phase:0,rows:[],pattern:'plain',color:palette[0].hex,side:false},pottery:{radii:[...presets.vase],history:[],turning:false,finished:false,level:5},print:{ink:[],loaded:false,printed:false,color:palette[4].hex}});
  let state = fresh();
  try { const saved=JSON.parse(localStorage.getItem(key)); if(saved&&Array.isArray(saved.weave?.rows)&&saved.pottery?.radii?.length===10&&Array.isArray(saved.print?.ink))state=saved; } catch {}
  state.pottery.turning=false;
  const stage=document.getElementById('toolStage');
  const settings=document.getElementById('craftSettings');
  const actions=document.getElementById('processActions');
  const feedback=document.getElementById('feedback');
  let drag=null, currentSvg='';
  let enabled = true;
  const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
  const persist=()=>{try{if(projectId)localStorage.setItem(`${key}-${projectId}`,JSON.stringify(state));else localStorage.setItem(key,JSON.stringify(state));}catch{}};
  const svg=(body,viewBox='0 0 900 660')=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" role="img" aria-label="${state.craft==='weave'?'织布机':state.craft==='pottery'?'陶轮与泥坯':'木版与墨刷'}">${body}</svg>`;
  const defs=`<defs><linearGradient id="wood" x2="1" y2="1"><stop stop-color="#b89861"/><stop offset=".35" stop-color="#997244"/><stop offset=".72" stop-color="#c5a16b"/><stop offset="1" stop-color="#755136"/></linearGradient><linearGradient id="clay"><stop stop-color="#8a654d"/><stop offset=".28" stop-color="#bd9674"/><stop offset=".62" stop-color="#ceac86"/><stop offset="1" stop-color="#78583f"/></linearGradient><filter id="shadow"><feGaussianBlur stdDeviation="8"/></filter></defs>`;
  function message(text){feedback.textContent=text;}
  function emptySample(text){return `<p>${text}</p>`;}
  function cloth(rows,x,y,width,rowHeight){
    const cols=28,cell=width/cols;
    return rows.map((row,r)=>Array.from({length:cols},(_,c)=>{
      const warpOnTop=row.pattern==='twill'?(c-r)%4!==0:(c+r)%2===0;
      return `<rect x="${x+c*cell}" y="${y+r*rowHeight}" width="${cell-.5}" height="${rowHeight-.5}" fill="${warpOnTop?'#d4bb83':row.color}"/><path d="M${x+c*cell+cell/2} ${y+r*rowHeight+.5}v${rowHeight-1.5}" stroke="${warpOnTop?'#f2dca6':'#fff'}" stroke-opacity="${warpOnTop?.55:.12}" stroke-width=".7"/>`;
    }).join('')).join('');
  }
  function loomSvg(){
    const w=state.weave,active=w.phase>0,rows=w.rows.slice(-30);
    const threads=Array.from({length:28},(_,i)=>{
      const x=292+i*11.7,raised=active&&((i+w.rows.length)%2===0);
      return `<path d="M${x} 116 L${x} ${raised?205:230} L${x} 350 L${x} 535" fill="none" stroke="${raised?'#f1d7a1':'#bc9b61'}" stroke-width="${raised?2.2:1.6}"/>`;
    }).join('');
    return svg(`${defs}<ellipse cx="450" cy="585" rx="300" ry="21" fill="#6c684b" opacity=".14" filter="url(#shadow)"/>
      <g fill="url(#wood)" stroke="#72533b" stroke-width="1.5"><path d="M207 117L242 99 225 578 192 594Z"/><path d="M661 99L695 117 711 594 679 578Z"/><path d="M207 117L242 99H661L695 117 674 140H226Z"/><path d="M207 117H695V141H207Z"/><path d="M219 500H682V525H219Z"/><path d="M221 551H684V575H221Z"/><path d="M247 137L278 137 273 504 247 504Z"/><path d="M626 137H656V504H626Z"/></g>
      <g stroke="#dbbd83" opacity=".45" fill="none"><path d="M215 151L204 570m22-417-12 413M683 153l14 412m-34-418 16 414M234 125h432m-405 390h400"/></g>
      <rect x="281" y="101" width="344" height="25" rx="11" fill="#72563a" stroke="#c6a572"/>${threads}
      <g class="loom-heddle" data-tool="heddle" transform="translate(0,${active?-20:0})"><rect x="270" y="203" width="357" height="11" rx="3" fill="#98733f"/><rect x="270" y="248" width="357" height="9" fill="#98733f"/>${Array.from({length:28},(_,i)=>`<path d="M${292+i*11.7} 214v34" stroke="#697362" stroke-width="1"/>`).join('')}</g>
      <path d="M283 337H619V535H283Z" fill="#e3cea0" fill-opacity=".18" stroke="#c6ad77"/>${cloth(rows,286,346,330,Math.min(5.8,172/Math.max(rows.length,1)))}
      <g class="loom-shuttle" data-tool="shuttle" transform="translate(${w.side?640:178},278)"><path d="M-55 0Q0-30 55 0Q0 30-55 0Z" fill="#8c5c36" stroke="#624329" stroke-width="2"/><rect x="-22" y="-10" width="44" height="20" rx="7" fill="${w.color}"/><path d="M-17-7h34m-34 5h34m-34 5h34" stroke="#e8d4a7" opacity=".45"/><path d="M${w.side?-55:55} 0L${w.side?-22:112} 12" stroke="${w.color}" fill="none" stroke-width="2"/></g>
      <g class="loom-beater" data-tool="beater" transform="translate(0,${w.phase===2?16:0})"><rect x="258" y="309" width="384" height="18" rx="4" fill="url(#wood)" stroke="#785334"/><path d="M268 316h364" stroke="#e3c591"/><path d="M277 326v18m8-18v18m8-18v18m8-18v18m8-18v18m8-18v18m8-18v18m8-18v18m8-18v18m8-18v18m8-18v18m8-18v18m8-18v18m8-18v18m8-18v18m8-18v18m8-18v18m8-18v18m8-18v18m8-18v18m8-18v18m8-18v18m8-18v18m8-18v18m8-18v18m8-18v18m8-18v18m8-18v18m8-18v18m8-18v18m8-18v18m8-18v18m8-18v18m8-18v18m8-18v18m8-18v18m8-18v18m8-18v18m8-18v18m8-18v18m8-18v18" stroke="#796342" stroke-width="1"/></g>
      <rect x="278" y="522" width="348" height="25" rx="12" fill="url(#wood)" stroke="#76583a"/>
      <g fill="#87734f" font-size="13"><text x="82" y="219">综框 · 提起经线</text><path d="M186 215h70" stroke="#a59776"/><text x="706" y="282">梭子</text><path d="M691 278h-28" stroke="#a59776"/><text x="704" y="334">筘 · 打纬</text><path d="M690 330h-43" stroke="#a59776"/><text x="450" y="615" text-anchor="middle" letter-spacing="4">一提 · 一引 · 一压，经纬相织</text></g>`);
  }
  function potPath(radii,cx=450,top=176,step=30){
    if(projectId){
      const points=radii.map((r,i)=>({x:cx+r,y:top+i*step}));
      let d=`M${points[0].x} ${points[0].y}`;
      for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],prev=points[Math.max(0,i-2)],next=points[Math.min(points.length-1,i+1)];d+=`C${a.x+(b.x-prev.x)/6} ${a.y+(b.y-prev.y)/6} ${b.x-(next.x-a.x)/6} ${b.y-(next.y-a.y)/6} ${b.x} ${b.y}`;}
      const bottom=top+(radii.length-1)*step;d+=`Q${cx} ${bottom+20} ${cx-radii.at(-1)} ${bottom}`;
      const left=points.map(p=>({x:cx*2-p.x,y:p.y})).reverse();
      for(let i=1;i<left.length;i++){const a=left[i-1],b=left[i],prev=left[Math.max(0,i-2)],next=left[Math.min(left.length-1,i+1)];d+=`C${a.x+(b.x-prev.x)/6} ${a.y+(b.y-prev.y)/6} ${b.x-(next.x-a.x)/6} ${b.y-(next.y-a.y)/6} ${b.x} ${b.y}`;}return d+'Z';
    }
    const right=radii.map((r,i)=>`${cx+r},${top+i*step}`).join(' L');
    const left=[...radii].reverse().map((r,i)=>`${cx-r},${top+(radii.length-1-i)*step}`).join(' L');
    return `M${right} L${left} Z`;
  }
  function potterySvg(){
    const p=state.pottery;
    if(projectId)return projectPotterySvg();
    const rings=p.radii.map((r,i)=>`<path d="M${450-r} ${176+i*30}Q450 ${193+i*30} ${450+r} ${176+i*30}" fill="none" stroke="#795c46" stroke-opacity=".16"/>`).join('');
    return svg(`${defs}<ellipse cx="450" cy="584" rx="270" ry="22" fill="#6c684b" opacity=".13" filter="url(#shadow)"/>
      <path d="M382 521L365 584H535L518 521Z" fill="url(#wood)" stroke="#765738"/><ellipse cx="450" cy="517" rx="224" ry="46" fill="#8b7558"/><ellipse cx="450" cy="505" rx="224" ry="42" fill="#b8ac89" stroke="#8d7b55"/>
      <g class="${p.turning?'wheel-spin':''}"><ellipse cx="450" cy="537" rx="80" ry="18" fill="none" stroke="#776c50"/><path d="M376 537h148m-74-17v35m-53-29 106 23m-106 0 106-23" stroke="#776c50" opacity=".5"/></g>
      <g transform="translate(0 52)"><path data-tool="clay" d="${potPath(p.radii)}" fill="url(#clay)" stroke="#93704e" stroke-width="2"/>${rings}<ellipse cx="450" cy="176" rx="${p.radii[0]}" ry="14" fill="#6c4c37" stroke="#a88461" stroke-width="5"/>
      <line x1="${450-p.radii[p.level]}" x2="${450+p.radii[p.level]}" y1="${176+p.level*30}" y2="${176+p.level*30}" stroke="#f0d5a3" stroke-width="2" stroke-dasharray="4 6"/></g>
      <g fill="#87734f" font-size="13"><text x="450" y="110" text-anchor="middle">${p.finished?'器形已收起 · 可保存轮廓':'拖动坯体外缘，改变这一高度的宽窄'}</text><text x="450" y="620" text-anchor="middle" letter-spacing="4">${p.turning?'陶轮转动中 · 指尖塑形':'踩下陶轮，再轻轻触碰泥坯'}</text><text x="726" y="${234+p.level*30}">作用高度</text></g>`);
  }
  function projectPotterySvg(){
    const p=state.pottery,pr=profile(),g=potteryGeometry(),d=potPath(p.radii,450,g.top,g.step),r=p.radii[0],glazed=p.phase==='fired'||p.glaze>0;
    const paint=(p.paint||[]).map(s=>`<path d="${s.points.map((pt,i)=>`${i?'L':'M'}${pt.x},${pt.y}`).join(' ')}" fill="none" stroke="${s.color}" stroke-width="5" stroke-linecap="round"/>`).join('');
    const rings=p.radii.map((w,i)=>`<path d="M${450-w} ${g.top+i*g.step}Q450 ${g.top+24+i*g.step} ${450+w} ${g.top+i*g.step}" fill="none" stroke="#76654e" opacity=".13"/>`).join('');
    const shine=glazed?'<path d="M370 190Q345 280 385 410" stroke="#fffce8" opacity=".22" stroke-width="16" fill="none"/>':'';
    const color=glazed?pr.color:'#b5a38a';
    return svg(`${defs}<defs><linearGradient id="projectClay"><stop stop-color="#6b6a57"/><stop offset=".25" stop-color="${color}"/><stop offset=".55" stop-color="${color}"/><stop offset="1" stop-color="#777761"/></linearGradient><clipPath id="vesselFace"><path d="${d}"/></clipPath></defs>
      <ellipse cx="450" cy="548" rx="260" ry="24" fill="#58604b" opacity=".12" filter="url(#shadow)"/>
      <ellipse cx="450" cy="514" rx="238" ry="44" fill="#b5a184" stroke="#958368"/><ellipse cx="450" cy="505" rx="238" ry="43" fill="#cabb9e" stroke="#a8987b"/>
      <path data-tool="clay" d="${d}" fill="url(#projectClay)" stroke="#8a816a" stroke-width="2"/>
      <g clip-path="url(#vesselFace)">${rings}${paint}${shine}${projectId==='P027'&&p.phase==='fired'?Array.from({length:38},(_,i)=>`<path d="M${288+i*9} 190l${(i%3-1)*8} 250" stroke="#ba9866" opacity=".38"/>`).join(''):''}</g>
      <ellipse cx="450" cy="${g.top}" rx="${r}" ry="23" fill="${glazed?pr.color:'#8f806a'}" stroke="${color}" stroke-width="6"/>
      <path d="M${450+r} ${g.top}${p.radii.map((w,i)=>`L${450+w} ${g.top+i*g.step}`).join('')}" fill="none" stroke="#a23b32" stroke-width="1.7"/>
      ${[0,4,8].map(i=>`<circle data-tool="clay" cx="${450+p.radii[i]}" cy="${g.top+i*g.step}" r="5" fill="#f2ead6" stroke="#a23b32" stroke-width="2"/>`).join('')}
      <text x="450" y="590" text-anchor="middle" fill="#756e59" font-size="15">${p.phase==='glaze'?'按住拖刷泥坯，逐渐施加釉层':p.phase==='paint'?'按住在坯体上画线，留下你的纹样':p.phase==='fired'?'成器效果示意 · 保留你的器形与纹样':pr.mode==='slab'?'拍打泥片、镶接身筒，再拖动轮廓修整':'按住泥坯外缘，向内收、向外展'}</text>`,pr.preset==='bowl'?'170 210 560 410':'170 110 560 510');
  }
  function motif(color){return `<g fill="none" stroke="${color}" stroke-width="6"><circle cx="450" cy="300" r="100"/><circle cx="450" cy="300" r="77"/><path d="M450 201l22 60 65-19-41 53 43 53-66-18-23 68-22-68-67 18 43-53-42-53 65 19Z"/><path d="M281 192H619V454H281Z" stroke-width="3"/><path d="M297 208h27v27h-27V208m279 0h27v27h-27V208M297 410h27v27h-27V410m279 0h27v27h-27V410" stroke-width="2"/></g><text x="450" y="435" fill="${color}" text-anchor="middle" font-size="22" letter-spacing="14">百工</text>`;}
  function paperInk(){return state.print.ink.map(n=>`<rect x="${600-(n%12)*30}" y="${180+Math.floor(n/12)*28}" width="31" height="29"/>`).join('');}
  function printSvg(){
    const p=state.print,coverage=p.ink.length/120;
    const inked=p.ink.map(n=>`<rect x="${270+(n%12)*30}" y="${180+Math.floor(n/12)*28}" width="31" height="29"/>`).join('');
    return svg(`${defs}<defs><clipPath id="inked">${inked}</clipPath><clipPath id="paper-ink">${paperInk()}</clipPath></defs><ellipse cx="450" cy="560" rx="270" ry="24" fill="#6c684b" opacity=".13" filter="url(#shadow)"/>
      <path d="M247 179L270 164H654L674 184 653 495H251Z" fill="url(#wood)" stroke="#725338"/>
      <rect x="262" y="178" width="378" height="300" fill="#c8ab76" stroke="#8d653d" stroke-width="3"/>
      <g transform="translate(900 0) scale(-1 1)">${motif('#997647')}</g><g clip-path="url(#inked)"><g transform="translate(900 0) scale(-1 1)">${motif(p.color)}</g></g>
      ${p.printed?`<g transform="translate(20 0)"><rect x="266" y="169" width="370" height="320" fill="#f3e6c8" stroke="#c8b792"/><g clip-path="url(#paper-ink)">${motif(p.color)}</g></g>`:''}
      <g data-tool="brush" transform="translate(716 313) rotate(15)"><rect x="-12" y="-90" width="24" height="124" rx="10" fill="url(#wood)" stroke="#745033"/><rect x="-22" y="20" width="44" height="50" rx="5" fill="#766b4b"/><path d="M-22 60v28q22 8 44 0V60" fill="${p.loaded?p.color:'#bbab83'}"/><path d="M-15 70v16m7-16v18m8-18v18m8-18v18m7-18v16" stroke="#c5b493" stroke-width="1" opacity=".7"/></g>
      <g fill="#87734f" font-size="13"><text x="450" y="115" text-anchor="middle">${p.printed?'揭纸见纹 · 一次拓印完成':`墨迹覆盖 ${Math.round(coverage*100)}% · 拖动墨刷或在木版上扫过`}</text><text x="450" y="610" text-anchor="middle" letter-spacing="4">蘸墨 · 刷墨 · 覆纸拓印</text><text x="715" y="442">墨刷</text></g>`);
  }
  const meta={
    weave:{eyebrow:'01 / LOOM',title:'经纬之间',result:'我的织样',guide:'点击下方步骤，或按 <kbd>W</kbd> 提综、<kbd>空格</kbd> 投梭、<kbd>S</kbd> 打纬。也可左右拖动梭子投纬，再向下拖筘打纬。',context:'在织布机上，开口、引纬、打纬依次配合。这里用平纹与斜纹体验经纬交错；云锦的复杂提花另需专门装置。',source:'https://ich.unesco.org/en/RL/craftsmanship-of-nanjing-yunjin-brocade-00200',categories:['纺织','纺织染整']},
    pottery:{eyebrow:'02 / POTTERY WHEEL',title:'指间成形',result:'我的器形',guide:'先启动陶轮，再在泥坯外缘拖动。选择作用高度后，也可按 <kbd>←</kbd><kbd>→</kbd> 调整宽窄；<kbd>↑</kbd><kbd>↓</kbd> 切换高度。',context:'这里观察旋转泥坯的器形变化：向内收窄，向外展开。保存的是你塑出的器形草稿。',source:DATA.projects.find(p=>p.id==='P023').sourceUrl,categories:['陶瓷']},
    print:{eyebrow:'03 / WOODBLOCK',title:'印出一枚纹样',result:'我的印样',guide:'蘸墨后，在木版上拖动墨刷。也可反复点击“刷墨一遍”；覆盖超过 45% 后，点击“覆纸拓印”。',context:'凸起的木版纹样受墨，覆纸后将纹样转印到纸上。这里用一枚简化纹版体验刷墨与拓印。',source:'https://education.asianart.org/resources/the-invention-of-woodblock-printing-in-the-tang-and-song-dynasties/',categories:['印刷']}
  };
  function colorControls(current){return `<div class="thread-colors" aria-label="选择${state.craft==='weave'?'纬线':'印墨'}颜色">${palette.map(c=>`<button type="button" data-color="${c.hex}" aria-label="${c.name}" aria-pressed="${c.hex===current}" style="--thread:${c.hex}"></button>`).join('')}</div>`;}
  function renderSettings(){
    if(state.craft==='weave')settings.innerHTML=`<label>组织结构<select id="weavePattern"><option value="plain">平纹 · 一上一下</option><option value="twill">斜纹 · 斜向纹理</option></select></label><label>下一纬的颜色${colorControls(state.weave.color)}</label>`;
    if(state.craft==='pottery')settings.innerHTML=`<label>起坯形态<select id="potPreset"><option value="">保持当前器形</option><option value="vase">瓶形起坯</option><option value="bowl">碗形起坯</option></select></label><label>作用高度<input id="potLevel" type="range" min="0" max="9" value="${state.pottery.level}" aria-label="作用高度"></label>`;
    if(state.craft==='print')settings.innerHTML=`<label>印墨颜色${colorControls(state.print.color)}</label>`;
    if(state.craft==='weave'){
      settings.querySelector('select').value=state.weave.pattern;
      settings.querySelector('select').addEventListener('change',e=>{state.weave.pattern=e.target.value;persist();message('下一纬将使用新的组织结构，已有织样保留。');});
    }
    if(state.craft==='pottery'){
      settings.querySelector('select').addEventListener('change',e=>{if(!e.target.value)return;state.pottery.history.push([...state.pottery.radii]);state.pottery.radii=[...presets[e.target.value]];state.pottery.finished=false;persist();draw();message('新起坯已准备好。启动陶轮，开始塑形。');});
      settings.querySelector('input').addEventListener('input',e=>{state.pottery.level=Number(e.target.value);draw();persist();});
      if(projectId&&profile().mode==='paint')settings.insertAdjacentHTML('beforeend',`<label>画坯颜色${colorControls(state.print.color)}</label>`);
    }
    settings.querySelectorAll('[data-color]').forEach(button=>button.addEventListener('click',()=>{
      if(state.craft==='weave')state.weave.color=button.dataset.color;else{state.print.color=button.dataset.color;state.print.printed=false;}
      renderSettings();draw();persist();
    }));
  }
  function makeAction(label,hint,fn,disabled=false){
    const button=document.createElement('button');button.type='button';button.innerHTML=`<b>${label}</b><small>${hint}</small>`;button.disabled=disabled;button.addEventListener('click',fn);actions.appendChild(button);
  }
  function renderActions(){
    actions.replaceChildren();
    if(state.craft==='weave'){
      const phase=state.weave.phase;
      makeAction('01 提综','W · 分开经线',()=>weaveAction('lift'),phase!==0);
      makeAction('02 投梭','空格 · 左右拖动梭子',()=>weaveAction('shuttle'),phase!==1);
      makeAction('03 打纬','S · 向下拖动筘',()=>weaveAction('beat'),phase!==2);
    }else if(state.craft==='pottery'){
      if(projectId){renderProjectPotteryActions();return;}
      makeAction(state.pottery.turning?'暂停陶轮':'启动陶轮','空格 · 转动与停止',()=>{state.pottery.turning=!state.pottery.turning;state.pottery.finished=false;draw();message(state.pottery.turning?'陶轮已转动，拖动坯体外缘改变器形。':'陶轮暂停，器形保留。');});
      makeAction('收窄一分','← · 当前高度向内',()=>adjustPot(-7),!state.pottery.turning);
      makeAction('完成器形','停止转动，保留草稿',()=>{state.pottery.turning=false;state.pottery.finished=true;persist();draw();message('器形草稿已完成，可以保存或继续调整。');});
    }else{
      makeAction('01 蘸墨','准备墨刷',()=>{state.print.loaded=true;state.print.printed=false;persist();draw();message('墨刷已蘸墨，在木版上拖动扫墨，或按“刷墨一遍”。');});
      makeAction('02 刷墨一遍','也可拖动墨刷',inkPass,!state.print.loaded||state.print.printed);
      makeAction('03 覆纸拓印','至少覆盖 45% 的木版',()=>{state.print.printed=true;persist();draw();message('纸已揭开，你的纹样转印完成。');},state.print.ink.length<54||state.print.printed);
    }
  }
  function renderProjectPotteryActions(){
    const p=state.pottery,pr=profile();
    const action=(label,hint,fn,disabled=false)=>makeAction(label,hint,()=>{fn();persist();draw();},disabled);
    if(pr.mode==='slab'){
      action(p.prepared?'泥片已备好':'拍打泥片','准备紫砂泥片',()=>{p.prepared=true;p.turning=true;p.finished=false;message('泥片已拍打，试试镶接身筒。');});
      action('镶接身筒','以泥片围合，拖动修整',()=>{p.assembled=true;p.history.push([...p.radii]);p.turning=true;message('身筒已镶接，按住轮廓调整宽窄。');},!p.prepared);
      action('修光成器','保留修整后的紫砂器形',()=>{p.finished=true;p.turning=false;p.phase='fired';message('紫砂器形已修光，保留了你的轮廓。');},!p.assembled);return;
    }
    if(pr.mode==='sculpt'){
      action('捏塑轮廓','按住边缘塑造白瓷形体',()=>{p.turning=true;p.finished=false;p.phase='form';});
      action('修整细部','柔化相邻的轮廓变化',()=>{p.history.push([...p.radii]);const old=[...p.radii];p.radii=old.map((r,i)=>(r+(old[i-1]||r)+(old[i+1]||r))/3);},!p.history.length);
      action('烧成观察','白瓷成器效果示意',()=>{p.phase='fired';p.finished=true;p.turning=false;},!p.history.length);return;
    }
    if(p.phase==='glaze'){
      action('刷釉一遍','也可按住泥坯来回拖刷',()=>{p.glaze=Math.min(1,p.glaze+.25);message(`釉层覆盖 ${Math.round(p.glaze*100)}%，也可继续隔空拖刷。`);});
      action('返回修坯','保留当前器形',()=>{p.phase='form';p.turning=true;p.glaze=0;});
      action(pr.finish,'观察成器效果示意',()=>{p.phase='fired';p.finished=true;p.turning=false;message('成器效果已显现；这是简化的釉色示意。');},p.glaze<.5);return;
    }
    if(p.phase==='paint'){
      action('换一色画坯','也可在材料设置中选色',()=>{const i=palette.findIndex(c=>c.hex===state.print.color);state.print.color=palette[(i+1)%palette.length].hex;renderSettings();});
      action('返回拉坯','保留纹样并继续调整',()=>{p.phase='form';p.turning=true;});
      action('完成画坯','保留你的器形与画线',()=>{p.phase='fired';p.finished=true;p.turning=false;},!p.paint.length);return;
    }
    action(p.turning?'暂停塑形':'启动陶轮','按住轮廓，拖动塑形',()=>{p.turning=!p.turning;p.finished=false;p.phase='form';message(p.turning?'已可塑形，按住泥坯外缘拖动。':'器形已保留。');});
    action(pr.mode==='paint'?'进入画坯':projectId==='P027'?'施含铁釉':'施青釉','先留下至少一次塑形动作',()=>{p.turning=false;p.phase=pr.mode==='paint'?'paint':'glaze';renderSettings();},!p.history.length);
    action('完成器形','先保存成型阶段的草稿',()=>{p.turning=false;p.finished=true;},!p.history.length);
  }
  function weaveAction(action){
    const w=state.weave;
    if(action==='lift'&&w.phase===0){w.phase=1;message('经线已分开。现在投梭，让纬线穿过开口。');}
    else if(action==='shuttle'&&w.phase===1){w.side=!w.side;w.phase=2;message('纬线已穿过。向下打纬，将这一纬压实。');}
    else if(action==='beat'&&w.phase===2){if(w.rows.length>=120){message('已织满 120 纬，保存这块织样后可以重新开始。');return;}w.rows.push({color:w.color,pattern:w.pattern});w.phase=0;message(`第 ${w.rows.length} 纬完成。换一种纬色或组织，继续织下一纬。`);}
    else {message(w.phase===0?'先提综，才能投梭。':w.phase===1?'开口已打开，请先投梭。':'纬线已穿过，请先打纬。');return;}
    persist();draw();
  }
  function adjustPot(delta){
    const p=state.pottery;if(!p.turning){message('先启动陶轮，再调整器形。');return;}
    p.history.push([...p.radii]);p.radii[p.level]=clamp(p.radii[p.level]+delta,32,175);p.finished=false;persist();draw();
  }
  function inkCells(x,y){
    const p=state.print;if(!p.loaded||p.printed)return;
    const set=new Set(p.ink);
    for(let r=0;r<10;r++)for(let c=0;c<12;c++)if(Math.hypot(285+c*30-x,194+r*28-y)<62)set.add(r*12+c);
    p.ink=[...set];
  }
  function inkPass(){
    const p=state.print;if(!p.loaded||p.printed)return;
    const missing=Array.from({length:120},(_,i)=>i).filter(i=>!p.ink.includes(i));p.ink.push(...missing.slice(0,30));persist();draw();message(`刷墨覆盖 ${Math.round(p.ink.length/120*100)}%，${p.ink.length>=54?'可以覆纸拓印了。':'继续刷墨。'}`);
  }
  function renderResult(){
    const sample=document.getElementById('samplePreview'),count=document.getElementById('resultCount'),unit=document.getElementById('resultUnit'),description=document.getElementById('resultDescription');
    const w=state.weave,p=state.pottery,print=state.print;
    let hasWork=false,canUndo=false;
    if(state.craft==='weave'){
      hasWork=w.rows.length>0;canUndo=hasWork||w.phase>0;
      currentSvg=svg(cloth(w.rows,20,20,320,Math.min(10,320/Math.max(w.rows.length,1))),`0 0 360 ${Math.max(150,Math.min(360,w.rows.length*10+40))}`);
      sample.innerHTML=hasWork?currentSvg:emptySample('第一道纬线<br>将从你的操作中产生');count.textContent=w.rows.length;unit.textContent='纬 · 已织入';description.textContent='织样保留每一纬的颜色和组织。改变设置，只影响下一纬。';
    }else if(state.craft==='pottery'){
      hasWork=p.history.length>0||p.finished;canUndo=p.history.length>0;
      currentSvg=svg(`${defs}<path d="${potPath(p.radii,210,40,27)}" fill="url(#clay)"/><ellipse cx="210" cy="40" rx="${p.radii[0]}" ry="12" fill="#79563b" stroke="#bd956f" stroke-width="4"/>`,'0 0 420 330');
      if(projectId){
        const geometry=potteryGeometry(),outline=potPath(p.radii,210,40,geometry.step);
        const paint=p.paint.map(s=>`<path d="${s.points.map((pt,i)=>`${i?'L':'M'}${pt.x-240},${pt.y-geometry.top+40}`).join(' ')}" fill="none" stroke="${s.color}" stroke-width="4" stroke-linecap="round"/>`).join('');
        currentSvg=svg(`<defs><linearGradient id="previewGlaze"><stop stop-color="#687d70"/><stop offset=".35" stop-color="${profile().color}"/><stop offset=".65" stop-color="${profile().color}"/><stop offset="1" stop-color="#53685b"/></linearGradient><clipPath id="previewFace"><path d="${outline}"/></clipPath></defs><path d="${outline}" fill="url(#previewGlaze)"/><g clip-path="url(#previewFace)">${paint}</g><ellipse cx="210" cy="40" rx="${p.radii[0]}" ry="12" fill="${profile().color}" stroke="#92a394" stroke-width="4"/>`,`0 0 420 ${geometry.step*9+80}`);
      }
      sample.innerHTML=currentSvg;count.textContent=p.history.length;unit.textContent='次 · 塑形动作';description.textContent=projectId?(p.phase==='glaze'?`施釉覆盖 ${Math.round(p.glaze*100)}% · 成器预览为效果示意`:p.phase==='paint'?`已画 ${p.paint.length} 笔 · 握拳移动可继续画坯`:p.finished?'你的器形已完成，可以保存作品。':'按住泥坯外缘拖动塑形；右侧同步预览成器效果。'):(p.finished?'当前器形已完成。保存为 SVG，可继续用于后续设计。':'每次拖动都会改变轮廓；可撤销，或选择另一种起坯。');
    }else{
      hasWork=print.printed;canUndo=print.ink.length>0||print.printed;
      currentSvg=svg(`<defs><clipPath id="sample-ink">${paperInk()}</clipPath></defs><rect width="420" height="340" fill="#f2e5c7"/><g transform="translate(-240 -155)"><g clip-path="url(#sample-ink)">${motif(print.color)}</g></g>`,'0 0 420 340');
      sample.innerHTML=print.printed?currentSvg:emptySample('刷墨、覆纸<br>你的印样将在这里出现');count.textContent=print.printed?1:0;unit.textContent='张 · 已拓印';description.textContent=`木版刷墨覆盖 ${Math.round(print.ink.length/120*100)}%。${print.printed?'墨色已留在纸面。':'完成刷墨后才能揭纸见纹。'}`;
    }
    document.getElementById('downloadCraft').disabled=!hasWork;document.getElementById('undoAction').disabled=!canUndo;
  }
  function draw(){
    stage.innerHTML=state.craft==='weave'?loomSvg():state.craft==='pottery'?potterySvg():printSvg();
    document.getElementById('toolState').textContent=state.craft==='weave'?['待提综','待投梭','待打纬'][state.weave.phase]:state.craft==='pottery'?(state.pottery.finished?'器形已完成':state.pottery.turning?'陶轮转动中':'陶轮已暂停'):(state.print.printed?'拓印已完成':state.print.loaded?'刷墨中':'待蘸墨');
    renderActions();renderResult();
  }
  function renderStation(){
    const m=meta[state.craft];
    document.querySelectorAll('[data-craft]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.craft===state.craft)));
    document.getElementById('toolEyebrow').textContent=m.eyebrow;document.getElementById('toolTitle').textContent=m.title;document.getElementById('resultTitle').textContent=m.result;document.getElementById('interactionGuide').innerHTML=m.guide;document.getElementById('craftContext').textContent=m.context;document.getElementById('craftSource').href=m.source;stage.setAttribute('aria-label',m.title+'交互区');
    const related=document.getElementById('relatedCrafts');related.replaceChildren();DATA.projects.filter(p=>m.categories.includes(p.techniqueCategory)).slice(0,5).forEach(p=>{const a=document.createElement('a');a.href=`map.html?project=${encodeURIComponent(p.id)}`;a.textContent=`${p.name} · ${p.province}`;related.appendChild(a);});
    renderSettings();draw();message(state.craft==='weave'?'先提综，让经线分开。':state.craft==='pottery'?'启动陶轮，然后在泥坯上拖动塑形。':'先蘸墨，再用墨刷扫过木版。');
    if(projectId){const p=DATA.projects.find(p=>p.id===projectId);document.getElementById('toolTitle').textContent=state.craft==='pottery'?profile().label:p.name;document.getElementById('resultTitle').textContent=state.craft==='pottery'?'成器预览':'我的作品';}
    document.dispatchEvent(new Event('craft-bench-rendered'));
  }
  document.querySelectorAll('[data-craft]').forEach(button=>button.addEventListener('click',()=>{state.pottery.turning=false;state.craft=button.dataset.craft;persist();renderStation();}));
  function point(event){const node=stage.querySelector('svg');return new DOMPoint(event.clientX,event.clientY).matrixTransform(node.getScreenCTM().inverse());}
  function legacyDown(event){
    if (!enabled) return;
    if(event.button!==0)return;const pos=point(event),tool=event.target.closest('[data-tool]')?.dataset.tool;
    if(state.craft==='weave'&&!['heddle','shuttle','beater'].includes(tool))return;
    if(state.craft==='pottery'&&projectId&&['glaze','paint'].includes(state.pottery.phase)){
      if(pos.x<250||pos.x>650||pos.y<150||pos.y>480)return;
      if(state.pottery.phase==='paint')state.pottery.paint.push({color:state.print.color,points:[{x:pos.x,y:pos.y}]});
      drag={x:pos.x,y:pos.y,radii:[...state.pottery.radii]};if(!event.camera)stage.setPointerCapture(event.pointerId);event.preventDefault();return;
    }
    if(state.craft==='pottery'&&(!state.pottery.turning||state.pottery.finished)){message(projectId&&profile().mode==='slab'?'先拍打泥片、镶接身筒，再拖动修整。':'先启动塑形，再按住坯体。');return;}
    if(state.craft==='pottery'&&(pos.x<260||pos.x>650||pos.y<209||pos.y>520))return;
    if(state.craft==='print'&&(!state.print.loaded||state.print.printed)){message('先蘸墨，再在木版上拖动刷墨。');return;}
    if(state.craft==='pottery')state.pottery.history.push([...state.pottery.radii]);
    drag={x:pos.x,y:pos.y,tool,radii:[...state.pottery.radii]};if(!event.camera)stage.setPointerCapture(event.pointerId);stage.classList.add('dragging');event.preventDefault();
  }
  stage.addEventListener('pointerdown',legacyDown);
  function legacyMove(event){
    if (!enabled) return;
    if(!drag)return;const pos=point(event);
    if(state.craft==='pottery'){
      const p=state.pottery,g=potteryGeometry();const level=clamp(Math.round((pos.y-g.top)/g.step),0,9);p.level=level;
      if(projectId&&p.phase==='glaze'){p.glaze=Math.min(1,p.glaze+Math.hypot(pos.x-drag.x,pos.y-drag.y)/2400);drag.x=pos.x;drag.y=pos.y;draw();return;}
      if(projectId&&p.phase==='paint'){if(p.paint.at(-1).points.length<1200)p.paint.at(-1).points.push({x:pos.x,y:pos.y});draw();return;}
      const delta=(pos.x-drag.x)*(drag.x<450?-1:1);
      p.radii[level]=clamp(drag.radii[level]+delta,32,175);
      if(level>0)p.radii[level-1]=clamp(drag.radii[level-1]+delta*.35,32,175);
      if(level<9)p.radii[level+1]=clamp(drag.radii[level+1]+delta*.35,32,175);
      const slider=document.getElementById('potLevel');if(slider)slider.value=level;draw();
    }else if(state.craft==='print'){inkCells(pos.x,pos.y);draw();}
    else if(drag.tool==='heddle'&&drag.y-pos.y>14){weaveAction('lift');drag=null;}
    else if(drag.tool==='shuttle'&&Math.abs(pos.x-drag.x)>115){weaveAction('shuttle');drag=null;}
    else if(drag.tool==='beater'&&pos.y-drag.y>14){weaveAction('beat');drag=null;}
  }
  stage.addEventListener('pointermove',legacyMove);
  const release=event=>{if(!enabled)return;if(state.craft==='print'&&drag)message(`已刷墨 ${Math.round(state.print.ink.length/120*100)}%，${state.print.ink.length>=54?'可以拓印。':'继续扫过木版。'}`);drag=null;stage.classList.remove('dragging');if(!event.camera&&stage.hasPointerCapture(event.pointerId))stage.releasePointerCapture(event.pointerId);persist();};
  stage.addEventListener('pointerup',release);stage.addEventListener('pointercancel',release);
  stage.addEventListener('atlas-hand-input',({detail})=>{
    if(!enabled)return;const event={...detail,preventDefault(){}};
    if(detail.phase==='down')legacyDown(event);else if(detail.phase==='move')legacyMove(event);else release(event);
  });
  document.addEventListener('keydown',event=>{
    if (!enabled) return;
    if(event.target.closest('input,select,textarea,button,a')||event.ctrlKey||event.metaKey||event.altKey)return;
    const k=event.key.toLowerCase();
    if(state.craft==='weave'&&['w','s',' '].includes(k)){event.preventDefault();weaveAction(k==='w'?'lift':k==='s'?'beat':'shuttle');}
    if(state.craft==='pottery'){
      if(k===' '){event.preventDefault();state.pottery.turning=!state.pottery.turning;state.pottery.finished=false;draw();}
      if(['arrowleft','arrowright'].includes(k)){event.preventDefault();adjustPot(k==='arrowleft'?-7:7);}
      if(['arrowup','arrowdown'].includes(k)){event.preventDefault();state.pottery.level=clamp(state.pottery.level+(k==='arrowup'?-1:1),0,9);renderSettings();draw();persist();}
    }
  });
  function defaultProjectState(){const next=fresh();if(state.craft==='pottery'){next.pottery={...next.pottery,radii:[...presets[profile().preset]],phase:'form',glaze:0,paint:[],prepared:false,assembled:false};}return next;}
  document.getElementById('resetCraft').addEventListener('click',()=>{if(!enabled)return;const defaults=projectId?defaultProjectState():fresh();state[state.craft]=defaults[state.craft];persist();renderStation();});
  document.getElementById('undoAction').addEventListener('click',()=>{
    if (!enabled) return;
    if(state.craft==='weave'){if(state.weave.phase)state.weave.phase=0;else state.weave.rows.pop();}
    if(state.craft==='pottery'){const p=state.pottery;if(p.phase==='paint'&&p.paint.length)p.paint.pop();else if(p.phase==='glaze')p.glaze=Math.max(0,p.glaze-.25);else if(p.history.length)p.radii=p.history.pop();p.finished=false;}
    if(state.craft==='print'){if(state.print.printed)state.print.printed=false;else state.print.ink.splice(-30);}
    persist();draw();message('已撤销，作品保留其余操作。');
  });
  document.getElementById('downloadCraft').addEventListener('click',()=>{
    if (!enabled) return;
    const url=URL.createObjectURL(new Blob([currentSvg],{type:'image/svg+xml'}));const a=document.createElement('a');a.href=url;a.download=`材以成器-${meta[state.craft].result}.svg`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
  renderStation();
  let handScaleBase = null;
  window.CraftBench = {
    open(craft,id) {
      persist();projectId=id||null;enabled=true;state.craft=craft;
      if(projectId){let next=defaultProjectState();try{const old=JSON.parse(localStorage.getItem(`${key}-${projectId}`));if(old&&old.pottery?.radii?.length===10&&Array.isArray(old.weave?.rows)&&Array.isArray(old.print?.ink))next=old;}catch{}state=next;state.pottery={phase:'form',glaze:0,paint:[],...state.pottery};}
      state.pottery.turning=false;state.craft=craft;
      if(projectId&&craft==='weave'){state.weave.pattern=projectId==='P003'?'twill':'plain';state.weave.color=projectId==='P002'?'#b28a47':projectId==='P005'?'#a14b48':state.weave.color;}
      persist();renderStation();
    },
    pause() { enabled = false; drag = null; state.pottery.turning = false; },
    get craft() { return enabled ? state.craft : null; },
    scaleHands(input) {
      if(!enabled||state.craft!=='pottery')return;
      if(input.phase==='start'){handScaleBase=[...state.pottery.radii];state.pottery.history.push([...handScaleBase]);}
      if(input.phase==='move'&&handScaleBase){state.pottery.radii=handScaleBase.map(r=>clamp(r*input.ratio,32,175));state.pottery.finished=false;draw();}
      if(input.phase==='end'){handScaleBase=null;persist();}
    }
  };
})();
