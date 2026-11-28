// Craft surfaces and rendering rules for free marks in the shared atelier.
const step=(title,tool,motion,effect,points,instruction)=>({title,tool,motion,effect,points,instruction});
const ridge=[[340,344],[460,265],[570,324],[662,254]];
const surface=[[355,255],[500,320],[645,380]];
const ring=[[500,205],[642,320],[500,435],[358,320]];
const slots=[[393,320],[500,294],[607,320]];
export const materialExercises={
  P017:{material:'浅色木板 · 顺纹浮雕',shape:'wood',colors:['#e5ba80','#ad7144','#644333'],intent:'沿木纹起刀，压低地子后，山脊才会从板面浮起来。',steps:[
    step('顺纹起线','斜口刀','sweep','line',ridge,'在木板上按住拖动，画出你想刻的轮廓。'),
    step('铲低地子','平铲','sweep','recess',[[345,410],[485,423],[640,405]],'在想压低的地方推铲。拖过的区域会变成较深的背景。'),
    step('修细层次','小圆凿','sweep','highlight',ridge,'沿想强调的边缘拖动，留下亮一些的刀痕。')
  ]},
  P018:{material:'木、砖、石 · 建筑雕饰',shape:'beam',colors:['#b78658','#83543a','#49382d'],intent:'分别雕好梁木、门罩和石窗，最后装回同一座徽派门楼。',steps:[
    step('梁木起线','木雕刀','sweep','line',slots,'在梁木上自由刻线。这段木雕会装在门楼的屋檐下。'),
    {...step('青砖打坯','小凿与木槌','sweep','recess',slots,'点按凿下一个浅点，或按住拖动，沿自己的纹样逐步凿低砖面。'),shape:'brick',material:'青砖门饰 · 颗粒地子',colors:['#899393','#566565','#354645']},
    {...step('石窗掏空','石錾','sweep','hole',slots,'在窗格内按住拖动，可以镂出曲线。沿轮廓画回起点，会掏空围住的部分。'),shape:'window',material:'石窗 · 漏空窗格',colors:['#ccc6b6','#908e84','#53574e']}
  ]},
  P022:{material:'木构斗拱 · 三层承接',shape:'frame',colors:['#c99966','#84563b','#463626'],intent:'把斗、拱和上部横梁依次放进同一座木构模型，观察从下往上的承接。',steps:[
    step('就位坐斗','坐斗','fit','beam',[[536,433]],'把左边的坐斗拖到柱顶附近。横向位置可微调。'),
    step('叠入横拱','横拱','fit','beam',[[536,380]],'把左边的横拱拖到木构中，观察它如何承托上层。'),
    step('架上横梁','横梁','fit','beam',[[536,323]],'把横梁拖到上层，组成你的斗拱。')
  ]},
  P026:{material:'白瓷塑坯 · 衣褶与轮廓',shape:'porcelain',colors:['#faf3e2','#b8a891','#6b6557'],intent:'先捏出人物轮廓，再刻出衣纹，观察白坯上柔和的起伏。',steps:[
    step('捏塑轮廓','手指','sweep','model',[[450,280],[550,280],[409,383],[591,383]],'在坯面按住拖动，让你修过的地方出现柔和起伏。'),
    step('刻出衣纹','修坯针','sweep','fold',[[460,348],[500,380],[540,348]],'在白坯上拖出你自己的衣纹。'),
    step('修整白坯','小刮片','sweep','highlight',[[441,410],[500,430],[559,410]],'拖过想修亮的位置，留下一带较平顺的坯面。')
  ]},
  P028:{material:'双色寿山石 · 薄意石坯',shape:'amber',colors:['#e5bc83','#ad744b','#614134'],intent:'先读石料的色带，再在原有材色上安排浅刻，保留天然色层。',steps:[
    step('相石认色','相石笔','tap','guide',[[359,333],[499,280],[625,353]],'点你想保留的石色。选的位置会在作品里留下淡淡的色泽。'),
    step('沿色浅开','小平刀','sweep','recess',[[372,377],[508,342],[621,386]],'按住拖动，推开你想削去的浅层，露出下面的暖色。'),
    step('薄意细刻','细刻刀','sweep','line',[[378,319],[499,288],[616,343]],'在石坯上画自己的纹样。你的路线会变成细刻线。')
  ]},
  P029:{material:'青田石 · 镂空山石',shape:'jadeRock',colors:['#c6c9a0','#788b76','#415c4d'],intent:'选自己的落錾位置，做出凹穴、镂孔与磨亮的石面。',steps:[
    step('定位开穴','小石錾','sweep','recess',slots,'点按凿出浅穴，也可以按住拖动，沿石纹刻出连贯的浅槽。'),
    step('逐处镂通','细錾','sweep','hole',slots,'点按可开小孔，拖动可镂出曲线。画回起点后松手，可掏空围住的形状。'),
    step('修净孔缘','小磨头','sweep','highlight',[[366,342],[478,332],[633,343]],'沿想修亮的孔缘或石面拖动磨头。')
  ]},
  P030:{material:'青白玉璧坯 · 研磨示意',shape:'jadeDisc',colors:['#d6dfba','#95ad8f','#496d58'],intent:'围绕圆璧轮廓磨削，再开孔与推光，比较磨痕和光带。',steps:[
    step('循圆磨形','圆磨头','sweep','recess',ring,'在圆璧上拖动磨头，留下你选择的研磨路径。'),
    step('琢开内孔','管钻','tap','hole',[[500,319]],'在玉璧中间一带点选孔位，轻微偏移也可。'),
    step('盘面推光','细磨垫','sweep','highlight',ring,'拖过你想磨亮的玉面，让光泽沿路径出现。')
  ]},
  P035:{material:'藏刀锻坯 · 刀身局部',shape:'blade',colors:['#bf9a7c','#807d72','#4a4a45'],intent:'观察热坯经分区落锤后逐段延展，再修出刃线。',steps:[
    step('移坯上砧','长钳','fit','heat',[[545,315]],'把左边的热坯拖到砧面中间，松手放下。'),
    step('逐段锻打','锻锤','tap','dent',[[375,320],[500,320],[625,320]],'在你想延展的坯面点按落锤，保留锤痕。'),
    step('细修刃线','修整磨石','sweep','line',[[385,362],[510,356],[632,337]],'沿你想修整的刀身位置拖动，留下一道细亮的刃线。')
  ]},
  P037:{material:'深色漆盘 · 螺钿花纹',shape:'tray',colors:['#5c483e','#302d29','#1f2320'],intent:'先在漆地定出花纹，再嵌入带有冷暖光泽的螺片。',steps:[
    step('漆地起稿','细线笔','sweep','guide',slots,'在漆盘上拖出你的花枝或曲线。'),
    step('嵌入螺片','镊子','tap','inlay',slots,'想放哪儿就点哪儿，让螺片拼成你的图案。'),
    step('磨平饰面','细磨垫','sweep','highlight',[[385,370],[500,362],[614,370]],'拖过你想磨亮的区域，看看漆面与螺片的不同光泽。')
  ]},
  P038:{material:'泥胎与布壳 · 脱胎漆器',shape:'shell',colors:['#b98d6c','#865c42','#523d33'],intent:'在胎体上裱布，再把胎模与外壳分离，观察薄壳怎样保留器形。',steps:[
    step('裱布贴胎','布片与刮板','sweep','cloth',[[388,270],[500,295],[612,270]],'在胎体上拖动，把布片贴到你选的位置。'),
    step('分离胎模','提模','lift','release',[[500,345]],'从碗面任一处向上提，移走胎模，留下你的布壳。'),
    step('修整薄壳','修缘片','sweep','highlight',[[360,295],[500,332],[640,295]],'拖过想修整的壳口，观察布壳留下的边线。')
  ]},
  P039:{material:'朱漆叠层 · 雕漆坯',shape:'red',colors:['#bf5140','#7b302b','#552721'],intent:'先积出漆层，再在厚漆上雕纹，观察截面逐层显露。',steps:[
    step('积厚漆层','漆刷','sweep','layer',surface,'用漆刷涂过你想加厚的漆面。'),
    step('雕出纹样','雕漆刀','sweep','recess',slots,'在红漆面上刻自己的纹样，刀路会露出较深的漆色。'),
    step('修细棱线','修边刀','sweep','line',[[376,375],[500,360],[624,375]],'沿你想修细的纹边拖动，留下较细的层线。')
  ]},
  P040:{material:'推光漆屏 · 黑漆描金',shape:'screen',colors:['#52483e','#292b27','#1c2320'],intent:'在深色漆屏上留金线，再推磨漆地，观察光泽从局部出现。',steps:[
    step('勾出金线','描金笔','sweep','gold',ridge,'在漆屏上自由画金线，线条跟着你的手走。'),
    step('缓推漆地','推光垫','sweep','highlight',[[365,410],[505,415],[638,400]],'在想磨亮的位置来回推擦，拖过的地方会留光。'),
    step('移光观面','观光','sweep','gloss',[[385,245],[500,310],[617,372]],'选一个想强调的区域拖出光带，完成你的描金漆屏。')
  ]}
};

