'use strict';

// Local artwork faces the road. Mirror the whole cottage for the opposite bank.
function cottage(id){
  const c=surface(720,640),rand=randomStream(id*371);
  c.translate(190,590);c.lineCap='round';c.lineJoin='round';
  const wall=['#c2664c','#50888a','#d79a59','#b36168','#647eb0','#bd7051'][(id-1)%6];
  const wood='#593241',snow='#eef6ff';
  const pane=(x,y,w,h)=>{
    c.save();c.translate(x,y);
    box(c,-w/2-8,-h/2-8,w+16,h+16,4,wood);
    box(c,-w/2-3,-h/2-3,w+6,h+6,2,'#da8754');
    const g=gradient(c.createLinearGradient(0,-h/2,0,h/2),[[0,'#ff9a31'],[.6,'#fff7a8'],[1,'#ffbb4c']]);
    box(c,-w/2,-h/2,w,h,1,g);
    box(c,-2,-h/2,4,h,1,wood);box(c,-w/2,-h*.1,w,4,1,wood);
    box(c,-w*.7,h/2+5,w*1.4,9,3,wood);
    ellipse(c,0,h/2+4,w*.72,6,snow);
    fadeColor(c,0,0,w*1.46,h*1.18,'#ffb32577','#ff732500');
    c.restore();
  };
  // Receding wall, chimney and roof.
  c.save();c.transform(1,-.23,0,1,137,9);
  box(c,0,-254,271,254,2,'#674456');
  for(let y=-246;y<0;y+=19)box(c,0,y,270,16,1,'#ffffff0d');
  pane(72,-122,65,90);pane(192,-122,59,90);
  c.restore();
  polygon(c,[[0,-487],[274,-470],[454,-287],[153,-224]],'#504056');
  polygon(c,[[0,-511],[277,-492],[459,-314],[154,-242]],gradient(c.createLinearGradient(200,-497,230,-249),[[0,'#fff9ec'],[.45,'#d5e1ff'],[1,'#95a5d7']]));
  for(let i=0;i<16;i++)ellipse(c,158+i*19,-249-i*4.15,20,10+rand()*6,'#bac9ee');
  box(c,218,-527,46,96,1,'#88444a');
  for(let y=-511;y<-430;y+=14)box(c,219,y,44,2,1,'#5f3443');
  box(c,212,-535,58,16,2,wood);ellipse(c,241,-536,34,9,snow);
  // Front gable, timber boards and window shutters.
  c.save();c.transform(1,.12,0,1,0,-5);
  polygon(c,[[-133,0],[-133,-270],[0,-466],[137,-270],[137,0]],wall);
  for(let y=-258;y<0;y+=19){
    box(c,-130,y,262,3,1,'#401f3670');box(c,-130,y+3,262,2,1,'#ffe6ac44');
  }
  for(const s of [-1,1]){
    box(c,s*131-6,-273,12,276,1,wood);
    for(let k=1;k<4;k++)box(c,s*k*30-4,-466+k*43,8,205-k*43,1,wood);
    box(c,s*91-38,-172,76,88,3,'#4c3446');
    pane(s*91,-129,44,78);
  }
  box(c,-137,-269,274,15,2,wood);box(c,-137,-22,274,24,2,wood);
  pane(0,-328,48,63);
  // Lit entry and wreath.
  box(c,-48,-213,96,214,6,'#442535');box(c,-41,-202,82,202,4,'#ffcf72');
  box(c,-37,-198,74,196,2,id%2?'#1d5556':'#962c33');
  box(c,-29,-89,58,70,3,'#230f2559');box(c,-25,-85,50,62,2,'#ffffff17');
  pane(0,-152,43,49);
  for(let i=0;i<23;i++){
    const x=22*Math.cos(i*TAU/23),y=-125+23*Math.sin(i*TAU/23);
    ellipse(c,x,y,8,8,i%2?'#275648':'#3d784d');
    if(i%4===0)ellipse(c,x,y,4,4,'#ff4e35');
  }
  for(const s of [-1,1])ellipse(c,7*s,-148,11,6,'#ec3731',s*.4);
  ellipse(c,-27,-91,5,6,'#ffd97a');
  box(c,-59,-226,118,15,4,wood);ellipse(c,0,-226,62,9,snow);
  box(c,-59,-5,118,14,2,'#ad7872');box(c,-67,7,134,11,2,'#654055');
  fadeColor(c,0,-60,120,155,'#ff9a352e','#fff35500');
  c.restore();
  for(const s of [-1,1]){
    const slope=1.49+s*.12;
    line(c,[[0,-480],[s*154,-480+154*slope]],wood,34);
    line(c,[[0,-498],[s*158,-498+158*slope]],'#bdcaef',34);
    line(c,[[0,-506],[s*158,-506+158*slope]],snow,25);
    for(let i=0;i<14;i++){
      const x=i*12;
      ellipse(c,s*x,-501+x*slope,11+rand()*7,16,snow,-s*.49);
      const y=-450+x*slope;
      fadeColor(c,s*x,y,25,25,'#ffab36c9','#ff902400');
      ellipse(c,s*x,y,4.2,5.7,'#fff3ad');
    }
    for(let i=0;i<8;i++)ellipse(c,s*(85+rand()*69),s*11,24,10+rand()*14,'#d5e3fd');
  }
  return c.canvas;
}
function pineTree(decorated){
  const c=surface(360,640),rand=randomStream(516);
  c.translate(180,626);
  box(c,-15,-115,30,115,3,'#503245');
  for(let k=0;k<5;k++){
    const y=-75-96*k,r=163-k*25;
    for(const [offset,width,color] of [[0,1,'#213958'],[-18,.98,'#27556a'],[-33,.94,'#93a7d7'],[-51,.89,'#e2eeff']]){
      const b=y+offset;
      c.beginPath();c.moveTo(0,y-182);
      c.quadraticCurveTo(.42*r,b-42,width*r,b-13);
      for(let j=1;j<=8;j++){
        const x=width*r*(1-j/4);
        c.quadraticCurveTo(x+width*r/8,b+rand()*23,x,b-13+Math.sin(j*Math.PI/8)*12);
      }
      c.quadraticCurveTo(-.42*r,b-42,0,y-182);c.fillStyle=color;c.fill();
    }
    if(decorated){
      for(let i=-3;i<=3;i++){
        const x=i*r*.275,b=y-16-i*i*2.2;
        fadeColor(c,x,b,28,28,'#ffaf49c2','#ff842900');ellipse(c,x,b,5,6,'#ffe783');
      }
    }
  }
  return c.canvas;
}
function lantern(){
  const c=surface(320,470);
  c.translate(160,460);
  box(c,-8,-293,16,293,6,'#303054');box(c,-18,-46,36,46,5,'#3e3451');
  for(const y of [-50,-62,-270,-282])box(c,-13,y,26,6,2,'#d48b4d');
  polygon(c,[[-35,-364],[35,-364],[21,-294],[0,-275],[-21,-294]],'#362d4b');
  polygon(c,[[-28,-360],[28,-360],[15,-301],[-15,-301]],'#fff5ac');
  for(const s of [-1,1])line(c,[[s*12,-361],[s*7,-298]],'#9f5436',4);
  polygon(c,[[-44,-357],[0,-399],[44,-357]],'#363153');
  polygon(c,[[-42,-368],[0,-401],[42,-368]],'#e2edff');
  ellipse(c,0,-400,6,9,'#f6bf69');
  haze(c,0,-330,158,140,[[0,'#ffef9fe0'],[.29,'#ffb3478c'],[1,'#ff893000']]);
  return c.canvas;
}

