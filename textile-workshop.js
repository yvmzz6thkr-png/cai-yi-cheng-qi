const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const textileGuides={
 P001:['点上方线轴选色，再从经线上方向下穿线，安排经向彩条。','下拉上方提花绳，再抓住左或右侧梭子横穿织机，最后下拉底部筘条。不同提花绳织出不同组织。','沿织物左右两侧向下收边，彩条与提花会一起留下。'],
 P002:['依次下拉三根花楼绳，体验拽花与织手配合的准备。','下拉某一色区的花绳，再在该区两端往返引入彩纬，下拉筘条打紧。可直接选金色线轴织金。','沿左右布边收口。各区的彩纬与金线共同组成这块妆花织片。'],
 P003:['点选线轴，再向下穿经，安排经色；之后用不同彩纬联合显花。','直接选线轴换彩纬，抓梭横穿并下拉筘条打纬。经色与纬色共同形成斜纹花地。','在织物上来回轻抚，整理织面。经纬配色与整理后的松紧一同保留。'],
 P004:['在经线间向下描出两条色界，划分自己想缂织的区域。','从任一色区的边缘抓短梭，在本区回织，再下拉筘条。每个区域可独立选色、独立增加纬线。','抓住织物下沿向上提，透光查看色界留下的缂隙。'],
 P005:['在斜织机上向下理顺经线，准备反面挑织。','先在织面下方的经线格上拖动挑经，再抓梭横穿、下拉筘条。你挑起的经线会决定花纹。','抓住布面右下角向左翻，查看你挑织出的正面几何纹。'],
 P006:['从左侧圆圈抓住纺锤，沿箭头往下拉，再松开。重复牵出五束线；上方线轴可以换色。','沿横向箭头把梭子拖到另一端，再抓底部筘条往下拉。一横、一压，反复织出彩带。右侧绳结可调松紧。','按住彩带里的位置移动，像拿针一样留下绣线；松开结束一笔。上方选色，最后完成作品。']
};
export function textileWork(s){return s.textile??={warpColors:[],picks:[],lift:0,lifted:false,region:0,bounds:[1/3,2/3],stitches:[],front:false,smooth:0,edges:[]};}
const limits=id=>id==='P006'?[270,730]:[175,825];
function regionBounds(id,s,r){const [l,h]=limits(id),w=textileWork(s),b=id==='P004'?[0,...w.bounds,1]:[0,1/3,2/3,1];return [l+b[r]*(h-l),l+b[r+1]*(h-l)];}
export function textileBeat(id,s){
 if(!s.pendingWeft)return '先抓梭穿过经线，再下拉筘条。';
 if(s.rows.length>=90)return '织片已满，可以收边或撤销一纬。';
 const w=textileWork(s),v=s.pendingWeft,r=v.region??w.region,local=id==='P002'||id==='P004';
 s.rows.push({...v,region:local?r:0,row:local?s.rows.filter(x=>x.region===r).length:s.rows.length,picks:[...w.picks],lift:w.lift});
 s.pendingWeft=null;s.shed=1-(s.shed||0);w.picks=[];w.lifted=false;
 return '这一纬已经打紧。你的配色和挑经位置已留在织片中。';
}
export function textileStart(id,s,d,q){
 const w=textileWork(s),[l,h]=limits(id);d.tool='none';
 if(q.y>=108&&q.y<=165){const c=Math.round((q.x-225)/110);if(c>=0&&c<6&&Math.abs(q.x-(225+c*110))<40){s.color=c;d.tool='color';return '已拿起这枚彩线轴，下一次穿经或引纬使用此色。';}}
 if(s.phase===0){
  if(id==='P006'&&q.x>=150&&q.x<260&&q.y>190&&q.y<420)d.tool='spin';
  else if(id==='P002'&&q.y>180&&q.y<360){d.tool='prepare';w.lift=clamp(Math.round((q.x-280)/220),0,2);}
  else if(id!=='P006'&&q.x>=l&&q.x<=h&&q.y>180&&q.y<430)d.tool=id==='P004'?'boundary':'warp';
 }else if(s.phase===1){
  if(q.y>=480&&q.y<=520&&q.x>=l-20&&q.x<=h+20)d.tool='beat';
  else if(id==='P006'&&q.x>770&&q.y>235&&q.y<430)d.tool='tension';
  else if((id==='P001'||id==='P002')&&q.y>175&&q.y<260){d.tool='lift';w.lift=clamp(Math.round((q.x-280)/220),0,2);w.region=w.lift;}
  else if(id==='P005'&&q.y>365&&q.y<425&&q.x>=l&&q.x<=h){d.tool='pick';pick(s,q);}
  else if(q.y>425&&q.y<478&&!s.pendingWeft){
   const local=id==='P002'||id==='P004';if(local){const current=regionBounds(id,s,w.region);if(Math.min(Math.abs(q.x-current[0]),Math.abs(q.x-current[1]))>=45){w.region=clamp(Math.floor((q.x-l)/(h-l)*3),0,2);if(id==='P004')w.region=q.x<l+w.bounds[0]*(h-l)?0:q.x<l+w.bounds[1]*(h-l)?1:2;}}
   const [a,b]=local?regionBounds(id,s,w.region):[l,h];d.from=Math.abs(q.x-a)<Math.abs(q.x-b)?a:b;d.to=d.from===a?b:a;
   if(Math.abs(q.x-d.from)<60)d.tool='shuttle';
  }
 }else if(q.x>=l-20&&q.x<=h+20&&q.y>=110&&q.y<=525){
  d.tool=id==='P006'&&q.y>=270&&q.y<=425?'stitch':id==='P005'&&q.x>h-90&&q.y>420?'flip':id==='P004'&&q.y>450?'light':id==='P003'?'smooth':Math.abs(q.x-l)<35||Math.abs(q.x-h)<35?'edge':'none';
  if(d.tool==='stitch'){d.path=[{...q,color:s.color}];w.stitches.push(d.path);}
 }
 return id==='P006'&&d.tool==='none'?(s.phase===0?'从左侧标出的圆圈抓住纺锤，往下拉。':s.phase===1?'先抓梭子横穿，再抓底部筘条下拉。':'请在彩带里面落针；颜色在线轴上选。'):'';
}
function pick(s,q){const w=textileWork(s),i=clamp(Math.floor((q.x-175)/650*36),0,35);if(!w.picks.includes(i))w.picks.push(i);}
export function textileMove(id,s,d,q,distance){
 const w=textileWork(s),[l,h]=limits(id),dy=q.y-d.start.y;
 if(d.tool==='color'||d.tool==='none')return '';
 if(d.tool==='tension'){s.tension=clamp((q.y-240)/180,.2,.95);return '';}
 if(d.tool==='pick'&&q.y>365&&q.y<425){pick(s,q);return '';}
 if(d.tool==='stitch'&&q.x>=l&&q.x<=h&&q.y>=270&&q.y<=425){if(d.path.length<240&&Math.hypot(q.x-d.path.at(-1).x,q.y-d.path.at(-1).y)>4)d.path.push({...q});return '';}
 if(d.tool==='smooth'&&q.x>=l&&q.x<=h&&q.y<430){w.smooth=clamp(w.smooth+distance/900,0,1);s.rows.forEach(r=>r.tension=Math.max(r.tension??.65,w.smooth));s.edge=w.smooth*2;return '';}
 if(d.acted)return '';
 if(d.tool==='warp'&&dy>55){s.warp=Math.min(36,s.warp+6);const band=clamp(Math.floor((d.start.x-l)/(h-l)*6),0,5);w.warpColors[band]=s.color;d.acted=true;return '这一束经线已穿好，色带保留在织面中。';}
 if(d.tool==='boundary'&&dy>70){const b=clamp((d.start.x-l)/(h-l),.18,.82);w.bounds=[...w.bounds.slice(1),b].sort((a,b)=>a-b);if(w.bounds[1]-w.bounds[0]<.15)w.bounds=[.32,.68];s.warp=Math.min(36,s.warp+18);d.acted=true;return '色界已描在经线上，短梭只在这些边界内回织。';}
 if((d.tool==='prepare'||d.tool==='spin')&&dy>55){s.warp=Math.min(36,s.warp+(d.tool==='spin'?6:12));d.acted=true;return d.tool==='spin'?(s.warp>=30?'五束线准备好了！比 2 或点上方「腰机织带」，开始穿梭。':'成功牵出第 '+Math.min(5,s.warp/6)+' 束线！松开，再从圆圈向下拉。'):'花楼经线已提起一组。';}
 if(d.tool==='lift'&&dy>35){w.lifted=true;d.acted=true;return '梭口已打开，现在抓梭穿入彩纬。';}
 if(d.tool==='beat'&&dy>27){d.acted=true;return textileBeat(id,s);}
 if(d.tool==='shuttle'&&Math.abs(q.x-d.to)<45&&Math.abs(q.y-450)<55){
  if((id==='P001'||id==='P002')&&!w.lifted)return '先下拉上方提花绳，打开梭口。';
  if(id==='P005'&&!w.picks.length)return '先在织面下方的经线格拖动挑经，再穿梭。';
  s.pendingWeft={color:s.color,tension:s.tension??.65,region:w.region};d.acted=true;return '彩纬已穿入，抓底部筘条向下拉。';
 }
 if(d.tool==='edge'&&Math.abs(dy)>55){const side=d.start.x<500?'left':'right';if(!w.edges.includes(side))w.edges.push(side);s.edge=w.edges.length;d.acted=true;return '这侧边线已收好。';}
 if(d.tool==='flip'&&q.x-d.start.x<-120){w.front=!w.front;s.edge=2;d.acted=true;return w.front?'已翻到正面，你挑起的花纹在这里显现。':'已翻到反面，可对照浮线。';}
 if(d.tool==='light'&&dy<-65){w.backlight=true;s.edge=2;d.acted=true;return '布面已提起，透光处可看见色界的缂隙。';}
 return '';
}
export function drawTextileTools(ctx,id,s,palette,drag){
 const w=textileWork(s),[l,h]=limits(id),label=(t,x,y)=>{ctx.fillStyle='#5c6655';ctx.font='16px KaiTi,serif';ctx.textAlign='center';ctx.fillText(t,x,y);},line=(a,b,color,width=3)=>{ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke();};
 if(id==='P002'){line([150,262],[150,177],'#8b6946',10);line([850,262],[850,177],'#8b6946',10);line([150,177],[850,177],'#8b6946',10);}
 if(id==='P005'){line([145,262],[125,484],'#8b6946',12);line([855,262],[875,484],'#8b6946',12);}
 if(id==='P006'&&s.phase>0){line([270,260],[730,260],'#8b6946',12);line([240,520],[760,520],'#6e5946',20);label('腰带',500,524);}
 palette.forEach((c,i)=>{const x=225+i*110;ctx.fillStyle='#95734e';ctx.fillRect(x-25,113,50,6);ctx.fillRect(x-25,153,50,6);ctx.fillStyle=c;ctx.fillRect(x-20,119,40,34);for(let k=0;k<8;k++)line([x-19,122+k*4],[x+19,122+k*4],'#ffffff33',1);if(i===s.color){ctx.strokeStyle='#4c6853';ctx.lineWidth=2;ctx.strokeRect(x-29,107,58,58);}});
 label('直接拿取彩线轴',500,97);
 if((id==='P001'||id==='P002')&&s.phase<2){for(let i=0;i<3;i++){const x=280+i*220,y=195+(w.lifted&&w.lift===i?30:0);line([x,170],[x,y],'#89754f',3);ctx.fillStyle=w.lifted&&w.lift===i?'#4c6853':'#b19a72';ctx.fillRect(x-28,y,56,13);}label(id==='P002'?'花楼拽花绳 · 选择色区下拉':'提花绳 · 下拉开梭口',500,251);}
 if(id==='P005'&&s.phase===1){for(let i=0;i<36;i++){const x=l+i*(h-l)/36;ctx.fillStyle=w.picks.includes(i)?palette[s.color]:'#d7c8a2';ctx.fillRect(x,384,(h-l)/36-2,30);}label('在经线格拖动挑花',500,378);}
 if(id==='P006'){
  if(s.phase===1){line([805,245],[805,420],'#98784e',6);const y=240+(s.tension??.65)*180;ctx.fillStyle='#4c6853';ctx.beginPath();ctx.arc(805,y,18,0,Math.PI*2);ctx.fill();label('腰带绳结 ↕',805,450);label('张力 '+Math.round((s.tension??.65)*100)+'%',805,475);}
 }
 if(id==='P004'){w.bounds.forEach(b=>{const x=l+b*(h-l);ctx.save();ctx.setLineDash([4,6]);line([x,175],[x,425],w.backlight?'#fff8dc':'#536e5a',w.backlight?5:2);ctx.restore();});}
 if(s.phase===2)label(id==='P005'?(w.front?'正面 · 你的挑织纹样':'反面 · 抓右下角向左翻'):id==='P004'?'抓下沿向上提，透看缂隙':id==='P003'?'在织面来回轻抚整理':id==='P006'?'在织带上自由运针':'沿两侧布边向下收边',500,552);
 if(drag?.tool==='stitch'){ctx.fillStyle='#74613e';ctx.beginPath();ctx.ellipse(drag.last.x,drag.last.y,3,17,-.5,0,Math.PI*2);ctx.fill();}
}