const outlines={
  wood:'M220 171H764L801 204V443L773 472H226L196 446V198Z',
  beam:'M210 228H790V270L759 282V380L790 401V433H210V400L239 380V280L210 264Z',
  brick:'M230 193H770V443H230Z',
  window:'M251 204Q500 134 749 204V442H251Z',
  porcelain:'M447 206C420 130 472 111 500 118C560 111 579 167 553 207C619 247 616 341 694 451Q500 511 306 451C384 341 381 247 447 206Z',
  amber:'M265 381Q206 343 251 259L369 174Q442 156 529 193L670 165Q767 202 750 303L714 425Q653 493 489 466L336 482Z',
  jadeRock:'M206 394Q214 285 295 244L342 209L404 218L480 160Q548 174 565 208L632 195Q707 219 770 302L785 399Q758 470 677 472L316 460Z',
  jadeDisc:'M500 150A170 170 0 1 1 499.99 150Z',
  blade:'M245 272H616Q717 270 758 250Q717 354 620 374L245 391L217 366V299Z',
  tray:'M500 151C705 151 796 217 796 319C796 429 670 475 500 475C330 475 204 429 204 319C204 217 295 151 500 151Z',
  shell:'M268 265Q500 164 732 265Q713 438 571 474H429Q287 438 268 265Z',
  red:'M242 168H758L785 197V443L750 472H250L215 443V197Z',
  screen:'M255 454V211L272 182H728L745 211V454H708V430H292V454Z'
};