// A shared two-dimensional walker. Yaw zero points away from the viewer.
function drawWalker(c,x,y,scale,yaw,time,phase,walk){
  const stride=Math.sin(phase)*walk,side=-Math.sin(yaw),front=-Math.cos(yaw);
  const red='#e42b36',cream='#fff1ce',hair='#492433';
  c.save();c.translate(x,y);c.scale(scale/100,scale/100);
  fadeColor(c,0,3,68,19,'#201934a8','#20193400');
  for(const s of [-1,1]){
    c.save();c.translate(s*(14+stride*side*14),-Math.max(0,s*Math.cos(phase))*11*walk+s*stride*front*5);
    box(c,-9,-46,18,36,6,'#32304e');
    box(c,-11,-22,22,21,5,'#75332b');
    box(c,-12,-25,24,7,2,'#be6434');
    box(c,-12+side*4,-13,25,14,6,'#462433');
    c.restore();
  }
  c.translate(0,-Math.sin(time*2.7)*1.4-Math.abs(stride)*5);c.rotate(.043*stride);
  c.save();c.translate(-22,-85);c.rotate(-.5+.18*Math.sin(time*4)+walk*.32);
  box(c,-48,-7,48,15,2,'#ffa829');
  for(const dx of [-37,-42])box(c,dx,-7,2,15,0,cream);
  for(let k=-2;k<3;k++)box(c,-53,k*3,7,1.7,0,'#ef8723');
  c.restore();
  for(const s of [-1,1]){
    c.save();c.translate(s*21,-79);c.rotate(-s*(.38-stride*side*.49));
    ellipse(c,0,36,9,10,hair);box(c,-11,0,22,31,9,red);box(c,-11,25,22,7,3,cream);
    c.restore();
  }
  polygon(c,[[-21,-86],[21,-86],[34,-33],[0,-29],[-34,-33]],gradient(c.createLinearGradient(-27,0,28,0),[[0,'#a21b32'],[.5,'#ff4841'],[1,'#be1531']]));
  line(c,[[-32,-37],[0,-34],[32,-37]],cream,3);
  if(front>0)for(let i=0;i<3;i++)ellipse(c,side*18,-49-i*10,3,3,'#ffbe57');
  if(front<.42){
    c.save();c.translate(-20*side,-61);c.scale(1-.4*Math.abs(side),1);
    box(c,-21,-16,42,36,7,'#632f28');box(c,-19,-14,38,31,5,'#cb6128');
    box(c,-20,-16,40,15,4,'#ff9d45');box(c,-4,-7,8,15,2,'#823b2c');box(c,-4,0,8,5,1,'#ffde78');
    c.restore();
  }
  ellipse(c,0,-113,41,36,hair);
  for(let i=-3;i<=3;i++)ellipse(c,i*9,-95-i*i,12,13,hair);
  if(front>-.45){
    const profile=1-Math.max(0,1-front)*.39;
    c.save();c.translate(side*19,-110);c.scale(profile,1);
    ellipse(c,0,0,34,29,'#ffc19a');
    for(const s of [-1,1]){
      if(s*side>.82)continue;
      ellipse(c,15*s+side*10,1,3.3,5.8,'#351f33');
      ellipse(c,21*s+side*9,10,6,3.2,'#fa8373');
    }
    c.restore();
  }
  ellipse(c,0,-84,37,10,'#e96522');ellipse(c,0,-89,38,9,'#ffbc32');
  ellipse(c,-1,-140,43,34,gradient(c.createLinearGradient(-32,-165,28,-125),[[0,'#ff6249'],[.5,red],[1,'#ab1431']]));
  box(c,-46,-143,92,22,10,'#b51734');box(c,-46,-144,92,18,9,red);
  line(c,[[-43,-129],[0,-126],[43,-129]],cream,3);
  for(let i=-4;i<=4;i++)ellipse(c,i*9.5,-135-i*i*.14,2.7,2.7,cream);
  ellipse(c,-9,-177,15,14,cream);
  for(let i=0;i<10;i++)ellipse(c,-9+11*Math.cos(i*.63),-177+10*Math.sin(i*.63),6,6,cream);
  c.restore();
}