function guideArrow(ctx,from,to,label){
 ctx.save();ctx.strokeStyle='#52705c';ctx.fillStyle='#52705c';ctx.lineWidth=4;ctx.setLineDash([9,8]);ctx.beginPath();ctx.moveTo(...from);ctx.lineTo(...to);ctx.stroke();ctx.setLineDash([]);
 const angle=Math.atan2(to[1]-from[1],to[0]-from[0]);ctx.beginPath();ctx.moveTo(...to);ctx.lineTo(to[0]-18*Math.cos(angle-.5),to[1]-18*Math.sin(angle-.5));ctx.lineTo(to[0]-18*Math.cos(angle+.5),to[1]-18*Math.sin(angle+.5));ctx.fill();
 ctx.beginPath();ctx.arc(...from,27,0,Math.PI*2);ctx.stroke();ctx.font='bold 20px KaiTi,serif';ctx.textAlign='center';ctx.fillText(label,from[0],from[1]-39);ctx.restore();
}
export function drawLiPreparation(ctx,s,palette,drag){
 const text=(t,x,y,size=22)=>{ctx.fillStyle='#425e4c';ctx.font=size+'px KaiTi,serif';ctx.textAlign='center';ctx.fillText(t,x,y);};
 text(s.warp>=30?'线束准备好了 · 比 2 开始织带':'第一步：抓左侧圆圈，向下拉一束线',500,68,27);
 drawTextileTools(ctx,'P006',s,palette,drag);
 ctx.fillStyle='#ece2cc';ctx.beginPath();ctx.ellipse(565,316,165,100,0,0,Math.PI*2);ctx.fill();
 for(let i=0;i<14;i++){ctx.strokeStyle='#c7b99b';ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(500+i%5*30,280+Math.floor(i/5)*26,46,20,i*.2,0,Math.PI*2);ctx.stroke();}
 text('棉纤维 → 牵成长线',565,210);
 const moving=drag?.tool==='spin'?Math.min(110,Math.max(0,drag.last.y-drag.start.y)):0;
 ctx.strokeStyle=palette[s.color];ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(450,300);ctx.quadraticCurveTo(310,260,205,250+moving);ctx.stroke();
 ctx.fillStyle='#8e704e';ctx.fillRect(194,230+moving,22,95);ctx.beginPath();ctx.ellipse(205,305+moving,42,14,0,0,Math.PI*2);ctx.fill();
 guideArrow(ctx,[205,245],[205,405],'从这里抓住');
 for(let i=0;i<5;i++){ctx.fillStyle=s.warp>i*6?palette[s.color]:'#d7cbb3';ctx.fillRect(355+i*78,437,50,34);}
 text('已牵线 '+Math.min(5,Math.floor(s.warp/6))+' / 5 束',550,506,24);
 text('鼠标：按住 → 下拉 → 松开   ·   手势：握拳 → 下移 → 张掌',500,565,20);
}
export function drawLiGuide(ctx,s){
 if(s.phase===1){
  const reverse=s.rows.length%2===1;
  if(s.pendingWeft)guideArrow(ctx,[500,493],[500,548],'② 抓住筘条，往下压');
  else guideArrow(ctx,[reverse?730:270,450],[reverse?290:710,450],'① 抓梭子，横穿到对面');
 }else if(s.phase===2){
  ctx.save();ctx.setLineDash([8,7]);ctx.strokeStyle='#52705c';ctx.lineWidth=3;ctx.strokeRect(280,280,440,135);ctx.restore();
  ctx.fillStyle='#425e4c';ctx.font='bold 23px KaiTi,serif';ctx.textAlign='center';ctx.fillText('在虚线框里的彩带上运针，松开结束一笔',500,222);
 }
}
