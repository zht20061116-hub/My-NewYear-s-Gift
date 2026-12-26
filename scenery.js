'use strict';
const TAU=Math.PI*2, clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
function randomStream(seed){
  return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
}
function surface(w,h){
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  return canvas.getContext('2d');
}
function gradient(g,stops){
  for(const [t,c] of stops) g.addColorStop(t,c);
  return g;
}
function ellipse(c,x,y,rx,ry,color,rot=0){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,rot,0,TAU);c.fill();
}
function haze(c,x,y,w,h,colors){
  c.save();c.translate(x,y);c.scale(w,h);
  c.fillStyle=gradient(c.createRadialGradient(0,0,0,0,0,1),colors);
  c.fillRect(-1,-1,2,2);c.restore();
}
function polygon(c,points,color){
  c.fillStyle=color;c.beginPath();
  for(const [x,y] of points)c.lineTo(x,y);
  c.closePath();c.fill();
}
function texture(c){
  const tex=new THREE.CanvasTexture(c.canvas);
  tex.colorSpace=THREE.SRGBColorSpace;
  return tex;
}
// The horizon is matched to the camera pitch. Coordinates here are in sky-height units.
function paintSky(aspect,horizon){
  const rand=randomStream(386);
  const w=clamp(Math.round(1480*aspect),800,3000),h=Math.round(w/aspect);
  const c=surface(w,Math.min(h,Math.ceil(h*horizon+40)));
  const unit=h*horizon,span=w/unit;
  c.scale(unit,unit);c.translate(span/2,0);
  c.fillStyle=gradient(c.createLinearGradient(0,0,0,1),[
    [0,'#162853'],[.28,'#405597'],[.54,'#898dcc'],[.73,'#eb9caa'],[.9,'#ffb477'],[1,'#ffedbb']]);
  c.fillRect(-span/2,0,span,1.2);
  for(let i=0;i<span*57;i++){
    const x=(rand()-.5)*span,y=.75*rand(),s=(.001+rand()**4*.0035);
    c.globalAlpha=(1-y)*(.45+rand()*.7);
    ellipse(c,x,y,s,s,'#fff9e3');
    if(s>.0038){
      haze(c,x,y,.033,.033,[[0,'#fbf5ffcc'],[1,'#fcf7ff00']]);
      polygon(c,[[x-s*3,y],[x-s*.55,y-s*.6],[x,y-4*s],[x+s*.55,y-s*.6],[x+s*3,y],[x+s*.5,y+s*.6],[x,y+4*s],[x-s*.5,y+s*.6]],'#fff9dc');
    }
  }
  c.globalAlpha=1;
  for(let i=0;i<span*12;i++){
    const x=(rand()-.5)*span,y=.28+rand()*.6+Math.max(0,1-Math.abs(x))*.15;
    const size=.08+rand()*.42;
    c.globalAlpha=.06+rand()*.21;
    const fill=gradient(c.createLinearGradient(0,y-.05,0,y+.028),[[0,'#8586c9'],[.65,'#ffc0c6'],[1,'#ffe0b9']]);
    for(let k=0;k<8;k++){
      const dx=rand()-.5;
      ellipse(c,x+dx*size,y+dx*.009,size*(.22+rand()*.42),(.002+rand()**3*.04)*(1-Math.abs(dx)*1.7),fill,-.028*Math.sign(x));
    }
  }
  c.globalAlpha=1;
  for(let j=0;j<3;j++){
    let last;
    for(let x=-span/2-.5;x<span/2+.45;){
      const y=1-(.07+rand()*.3)*Math.min(1,Math.abs(x)*1.26)*(1-j*.18)+j*.002;
      if(last){
        let [a,b]=last;
        const mx=a+(x-a)*(.32+rand()*.34),my=Math.max(y,b)+.08*rand();
        const col=['#b294bd','#877eae','#62669d'][j];
        polygon(c,[[a,b],[mx,my],[x,y],[x,1.15],[a,1.15]],col);
        if(y<my-.07)polygon(c,[[mx,my],[x,y],[x-.044,y+.1],[x-.057,y+.078]],['#f6c4ca','#e0b6ce','#a198bf'][j]);
      }
      last=[x,y];x+=.18+rand()*.42;
    }
  }
  for(let i=0;i<span*125;i++){
    const x=(rand()-.5)*span,y=1.04-Math.min(1,Math.abs(x)*1.3)*(.08+.09*rand()+.034*Math.cos(x*7));
    polygon(c,[[x-.03,1.1],[x,y],[x+.03,1.1]],'#515f90');
  }
  haze(c,0,.96,1.27,.78,[[0,'#fffddc'],[.18,'#ffe4a8c9'],[.38,'#ffc17890'],[.7,'#fc91a04f'],[1,'#ff9d7a00']]);
  haze(c,0,.95,.47,.47,[[0,'#ffffff'],[.23,'#fff7b6'],[.53,'#ffda7691'],[1,'#ffbe6400']]);
  ellipse(c,0,.933,.071,.071,'#fffef0');
  haze(c,0,.99,1.7,.037,[[0,'#fffceb'],[1,'#ffca7300']]);
  c.fillStyle=gradient(c.createLinearGradient(0,1,0,1.09),[[0,'#ffcfb400'],[1,'#ffcfb4']]);
  c.fillRect(-span/2,1,span,.19);
  const sky=texture(c);
  sky.repeat.y=h/c.canvas.height;sky.offset.y=1-sky.repeat.y;
  return sky;
}
const rows=6, start=4.65, spacing=7.65, end=start+(rows-1)*spacing+6;
const doorX=3.31;
const homes=Array.from({length:rows*2},(_,i)=>({
  id:i+1,side:i%2?1:-1,x:i%2?doorX:-doorX,z:-start-Math.floor(i/2)*spacing,
  title:String(i+1).padStart(2,'0')+' 号小屋',message:'屋里的故事，留待下一次相遇。'
}));
function paintSnow(){
  const c=surface(1024,4096),rand=randomStream(724);
  c.scale(48,48);c.translate(512/48,73);
  const edge=512/48;
  c.fillStyle=gradient(c.createLinearGradient(-6,0,6,0),[
    [0,'#7884ae'],[.19,'#a4b5dd'],[.27,'#b7c8ec'],[.32,'#8097ca'],[.5,'#efdae0'],[.68,'#8097ca'],[.73,'#b7c8ec'],[.81,'#a4b5dd'],[1,'#7884ae']]);
  c.fillRect(-edge,-73,2*edge,86);
  for(let i=0;i<1900;i++){
    const x=(rand()-.5)*9,z=rand()*80-72;
    haze(c,x,z,.1+rand()*.95,.06+rand()*.59,[[0,rand()>.48?'#5b78b335':'#fff4ee55'],[1,'#e6daea00']]);
  }
  for(const side of [-1,1]){
    for(let i=0;i<1400;i++){
      const x=side*(2.03+rand()*.72),z=rand()*80-72;
      ellipse(c,x,z,.015+rand()**2*.22,.015+rand()**2*.15,rand()>.44?'#e5eeff49':'#607db12e');
    }
    for(let i=0;i<950;i++){
      const z=rand()*82-73,x=side*(.8+.14*Math.cos(z*.61)+rand()*.42);
      ellipse(c,x,z,rand()*.13,rand()*.28,rand()>.57?'#f9e8e828':'#6b7eb01c',rand()*.3);
    }
  }
  for(const {side:s,z,x} of homes){
    haze(c,s*4,z-1,3.5,3.1,[[0,'#465381ba'],[.68,'#4e5b904a'],[1,'#44538700']]);
    haze(c,x,z+.15,1.95,2.2,[[0,'#ffe697ed'],[.3,'#ffb860bd'],[.65,'#ff988446'],[1,'#ff997700']]);
    haze(c,s*2.81,z+3.6,2.15,1.8,[[0,'#ffeca5f5'],[.32,'#ffbf7dde'],[.69,'#ffb78348'],[1,'#ffbd8300']]);
    haze(c,s*2.86,z+3.66,.38,.3,[[0,'#494560cc'],[1,'#50557500']]);
  }
  for(let i=0;i<13000;i++){
    const x=(rand()-.5)*11,z=rand()*80-72,r=.005+rand()**5*.031;
    ellipse(c,x,z,r*1.5,r,rand()>.35?'#fffbea87':'#777da542');
  }
  const tex=texture(c);tex.anisotropy=4;
  return tex;
}
function glowTexture(){
  const c=surface(128,128);
  haze(c,64,64,64,64,[[0,'#fff'],[.1,'#ffffffbf'],[.28,'#ffffff64'],[.6,'#ffffff21'],[1,'#ffffff00']]);
  return texture(c);
}
function shadowTexture(){
  const c=surface(128,128);
  haze(c,64,64,64,64,[[0,'#fff'],[.38,'#ffffffbb'],[.7,'#ffffff44'],[1,'#ffffff00']]);
  return texture(c);
}