export function currentMaterial(recipe,phase){
  const step=recipe.steps[phase];
  return {shape:step.shape||recipe.shape,colors:step.colors||recipe.colors,material:step.material||recipe.material,step};
}

function bodyPath(shape,draft){
  const path=new Path2D();
  const count=draft.marks[shape==='blade'?1:0].length;
  const width=shape==='porcelain'||shape==='blade'?.84+Math.min(count,4)*.04:1;
  path.addPath(new Path2D(outlines[shape]),new DOMMatrix([width,0,0,1,500*(1-width),0]));
  return path;
}

export function materialContains(ctx,recipe,draft,point,from=point){
  const {shape,step}=currentMaterial(recipe,draft.phase);
  if(step.motion==='fit'){
    const anchor=draft.marks[draft.phase][0]?.[0]||{x:154,y:315};
    return Math.hypot(point.x-anchor.x,point.y-anchor.y)<76;
  }
  const path=bodyPath(shape,draft);
  if(!ctx.isPointInPath(path,point.x,point.y))return false;
  if(step.effect!=='hole')return true;
  const radius=shape==='jadeDisc'?58:28;
  const dx=point.x-from.x,dy=point.y-from.y,segments=Math.max(1,Math.ceil(Math.hypot(dx,dy)/12));
  for(let s=1;s<=segments;s++){
    const x=from.x+dx*s/segments,y=from.y+dy*s/segments;
    for(let i=0;i<8;i++){
      const angle=i*Math.PI/4;
      if(!ctx.isPointInPath(path,x+radius*Math.cos(angle),y+radius*Math.sin(angle)))return false;
    }
  }
  return true;
}

export function placeMaterial(recipe,draft,from,to){
  const {shape,step}=currentMaterial(recipe,draft.phase);
  if(step.motion==='lift'){
    if(from.y-to.y<90||Math.abs(from.x-to.x)>160)return false;
    draft.marks[draft.phase]=[[from]];
  }else{
    if(to.x<325||to.x>755||to.y<150||to.y>500)return false;
    if(shape==='frame'&&(Math.hypot(to.x-536,to.y-step.points[0][1])>65||draft.phase>0&&!draft.marks[draft.phase-1].length))return false;
    const x=shape==='frame'?536:to.x;
    draft.marks[draft.phase]=[[{x,y:step.points[0][1]}]];
  }
  return true;
}