function makeStreet(c,player){
  const rand=randomStream(351),snow=paintSnow(),trees=[pineTree(false),pineTree(true)],lamp=lantern();
  const houses=homes.slice(0,6).map(home=>cottage(home.id));
  const objects=[],tracks=[],reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const flakes=Array.from({length:275},()=>({x:rand(),y:rand(),size:.5+rand()**2*2.6,speed:.02+rand()*.065}));
  function tree(x,z,h,lit=false){
    objects.push({x,z,image:trees[+lit],width:h*.5625,height:h,anchor:.5,base:.98});
  }
  function light(x,z){
    objects.push({x,z,image:lamp,width:2.56,height:3.76,anchor:.5,base:.98});
  }
  function fence(s,z,length){
    for(let i=0;i<=length;i++){
      objects.push({x:s*2.94,z:z+i*.42,post:true,rail:i>0,tall:i===0||i===length});
    }
  }
  for(const {id,side:s,x,z} of homes){
    objects.push({x,z,image:houses[(id-1)%6],width:7.2,height:6.4,anchor:190/720,base:590/640});
    tree(s*6.55,z+1.5,6.3+rand()*1.4);
    tree(s*4.96,z+2.4,4.3+rand(),true);
    tree(s*3.9,z+3.5,2.3+rand()*.7);
    light(s*2.62,z+3.6);
    fence(s,z+1.55,7);fence(s,z-2.9,4);
  }
  for(const s of [-1,1]){
    tree(s*5.25,1.44,6);tree(s*4.06,2.5,3.23,true);fence(s,.18,10);
    for(let i=0;i<30;i++)tree(s*(3.75+rand()*10),-end+3-rand()*22,2.4+rand()*5.3,i%5===0);
    fence(s,-end-4,14);light(s*2.62,-end+1.5);
  }
  objects.sort((a,b)=>a.z-b.z);
  let w,h,sky,horizon,dist,eye,focal,follow;
  function resize(width,height){
    w=width;h=height;
    const narrow=clamp((1.14-w/h)/.69,0,1);
    dist=5.4+narrow*2.1;follow=.59+narrow*.15;
    horizon=h*(.346-.035*narrow);
    focal=Math.min(h*.168,w*.178)*dist;
    eye=(h*(.805-.116*narrow)-horizon)*dist/focal;
    sky=paintSky(w/h,horizon/h);
  }
  function distance(t){return dist+(reduced?0:1.65*Math.max(0,1-t/1.85)**3)}
  function project(x,z,t){
    const scale=focal/Math.max(.01,distance(t)+player.z-z);
    return {x:w/2+(x-follow*player.x)*scale,y:horizon+eye*scale,scale};
  }
  function printStep(time){
    const yaw=player.yaw,s=tracks.length%2?.14:-.14;
    tracks.push({x:player.x+s*Math.cos(yaw)+.12*Math.sin(yaw),z:player.z-s*Math.sin(yaw)+.12*Math.cos(yaw),yaw,time});
    if(tracks.length>28)tracks.splice(0,2);
  }
  // Invert the ground projection for each horizontal strip of the painted road.
  function road(t){
    c.fillStyle='#98a9d2';c.fillRect(0,horizon,w,h-horizon);
    const dz=distance(t)+player.z,step=Math.max(2,Math.round(h/285));
    const depth=y=>focal*eye/(y-horizon);
    for(let y=horizon+1;y<h;y+=step){
      const scale=(y+step*.5-horizon)/eye;
      const near=depth(y+step),far=depth(y);
      if(dz-near<-73)continue;
      c.drawImage(snow,0,(73+dz-far)*48,1024,(far-near)*48,
        w/2-(512/48+follow*player.x)*scale,y,1024/48*scale,step+.7);
    }
    c.fillStyle=gradient(c.createLinearGradient(0,horizon,0,horizon+h*.25),[[0,'#fff0c9'],[.24,'#ffd1b8'],[1,'#ffccc000']]);
    c.fillRect(0,horizon-1,w,h*.25);
    for(const mark of tracks){
      const age=t-mark.time;
      if(age>8.4)continue;
      const p=project(mark.x,mark.z,t);
      if(p.y>h+20)continue;
      c.globalAlpha=.45-age*.053;
      ellipse(c,p.x,p.y,p.scale*.082,p.scale*.062,'#52669b',-mark.yaw);
    }
    c.globalAlpha=1;
  }
  function draw(t,phase,walk,showPlayer){
    c.drawImage(sky,0,0,w,sky.height*w/sky.width);
    road(t);
    const finish=clamp((-player.z-end+10)/10,0,1);
    for(const obj of objects){
      const d=player.z-obj.z;
      if(d>40||d+distance(t)<.85)continue;
      const p=project(obj.x,obj.z,t),u=p.scale;
      const sign=Math.sign(obj.x);
      if((p.x-w/2)*sign>w/2+u*(obj.post?.5:obj.width*obj.anchor))continue;
      c.globalAlpha=clamp(1-Math.max(0,d-4)*(.027+.048*finish),0,1);
      if(obj.post){
        const height=obj.tall?.82:.65;
        if(obj.rail){
          const q=project(obj.x,obj.z-.42,t);
          for(const y of [.24,.52])line(c,[[q.x,q.y-y*q.scale],[p.x,p.y-y*u]],'#81505a',.095*u);
          line(c,[[q.x,q.y-.58*q.scale],[p.x,p.y-.58*u]],'#e6edff',.055*u);
        }
        box(c,p.x-u*.069,p.y-height*u,.138*u,height*u,u*.02,'#653e4e');
        ellipse(c,p.x,p.y-height*u,.113*u,.061*u,'#e9f3ff');
        ellipse(c,p.x,p.y,u*.33,u*.137,'#c5d6f5');
      }else{
        c.save();c.translate(p.x,p.y);c.scale(sign*u,u);
        c.drawImage(obj.image,-obj.width*obj.anchor,-obj.height*obj.base,obj.width,obj.height);
        c.restore();
      }
    }
    c.globalAlpha=1;
    fadeColor(c,w/2,horizon,h*(.52+finish*.35),h*(.19+finish*.25),'#ffedbede','#ffd7a100');
    if(showPlayer){
      const p=project(player.x,player.z,t);
      drawWalker(c,p.x,p.y,p.scale,player.yaw,t,phase,walk);
    }
    for(const flake of flakes){
      const y=(flake.y+t*flake.speed-player.z*.003)%1;
      const x=flake.x*w+Math.sin(t*.8+flake.y*42)*13-player.x*flake.size*15;
      ellipse(c,(x+w)%w,y*h,flake.size,flake.size,'#fffafaad');
    }
  }
  return {resize,project,draw,printStep};
}
