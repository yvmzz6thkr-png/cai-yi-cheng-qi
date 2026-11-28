export function arrangeRooms(photos){
 const groups=new Map();
 photos.forEach((photo,index)=>{
  const title=photo.title||'';
  const name=photo.galleryType||(/时尚|包头|包袱|服饰|筒裙|背包|手袋|帽/.test(title)?'服饰与随身用品':/家居|桌旗|家具|椅|屏风/.test(title)?'家居与陈设':/壁挂|纹布|布料|蓝印花布|织锦|缂丝/.test(title)?'纹样与织物':'作品赏析');
  if(!groups.has(name))groups.set(name,[]);groups.get(name).push(index);
 });
 return [...groups].flatMap(([name,indices])=>Array.from({length:Math.ceil(indices.length/5)},(_,i)=>({name:name+(indices.length>5?' · '+(i+1):''),indices:indices.slice(i*5,i*5+5)})));
}