export function normalizeMaterialMarks(recipe,marks){
  return recipe.steps.map((step,index)=>Array.isArray(marks?.[index])?marks[index].slice(0,80).map(mark=>{
    // Former drafts stored the index of a guide point. Keep that mark at its original position.
    if(Number.isInteger(mark)&&step.points[mark]){
      const [x,y]=step.points[mark];return [{x,y}];
    }
    return Array.isArray(mark)?mark.slice(0,180).filter(p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=80&&p.x<=920&&p.y>=80&&p.y<=545):[];
  }).filter(line=>line.length):[]);
}

function stroke(ctx,line,color,width){
  const first=line[0];
  ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=color;ctx.lineWidth=width;
  ctx.beginPath();ctx.moveTo(first.x,first.y);
  if(line.length===1)ctx.lineTo(first.x+.1,first.y);
  else for(let i=1;i<line.length;i++)ctx.lineTo(line[i].x,line[i].y);
  ctx.stroke();
}

let holeLayer;
function holeCut(line,shape){
  const first=line[0],last=line.at(-1),path=new Path2D();
  if(line.length===1){path.arc(first.x,first.y,shape==='jadeDisc'?54:24,0,Math.PI*2);return {path,width:0};}
  let area=0;
  path.moveTo(first.x,first.y);
  for(let i=1;i<line.length;i++){
    const a=line[i-1],b=line[i];
    path.lineTo(b.x,b.y);area+=(a.x-first.x)*(b.y-first.y)-(a.y-first.y)*(b.x-first.x);
  }
  if(line.length>=4&&Math.hypot(last.x-first.x,last.y-first.y)<=18&&Math.abs(area)>650){
    path.closePath();return {path,width:0};
  }
  return {path,width:21};
}

