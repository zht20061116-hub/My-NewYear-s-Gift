'use strict';
window.albums={};
async function loadAlbum(id){
  // Keep the compact source for repeat visits, not a year's worth of decoded photos.
  if(!albums[id]){
    await new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src='albums/'+id+'.js';
      script.onload=()=>{script.remove();resolve()};
      script.onerror=e=>{script.remove();reject(e)};
      document.head.append(script);
    });
  }
  const data=albums[id],frames=[];
  for(const frame of data.frames){
    const photos=await Promise.all(frame.photos.map(async src=>{
      const img=new Image();img.src=src;await img.decode();return img;
    }));
    frames.push({text:frame.text,photos});
  }
  return {...data,frames};
}
const galleryDepth=7.5,frameSpacing=4.72;
const galleryFont='"Songti SC","Noto Serif CJK SC","STSong","PingFang SC",serif';
function strokeRect(c,x,y,w,h,color,weight=1){
  c.strokeStyle=color;c.lineWidth=weight;c.strokeRect(x,y,w,h);
}
function starMark(c,x,y,r,color){
  c.save();c.translate(x,y);c.fillStyle=color;
  c.beginPath();c.moveTo(0,-r*1.35);
  for(let k=0;k<4;k++){
    c.quadraticCurveTo(0,0,r*1.35,0);c.rotate(Math.PI/2);
  }
  c.fill();c.restore();
}
function goldLine(c,x,y,length){
  c.fillStyle='#bd8744';
  for(const s of [-1,1]){
    c.fillRect(x+s*11,y-.6,s*(length/2-11),1.2);
    ellipse(c,x+s*length/2,y,1.9,1.9,'#be8847');
  }
  starMark(c,x,y,6,'#b47831');
}
function linesOf(c,text,limit){
  const lines=[];
  for(const paragraph of text.split(/\n+/)){
    let line='';
    for(const ch of paragraph){
      if(c.measureText(line+ch).width>limit&&line&&!/[，。！？、…～）]/.test(ch)){
        lines.push(line);line='';
      }
      line+=ch;
    }
    lines.push(line);
  }
  return lines;
}
function woodEdge(c,w,h){
  for(const [d,col] of [[0,'#341c13'],[1,'#83512e'],[3,'#cca066'],[4,'#fce4a1'],[5,'#7d4224'],[8,'#4c251c'],[9,'#efa952'],[11,'#754322'],[12,'#fff3d4']]){
    c.fillStyle=col;c.fillRect(d,d,w-2*d,h-2*d);
  }
  strokeRect(c,15,15,w-30,h-30,'#d1ae75');
}
function paper(w,h){
  const ratio=Math.min(3,2048/Math.max(w,h));
  const c=surface(Math.ceil(w*ratio),Math.ceil(h*ratio));
  c.scale(c.canvas.width/w,c.canvas.height/h);
  return c;
}
// Compose at the final reading size, then use the same artwork on the wall at every distance.
function readingMargins(){
  const top=Math.max(76,$('frames').getBoundingClientRect().bottom+10,$('music').getBoundingClientRect().bottom+12);
  const bottom=Math.max(innerHeight-$('joystick').getBoundingClientRect().top+4,innerHeight-$('actions').getBoundingClientRect().bottom+118);
  return {top,bottom,total:top+bottom};
}
function paintFrame(frame,margins){
  const compact=innerHeight<=520,land=innerWidth>innerHeight;
  const availableH=innerHeight-(compact?30:land?142:margins.total);
  const maxW=Math.min(innerWidth*(compact ? .56 : .93),Math.max(420,innerHeight*.93));
  const font=clamp(Math.min(innerWidth*.044,innerHeight*.032),compact?15:16,22);
  const lineH=font*1.48,pad=compact?13:21;
  const ctx=surface(2,2);ctx.font='600 '+font+'px '+galleryFont;
  const lines=linesOf(ctx,frame.text,maxW-2*pad-15);
  const plaqueH=lines.length*lineH+(compact?15:26);
  const plaqueW=Math.min(maxW,Math.max(...lines.map(l=>ctx.measureText(l).width))+2*pad+10);
  const gap=compact?6:12,mat=compact?15:20;
  const aspect=frame.photos.map(p=>p.width/p.height);
  const split=aspect.length===2?14:0;
  const outerW=maxW-mat*2,outerH=Math.max(split+1,availableH-plaqueH-gap-mat*2);
  // Mixed portrait/landscape pairs can use more of the screen in either order.
  const across=aspect.reduce((sum,a)=>sum+a,0),down=aspect.reduce((sum,a)=>sum+1/a,0);
  const rowH=Math.min(outerH,(outerW-split)/across),colW=Math.min(outerW,(outerH-split)/down);
  const stack=aspect.length===2&&colW**2*down>rowH**2*across;
  const sizes=aspect.map(a=>stack?[colW,colW/a]:[a*rowH,rowH]);
  const fw=mat*2+(stack?sizes[0][0]:sizes.reduce((v,p)=>v+p[0],split));
  const fh=mat*2+(stack?sizes.reduce((v,p)=>v+p[1],split):sizes[0][1]);
  const w=Math.max(fw,plaqueW),h=fh+gap+plaqueH,c=paper(w,h);
  c.save();c.translate((w-fw)/2,0);
  woodEdge(c,fw,fh);
  let x=mat,y=mat;
  sizes.forEach(([pw,ph],i)=>{
    c.drawImage(frame.photos[i],x,y,pw,ph);
    strokeRect(c,x,y,pw,ph,'#59361dc9',1.2);
    if(!i&&split){
      c.save();
      if(stack){y+=ph+split;c.translate(fw/2,y-split/2)}
      else{x+=pw+split;c.translate(x-split/2,fh/2);c.rotate(Math.PI/2)}
      goldLine(c,0,0,(stack?pw:ph)*.88);c.restore();
    }
  });
  c.restore();
  c.translate((w-plaqueW)/2,fh+gap);
  c.fillStyle='#59301f';c.fillRect(0,0,plaqueW,plaqueH);
  c.fillStyle=gradient(c.createLinearGradient(0,0,plaqueW,plaqueH),[[0,'#ebc283'],[.45,'#ffedbf'],[1,'#dfad69']]);
  c.fillRect(2,2,plaqueW-4,plaqueH-4);
  strokeRect(c,5,5,plaqueW-10,plaqueH-10,'#ad7647');
  for(const i of [8,plaqueW-8])for(const j of [8,plaqueH-8])ellipse(c,i,j,1.4,1.4,'#8e623b');
  c.font=ctx.font;c.textAlign='center';c.textBaseline='middle';
  lines.forEach((line,i)=>{
    const yy=plaqueH/2+(i-(lines.length-1)/2)*lineH;
    c.fillStyle='#fff6d3';c.fillText(line,plaqueW/2,yy+1);
    c.fillStyle='#422415';c.fillText(line,plaqueW/2,yy);
  });
  return {c,w,h};
}
function paintDoor(data,margins){
  const compact=innerHeight<=520;
  const h=Math.min(innerHeight-(compact?22:innerWidth>innerHeight?142:margins.total),775);
  const w=Math.min(innerWidth*(compact ? .55 : .935),h*(compact?1.36:.87));
  const c=paper(w,h);
  c.fillStyle=gradient(c.createLinearGradient(0,0,w,h),[[0,'#366965'],[.55,'#204c4b'],[1,'#102e33']]);
  c.fillRect(0,0,w,h);
  for(let x=0;x<w;x+=w/9)strokeRect(c,x,0,w/9,h,'#0f24272b');
  for(const [d,col] of [[3,'#112d2a'],[6,'#91a989'],[10,'#162b2d'],[14,'#d2ac68']])strokeRect(c,d,d,w-2*d,h-2*d,col,1.8);
  const nameH=compact?46:Math.min(h*.19,112);
  const textWidth=w-(compact?64:60);
  let size=clamp(w*.051,16,23),lines;
  do{
    c.font='600 '+size+'px '+galleryFont;
    lines=linesOf(c,data.summary,textWidth-5);
    if(lines.length*size*1.45<h-nameH-(compact?39:70)||size<=14)break;
    size-=.5;
  }while(true);
  const step=Math.min(size*1.86,(h-nameH-(compact?35:62))/lines.length);
  const bottom=nameH+step*lines.length;
  const top=(h-bottom)/2;
  c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff8df';
  lines.forEach((l,i)=>c.fillText(l,w/2,top+nameH+step*(i+.5)));
  c.font='bold '+Math.min(32,nameH*.5)+'px '+galleryFont;
  c.fillStyle='#ffda95';c.fillText(data.name,w/2,top+nameH*.35);
  goldLine(c,w/2,top+nameH*.76,w*.55);
  starMark(c,w/2,top+bottom+12,6,'#ffdb8c');
  return {c,w,h};
}

