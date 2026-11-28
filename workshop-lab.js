(() => {
  'use strict';
  const DATA = window.MATERIAL_DATA, byId = id => document.getElementById(id);
  const stage = byId('toolStage'), actions = byId('processActions'), settings = byId('craftSettings');
  const clamp = (v, min = 0, max = 1) => Math.max(min, Math.min(max, v));
  const colors = ['#355d78', '#a14b48', '#627d60', '#b28a47', '#37453e', '#d4c293'];
  const stations = {
    '纺织': { legacy: 'weave', title: '经纬之间', tool: '织机' },
    '纺织染整': { type: 'dye', title: '纺染相生', tool: '染织', guide: '点布面设置防染结，长按布面浸染，再拆线显纹；也可切换织机。' },
    '染整': { type: 'dye', title: '防染显纹', tool: '染缸', guide: '轻点布面绞扎，长按布面浸染，颜色随时间加深；在工具设置中改变扎结大小。' },
    '编织': { type: 'basket', title: '篾影交错', tool: '竹篾', guide: '先横拖，再竖拖，交替穿入竹篾；长距离手势会织入一根篾条。' },
    '造纸': { type: 'paper', title: '一帘成纸', tool: '纸帘', guide: '在浆槽画圈搅浆，向上拖动纸帘捞起纤维，再长按湿纸压水。' },
    '印刷': { legacy: 'print', title: '墨过木纹', tool: '木版' },
    '纸艺': { type: 'cut', title: '折叠生花', tool: '剪纸', guide: '拖动剪出线条，在工具设置中改变剪口宽度；展开后查看对称纹样。' },
    '雕刻': { type: 'carve', title: '刀行留痕', tool: '刻刀', guide: '在坯料上按住拖刻，慢划留下细痕，笔压越大刻痕越宽；再磨光收尾。' },
    '木作': { type: 'join', title: '榫入卯合', tool: '榫卯', guide: '拖动左侧木件与半透明槽位对齐，松手卡合；R 旋转，方向键微调，回车试合。' },
    '营造': { type: 'join', title: '层木承力', tool: '斗拱', guide: '将三层拱件从下向上嵌入槽位，留意朝向和对齐；R 旋转，回车试合。' },
    '陶瓷': { legacy: 'pottery', title: '掌中器形', tool: '陶轮' },
    '金属珐琅': { type: 'enamel', title: '铜丝点蓝', tool: '点蓝', guide: '先掐丝分格，再选釉色轻点隔区；填入多种色彩后烧蓝、磨光。' },
    '金工': { type: 'metal', title: '一丝成饰', tool: '花丝', guide: '按住拖出金属细丝，切换镶嵌后点放宝石；在工具设置中调整丝径，再焊接定形。' },
    '锻造': { type: 'forge', title: '千锤薄金', tool: '锻锤', guide: '长按左侧炉火加热，趁热点击金片锻打；金片会随锤击展宽、变薄。' },
    '髹漆': { type: 'lacquer', title: '层髹见光', tool: '漆刷', guide: '来回涂刷胎面，覆盖均匀后模拟荫干；再髹一层，或切换磨光拖擦。' }
  };
  const storageKey = 'material-craft-labs-v1';
  let category = '纺织', catalog, selection, legacy = true, projectId, currentArtwork = '', pointer = null, cursor = null, holdFrame = 0;
  let saved = {}; try { saved = JSON.parse(localStorage.getItem(storageKey)) || {}; } catch {}
  const pointers = new Map(); let pinch = null;
  const fresh = () => ({ color: category==='纸艺'?colors[1]:category==='髹漆'?colors[4]:colors[0], size: 16, strokes: [], knots: [], dye: 0, revealed: false, mode: 'draw', strips: [], mix: 0, lifted: false, water: 1, cutsOpen: false, finished: false, pieces: [{ x: 135, y: 210, rot: 0, locked: false }, { x: 135, y: 335, rot: 0, locked: false }, { x: 135, y: 460, rot: 0, locked: false }], selectedPiece: 0, wires: false, cells: {}, gems: [], heat: 0, strikes: 0, layers: 0, coverage: [], gloss: 0, history: [] });
  const state = () => saved[projectId || category] ||= fresh();
  const config = () => {
    if(projectId==='P039')return {type:'carve',title:'层漆雕纹',tool:'雕漆刀',guide:'在红漆胎面按住拖刻，留下你的雕漆纹样；收尾后保存。'};
    if(projectId==='P034')return {type:'carve',title:'金银錾刻',tool:'錾刀',guide:'在金属片上按住拖刻，观察錾痕；改变刀宽，再磨光收尾。'};
    const cfg=stations[category];
    if(projectId==='P007')return {...cfg,title:'刮浆防染',guide:'点击布面安排防染版位，浸染后揭版，观察方形留白；这是刮浆防染动作的简化体验。'};
    if(projectId==='P009')return {...cfg,title:'蜡线成纹',guide:'按住拖动绘出防染蜡线，再点浸染，脱蜡后显出自己画的纹样。'};
    return cfg;
  };
  const save = () => { try { localStorage.setItem(storageKey, JSON.stringify(saved)); localStorage.setItem('material-craft-category', category); } catch {} };
  const feedback = text => byId('feedback').textContent = text;
  function meter(value, label) { byId('gestureMeter').value = clamp(value); byId('gestureValue').textContent = label; }
  function checkpoint() { const s = state(), copy = { ...s }; delete copy.history; s.history.push(JSON.stringify(copy)); if (s.history.length > 25) s.history.shift(); }
  const defs = `<defs><linearGradient id="labWood"><stop stop-color="#c5a16b"/><stop offset=".45" stop-color="#a77b45"/><stop offset="1" stop-color="#d9ba7c"/></linearGradient><linearGradient id="labMetal"><stop stop-color="#786c4f"/><stop offset=".3" stop-color="#e6cb7e"/><stop offset=".65" stop-color="#ac8b45"/><stop offset="1" stop-color="#ecd990"/></linearGradient><radialGradient id="labGlow"><stop stop-color="#fff6dc" stop-opacity=".6"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><filter id="labTexture"><feTurbulence type="fractalNoise" baseFrequency=".06 .35" numOctaves="2" seed="17"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="linear" slope=".09"/></feComponentTransfer><feBlend in="SourceGraphic" mode="multiply"/></filter><clipPath id="labFace"><rect x="250" y="160" width="400" height="310" rx="5"/></clipPath><clipPath id="labDisc"><circle cx="450" cy="320" r="166"/></clipPath></defs>`;
  const svg = (body, box = '0 0 900 660') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" role="img" aria-label="${config().title}互动装置">${defs}${body}</svg>`;
  const pathOf = points => points.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  function drawnStrokes(s, kind) {
    return s.strokes.map(stroke => {
      const d = pathOf(stroke.points), width = stroke.size;
      if (kind === 'carve') return `<path d="${d}" fill="none" stroke="#503f30" stroke-width="${width}" stroke-linecap="round"/><path d="${d}" transform="translate(1.4 2)" fill="none" stroke="#e7d1a0" stroke-width="${width * .38}" stroke-linecap="round"/>`;
      if (kind === 'cut') return Array.from({ length: 4 }, (_, i) => `<path d="${d}" transform="rotate(${i * 90} 450 320)" fill="none" stroke="#f3e8ce" stroke-width="${width}" stroke-linecap="round"/>`).join('');
      if (kind === 'metal') return `<path d="${d}" fill="none" stroke="#6f552c" stroke-width="${width * .4 + 3}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="url(#labMetal)" stroke-width="${width * .4}" stroke-linecap="round"/>`;
      return `<path d="${d}" fill="none" stroke="${stroke.color}" stroke-opacity=".65" stroke-width="${width * 2}" stroke-linecap="round"/>`;
    }).join('');
  }
  const targets = () => category === '营造' ? [{ x: 460, y: 440 }, { x: 460, y: 385 }, { x: 460, y: 330 }] : [{ x: 400, y: 310 }, { x: 530, y: 310 }, { x: 465, y: 385 }];
  const pieceShape = i => category === '营造' ? `<path d="M-110-15Q-55 9-36-20L-20-28H20L36-20Q55 9 110-15V5Q64 45 25 16H-25Q-64 45-110 5Z"/>` : i === 2 ? '<path d="M-100-20H-20V-34H20V-20H100V20H20V34H-20V20H-100Z"/>' : '<path d="M-22-75H22V-18H36V18H22V75H-22V18H-36V-18H-22Z"/>';
  function artwork() {
    const s = state(), type = config().type;
    if (type === 'dye') {
      const base = `<rect x="250" y="160" width="400" height="310" rx="4" fill="#e5d8b3"/>`;
      const dye = `<rect x="250" y="160" width="400" height="310" fill="${s.color}" opacity="${s.dye * .94}"/>`;
      const knots = s.knots.map(k => s.revealed ? `<circle cx="${k.x}" cy="${k.y}" r="${k.r}" fill="#f1e9d3"/><circle cx="${k.x}" cy="${k.y}" r="${k.r * 1.45}" fill="none" stroke="#e9e6d6" stroke-opacity=".5" stroke-width="7"/>` : `<circle cx="${k.x}" cy="${k.y}" r="${k.r}" fill="#ded3b4" stroke="#8f7950" stroke-width="2"/><path d="M${k.x-k.r} ${k.y}h${k.r*2}m${-k.r}-${k.r}v${k.r*2}" stroke="#927d51"/>`).join('');
      const marks=projectId==='P009'?s.strokes.map(stroke=>`<path d="${pathOf(stroke.points)}" fill="none" stroke="${s.revealed?'#f1e9d3':'#c6ae73'}" stroke-width="${stroke.size}" stroke-linecap="round"/>`).join(''):projectId==='P007'?s.knots.map(k=>`<rect x="${k.x-k.r}" y="${k.y-k.r}" width="${k.r*2}" height="${k.r*2}" fill="${s.revealed?'#f1e9d3':'#d2c6a5'}" stroke="#b5a67d"/>`).join(''):knots;
      return `${base}<g clip-path="url(#labFace)" filter="url(#labTexture)">${dye}${marks}${Array.from({ length: 26 }, (_, i) => `<path d="M250 ${170+i*11}h400" stroke="#f0e4c9" stroke-opacity=".12"/>`).join('')}</g>`;
    }
    if (type === 'basket') return `<rect x="250" y="160" width="400" height="310" fill="#ded0a6" stroke="#a1864e"/>${s.strips.map((direction, i) => direction === 'h' ? `<rect x="250" y="${171+Math.floor(i/2)*27}" width="400" height="16" fill="url(#labWood)" stroke="#9d7c43"/>` : `<rect x="${265+Math.floor(i/2)*32}" y="160" width="18" height="310" fill="${i%4?'#c4b37d':'#a8965c'}" stroke="#99874f"/>${Array.from({length:Math.ceil(i/2)},(_,row)=>row%2===Math.floor(i/2)%2?`<rect x="${265+Math.floor(i/2)*32}" y="${171+row*27}" width="18" height="16" fill="url(#labWood)"/>`:'').join('')}`).join('')}`;
    if (type === 'paper') return `<rect x="250" y="160" width="400" height="310" fill="${s.lifted ? '#f3e9cb' : '#d0dcd0'}" stroke="#937b50" stroke-width="12"/><g clip-path="url(#labFace)">${Array.from({ length: Math.round((s.lifted ? 400 : 90) * Math.max(.15,s.mix)) }, (_, i) => `<path d="M${252+(i*71%395)} ${163+(i*37%300)}l${9+i%12} ${i%7-3}" stroke="${s.lifted?'#c1b18a':'#849a83'}" stroke-width=".8" opacity=".55"/>`).join('')}</g><rect x="256" y="166" width="388" height="298" fill="#6f9e9d" opacity="${s.lifted?s.water*.35:0}"/>`;
    if (type === 'cut') return s.cutsOpen ? `<circle cx="450" cy="320" r="166" fill="${s.color}"/><g clip-path="url(#labDisc)">${drawnStrokes(s,'cut')}</g>` : `<defs><clipPath id="foldedPaper"><path d="M450 320V154A166 166 0 0 1 616 320Z"/></clipPath></defs><path d="M450 320V154A166 166 0 0 1 616 320Z" fill="${s.color}" stroke="#9c654a" stroke-width="2"/><g clip-path="url(#foldedPaper)">${drawnStrokes(s,'cut')}</g><text x="450" y="530" text-anchor="middle" font-size="15" fill="#8b7957">在折纸的右上区域拖剪，再展开见纹</text>`;
    if (type === 'carve') return `<rect x="250" y="160" width="400" height="310" rx="8" fill="${projectId==='P039'?'#a44937':projectId==='P034'?'url(#labMetal)':projectId==='P028'?'#b4a17d':projectId==='P029'?'#a3aea0':projectId==='P030'?'#c2cfb7':'url(#labWood)'}" filter="url(#labTexture)"/><g clip-path="url(#labFace)">${drawnStrokes(s,type)}</g>${s.finished?'<rect x="250" y="160" width="400" height="310" fill="url(#labGlow)"/>':''}`;
    if (type === 'join') return (category==='营造'?'<rect x="443" y="310" width="34" height="205" fill="url(#labWood)" stroke="#8d734a"/><path d="M414 515H506L519 530H401Z" fill="url(#labWood)" stroke="#8d734a"/>':'') + targets().map((target, i) => `<g transform="translate(${target.x} ${target.y})" fill="#6f7556" fill-opacity=".12" stroke="#8d8d6b" stroke-dasharray="6 5">${pieceShape(i)}</g>`).join('') + s.pieces.map((p, i) => `<g data-piece="${i}" transform="translate(${p.x} ${p.y}) rotate(${p.rot})" fill="url(#labWood)" stroke="${p.locked?'#596f4d':i===s.selectedPiece?'#9f4c36':'#80613d'}" stroke-width="${i===s.selectedPiece?3:1.4}">${pieceShape(i)}<text text-anchor="middle" y="5" fill="#745839" stroke="none" font-size="13">${i+1}</text></g>`).join('');
    if (type === 'enamel') return `<circle cx="450" cy="320" r="174" fill="#9c7045" stroke="#bba165" stroke-width="12"/>${Array.from({length:12},(_,i)=>{const a=i*Math.PI/6,b=(i+1)*Math.PI/6;return `<path data-cell="${i}" d="M450 320L${450+160*Math.cos(a)} ${320+160*Math.sin(a)}A160 160 0 0 1 ${450+160*Math.cos(b)} ${320+160*Math.sin(b)}Z" fill="${s.cells[i]||'#b28d5a'}" stroke="${s.wires?'#d9bc6d':'#a48150'}" stroke-width="${s.wires?5:.5}"/>`;}).join('')}${s.finished?'<circle cx="450" cy="320" r="162" fill="url(#labGlow)" pointer-events="none"/>':''}`;
    if (type === 'metal') return `<circle cx="450" cy="320" r="172" fill="#e7debe" stroke="#b19a5b" stroke-width="8"/><g clip-path="url(#labDisc)">${drawnStrokes(s,type)}${s.gems.map(g=>`<path d="M${g.x} ${g.y-12}l11 12-11 12-11-12Z" fill="${g.color}" stroke="#d5bc70" stroke-width="3"/>`).join('')}</g>`;
    if (type === 'forge') { const width=180+s.strikes*14, height=Math.max(15,100-s.strikes*5); return `<ellipse cx="450" cy="430" rx="240" ry="40" fill="#60635a"/><rect x="280" y="427" width="340" height="40" rx="8" fill="#555a52"/><rect x="${450-width/2}" y="${385-height}" width="${width}" height="${height}" rx="8" fill="${s.heat>.35?'#d88c48':'#b8a46b'}" stroke="#826b45" stroke-width="3"/><path d="M${450-width/2+12} ${397-height}h${width-24}" stroke="#eacf8e" stroke-width="3"/>`; }
    return `<rect x="250" y="160" width="400" height="310" rx="32" fill="${s.layers?'#3b302a':'url(#labWood)'}" stroke="#896d46" stroke-width="5"/><g clip-path="url(#labFace)">${drawnStrokes(s,type)}</g><rect x="260" y="170" width="380" height="290" rx="26" fill="url(#labGlow)" opacity="${s.gloss}"/>`;
  }
  function stageEquipment() {
    const type=config().type, s=state();
    let extra='';
    if(type==='dye')extra='<ellipse cx="450" cy="536" rx="240" ry="45" fill="#6f7c72"/><ellipse cx="450" cy="520" rx="240" ry="43" fill="#355d78" opacity=".8"/><path d="M211 520v55Q450 655 689 575v-55" fill="#9b8056" stroke="#7e6747"/>';
    if(type==='paper')extra='<path d="M205 430H695L730 590H170Z" fill="#8ba79e" fill-opacity=".5" stroke="#8b7f58" stroke-width="9"/><path d="M227 493Q450 460 673 493M210 543Q450 510 690 543" fill="none" stroke="#c4d4bf" stroke-width="4"/>';
    if(type==='forge')extra=`<g data-furnace="true"><rect x="65" y="300" width="120" height="170" rx="14" fill="#7b6551"/><path d="M85 420Q90 350 125 330Q148 365 165 420Z" fill="#d68545"/><path d="M103 420Q103 385 126 366Q145 400 144 420Z" fill="#e6bf6c" opacity="${.3+s.heat*.7}"/><text x="125" y="500" text-anchor="middle" font-size="14" fill="#846645">长按炉火加热</text></g>`;
    return `<ellipse cx="450" cy="576" rx="290" ry="25" fill="#606a4d" opacity=".13"/>${extra}`;
  }
  function metric() {
    const s=state(),type=config().type;
    if(type==='dye')return [Math.round(s.dye*100),'% · 浸染程度',s.revealed?'拆线后，防染位置显出浅色纹样。':'先安排防染点，再通过长按逐步浸染。'];
    if(type==='basket')return [s.strips.length,'根 · 交错竹篾','横纵交替，压一挑一；你的每次拖动都会织入一根篾。'];
    if(type==='paper')return [Math.round((s.lifted?1-s.water:s.mix)*100),s.lifted?'% · 脱水进度':'% · 纤维分散','搅浆使纤维分散，捞起纸帘再压水，留下纸面纤维。'];
    if(type==='join')return [s.pieces.filter(p=>p.locked).length,'件 · 已卡合','在半透明槽位处对准位置与方向，卡合后保留结构。'];
    if(type==='enamel')return [Object.keys(s.cells).length,'格 · 已点蓝','铜丝围成隔区，釉色逐格填入；可换色重填。'];
    if(type==='forge')return [s.strikes,'次 · 有效锻打','先加热再锤击。每次锻打，金片的形状与受热程度都会变化。'];
    if(type==='lacquer')return [s.layers,'层 · 已髹饰',`当前刷涂覆盖 ${Math.round(s.coverage.length/120*100)}%；光泽 ${Math.round(s.gloss*100)}%。`];
    return [s.strokes.length+(type==='metal'?s.gems.length:0),type==='cut'?'刀 · 已剪出':type==='metal'?'笔 · 花丝与镶嵌':'道 · 刻痕',type==='cut'?'剪口按折叠轴对称展开，双指可改变剪口宽度。':'慢慢拖动留下线条；每一道操作都能撤销并保存。'];
  }
  function draw() {
    if(legacy)return;
    const s=state(),body=artwork();
    const tool=cursor&&['carve','cut','metal','lacquer'].includes(config().type)?`<g transform="translate(${cursor.x} ${cursor.y}) rotate(30)" pointer-events="none"><circle r="${s.size}" fill="none" stroke="#a16a43" stroke-dasharray="4 3"/><path d="M0 0L-6-22H6Z" fill="#8c9b92" stroke="#596a5e"/><rect x="-5" y="-65" width="10" height="44" rx="4" fill="#aa7b49" stroke="#76583c"/></g>`:'';
    stage.innerHTML=svg(`${stageEquipment()}${body}${tool}<text x="450" y="620" text-anchor="middle" fill="#847654" font-size="14" letter-spacing="3">${config().guide.split('；')[0]}</text>`);
    currentArtwork=svg(body,'200 110 500 420');
    byId('samplePreview').innerHTML=currentArtwork;
    const [value,unit,description]=metric();byId('resultCount').textContent=value;byId('resultUnit').textContent=unit;byId('resultDescription').textContent=description;
    byId('toolState').textContent=s.finished?'成器草稿已完成':s.revealed?'纹样已显':pointer?'手势进行中':'等待落手';
    byId('undoAction').disabled=!s.history.length;byId('downloadCraft').disabled=!(s.strokes.length||s.knots.length||s.strips.length||s.lifted||s.strikes||s.layers||Object.keys(s.cells).length||s.pieces.some(p=>p.locked));
    renderActions();
  }
  function action(label,hint,fn,disabled=false){const b=document.createElement('button');b.type='button';b.innerHTML=`<b>${label}</b><small>${hint}</small>`;b.disabled=disabled;b.addEventListener('click',()=>{checkpoint();fn();save();draw();});actions.appendChild(b);}
  function fitPiece(){const s=state(),i=s.selectedPiece,p=s.pieces[i],t=targets()[i];if(Math.hypot(p.x-t.x,p.y-t.y)<48&&p.rot%360===0){Object.assign(p,{...t,locked:true});meter(s.pieces.filter(p=>p.locked).length/3,'榫卯卡合');feedback('位置与方向已对齐，木件已卡合。');if(s.pieces.every(p=>p.locked))s.finished=true;else s.selectedPiece=s.pieces.findIndex(p=>!p.locked);}else feedback('还没有对准槽位。拖近半透明位置；R 可旋转木件。');}
  function renderActions(){
    actions.replaceChildren();const s=state(),type=config().type;
    if(type==='dye'){const wax=projectId==='P009',stencil=projectId==='P007';action(wax?'绘蜡 / 重排':stencil?'排版 / 刮浆':'绞扎 / 重排',wax?'按住布面绘出防染蜡线':stencil?'点击布面安排防染版位':'点布面添加防染点',()=>{s.revealed=false;s.dye=0;feedback(config().guide);});action('浸染一遍',wax?'绘蜡后浸染':'也可在布面长按',()=>{s.dye=clamp(s.dye+.34);meter(s.dye,'浸染逐渐加深');},!(wax?s.strokes.length:s.knots.length)||s.revealed);action(wax?'脱蜡显纹':stencil?'揭版显纹':'拆线显纹','保留防染处的浅色',()=>{s.revealed=true;s.finished=true;feedback('浅色纹样已从染色布面中显现。');},s.dye<.65);}
    if(type==='basket'){action('横向穿篾','向右拖动也可',()=>{if(s.strips.length%2===0)s.strips.push('h');else feedback('下一根需要纵向穿入。');});action('纵向挑篾','向下拖动也可',()=>{if(s.strips.length%2===1)s.strips.push('v');else feedback('先穿一根横篾。');});action('压实收边','至少交错 6 根篾',()=>{s.finished=true;feedback('竹篾已交错压实，编织草稿完成。');},s.strips.length<6);}
    if(type==='paper'){action('搅浆一遍','也可在浆槽画圈',()=>{s.mix=clamp(s.mix+.25);meter(s.mix,'纤维分散中');},s.lifted);action('捞起纸帘','也可向上拖动',()=>{s.lifted=true;feedback('湿纸已随纸帘抬起，长按纸面压水。');},s.mix<.35||s.lifted);action('压水一遍','也可长按湿纸',()=>{s.water=clamp(s.water-.34);s.finished=s.water<.05;meter(1-s.water,'脱水进度');},!s.lifted||s.finished);}
    if(type==='cut'){action(s.cutsOpen?'重新折叠':'展开剪纸','观察四向对称',()=>{s.cutsOpen=!s.cutsOpen;feedback(s.cutsOpen?'纹样已沿折叠轴展开。继续刻画仍会形成对称剪口。':'折叠线已显示，沿折线继续剪。');},!s.strokes.length);action('细剪口','减小手势笔宽',()=>{s.size=Math.max(3,s.size-4);renderSettings();});action('完成剪纸','保留你的剪口',()=>{s.finished=true;s.cutsOpen=true;},!s.strokes.length);}
    if(type==='carve'){action('细刀','适合线条刻画',()=>{s.size=5;renderSettings();});action('宽刀','适合去除大片材料',()=>{s.size=18;renderSettings();});action('磨光收尾','让刻痕边缘显现',()=>{s.finished=true;feedback('刻痕保留，表面已完成简化磨光。');},!s.strokes.length);}
    if(type==='join'){action('旋转木件','R · 每次旋转 90°',()=>{s.pieces[s.selectedPiece].rot+=90;});action('选择下一件','按 1、2、3 也可',()=>{s.selectedPiece=(s.selectedPiece+1)%3;});action('试合榫卯','回车 · 位置和方向需对准',fitPiece);}
    if(type==='enamel'){action('掐丝分格','先建立铜丝轮廓',()=>{s.wires=true;feedback('铜丝隔区已建立，选择釉色后点入各格。');},s.wires);action('烧蓝','至少点入 4 个隔区',()=>{s.finished=true;feedback('釉色已完成简化烧成，可继续磨光。');},Object.keys(s.cells).length<4);action('磨光','显出釉面光泽',()=>{s.gloss=1;feedback('表面已磨平，铜丝与釉色一同显现。');},!s.finished);}
    if(type==='metal'){action(s.mode==='gem'?'切换花丝':'切换镶嵌','拖出细丝 / 点放宝石',()=>{s.mode=s.mode==='gem'?'draw':'gem';feedback(s.mode==='gem'?'点击饰面，镶入所选颜色的宝石。':'按住拖动，构成花丝线条。');});action('细丝','工具设置中也可调节',()=>{s.size=6;renderSettings();});action('焊接定形','保留花丝与镶嵌',()=>{s.finished=true;},!s.strokes.length&&!s.gems.length);}
    if(type==='forge'){action('加热一程','也可长按左侧炉火',()=>{s.heat=clamp(s.heat+.35);meter(s.heat,'受热程度');});action('落锤一下','也可点击金片',()=>hammer(),s.heat<.2);action('冷却定形','至少锻打 6 次',()=>{s.finished=true;s.heat=0;feedback('金片已冷却定形，展宽和厚度变化已保留。');},s.strikes<6);}
    if(type==='lacquer'){action('髹漆','在胎面来回拖刷',()=>{s.mode='draw';s.finished=false;});action('模拟荫干一层','刷涂覆盖需达到 50%',()=>{s.layers++;s.coverage=[];feedback(`第 ${s.layers} 层已模拟荫干。可再髹一层，或切换磨光。`);},s.coverage.length<60);action('磨光','切换后在漆面拖擦',()=>{s.mode='polish';feedback('在已干漆面拖擦，光泽会逐渐增加。');},s.layers<1);}
  }
  function renderSettings(){
    const s=state(),type=config().type;
    const colorSetting=['dye','cut','metal','enamel','lacquer'].includes(type)?`<label>材料色 / 印记色<div class="lab-colors">${colors.map(c=>`<button type="button" data-lab-color="${c}" style="--color:${c}" aria-label="选择颜色 ${c}" aria-pressed="${s.color===c}"></button>`).join('')}</div></label>`:'';
    const sizeSetting=['dye','cut','carve','metal','lacquer'].includes(type)?`<label>工具宽度 <output>${Math.round(s.size)}</output><input id="labSize" type="range" min="3" max="36" value="${s.size}" aria-label="工具宽度"></label>`:'';
    settings.innerHTML=colorSetting+sizeSetting;
    settings.querySelectorAll('[data-lab-color]').forEach(b=>b.addEventListener('click',()=>{s.color=b.dataset.labColor;renderSettings();save();}));
    byId('labSize')?.addEventListener('input',e=>{s.size=Number(e.target.value);settings.querySelector('output').textContent=Math.round(s.size);save();});
    if(category==='纺织染整'){const b=document.createElement('button');b.type='button';b.className='lab-subtool';b.textContent='进入织绣动作 →';b.addEventListener('click',()=>{legacy=true;window.CraftBench.open('weave');decorateSource();const back=document.createElement('button');back.type='button';back.className='lab-subtool';back.textContent='← 返回染整动作';back.addEventListener('click',()=>openCategory(category));settings.appendChild(back);});settings.appendChild(b);}
  }
  function decorateSource(){
    const p=DATA.projects.find(p=>p.id===projectId);if(!p)return;
    byId('techniqueTags').replaceChildren();p.techniques.forEach(t=>{const span=document.createElement('span');span.textContent=t;byId('techniqueTags').appendChild(span);});
    byId('sourceProcess').replaceChildren();p.process.forEach(step=>{const li=document.createElement('li');li.textContent=step.action;li.title=step.description;byId('sourceProcess').appendChild(li);});
    byId('sourceProcess').hidden=!p.process.length;
    byId('craftContext').textContent=`${p.name}：${p.techniques.join('、')}。${p.process.length?'工序线索见上方。':'此项目尚未收录完整工序；装置演示同大类的代表动作。'}`;
    byId('craftSource').href=p.sourceUrl;byId('craftSource').textContent='查阅这项技艺的资料 ↗';
    const related=byId('relatedCrafts');related.replaceChildren();DATA.projects.filter(p=>p.techniqueCategory===category).forEach(p=>{const a=document.createElement('a');a.href=`map.html?project=${p.id}`;a.textContent=`${p.name} · ${p.province}`;related.appendChild(a);});
  }
  function openCategory(name,id){
    document.dispatchEvent(new Event('atlas-station-changing'));
    cancelAnimationFrame(holdFrame);pointers.clear();pointer=null;pinch=null;cursor=null;category=name;
    selection=catalog.categories.find(c=>c.name===name);projectId=selection.projects.some(p=>p.id===id)?id:selection.projects[0].id;
    document.body.dataset.craftProject=projectId;
    const cfg=config();
    document.querySelectorAll('[data-category]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.category===name)));
    document.body.dataset.station=cfg.type||cfg.legacy;document.body.dataset.techniqueCategory=name;
    legacy=Boolean(cfg.legacy);
    if(legacy)window.CraftBench.open(cfg.legacy,projectId);else {window.CraftBench.pause();state();renderSettings();byId('toolEyebrow').textContent=`${name} / 手势装置`;byId('toolTitle').textContent=cfg.title;byId('resultTitle').textContent=`我的${name}草稿`;byId('interactionGuide').textContent=cfg.guide;stage.setAttribute('aria-label',`${cfg.title}交互区`);draw();feedback(cfg.guide);}
    const select=byId('craftProject');select.replaceChildren();selection=catalog.categories.find(c=>c.name===name);
    selection.projects.forEach(p=>{const option=document.createElement('option');option.value=p.id;option.textContent=p.name;select.appendChild(option);});
    select.value=projectId;decorateSource();meter(0,'等待落手');save();
  }
  function pos(event){const node=stage.querySelector('svg');const p=new DOMPoint(event.clientX,event.clientY).matrixTransform(node.getScreenCTM().inverse());return {x:p.x,y:p.y};}
  const inside=p=>p.x>=250&&p.x<=650&&p.y>=160&&p.y<=470;
  function hammer(){const s=state();if(s.heat<.2){feedback('金片受热不足，先长按炉火再落锤。');return;}s.strikes=Math.min(24,s.strikes+1);s.heat=clamp(s.heat-.1);s.finished=false;meter(s.heat,'受热程度');stage.classList.remove('hammer-hit');void stage.offsetWidth;stage.classList.add('hammer-hit');feedback(`第 ${s.strikes} 次有效锻打，金片正在展宽、变薄。`);}
  function beginHold(event,p){
    const s=state(),type=config().type,start=performance.now();let last=start;
    const frame=now=>{if(!pointer)return;const delta=Math.min(.05,(now-last)/1000);last=now;
      if(type==='dye'&&projectId!=='P009'&&s.knots.length&&!s.revealed&&inside(p)){s.dye=clamp(s.dye+delta*.36);meter(s.dye,'长按浸染');}
      if(type==='paper'&&s.lifted&&inside(p)){s.water=clamp(s.water-delta*.4);s.finished=s.water<.02;meter(1-s.water,'长按压水');}
      if(type==='forge'&&p.x<220){s.heat=clamp(s.heat+delta*.55);meter(s.heat,'炉中加热');}
      if(now-start>230)draw();holdFrame=requestAnimationFrame(frame);};holdFrame=requestAnimationFrame(frame);
  }
  function labDown(event){
    if(legacy||event.button!==0)return;event.preventDefault();const p=pos(event),s=state(),type=config().type;
    pointers.set(event.pointerId,p);if(!event.camera)stage.setPointerCapture(event.pointerId);
    if(pointers.size===2){cancelAnimationFrame(holdFrame);const points=[...pointers.values()];pinch={distance:Math.hypot(points[0].x-points[1].x,points[0].y-points[1].y),size:s.size};byId('gestureLabel').textContent='双指捏合 · 调整工具宽度';return;}
    checkpoint();pointer={start:p,last:p,moved:false,id:event.pointerId,startTime:performance.now()};
    if(type==='dye'&&projectId==='P009'&&!s.revealed&&inside(p)){s.strokes.push({color:s.color,size:s.size,points:[p,{x:p.x+.1,y:p.y+.1}]});pointer.stroke=s.strokes.at(-1);s.finished=false;}
    if(type==='join'){const i=event.target.closest('[data-piece]')?.dataset.piece;if(i===undefined){pointer=null;return;}s.selectedPiece=Number(i);if(s.pieces[i].locked){pointer=null;return;}pointer.offset={x:p.x-s.pieces[i].x,y:p.y-s.pieces[i].y};}
    if(['cut','carve','metal','lacquer'].includes(type)&&inside(p)&&!(type==='metal'&&s.mode==='gem')&&!(type==='lacquer'&&s.mode==='polish')){
      s.strokes.push({color:s.color,size:s.size*(event.pointerType==='pen'?Math.max(.25,event.pressure)*1.5:1),points:[p,{x:p.x+.1,y:p.y+.1}]});pointer.stroke=s.strokes.at(-1);s.finished=false;
    }
    if(type==='enamel'&&s.wires){const cell=event.target.closest('[data-cell]')?.dataset.cell;if(cell!==undefined){s.cells[cell]=s.color;s.finished=false;meter(Object.keys(s.cells).length/12,'点蓝填色');}}
    if(type==='metal'&&s.mode==='gem'&&inside(p))s.gems.push({...p,color:s.color});
    if(type==='forge'&&p.x>=220){const half=90+s.strikes*7;if(Math.abs(p.x-450)<half+20&&p.y>=265&&p.y<=410)hammer();else feedback('把锤落在金片表面，材料才会展宽。');}
    if((type==='dye'&&s.knots.length)||(type==='paper'&&s.lifted)||type==='forge')beginHold(event,p);
    byId('gestureLabel').textContent=event.pointerType==='pen'?'压感笔 · 笔压控制线宽':'按住拖动 / 长按';draw();
  }
  stage.addEventListener('pointerdown',labDown);
  function labMove(event){
    if(legacy)return;const p=pos(event),s=state(),type=config().type;cursor=p;
    if(pointers.has(event.pointerId))pointers.set(event.pointerId,p);
    if(pinch&&pointers.size===2){const points=[...pointers.values()];const d=Math.hypot(points[0].x-points[1].x,points[0].y-points[1].y);s.size=clamp(pinch.size*d/Math.max(1,pinch.distance),3,36);const input=byId('labSize');if(input){input.value=s.size;settings.querySelector('output').textContent=Math.round(s.size);}meter((s.size-3)/33,'双指调整工具');return;}
    if(!pointer||pointer.id!==event.pointerId)return;const distance=Math.hypot(p.x-pointer.start.x,p.y-pointer.start.y);pointer.moved ||=distance>8;
    const travel=Math.hypot(p.x-pointer.last.x,p.y-pointer.last.y);
    if(pointer.stroke&&inside(p)&&pointer.stroke.points.length<1200){pointer.stroke.points.push(p);meter(Math.min(1,travel/30),'拖动留痕');}
    if(type==='paper'&&!s.lifted){s.mix=clamp(s.mix+travel/2000);meter(s.mix,'纤维分散');if(pointer.start.y-p.y>130&&s.mix>=.35){s.lifted=true;feedback('纸帘已抬起。松手后长按湿纸压水。');}}
    if(type==='join'&&pointer.offset){const piece=s.pieces[s.selectedPiece];piece.x=p.x-pointer.offset.x;piece.y=p.y-pointer.offset.y;meter(1-Math.hypot(piece.x-targets()[s.selectedPiece].x,piece.y-targets()[s.selectedPiece].y)/500,'向榫槽对齐');}
    if(type==='lacquer'&&inside(p)){if(s.mode==='polish'&&s.layers){s.gloss=clamp(s.gloss+travel/3000);s.finished=s.gloss>.8;meter(s.gloss,'来回磨光');}else{const cells=new Set(s.coverage);for(let r=0;r<10;r++)for(let c=0;c<12;c++)if(Math.hypot(266+c*32-p.x,175+r*29-p.y)<s.size*2)cells.add(r*12+c);s.coverage=[...cells];meter(s.coverage.length/120,'刷涂覆盖');}}
    pointer.last=p;draw();
  }
  stage.addEventListener('pointermove',labMove);
  function release(event,cancelled=false){
    if(legacy)return;const hadPinch=Boolean(pinch);pointers.delete(event.pointerId);if(pointers.size<2)pinch=null;
    if(!pointer)return;cancelAnimationFrame(holdFrame);const p=pos(event),s=state(),type=config().type;
    if(!cancelled&&!hadPinch){
      if(type==='dye'&&projectId!=='P009'&&!pointer.moved&&performance.now()-pointer.startTime<(event.camera?650:280)&&!s.revealed&&inside(p)){s.knots.push({...p,r:s.size});feedback(projectId==='P007'?'已安排一处防染版位，可继续排版后浸染。':'已扎下一处防染点。继续点布面，或长按浸染。');}
      if(type==='basket'&&pointer.moved){const dx=p.x-pointer.start.x,dy=p.y-pointer.start.y,dir=Math.abs(dx)>Math.abs(dy)?'h':'v',need=s.strips.length%2===0?'h':'v';if(Math.max(Math.abs(dx),Math.abs(dy))>100&&dir===need&&s.strips.length<24){s.strips.push(dir);meter(s.strips.length/24,`已织入 ${s.strips.length} 根竹篾`);}else feedback(`下一根需要${need==='h'?'横向':'纵向'}拖动穿入。`);}
      if(type==='join'&&pointer.offset)fitPiece();
    }
    pointer=null;cursor=null;if(!event.camera&&stage.hasPointerCapture(event.pointerId))stage.releasePointerCapture(event.pointerId);save();draw();
  }
  stage.addEventListener('pointerup',e=>release(e));stage.addEventListener('pointercancel',e=>release(e,true));
  stage.addEventListener('atlas-hand-input',({detail})=>{
    if(legacy)return;const event={...detail,preventDefault(){}};
    if(detail.phase==='down')labDown(event);else if(detail.phase==='move')labMove(event);else release(event,detail.phase==='cancel');
  });
  byId('craftProject').addEventListener('change',e=>openCategory(category,e.target.value));
  document.addEventListener('craft-bench-rendered',()=>{if(legacy&&catalog&&projectId)decorateSource();});
  byId('resetCraft').addEventListener('click',()=>{if(legacy)return;saved[projectId]=fresh();renderSettings();draw();save();feedback('这项技艺的草稿已复位，可重新落手。');});
  byId('undoAction').addEventListener('click',()=>{if(legacy)return;const s=state(),previous=s.history.pop();if(previous){const history=s.history;saved[projectId]={...JSON.parse(previous),history};renderSettings();draw();save();feedback('已撤销上一次手势。');}});
  byId('downloadCraft').addEventListener('click',()=>{if(legacy)return;const url=URL.createObjectURL(new Blob([currentArtwork],{type:'image/svg+xml'}));const a=document.createElement('a');a.href=url;a.download=`材以成器-${category}-我的作品.svg`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
  stage.addEventListener('keydown',event=>{
    if(legacy||event.ctrlKey||event.metaKey||event.target!==stage)return;const s=state();
    if(config().type==='join'){
      if(['1','2','3'].includes(event.key)){s.selectedPiece=Number(event.key)-1;draw();return;}
      const p=s.pieces[s.selectedPiece];if(p.locked)return;
      if(event.key.toLowerCase()==='r'){checkpoint();p.rot+=90;}
      else if(event.key==='Enter'){checkpoint();fitPiece();}
      else if(event.key.startsWith('Arrow')){event.preventDefault();p.x+=event.key==='ArrowLeft'?-10:event.key==='ArrowRight'?10:0;p.y+=event.key==='ArrowUp'?-10:event.key==='ArrowDown'?10:0;}
      else return;draw();save();
    }
  });
  window.CraftLabs={open(id){const p=DATA.projects.find(p=>p.id===id);if(p&&catalog)openCategory(p.techniqueCategory,id);},pause(){cancelAnimationFrame(holdFrame);pointers.clear();pointer=null;pinch=null;legacy=true;window.CraftBench.pause();}};
  window.CraftLabs.ready=fetch('technique-catalog.json').then(response=>{if(!response.ok)throw new Error('分类数据未载入');return response.json();}).then(data=>{
    catalog=data;
    const projectIds=new Set(DATA.projects.map(p=>p.id));if(catalog.categories.some(c=>!stations[c.name]||c.projects.some(p=>!projectIds.has(p.id))))throw new Error('技法分类与图谱不一致');
    const tabs=document.querySelector('.craft-tabs');tabs.replaceChildren();tabs.setAttribute('aria-label','按数据库技法大类选择装置');
    const heading=document.createElement('p');heading.className='category-nav-heading';heading.textContent='技法大类 · 15 类 / 41 项';tabs.before(heading);
    catalog.categories.forEach((c,i)=>{const b=document.createElement('button');b.type='button';b.dataset.category=c.name;b.innerHTML=`<span>${String(i+1).padStart(2,'0')}</span><b>${c.name}</b><small>${c.projects.length} 项</small>`;b.addEventListener('click',()=>openCategory(c.name));tabs.appendChild(b);});
    let initial='纺织';try{initial=localStorage.getItem('material-craft-category')||initial;}catch{}openCategory(stations[initial]?initial:'纺织');
    document.body.dataset.workshopReady='true';
    window.CraftLabs.pause();
  }).catch(error=>{byId('feedback').textContent=`${error.message}，基础织机、陶轮与木版仍可使用。`;});
})();