export function drawMaterial(ctx,recipe,draft,drag,woodGrain,finished=false){
  const {shape,colors,step}=currentMaterial(recipe,draft.phase);
  const [light,mid,dark]=colors;
  const marks=recipe.steps.flatMap((item,phase)=>(item.shape||recipe.shape)===shape?
    draft.marks[phase].map(line=>({effect:item.effect,line})):[]);
  const ellipse=(x,y,rx,ry)=>{ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);};
  const plank=(x,y,w,h)=>{const g=ctx.createLinearGradient(x,y-h/2,x,y+h/2);g.addColorStop(0,light);g.addColorStop(1,mid);ctx.fillStyle=g;ctx.strokeStyle=dark;ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(x-w/2,y-h/2,w,h,8);ctx.fill();ctx.stroke();};
  ctx.save();
  if(!finished){
    ctx.fillStyle='#e8e2d0';ctx.beginPath();ctx.roundRect(82,86,836,456,22);ctx.fill();
    ctx.strokeStyle='#a59a80';ctx.lineWidth=1;ctx.stroke();
  }
  const shadow=ctx.createRadialGradient(510,485,8,510,485,330);
  shadow.addColorStop(0,'#48453740');shadow.addColorStop(1,'#48453700');ctx.fillStyle=shadow;ellipse(510,485,355,43);ctx.fill();
  if(shape==='frame'){
    plank(536,495,63,85);
    draft.marks.forEach((stage,i)=>{
      const piece=stage[0]?.[0];if(piece){const y=[433,380,323][i];ctx.save();if(i<2){ctx.beginPath();ctx.moveTo(piece.x-[64,130][i],y-31);ctx.lineTo(piece.x+[64,130][i],y-31);ctx.lineTo(piece.x+[42,100][i],y+31);ctx.lineTo(piece.x-[42,100][i],y+31);ctx.closePath();ctx.clip();}plank(piece.x,y,[128,260,371][i],62);if(woodGrain?.naturalWidth){ctx.globalAlpha=.3;ctx.drawImage(woodGrain,piece.x-[64,130,186][i],y-31,[128,260,371][i],62);}ctx.restore();}
    });
  }else{
    const body=bodyPath(shape,draft),output=ctx;
    const cuttable=recipe.steps.some(item=>item.effect==='hole'&&(item.shape||recipe.shape)===shape);
    const holes=marks.filter(mark=>mark.effect==='hole').map(({line})=>holeCut(line,shape));
    if(cuttable){
      if(!holeLayer){holeLayer=document.createElement('canvas');holeLayer.width=1000;holeLayer.height=620;}
      ctx=holeLayer.getContext('2d');ctx.clearRect(0,0,1000,620);ctx.save();
    }
    ctx.save();ctx.translate(0,13+(shape==='red'?Math.min(5,draft.marks[0].length)*3:0));ctx.fillStyle=dark;ctx.fill(body);ctx.restore();
    ctx.save();ctx.clip(body);
    const sheen=ctx.createLinearGradient(208,158,756,492);
    sheen.addColorStop(0,light);sheen.addColorStop(.52,mid);sheen.addColorStop(.72,light);sheen.addColorStop(1,dark);
    ctx.fillStyle=sheen;ctx.fillRect(190,110,627,405);
    if(['wood','beam'].includes(shape)&&woodGrain?.naturalWidth){
      ctx.save();ctx.globalAlpha=.36;ctx.drawImage(woodGrain,190,150,640,345);ctx.restore();
    }
    if(['amber','jadeRock','jadeDisc','brick','window'].includes(shape)){
      for(let i=0;i<165;i++){
        ctx.fillStyle=i%3?'#f8efca24':'#28282020';ellipse(205+(i*131)%620,155+(i*67)%329,2+i%11,i%3+1);ctx.fill();
      }
      if(shape==='amber'||shape==='jadeRock'){
        ctx.fillStyle=shape==='amber'?'#d8904260':'#4f715269';
        ctx.fill(new Path2D('M190 410Q333 268 458 329T828 221V434Q585 472 440 410T190 517Z'));
      }
    }
    if(shape==='shell'){
      const released=draft.marks[1].length>0;
      ctx.fillStyle=released?'#3b322d':'#99715b';ellipse(500,263,232,65);ctx.fill();
      ctx.strokeStyle=released?'#dfc3a2':'#ddaf83';ctx.lineWidth=released?11:6;ctx.stroke();
    }
    if(shape==='tray'||shape==='red'||shape==='screen'){
      ctx.strokeStyle=shape==='red'?'#ed88705a':'#d5ae7260';ctx.lineWidth=4;
      if(shape==='tray')ellipse(500,319,264,131);
      else{ctx.beginPath();ctx.roundRect(280,213,440,210,12);}
      ctx.stroke();
    }
    const depth=marks.filter(mark=>['recess','dent','model','layer','cloth','guide','heat'].includes(mark.effect));
    const details=marks.filter(mark=>!depth.includes(mark));
    for(const {effect,line} of [...depth,...details]){
      const {x,y}=line[0];
      if(effect==='hole'||effect==='release')continue;
      if(effect==='inlay'){
        const shell=ctx.createLinearGradient(x-25,y,x+25,y+10);shell.addColorStop(0,'#82b0b7');shell.addColorStop(.5,'#f5ebd4');shell.addColorStop(1,'#bd9db0');
        ctx.fillStyle=shell;ctx.beginPath();ctx.ellipse(x,y,24,12,-.42,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#faf1d880';ctx.lineWidth=1.2;ctx.stroke();
      }else if(effect==='guide'&&shape==='amber'){
        const tint=ctx.createRadialGradient(x,y,0,x,y,77);tint.addColorStop(0,'#ffda9a80');tint.addColorStop(1,'#ffda9a00');
        ctx.fillStyle=tint;ellipse(x,y,77,77);ctx.fill();
      }else if(effect==='recess'||effect==='dent'){
        const width=line.length>1&&(shape==='brick'||shape==='jadeRock')?25:effect==='dent'?31:37;
        stroke(ctx,line,dark+'74',width);
        ctx.save();ctx.translate(0,-3);stroke(ctx,line,mid+'d9',width-8);ctx.restore();
      }else if(effect==='cloth'||effect==='model'||effect==='layer'||effect==='heat'){
        stroke(ctx,line,effect==='heat'?'#ef975e90':effect==='cloth'?'#dfc19da8':light+'aa',effect==='cloth'?43:38);
      }else if(effect==='line'||effect==='fold'||effect==='gold'){
        ctx.save();ctx.translate(0,2.2);stroke(ctx,line,effect==='gold'?'#5f4234':light+'b5',5.5);ctx.restore();
        stroke(ctx,line,effect==='gold'?'#edc676':dark,shape==='amber'?3.3:4.6);
      }else{
        stroke(ctx,line,light+'68',effect==='gloss'?32:effect==='highlight'?19:5);
      }
    }
    ctx.restore();
    ctx.strokeStyle=dark;ctx.lineWidth=2;ctx.stroke(body);
    if(holes.length){
      ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=dark;
      for(const {path,width} of holes){ctx.lineWidth=width+4;ctx.stroke(path);}
      // Erase only the material layer, so intersecting cuts join and the backing stays visible.
      ctx.globalCompositeOperation='destination-out';ctx.strokeStyle=ctx.fillStyle='#000';
      for(const {path,width} of holes){
        if(width){ctx.lineWidth=width;ctx.stroke(path);}
        else ctx.fill(path,'evenodd');
      }
    }
    if(cuttable){ctx.restore();ctx=output;ctx.drawImage(holeLayer,0,0);}
  }
  if(!finished&&step.motion==='fit'){
    const piece=drag?.last||draft.marks[draft.phase][0]?.[0]||{x:154,y:315};
    if(drag||!draft.marks[draft.phase].length)plank(piece.x,piece.y,drag&&shape==='frame'?[128,260,371][draft.phase]:92,47);
    if(shape==='frame'){const y=step.points[0][1];ctx.save();ctx.setLineDash([8,6]);ctx.strokeStyle='#4c7955';ctx.lineWidth=3;ctx.strokeRect(536-[64,130,186][draft.phase],y-31,[128,260,371][draft.phase],62);ctx.beginPath();ctx.moveTo(210,315);ctx.lineTo(500,y);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle='#385c44';ctx.font='22px KaiTi,serif';ctx.textAlign='center';ctx.fillText(draft.phase>0&&!draft.marks[draft.phase-1].length?'先装好下面一层，再放这一层':'抓左侧构件 → 拖进虚线槽位 → 松开卡合',500,135);ctx.restore();}
    if(!draft.marks[draft.phase].length){ctx.fillStyle='#575e4c';ctx.textAlign='center';ctx.font='16px sans-serif';ctx.fillText(step.tool,155,373);}
  }
  if(!finished&&shape!=='frame'){
    const lift=step.motion==='lift',a=lift?(draft.marks[draft.phase][0]?.[0]||{x:500,y:350}):{x:step.points[0][0],y:step.points[0][1]};
    ctx.save();ctx.strokeStyle='#4e765a';ctx.fillStyle='#3c6249';ctx.lineWidth=3;ctx.font='22px KaiTi,serif';ctx.textAlign='center';
    ctx.fillText(lift?'抓住碗里的胎模，向上提起 · 外壳留在原位':step.motion==='tap'?'在材料上点按，留下这一步的痕迹':'在材料上按住拖动，松开结束一次操作',500,126);
    ctx.beginPath();ctx.arc(a.x,a.y,24,0,Math.PI*2);ctx.stroke();
    if(lift){ctx.setLineDash([8,7]);ctx.beginPath();ctx.moveTo(a.x,a.y-25);ctx.lineTo(a.x,a.y-145);ctx.stroke();ctx.setLineDash([]);ctx.beginPath();ctx.moveTo(a.x,a.y-145);ctx.lineTo(a.x-12,a.y-125);ctx.lineTo(a.x+12,a.y-125);ctx.closePath();ctx.fill();}
    ctx.restore();
    if(shape==='shell'&&lift&&(drag||draft.marks[draft.phase].length)){
      const delta=drag?Math.max(-180,Math.min(0,drag.last.y-drag.start.y)):-160;
      ctx.save();ctx.globalAlpha=.65;ctx.fillStyle='#b49b7b';ctx.beginPath();ctx.ellipse(500,285+delta,145,42,0,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.moveTo(355,285+delta);ctx.quadraticCurveTo(380,430+delta,500,432+delta);ctx.quadraticCurveTo(620,430+delta,645,285+delta);ctx.fill();ctx.restore();
      ctx.fillStyle='#45674e';ctx.font='18px KaiTi,serif';ctx.textAlign='center';ctx.fillText('上提胎模',500,255+delta);ctx.fillText('布漆薄壳留在原位',500,505);
    }
  }
  if(drag&&step.motion!=='fit'){
    const {x,y}=drag.last;ctx.strokeStyle=dark;ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+21,y-34);ctx.stroke();
    ctx.strokeStyle=mid;ctx.lineWidth=9;ctx.beginPath();ctx.moveTo(x+21,y-34);ctx.lineTo(x+44,y-67);ctx.stroke();
  }
  ctx.restore();
}

