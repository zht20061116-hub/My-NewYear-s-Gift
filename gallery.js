'use strict';
window.albums={};
const albumLoads=new Map();
function loadAlbum(id){
  if(!albumLoads.has(id)){
    const promise=new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src='albums/'+id+'.js';
      script.onload=()=>resolve(albums[id]);script.onerror=reject;
      document.head.append(script);
    }).then(async data=>{
      const frames=[];
      for(const frame of data.frames){
        const photos=await Promise.all(frame.photos.map(async src=>{
          const img=new Image();img.src=src;await img.decode();return img;
        }));
        frames.push({text:frame.text,photos});
      }
      return {...data,frames};
    });
    albumLoads.set(id,promise);
    promise.catch(()=>albumLoads.delete(id));
  }
  return albumLoads.get(id);
}
const galleryDepth=7.5;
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
  const stack=aspect.length===2&&aspect[0]>1&&!land;
  const split=aspect.length===2?14:0;
  const outerW=maxW-mat*2,outerH=availableH-plaqueH-gap-mat*2;
  let sizes;
  if(stack){
    const scale=Math.min(1,(outerH-split)/(outerW/aspect[0]+outerW/aspect[1]));
    sizes=aspect.map(a=>[scale*outerW,scale*outerW/a]);
  }else{
    const h=Math.min(outerH,(outerW-split)/aspect.reduce((a,b)=>a+b));
    sizes=aspect.map(a=>[a*h,h]);
  }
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
  const scale=Math.min(4.15/w,4.6/h);
  return {c,w,h,scale,fw,fh,gap,plaqueW,plaqueH};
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
  return {c,w,h,scale:Math.min(3.95/w,5.25/h)};
}
function buildHall(scene,data){
  const rand=randomStream(985),b=new Builder();
  const spruce=0x315752,walnut=0x784535,brass=-0xf2be71;
  const tones={一月:['#5b8486','#214949'],二月:['#a66565','#622f38'],三月:['#788e66','#354f40']};
  const [soft,dark]=tones[data.name];
  function panel(c,w,h,x,y,z,angle=0,flat=false){
    const map=texture(c);map.anisotropy=4;
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
    mesh.position.set(x,y,z);mesh.rotation.y=angle;
    if(flat)mesh.rotation.x=-Math.PI/2;
    scene.add(mesh);return mesh;
  }
  const D=galleryDepth;
  // Warm oak planks and woven runner.
  const floor=surface(1536,1200);
  floor.fillStyle='#633729';floor.fillRect(0,0,1536,1200);
  for(let j=0;j<40;j++)for(let x=-(j%3)*78;x<1536;x+=234){
    const y=j*30;
    floor.fillStyle='hsl('+(23+rand()*5)+' 43% '+(42+rand()*11)+'%)';
    floor.fillRect(x,y,233,29);
    for(let k=0;k<19;k++){
      floor.fillStyle=rand()<.4?'#fff0c11b':'#4d26181b';
      floor.fillRect(x+rand()*100,y+rand()*28,rand()*135,rand()*1.3);
    }
  }
  haze(floor,768,550,1060,680,[[0,'#ffe1a147'],[.66,'#91553a20'],[1,'#351828c2']]);
  const ground=panel(floor,20,15,0,0,0,0,true);
  ground.material.transparent=false;ground.material.depthWrite=true;
  const rug=surface(768,1024);
  rug.fillStyle=dark;rug.fillRect(0,0,768,1024);
  for(const d of [6,14,36,45,67])strokeRect(rug,d,d,768-d*2,1024-d*2,'#eec381',d===14?6:2);
  for(let j=0;j<12;j++)for(let i=0;i<9;i++){
    const x=64+i*80,y=72+j*80;
    starMark(rug,x,y,12,'#f8cc8d64');
    starMark(rug,x+36,y+40,3,'#ffdd9a');
  }
  for(const r of [187,178,144,135]){
    rug.beginPath();rug.arc(384,512,r,0,TAU);rug.strokeStyle='#d7b272';rug.lineWidth=3;rug.stroke();
  }
  ellipse(rug,384,512,133,133,dark);
  starMark(rug,384,512,84,'#edcc8c');starMark(rug,384,512,42,soft);
  panel(rug,6.75,9,0,.014,0,0,true);
  const lampPositions=data.frames.length===2?[-5.2,0,5.2]:[-7,-2.41,2.41,7];
  for(const side of [-1,1]){
    const angle=side<0?0:Math.PI,z=side*D;
    const wall=surface(2000,820);
    wall.fillStyle=gradient(wall.createLinearGradient(0,0,0,820),[[0,dark],[.3,soft],[.8,dark],[1,'#2a1814']]);wall.fillRect(0,0,2000,820);
    for(let k=0;k<75;k++)for(let j=0;j<19;j++){
      const x=k*30+15*(j%2),y=37*j+12;
      starMark(wall,x,y,3,'#ffe9ae26');
    }
    for(const x of [270,524,1000,1476,1730]){
      haze(wall,x,306,315,500,[[0,'#ffe8a49c'],[1,'#ffc08000']]);
    }
    const wallMesh=panel(wall,20,8.2,0,4.1,z,angle);
    wallMesh.material.transparent=false;wallMesh.material.depthWrite=true;

    b.local(0,0,z,angle,()=>{
      b.box(walnut,0,.61,.06,20,1.22,.1);
      for(let j=0;j<20;j++){
        b.box(0x94553a,j-9.5,.63,.13,.94,1.12,.06);
        b.box(0x774437,j-9.5,.63,.17,.79,.91,.045);
      }
      for(const y of [.12,1.25,7.65,7.94]){
        b.box(walnut,0,y,.16,20,.19,.24);b.box(brass,0,y+.045,.29,20,.025,.04);
      }
      for(const x of [-9.67,-7.45,7.45,9.67]){
        b.box(0x633b2c,x,4,.13,.23,8,.24);
        b.box(brass,x,4,.255,.025,8,.027);
      }
      // Frosted windows and snowy pines.
      for(const sign of [-1,1]){
        const x=sign*(side>0?5.3:8.56),w=side>0?3.4:1.66;
        const pane=surface(400,570);
        pane.fillStyle=gradient(pane.createLinearGradient(0,0,0,570),[[0,'#183269'],[.5,'#caaccf'],[.85,'#ffdaab']]);pane.fillRect(0,0,400,570);
        for(let k=0;k<65;k++)ellipse(pane,rand()*400,rand()*400,rand()*3,rand()*3,'#fffadd');
        for(let j=0;j<11;j++){
          const u=rand()*400;
          polygon(pane,[[u-92,570],[u,160+rand()*210],[u+92,570]],j<6?'#6b7fac':'#364771');
        }
        panel(pane,w,3.85,side<0?x:-x,3.75,z-side*.08,angle);
        for(const dx of [-w/2,0,w/2])b.box(walnut,x+dx,3.75,.125,.105,3.95,.12);
        for(const yy of [1.8,3.57,5.7])b.box(walnut,x,yy,.15,w+.13,.12,.16);
        b.box(0xc28859,x,1.74,.25,w+.34,.16,.58);
      }
      for(const x of (side<0?lampPositions:[-2.73,2.73])){
        b.box(0x66462f,x,3.47,.12,.22,.98,.22);b.box(brass,x,3.53,.31,.12,.11,.48);
        b.pole(-0xffdfa3,x,3.97,.48,.31,.56,.62,12);
        b.round(-0xfff6c5,x,3.72,.48,.19,.19,.19);
        b.round(brass,x,3.37,.45,.07,.17,.07);
        const c=surface(128,128);
        haze(c,64,64,64,64,[[0,'#ffeba896'],[.31,'#ffc05741'],[1,'#ffb94200']]);
        panel(c,2.9,3.4,side<0?x:-x,3.88,z-side*.89,angle);
      }
      for(let i=-20;i<=20;i++){
        const x=i*.46,y=6.73+.36*Math.cos(x*1.34);
        b.box(0x583921,x,y,.23,.49,.033,.044,-.43*Math.sin(x*1.34));
        b.round(-0xffefb5,x,y-.09,.25,.067,.092,.068);
      }
    });
  }
  for(const s of [-1,1]){
    b.box(0x966748,s*10,4,0,.1,8.1,15.1);
    for(let k=0;k<10;k++)b.box(0x643527,s*9.86,4,k*1.61-7.29,.21,8,.12);
    for(const z of [-5.7,5.7]){
      const x=s*7.48;
      b.pole(0xbd6c4b,x,.51,z,.44,1,.128+1,16);
      b.pole(brass,x,.91,z,.53,.085,1,16);
      for(let j=0;j<22;j++){
        const t=rand()*TAU,r=rand()*.56;
        b.round(j%2?0x54835d:0x326857,x+r*Math.cos(t),1.52+rand()*.78,z+r*Math.sin(t),.19,.69,.16,-Math.cos(t)*.76,Math.sin(t)*.76);
      }
    }
    // Cushioned benches on the flanks leave the middle free for walking.
    for(const z of [-2.55,2.55]){
      const x=s*8.73;
      b.box(0x6a402b,x,.44,z,1.31,.67,3.63);
      b.box(0xc17a50,x,.87,z,1.4,.29,3.67);
      b.box(0xb7724c,x+s*.58,1.36,z,.3,1.28,3.7);
      for(const q of [-1,1]){
        b.box(0xe4ae6a,x,1.06,z+q*1.78,1.38,.61,.24);
        b.box(q>0?0xffd387:spruce,x+s*.24,1.44,z+q*1.16,.39,.87,.82,s*.25,.11*q);
      }
    }
  }
  b.box(0x845542,0,8.19,0,20,.2,15);
  for(let i=-3;i<=3;i++)b.box(0x5a301f,0,7.98,i*2.3,20,.29,.33);
  scene.add(b.mesh());

}
function makeGallery(data,renderer,onExit,reset,street){
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(54,1,.1,70);
  scene.background=new THREE.Color(0x8f6246);
  buildHall(scene,data);
  const hero=makeWalker(scene),p=hero.root.position;
  const floorShadow=new THREE.Mesh(new THREE.PlaneGeometry(1.8,1.35),new THREE.MeshBasicMaterial({
    map:shadowTexture(),color:0x281315,depthWrite:false,transparent:true,opacity:.75
  }));
  floorShadow.rotation.x=-Math.PI/2;scene.add(floorShadow);
  const D=galleryDepth,frames=data.frames.map((frame,i)=>({
    x:(i-(data.frames.length-1)/2)*4.72,z:-D,frame
  }));
  const door={x:0,z:D};
  const displays=[...frames,door];
  const ui=$('gallery'),turn=$('turn'),leave=$('leave'),caption=$('reading'),tabs=$('frames');
  let elapsed=0,phase=0,walk=0,view=0,back=false,focus=0,subject=null,auto=null,opening=0,done=false;
  let heldBack=false,readingTarget=frames[0];
  p.set(frames[0].x,0,1.25);
  function dispose(group){
    group.traverse(obj=>{
      obj.geometry?.dispose();
      if(obj.material&&obj.material!==townMaterial){
        obj.material.map?.dispose();obj.material.dispose();
      }
    });
    group.removeFromParent();
  }
  let margins;
  function resize(){
    margins=readingMargins();
    for(const item of displays){
      if(item.group)dispose(item.group);
      const exit=item===door,art=exit?paintDoor(data,margins):paintFrame(item.frame,margins);
      const {w,h,c,scale}=art,W=w*scale,H=h*scale;
      const mount=new THREE.Group(),leaf=new THREE.Group(),b=new Builder();
      mount.position.set(item.x,exit?H/2+.035:3.54,item.z+(exit?-.55:.49));
      mount.rotation.y=exit?Math.PI:0;
      scene.add(mount);mount.add(leaf);
      const face=new THREE.Mesh(new THREE.PlaneGeometry(W,H),new THREE.MeshBasicMaterial({
        map:texture(c),transparent:true,alphaTest:.4
      }));
      leaf.add(face);
      if(exit){
        const casing=new Builder();
        for(const sign of [-1,1]){
          casing.box(0x704032,sign*(W/2+.123),0,-.12,.24,H+.31,.36);
          casing.box(-0xc19055,sign*(W/2+.123),0,.07,.059,H+.29,.03);
        }
        casing.box(0x754337,0,H/2+.17,-.12,W+.68,.3,.39);
        casing.box(-0xffce77,0,H/2+.23,.086,W+.68,.049,.032);
        const aspect=W/H;
        const outside=surface(Math.round(1024*aspect),1024);
        const sw=Math.min(street.width,street.height*aspect),sh=sw/aspect;
        outside.drawImage(street,(street.width-sw)/2,(street.height-sh)/2,sw,sh,0,0,outside.canvas.width,1024);
        haze(outside,outside.canvas.width/2,370,740,680,[[0,'#fffbd9bc'],[1,'#ffd88400']]);
        const viewOutside=new THREE.Mesh(new THREE.PlaneGeometry(W+.08,H+.02),new THREE.MeshBasicMaterial({map:texture(outside)}));
        viewOutside.position.z=-.105;mount.add(viewOutside,casing.mesh());
        leaf.position.x=-W/2;
        face.position.x=W/2;
        b.box(0x24544e,W/2,0,-.042,W,H,.079);
        b.round(-0xe5aa51,W-.17,-.23*H,.085,.081,.081,.085);
        b.box(-0xc19055,W-.17,-.23*H,.04,.109,.28,.062);
        // Open toward the room, with the entire letter attached to the leaf.
      }else{
        const dy=(h-art.fh)*scale/2;
        b.box(0x583222,0,dy,-.102,art.fw*scale,art.fh*scale,.192);
        b.box(0x633922,0,-(h-art.plaqueH)*scale/2,-.077,art.plaqueW*scale,art.plaqueH*scale,.139);
        b.box(-0xffdc93,0,H/2+.22,.05,Math.min(W*.78,2.2),.073,.17);
        b.box(0xd59a47,0,H/2+.28,.05,Math.min(W*.78,2.2),.089,.18);
        b.box(0x5c3726,0,H/2+.27,-.15,.119,.122,.41);
      }
      leaf.add(b.mesh());
      Object.assign(item,{group:mount,leaf,scale,H,W,h});
    }
  }
  let lastUI='';
  function updateUI(){
    const key=[back,!!auto,elapsed>6,focus>.1,focus>.85,displays.indexOf(subject),displays.indexOf(auto||nearest())].join('-');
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
    hint.hidden=!!(focus>.1||auto||elapsed>6||back);
  }
  function nearest(){
    return frames.reduce((a,b)=>Math.abs(a.x-p.x)<=Math.abs(b.x-p.x)?a:b);
  }
  function go(item){
    if(opening)return;
    reset();heldBack=false;auto=item;back=item===door;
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
  const ray=new THREE.Raycaster();
  function tap(e){
    if(opening||Math.abs(view-(back?Math.PI:0))>.1)return;
    ray.setFromCamera({x:2*e.clientX/innerWidth-1,y:1-2*e.clientY/innerHeight},camera);
    for(const item of (back?[door]:frames)){
      if(ray.intersectObject(item.group,true).length){go(item);break}
    }
  }
  $('world').addEventListener('click',tap);
  $('month').textContent=data.name;
  ui.hidden=false;$('town').classList.add('inside');
  resize();
  function animate(dt,v){
    elapsed+=dt;
    const approach=(a,b,rate)=>a+(b-a)*(1-Math.exp(-dt*rate));
    const move=v.clone();
    if(opening){
      opening+=dt;
      const a=clamp(opening/1.82,0,1);
      door.leaf.rotation.y=-1.52*a*a*(3-2*a);
      move.set(0,0);
      if(opening>2.07&&!done){done=true;onExit()}
    }else if(move.lengthSq()){
      auto=null;
      if(move.y>.42&&Math.abs(move.x)<.7&&!heldBack){
        // A sustained pull turns once. Releasing the stick restores screen-relative axes.
        heldBack=true;back=!back;subject=null;
      }
      if(move.y<=.15)heldBack=false;
      if(heldBack)move.y=-Math.abs(move.y);
      if(back)move.multiplyScalar(-1);
    }else heldBack=false;
    const speed=4.35,step=speed*dt;
    if(auto){
      const target=auto.z+(back?-1.74:1.74);
      move.set(auto.x-p.x,target-p.z);
      if(move.length()<=step){p.set(auto.x,0,target);auto=null;move.set(0,0)}
      else move.normalize();
    }
    const lastX=p.x,lastZ=p.z;
    p.x=clamp(p.x+step*move.x,-6.45,6.45);
    p.z=clamp(p.z+step*move.y,-D+1.68,D-1.68);
    const item=back?door:nearest();
    if(!auto&&Math.abs(item.z-p.z)<3.6&&Math.abs(move.x)<.28){
      p.x=approach(p.x,item.x,back?3.4:5);
    }
    if(!auto&&Math.abs(item.z-p.z)<3.25&&Math.abs(item.x-p.x)<1.62&&Math.abs(move.x)<.4){
      subject=item;
    }else if(!opening)subject=null;
    const delta=Math.hypot(p.x-lastX,p.z-lastZ),moving=delta>dt*.1;
    phase+=4.56*delta;walk=approach(walk,moving?1:0,12);
    const rot=hero.root.rotation;
    const yaw=moving?Math.atan2(lastX-p.x,lastZ-p.z):back?Math.PI:0;
    rot.y+=Math.atan2(Math.sin(yaw-rot.y),Math.cos(yaw-rot.y))*(1-Math.exp(-dt*14));
    hero.animate(elapsed,phase,walk);
    floorShadow.position.set(p.x,.03,p.z);
    if(focus<.18||subject)view=approach(view,back?Math.PI:0,5.1);
    const aim=subject&&Math.abs(view-(back?Math.PI:0))<.16;
    focus=approach(focus,aim?1:0,aim?6.8:10);
    if(focus>.998)focus=1;
    if(focus<.002)focus=0;
    const f=focus*focus*(3-2*focus);
    const w=innerWidth,h=innerHeight,ratio=w/h;
    const dist=ratio<.85?7:5.6,fh=ratio<.85?1.29:1.02;
    const pose=new THREE.Vector3(p.x*.88+Math.sin(view)*dist,3.15,p.z+Math.cos(view)*dist);
    if(aim)readingTarget=subject;
    const target=readingTarget;
    const aimY=target.group.position.y;
    const targetDistance=h*target.scale/fh;
    const zoom=clamp(opening-1.06,0,1.15);
    const sign=target===door?-1:1;
    const readPos=new THREE.Vector3(target.x,aimY,target.group.position.z+sign*targetDistance*(1-.55*zoom*zoom));
    camera.position.copy(pose).lerp(readPos,f);
    camera.rotation.order='YXZ';camera.rotation.y=view;
    camera.rotation.x=-.159*(1-f);
    camera.aspect=ratio;camera.fov=2*Math.atan(fh/2)*180/Math.PI;
    // Cut away the wall behind the camera, keeping the walker and the opposite wall in view.
    camera.near=.08+Math.max(0,dist-1.42)*(1-f);
    camera.far=80;
    const portrait=ratio<=1,compact=h<=520;
    const top=compact?0:portrait?margins.top:71;
    const bottom=compact?0:portrait?margins.bottom:71;
    const shift=(top-bottom)*.5*f;
    camera.setViewOffset(w,h,0,-shift,w,h);
    hero.root.visible=f<.55;floorShadow.visible=hero.root.visible;
    updateUI();renderer.render(scene,camera);
  }
  updateUI();
  return {animate,resize,turnAround:()=>go(door),dispose(){
    $('world').removeEventListener('click',tap);
    ui.hidden=true;ui.classList.remove('opening');
    $('town').classList.remove('inside');
    tabs.replaceChildren();turn.onclick=null;leave.onclick=null;caption.textContent='';
    dispose(scene);
  }};
}
