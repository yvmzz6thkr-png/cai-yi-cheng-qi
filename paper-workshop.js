const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
export const paperProjects={
  P011:{name:'夹江竹纸',color:'#ddc18a',size:[650,390],materials:['煮软竹料 · 石臼与木杵','竹纤维浆 · 舀纸帘','湿纸帖 · 压榨梁'],steps:['竹料捣浆','舀浆成张','叠纸压榨'],tools:['木杵捣料','舀起一帘','压下一道榨梁'],guides:[
    '浸漂、煮软的竹料已备好。在石臼里点按落杵，把竹料捣成纤维浆。',
    '按住竹帘向下入浆，再向上舀起。反复舀取，纸层会逐次积在帘上。',
    '按住榨梁向下压，让水从纸帖中挤出。压榨程度会留在成纸的厚薄与纹理里。'
  ],source:'https://www.ihchina.cn/project_details/26793'},
  P012:{name:'富阳元书纸',color:'#ead7ab',size:[470,430],materials:['嫩竹 · 备料台与手锯','竹浆纸槽 · 荡帘打浪','元书纸帘 · 提帘沥水'],steps:['切竹备料','荡帘打浪','提帘沥水'],tools:['横锯一段竹料','往返荡帘一轮','向上提起纸帘'],guides:[
    '把锯口放在竹料上，按住左右拉动。切下的竹段将经过浸沤、煮料，进入下一步的纸槽。',
    '在纸槽里左右往返荡帘，让浆水打浪。每次换向都会把浆层铺得更匀。',
    '按住帘把向上提，水会从帘下流走。竹纤维留在帘上，形成你这张元书纸。'
  ],source:'https://www.ihchina.cn/project_details/14389/'},
  P013:{name:'泾县宣纸',color:'#f2eedc',size:[750,365],materials:['青檀皮浆、稻草浆 · 配料桶','皮草浆与宽纸帘 · 协同捞纸','湿宣纸 · 火墙与松毛刷'],steps:['皮草配浆','平衡捞纸','火墙刷晒'],tools:['调匀皮草浆','平稳捞起一帘','刷平下一带湿纸'],guides:[
    '从左桶或右桶抓一份原料，拖进中间调浆桶。然后在中间桶里按住转圈搅拌。加哪种浆就增加哪种比例，配比与拌匀程度会留在成纸里。',
    '这一步以扶帘动作体验协同捞纸。在帘面中间保持平稳，横向缓移，让纸浆均匀留在宽帘上。',
    '湿纸已转到火墙上。按住刷遍纸面，让每一块湿纸都贴牢、干燥。漏刷处会保留深一些的湿痕。'
  ],source:'https://www.ihchina.cn/tenyear_new_detail/19823.html'}
};
export function paperWork(state){
  state.paperWork??={cuts:Array.from({length:Math.round(state.dispersion*5)},(_,i)=>i),dry:Array.from({length:Math.round(state.pressed*40)},(_,i)=>i),dipped:false,direction:0,wave:0,tilt:0};
  return state.paperWork;
}
export function paperAction(id,state){
  const p=state.phase,w=paperWork(state),key=['dispersion','drainage','pressed'][p];
  if(id==='P013'&&p===2){
    const next=Array.from({length:40},(_,i)=>i).find(cell=>!w.dry.includes(cell));
    const row=Math.floor(next/8);
    for(let x=0;x<8;x++)if(Number.isInteger(next)&&!w.dry.includes(row*8+x))w.dry.push(row*8+x);
    state.pressed=w.dry.length/40;
  }else state[key]=clamp(state[key]+.25);
  if(id==='P012'&&p===0&&!w.cuts.includes(Math.round(state.dispersion*4)))w.cuts.push(Math.round(state.dispersion*4));
  if(id==='P012'&&p===1){w.direction=-(w.direction||1);w.wave=w.direction*12;}
}
export function paperContact(id,state,q,contact){
  const w=paperWork(state);
  if(id==='P011'&&state.phase===0&&q.x>275&&q.x<725&&q.y>175&&q.y<505)paperAction(id,state);
  if(id==='P013'&&state.phase===0&&contact)contact.paperTool=q.x<390&&q.y<340?'skin':q.x>610&&q.y<340?'straw':'stir';
  if(id==='P013'&&state.phase===2)brushPaper(state,q);
}
function brushPaper(state,q){
  if(q.x<140||q.x>=860||q.y<145||q.y>=485)return;
  const cell=Math.floor((q.y-145)/68)*8+Math.floor((q.x-140)/90),w=paperWork(state);
  if(!w.dry.includes(cell))w.dry.push(cell);
  state.pressed=Math.max(state.pressed,w.dry.length/40);
}
export function movePaper(id,state,q,previous,contact){
  const w=paperWork(state),p=state.phase,dx=q.x-previous.x,dy=q.y-previous.y;
  if(id==='P011'){
    if(p===1){
      if(q.y>380)w.dipped=true;
      if(w.dipped&&q.y<260){state.drainage=clamp(state.drainage+.25);w.dipped=false;}
    }
    if(p===2)state.pressed=clamp(state.pressed+Math.max(0,dy)/260);
  }else if(id==='P012'){
    if(p===0&&Math.abs(dx)>Math.abs(dy)*1.5){
      state.dispersion=clamp(state.dispersion+Math.abs(dx)/1000);
      const cut=Math.min(4,Math.floor(state.dispersion*5));
      if(!w.cuts.includes(cut))w.cuts.push(cut);
    }
    if(p===1&&Math.abs(dx)>Math.abs(dy)){
      const direction=Math.sign(dx);
      if(w.direction&&direction!==w.direction)state.drainage=clamp(state.drainage+.2);
      w.direction=direction;w.wave=clamp(dx,-15,15);
    }
    if(p===2)state.pressed=clamp(state.pressed+Math.max(0,-dy)/300);
  }else{
    if(p===0){
      const inside=Math.hypot(q.x-500,q.y-370)<135;
      if(inside&&['skin','straw'].includes(contact?.paperTool)&&!contact.acted){state.fiberMix=clamp(state.fiberMix+(contact.paperTool==='skin'?.1:-.1),.1,.9);contact.acted=true;}
      if(inside&&contact?.paperTool==='stir')state.dispersion=clamp(state.dispersion+Math.hypot(dx,dy)/650);
    }
    if(p===1){
      w.tilt=clamp((q.y-315)/5,-18,18);
      if(q.y>=250&&q.y<=380&&Math.abs(dx)>Math.abs(dy)*1.5)state.drainage=clamp(state.drainage+Math.abs(dx)/850);
    }
    if(p===2)brushPaper(state,q);
  }
}
export function drawPaperWorkshop(ctx,id,state,finished=false,contact=null){
  const spec=paperProjects[id],w=paperWork(state),p=state.phase;
  const rect=(x,y,width,height,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,width,height);};
  const label=(text,x,y)=>{ctx.fillStyle='#687260';ctx.font='18px KaiTi,serif';ctx.textAlign='center';ctx.fillText(text,x,y);};
  const sheet=(x,y,width,height)=>{
    ctx.save();ctx.beginPath();ctx.moveTo(x,y);
    for(let i=0;i<=40;i++)ctx.lineTo(x+i*width/40,y+Math.sin(i*1.8)*2);
    ctx.lineTo(x+width,y+height);
    for(let i=40;i>=0;i--)ctx.lineTo(x+i*width/40,y+height+Math.cos(i*1.7)*2);
    ctx.closePath();ctx.fillStyle=spec.color;ctx.fill();ctx.clip();
    const count=id==='P013'?260:170;
    for(let i=0;i<count;i++){
      const f=state.fibers[i%state.fibers.length];
      const spread=.35+state.dispersion*.35+state.drainage*.3;
      const px=x+width*(.5+(f.x-500)/760*spread),py=y+height*(.5+(f.y-315)/410*spread);
      const long=id==='P013'&&i%20<state.fiberMix*20;
      const length=(long?30:id==='P012'?9:17)*(1-state.pressed*.35);
      const angle=id==='P013'?f.a:id==='P012'?f.a*.3:Math.sin(f.a)*.7;
      ctx.strokeStyle=long?'#b9b29970':id==='P012'?'#a9935555':'#a7844860';ctx.lineWidth=long?1.6:.9;
      ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px+Math.cos(angle)*length,py+Math.sin(angle)*length);ctx.stroke();
    }
    if(id==='P013'&&(p===2||finished)){
      for(let cell=0;cell<40;cell++)if(!w.dry.includes(cell)){
        ctx.fillStyle='#829caa59';ctx.fillRect(x+cell%8*width/8,y+Math.floor(cell/8)*height/5,width/8+1,height/5+1);
      }
    }
    if(id!=='P013'){
      ctx.fillStyle='rgba(131,130,82,'+(1-state.drainage)*.12+')';
      for(let i=0;i<15;i++)ctx.fillRect(x+(i*47)%width,y+(i*71)%height,25,10);
    }
    ctx.restore();
  };
  const frame=(x,y,width,height)=>{
    rect(x-13,y-13,width+26,height+26,'#8f704c');
    rect(x-5,y-5,width+10,height+10,'#574c37');
    sheet(x,y,width,height);
    ctx.strokeStyle='#86794d66';ctx.lineWidth=1;
    for(let i=0;i<width;i+=12){ctx.beginPath();ctx.moveTo(x+i,y);ctx.lineTo(x+i,y+height);ctx.stroke();}
    rect(x-42,y+height*.42,29,18,'#7b5f3f');rect(x+width+13,y+height*.42,29,18,'#7b5f3f');
  };
  if(finished){
    const [width,height]=spec.size,x=(1000-width)/2,y=(620-height)/2;
    for(let n=2;n>0;n--)rect(x+n*3,y+n*4,width,height,'#b5a27f44');
    sheet(x,y,width,height);
    ctx.strokeStyle='#b49c6d55';ctx.strokeRect(x,y,width,height);
    return;
  }
  if(id==='P011'&&p===0){
    ctx.fillStyle='#7b8176';ctx.beginPath();ctx.ellipse(500,408,245,93,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#494f47';ctx.beginPath();ctx.ellipse(500,370,218,76,0,0,Math.PI*2);ctx.fill();
    for(let i=0;i<28;i++){
      const x=342+(i*43)%320,y=348+(i*17)%58;
      rect(x,y,(1-state.dispersion)*65+9,3,i%2?'#c1ad75':'#e0c58e');
    }
    const x=contact?.last.x??500,y=contact?.last.y??235;
    rect(x-16,Math.min(y,370)-115,32,155,'#957246');rect(x-40,Math.min(y,370)+25,80,30,'#685137');
    label('竹料已经浸漂煮软 · 点按石臼落杵',500,543);
  }else if(id==='P012'&&p===0){
    rect(205,440,590,35,'#9b7951');rect(240,475,30,54,'#725c40');rect(730,475,30,54,'#725c40');
    for(let i=0;i<7;i++){
      rect(350+i*44,145,29,294,'#7b9860');rect(355+i*44,145,5,294,'#adbb79');
      for(let y=190;y<439;y+=70)rect(348+i*44,y,33,6,'#536f46');
    }
    for(const cut of w.cuts)rect(345,192+cut*49,324,4,'#d9c291');
    const x=contact?.last.x??500,y=contact?.last.y??284;
    rect(x-170,y,340,14,'#a8b0a7');rect(x+170,y-12,54,38,'#75593c');
    label('沿竹料左右走锯 · 竹段经浸沤煮料后入槽',500,566);
  }else if(id==='P013'&&p===0){
    for(const [x,color,title] of [[190,'#e6e0ca','青檀皮浆'],[650,'#cbb478','沙田稻草浆']]){
      rect(x,170,160,150,'#806b4b');rect(x+10,180,140,130,color);label(title,x+80,350);
    }
    ctx.fillStyle='#806b4b';ctx.beginPath();ctx.ellipse(500,380,140,105,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=spec.color;ctx.beginPath();ctx.ellipse(500,360,126,82,0,0,Math.PI*2);ctx.fill();
    for(let i=0;i<40;i++){const long=i%20<state.fiberMix*20;rect(410+(i*37)%175,320+(i*23)%90,long?30:10,2,'#a0967060');}
    const x=contact?.paperTool==='stir'?contact.last.x:515,y=contact?.paperTool==='stir'?contact.last.y:350;
    rect(x-8,y-70,16,90,'#8f704a');
    if(contact&&['skin','straw'].includes(contact.paperTool)&&!contact.acted){ctx.fillStyle='#e0d4a9';ctx.beginPath();ctx.arc(contact.last.x,contact.last.y,24,0,Math.PI*2);ctx.fill();}
    label('中间调浆桶 · 在桶里按住转圈搅拌',500,500);
    label('青檀皮 '+Math.round(state.fiberMix*100)+'% · 稻草 '+Math.round((1-state.fiberMix)*100)+'%',500,540);
  }else if(id==='P011'&&p===2){
    for(let i=0;i<7;i++)sheet(257+i*2,365+i*8,482,65);
    const y=255+state.pressed*88;rect(200,y,600,43,'#7a5e3e');
    for(const x of [224,752]){rect(x,155,24,310,'#9e7b51');rect(x-18,147,60,22,'#5c4f3a');}
    rect(440,190,120,58,'#8e9284');
    for(let i=0;i<7;i++){ctx.strokeStyle='#6f9ca280';ctx.beginPath();ctx.moveTo(280+i*72,450);ctx.lineTo(278+i*72,460+state.pressed*31);ctx.stroke();}
    label('向下压榨纸帖 · 水分从纸层间排出',500,553);
  }else if(id==='P013'&&p===2){
    rect(110,110,780,410,'#c7a27d');
    for(let y=110;y<520;y+=42)for(let x=110+(y%84?0:-45);x<890;x+=90){ctx.strokeStyle='#a3836155';ctx.strokeRect(x,y,90,42);}
    sheet(140,145,720,340);
    const x=contact?.last.x??810,y=contact?.last.y??435;
    rect(x-12,y-80,24,65,'#95734c');rect(x-43,y-18,86,21,'#574f35');
    label('刷遍每一带湿纸 · 青檀皮与稻草纤维一起成纸',500,560);
  }else{
    rect(145,320,710,205,id==='P012'?'#7d927f':'#82959a');rect(132,312,736,18,'#89734e');
    const lift=p===2?state.pressed:state.drainage;
    const y=id==='P011'?(contact?clamp(285+contact.last.y-contact.start.y,175,365):285-lift*80):id==='P012'?278-(p===2?lift*130:0):255;
    ctx.save();
    if(id==='P012'&&p===1){ctx.translate(500,y+90);ctx.rotate(w.wave*.004);ctx.translate(-500,-y-90);}
    if(id==='P013'&&p===1){ctx.translate(500,y+90);ctx.rotate(w.tilt*.009);ctx.translate(-500,-y-90);}
    frame(id==='P013'?190:270,y,id==='P013'?620:460,170);ctx.restore();
    if(id==='P012'&&p===1){
      ctx.strokeStyle='#d3e1c1a0';ctx.lineWidth=3;
      for(let i=0;i<5;i++){ctx.beginPath();for(let x=160;x<=840;x+=10)ctx.lineTo(x,420+i*18+Math.sin(x/46+w.wave*.2)*7);ctx.stroke();}
    }
    if(id==='P013'&&p===1)for(const x of [152,828]){rect(x,300,20,105,'#526e69');rect(x-10,290,40,22,'#c5a786');}
    label(id==='P011'?'向下入浆，再向上舀起':id==='P012'?(p===1?'左右往返换向，让浆水打浪':'向上提帘，竹纤维留在帘面'):'扶稳宽帘，在中间一带平稳横移',500,564);
  }
  drawPaperGuide(ctx,id,state);
}

function drawPaperGuide(ctx,id,s){
 const w=paperWork(s),p=s.phase,percent=Math.round(s[['dispersion','drainage','pressed'][p]]*100);
 const spec=id==='P011'?(p===0?[[500,350],[500,390],'① 点圆圈，把竹料捣成浆']:p===1?(w.dipped?[[500,430],[500,220],'② 保持按住，往上舀起纸帘']:[[500,270],[500,430],'① 抓圆圈往下入浆，再往上舀起']):[[500,270],[500,430],'抓住榨梁，往下压出水'])
 :id==='P012'?(p===0?[[350,250],[680,250],'抓住手锯，左右来回锯竹']:p===1?[[330,350],[680,350],'抓住纸帘，左右来回荡浆']:[[500,450],[500,180],'抓住纸帘，从下往上提'])
 :(p===0?[[270,240],[480,360],'拖原料到中间桶，再在桶里转圈搅拌']:p===1?[[280,315],[720,315],'扶住宽帘，在中间沿箭头平移']:[[180,180],[800,180],'按住刷子，逐行刷遍蓝色湿纸']);
 const [from,to,title]=spec;
 ctx.save();ctx.strokeStyle='#426954';ctx.fillStyle='#426954';ctx.lineWidth=4;
 ctx.font='bold 25px KaiTi,serif';ctx.textAlign='center';ctx.fillText(title,500,82);
 ctx.setLineDash([10,9]);ctx.beginPath();ctx.moveTo(...from);ctx.lineTo(...to);ctx.stroke();ctx.setLineDash([]);
 ctx.beginPath();ctx.arc(...from,25,0,Math.PI*2);ctx.stroke();
 const a=Math.atan2(to[1]-from[1],to[0]-from[0]);ctx.beginPath();ctx.moveTo(...to);ctx.lineTo(to[0]-19*Math.cos(a-.5),to[1]-19*Math.sin(a-.5));ctx.lineTo(to[0]-19*Math.cos(a+.5),to[1]-19*Math.sin(a+.5));ctx.fill();
 ctx.font='21px KaiTi,serif';ctx.fillText('本步 '+percent+'%'+(percent>=90?(p<2?' · 可以比 '+(p+2)+' 换下一步':' · 可以完成作品'):id==='P011'&&p===1?' · 下去再上来算一帘':''),500,117);
 ctx.restore();
}