export function drawFinishedMaterial(ctx,recipe,draft,woodGrain){
  if(recipe!==materialExercises.P018){
    drawMaterial(ctx,recipe,{...draft,phase:2},null,woodGrain,true);return;
  }
  const rect=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
  const wall=ctx.createLinearGradient(178,202,822,510);
  wall.addColorStop(0,'#d5cec0');wall.addColorStop(.42,'#f6efdb');wall.addColorStop(1,'#e1d9c7');
  const shadow=ctx.createRadialGradient(500,536,25,500,536,410);
  shadow.addColorStop(0,'#4b514b3d');shadow.addColorStop(1,'#4b514b00');
  ctx.fillStyle=shadow;ctx.beginPath();ctx.ellipse(500,536,410,30,0,0,Math.PI*2);ctx.fill();
  rect(175,174,650,344,wall);rect(175,175,650,27,'#b8afa1');
  rect(178,499,644,22,'#a7a194');rect(160,518,680,13,'#827e73');rect(150,531,700,8,'#b7aea0');
  for(let x=180;x<820;x+=80)rect(x,503,1,14,'#817d73');
  for(const x of [193,786]){rect(x,196,21,303,'#c2b6a2');rect(x+3,197,13,300,'#e9deca');}
  rect(224,202,552,94,'#685143');rect(235,209,530,75,'#493c35');
  rect(368,290,264,224,'#8e8171');rect(381,312,238,202,'#554b40');
  rect(398,340,204,174,'#2f3732');
  const door=ctx.createLinearGradient(399,0,600,0);
  door.addColorStop(0,'#634c3a');door.addColorStop(.5,'#926a48');door.addColorStop(1,'#513e31');
  rect(408,349,184,161,door);
  for(let x=430;x<590;x+=23)rect(x,353,1,155,'#44332966');
  rect(498,349,4,161,'#42362c');rect(472,425,9,5,'#c3a16c');rect(519,425,9,5,'#c3a16c');
  rect(397,510,206,9,'#b4ab96');
  for(const x of [231,631]){
    rect(x,348,138,120,'#a9a494');rect(x+7,355,124,107,'#313b36');
  }
  for(let x=247;x<360;x+=17)rect(x,359,4,99,'#817564');
  for(let y=371;y<458;y+=20)rect(240,y,120,3,'#766a5c');
  const fitComponent=(phase,x,y,w,h,sourceX,sourceY,sourceW,sourceH)=>{
    ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
    ctx.translate(x,y);ctx.scale(w/sourceW,h/sourceH);ctx.translate(-sourceX,-sourceY);
    drawMaterial(ctx,recipe,{...draft,phase},null,woodGrain,true);ctx.restore();
  };
  fitComponent(0,235,208,530,77,207,225,586,224);
  fitComponent(1,351,287,298,65,227,189,546,270);
  fitComponent(2,638,355,124,107,247,166,506,291);
  rect(344,284,312,5,'#6b6961');rect(343,350,314,7,'#777568');
  const eaves=new Path2D('M139 176Q189 168 220 126Q349 137 500 116Q651 137 780 126Q811 168 861 176Q827 199 782 196H218Q173 199 139 176Z');
  ctx.fillStyle='#414a45';ctx.fill(eaves);
  ctx.save();ctx.clip(eaves);
  for(let x=151;x<860;x+=15){
    ctx.strokeStyle=x%30===1?'#6a746d':'#2c3733';ctx.lineWidth=4;
    ctx.beginPath();ctx.moveTo(500+(x-500)*.79,114);ctx.quadraticCurveTo(x,171,x,199);ctx.stroke();
  }
  rect(161,178,678,6,'#26322e');rect(182,189,636,5,'#73786e');ctx.restore();
  ctx.strokeStyle='#2e3a35';ctx.lineWidth=4;ctx.stroke(eaves);
}