// One repeating panel of wallpaper, brass sconces, festoon lights and oak flooring.
function hallPanel(name){
  const tones={
    一月:['#5b8486','#214949'],二月:['#a66565','#622f38'],三月:['#788e66','#354f40'],
    四月:['#bd8583','#703e4c'],五月:['#b37850','#69332b'],六月:['#638e82','#20534f'],
    七月:['#568ca9','#214962'],八月:['#747ca8','#33375f'],九月:['#a68b52','#5b462b'],
    十月:['#af6650','#672c32'],十一月:['#99667c','#562d4b'],十二月:['#6682a1','#263e62']
  };
  const [soft,dark]=tones[name],c=surface(640,1200),rand=randomStream(985);
  c.fillStyle=gradient(c.createLinearGradient(0,0,0,850),[[0,dark],[.42,soft],[.86,dark],[1,'#251a22']]);
  c.fillRect(0,0,640,1200);
  for(let j=0;j<19;j++)for(let i=0;i<16;i++){
    starMark(c,40*i+10+20*(j%2),42*j+31,3,'#ffeba629');
  }
  fadeColor(c,320,365,320,455,'#fff1af75','#ffcc7300');
  for(let x=0;x<640;x+=128){
    c.fillStyle='#68402e';c.fillRect(x,673,128,169);
    strokeRect(c,x+9,685,110,140,'#a1623d',9);
    strokeRect(c,x+17,693,94,124,'#482922',4);
  }
  for(const y of [12,69,667,825]){
    c.fillStyle='#432224';c.fillRect(0,y-7,640,29);
    c.fillStyle='#864b32';c.fillRect(0,y,640,15);
    c.fillStyle='#e4ab68';c.fillRect(0,y+1,640,3);
  }
  c.fillStyle='#492528';c.fillRect(0,845,640,355);
  for(let j=0;j<12;j++){
    const y=847+j*31;
    for(let x=-j%3*95;x<640;x+=320){
      c.fillStyle='hsl('+(22+rand()*6)+' 45% '+(39+rand()*12)+'%)';
      c.fillRect(x,y,318,30);
      for(let k=0;k<21;k++){
        c.fillStyle=rand()<.5?'#fff1bd1c':'#36101922';
        c.fillRect(x+rand()*180,y+rand()*29,rand()*126,1);
      }
    }
  }
  c.fillStyle=gradient(c.createLinearGradient(0,845,0,1200),[[0,'#2d1016a8'],[.27,'#ffbd6d25'],[1,'#381a2744']]);
  c.fillRect(0,845,640,355);
  c.fillStyle=dark;c.fillRect(0,958,640,170);
  for(const y of [963,972,989,1097,1114,1123]){
    c.fillStyle='#dcae70';c.fillRect(0,y,640,3);
  }
  for(let x=40;x<640;x+=80){
    starMark(c,x,1044,16,'#efc3809e');
    starMark(c,x-40,1012,4,'#ffdc92');starMark(c,x-40,1075,4,'#ffdc92');
  }
  for(const x of [0,640]){
    box(c,x-10,394,20,96,7,'#492529');box(c,x-5,404,10,82,5,'#db9e58');
    ellipse(c,x,475,12,19,'#f4b76b');ellipse(c,x,426,20,23,'#fff8c9');
    polygon(c,[[x-24,366],[x+24,366],[x+40,428],[x-40,428]],'#ffde95');
    for(const y of [366,425])box(c,x-(y===366?25:41),y,y===366?50:82,5,2,'#bd7742');
    fadeColor(c,x,409,171,228,'#fff0adad','#ffb05a00');
  }
  c.beginPath();c.moveTo(0,100);c.quadraticCurveTo(320,228,640,100);
  c.strokeStyle='#422923';c.lineWidth=4;c.stroke();
  for(let x=20;x<640;x+=40){
    const u=x/640,y=107+256*u*(1-u);
    fadeColor(c,x,y,30,30,'#ffb340a6','#ff8a2000');ellipse(c,x,y,6,8,'#fff1af');
  }
  return c.canvas;
}
function makeGallery(data,c,onExit,reset,street){
  const D=galleryDepth,frames=data.frames.map((frame,i)=>({
    x:(i-(data.frames.length-1)/2)*frameSpacing,z:-D,frame
  }));
  const door={x:0,z:D};
  const displays=[...frames,door],panel=hallPanel(data.name);
  const ui=$('gallery'),turn=$('turn'),leave=$('leave'),caption=$('reading'),tabs=$('frames');
  const p={x:frames[0].x,z:1.25};
  let elapsed=0,phase=0,walk=0,view=0,back=false,focus=0,subject=null,auto=null,opening=0,done=false;
  let heldBack=false,readingTarget=frames[0],yaw=0,started=false;
  let w,h,slot,readY;
  function resize(){
    w=innerWidth;h=innerHeight;
    const margins=readingMargins();
    readY=h/2+(h>520&&w<=h?(margins.top-margins.bottom)/2:0);
    slot=Math.min(h*.57,w*.78);
    for(const item of displays){
      if(item.art)item.art.c.canvas.width=0;
      const art=item===door?paintDoor(data,margins):paintFrame(item.frame,margins);
      item.art=art;
      item.scale=Math.min(slot*.76/art.w,h*(item===door?.51:.37)/art.h);
      item.rect=null;
    }
  }
  let lastUI='';
  function updateUI(){
    const key=[back,!!auto,started||elapsed>6,focus>.1,focus>.85,displays.indexOf(subject),displays.indexOf(auto||nearest())].join('-');
    if(key===lastUI)return;
    lastUI=key;
    const reading=focus>.85&&subject;
    turn.querySelector('span').textContent=back?'看照片':'转身看门';
    leave.hidden=!(reading&&back);
    const text=reading?(back?data.summary:subject.frame.text):'';
    if(caption.textContent!==text)caption.textContent=text;
    tabs.hidden=back||frames.length===1;
    for(const [i,tab] of [...tabs.children].entries()){
      const active=(auto||subject||nearest())===frames[i];
      if(tab.classList.contains('active')!==active)tab.classList.toggle('active',active);
    }
    const hint=$('galleryHint');
    hint.hidden=!!(focus>.1||auto||started||elapsed>6||back);
  }
  function nearest(){
    return frames.reduce((a,b)=>Math.abs(a.x-p.x)<=Math.abs(b.x-p.x)?a:b);
  }
  function go(item){
    if(opening)return;
    started=true;reset();heldBack=false;auto=item;back=item===door;
    if(subject!==item)subject=null;
    updateUI();
  }
  turn.onclick=()=>go(back?nearest():door);
  leave.onclick=()=>{
    if(!opening&&focus>.85&&subject===door){
      reset();auto=null;opening=.001;ui.classList.add('opening');
    }
  };
  tabs.replaceChildren();
  for(const [i,item] of frames.entries()){
    const button=document.createElement('button');
    button.textContent=String(i+1).padStart(2,'0');
    button.setAttribute('aria-label','走向第'+(i+1)+'个画框');
    button.onclick=()=>go(item);
    tabs.append(button);
  }
  function tap(e){
    if(opening||Math.abs(view-Number(back))>.05)return;
    if(focus>.5)return;
    for(const item of (back?[door]:frames)){
      const r=item.rect;
      if(r&&Math.abs(e.clientX-r.x)<=r.w/2&&Math.abs(e.clientY-r.y)<=r.h/2){
        go(item);break;
      }
    }
  }
  $('world').addEventListener('click',tap);
  $('month').textContent=data.name;
  ui.hidden=false;$('town').classList.add('inside');
  resize();
  function drawDoor(width,height){
    const art=door.art;
    box(c,-width/2-14,-height/2-17,width+28,height+19,2,'#583023');
    strokeRect(c,-width/2-8,-height/2-10,width+16,height+14,'#cf9358',3);
    box(c,-width/2-21,-height/2-23,width+42,8,2,'#efb660');
    c.translate(-width/2,-height/2);
    if(opening){
      const sw=Math.min(street.width,street.height*width/height),sh=sw*height/width;
      c.drawImage(street,(street.width-sw)/2,(street.height-sh)/2,sw,sh,0,0,width,height);
      fadeColor(c,width/2,height*.37,width,height,'#fff7c688','#ffe7bd00');
      const a=clamp(opening/1.82,0,1);
      c.scale(Math.cos(1.52*a*a*(3-2*a)),1);
    }
    c.drawImage(art.c.canvas,0,0,width,height);
    box(c,width-14,height*.72-8,8,16,1,'#905f39');
    ellipse(c,width-10,height*.72,5,5,'#ffd177');
  }
  function drawDisplay(item,x,y,scale,wallLeft){
    const art=item.art,width=art.w*scale,height=art.h*scale;
    item.rect={x:x+wallLeft,y,w:width,h:height};
    if(x+width/2+30<0||x-width/2-30>w)return;
    c.save();c.translate(x,y);
    if(item===door)drawDoor(width,height);
    else{
      c.shadowBlur=11;c.shadowColor='#21131999';c.shadowOffsetY=5;
      c.drawImage(art.c.canvas,-width/2,-height/2,width,height);
      c.shadowBlur=0;c.shadowOffsetY=0;
      const bar=Math.min(width*.74,slot*.37);
      box(c,-bar/2,-height/2-13,bar,6,2,'#b87538');
      box(c,-bar/2,-height/2-9,bar,3,1,'#ffe6a6');
    }
    c.restore();
  }
  // Slide adjacent wall panels past the viewport during a turn.
  function drawWall(facingDoor,left,amount){
    const sign=facingDoor?-1:1;
    const offset=w/2-sign*p.x*slot/frameSpacing;
    c.save();c.translate(left,0);
    c.beginPath();c.rect(0,0,w,h);c.clip();
    for(let x=offset-slot/2-Math.ceil(offset/slot)*slot;x<w;x+=slot){
      c.drawImage(panel,Math.floor(x),0,Math.ceil(slot)+1,h);
    }
    c.fillStyle='rgba(25,12,20,'+(.51*amount+Math.min(view,1-view)*.72)+')';
    c.fillRect(0,0,w,h);
    for(const item of (facingDoor?[door]:frames)){
      if(item===readingTarget)continue;
      const y=facingDoor?h*.704-item.art.h*item.scale/2:h*.361;
      c.globalAlpha=1-amount;
      drawDisplay(item,offset+sign*item.x*slot/frameSpacing,y,item.scale,left);
    }
    if((readingTarget===door)===facingDoor){
      const target=readingTarget;
      const x=offset+sign*target.x*slot/frameSpacing;
      const y=facingDoor?h*.704-target.art.h*target.scale/2:h*.361;
      const zoom=1+1.45*clamp(opening-1.06,0,1.15)**2;
      c.globalAlpha=1;
      drawDisplay(target,x+(w/2-x)*amount,y+(readY-y)*amount,target.scale+(zoom-target.scale)*amount,left);
    }
    c.restore();
  }
  function draw(){
    const amount=focus*focus*(3-2*focus);
    const shift=Math.round(view*w);
    if(shift<w)drawWall(false,-shift,amount);
    if(shift>0)drawWall(true,w-shift,amount);
    if(amount<1){
      c.save();c.globalAlpha=1-amount;
      const depth=(D+(1-2*view)*p.z)/(2*D);
      drawWalker(c,w/2,h*(.75+.19*depth),Math.min(h*.118,w*.245),yaw,elapsed,phase,walk);
      c.restore();
    }
  }
  function animate(dt,v){
    elapsed+=dt;
    const approach=(a,b,rate)=>a+(b-a)*(1-Math.exp(-dt*rate));
    let dx=v.x,dz=v.y;
    if(opening){
      opening+=dt;dx=dz=0;
      if(opening>2.07&&!done){done=true;onExit()}
    }else if(dx||dz){
      started=true;auto=null;
      if(dz>.42&&Math.abs(dx)<.7&&!heldBack){
        heldBack=true;back=!back;subject=null;
      }
      if(dz<=.15)heldBack=false;
      if(heldBack)dz=-Math.abs(dz);
      if(back){dx=-dx;dz=-dz}
    }else heldBack=false;
    const step=4.35*dt;
    if(auto){
      dx=auto.x-p.x;dz=auto.z+(back?-1.74:1.74)-p.z;
      const length=Math.hypot(dx,dz);
      if(length<=step){p.x+=dx;p.z+=dz;auto=null;dx=dz=0}
      else{dx/=length;dz/=length}
    }
    const lastX=p.x,lastZ=p.z;
    p.x=clamp(p.x+step*dx,-6.45,6.45);
    p.z=clamp(p.z+step*dz,-D+1.68,D-1.68);
    const item=back?door:nearest();
    if(!auto&&Math.abs(item.z-p.z)<3.6&&Math.abs(dx)<.28){
      p.x=approach(p.x,item.x,back?3.4:5);
    }
    if(!auto&&Math.abs(item.z-p.z)<3.25&&Math.abs(item.x-p.x)<1.62&&Math.abs(dx)<.4){
      subject=item;
    }else if(!opening)subject=null;
    const delta=Math.hypot(p.x-lastX,p.z-lastZ),moving=delta>dt*.1;
    phase+=4.56*delta;walk=approach(walk,moving?1:0,12);
    const direction=moving?Math.atan2(lastX-p.x,lastZ-p.z)-(back?Math.PI:0):0;
    yaw+=Math.atan2(Math.sin(direction-yaw),Math.cos(direction-yaw))*(1-Math.exp(-dt*14));
    if(focus<.18||subject)view=approach(view,Number(back),5.1);
    const aim=subject&&Math.abs(view-Number(back))<.05;
    focus=approach(focus,aim?1:0,aim?6.8:10);
    if(focus>.998)focus=1;
    if(focus<.002)focus=0;
    if(aim)readingTarget=subject;
    updateUI();draw();
  }
  updateUI();
  return {animate,resize,turnAround:()=>go(door),dispose(){
    $('world').removeEventListener('click',tap);
    for(const item of displays)item.art.c.canvas.width=0;
    panel.width=street.width=0;
    ui.hidden=true;ui.classList.remove('opening');
    $('town').classList.remove('inside');
    tabs.replaceChildren();turn.onclick=null;leave.onclick=null;caption.textContent='';
  }};
}
