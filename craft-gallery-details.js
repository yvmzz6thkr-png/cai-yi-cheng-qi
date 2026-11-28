const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));

// Respect the actual contain box and photo transform; letterbox space is inert.
export function photoPoint(point,bounds,width,height,zoom=1,pan={x:0,y:0}){
 if(!width||!height||!bounds.width||!bounds.height)return null;
 const fit=Math.min(1,bounds.width/width,bounds.height/height),w=width*fit*zoom,h=height*fit*zoom;
 const x=(point.clientX-bounds.left-bounds.width/2-pan.x)/w+.5;
 const y=(point.clientY-bounds.top-bounds.height/2-pan.y)/h+.5;
 return x>=0&&x<=1&&y>=0&&y<=1?{x,y,displayWidth:w}:null;
}
export function hotspotAt(spots,point,currentId=null){
 const distance=spot=>Math.hypot((point.x-spot.x)/(spot.rx||spot.r||.13),(point.y-spot.y)/(spot.ry||spot.r||.13));
 const current=spots.find(spot=>spot.id===currentId);
 const best=spots.map(spot=>({spot,d:distance(spot)})).filter(item=>item.d<=1).sort((a,b)=>a.d-b.d)[0];
 if(current&&distance(current)<=1.18&&(!best||best.spot.id===current.id||distance(current)-best.d<.18))return current;
 return best?.spot||null;
}
export function detailCrop(width,height,loupeWidth,loupeHeight,displayWidth,x,y,zoom=3){
 const cropWidth=clamp(loupeWidth*width/Math.max(1,displayWidth)/zoom,Math.min(width,loupeWidth),width);
 const cropHeight=Math.min(height,cropWidth*loupeHeight/loupeWidth);
 return {x:clamp(x*width-cropWidth/2,0,width-cropWidth),y:clamp(y*height-cropHeight/2,0,height-cropHeight),width:cropWidth,height:cropHeight};
}
