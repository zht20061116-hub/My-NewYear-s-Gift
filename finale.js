'use strict';

// A year of lights along two shores, painted once per screen size.
function paintDawn(w,h,cx,shore,depth){
  const ratio=Math.min(2,devicePixelRatio,Math.sqrt(1600000/(w*h)));
  const c=surface(Math.round(w*ratio),Math.round(h*ratio)),rand=randomStream(2027);
  c.scale(c.canvas.width/w,c.canvas.height/h);
  const sun=shore-depth*.16;
  c.fillStyle=gradient(c.createLinearGradient(0,0,0,shore),[
    [0,'#101837'],[.44,'#202956'],[.7,'#383f75'],[.81,'#705784'],[.89,'#e78286'],[.956,'#ffbd79'],[1,'#fff6bc']]);
  c.fillRect(0,0,w,h);
  // Keep the middle of the sky quiet for the letter.
  for(let i=0;i<w*shore/720;i++){
    const x=rand()*w,y=rand()*shore*.9,r=.28+rand()**5*1.12;
    c.globalAlpha=(.28+rand()*.7)*(Math.abs(x-w/2)<w*.32 ? .36 : 1);
    ellipse(c,x,y,r,r,'#fff9e8');
    if(r>1.3)starMark(c,x,y,3.5,'#fff2c9');
  }
  c.globalAlpha=1;
  for(const s of [-1,1]){
    for(let i=0;i<34;i++){
      const x=rand()*w*.75,y=shore-depth*(.18+rand()*.32)-.06*x;
      ellipse(c,cx+s*x,y,(.12+.58*rand())*depth,depth*(.003+.009*rand()),i%3?'#ffcaab4d':'#944f764d',-s*.06);
    }
    for(let j=0;j<3;j++){
      let x=0,y=shore;
      while(x<w){
        const nx=x+depth*(.18+.55*rand());
        const ny=shore-(.07+rand()*.26)*Math.min(depth,nx*.46)*(1-j*.27);
        const peak=x+(nx-x)*(.25+.4*rand()),py=ny-(.06+.16*rand())*Math.min(depth,x*.55);
        polygon(c,[[cx+s*x,y],[cx+s*peak,py],[cx+s*nx,ny],[cx+s*nx,shore+1],[cx+s*x,shore+1]],
          ['#e48b84','#ae6881','#644d78'][j]);
        if(py<y)polygon(c,[[cx+s*x,y],[cx+s*peak,py],[cx+s*(peak-(peak-x)*.31),py+(y-py)*.56]],'#ffd89995');
        x=nx;y=ny;
      }
    }
  }
  haze(c,cx,sun,depth*1.73,depth*.7,[[0,'#fffed8'],[.21,'#ffd584df'],[.56,'#ff916846'],[1,'#ff915700']]);
  ellipse(c,cx,sun,depth*.107,depth*.107,'#fffbe1');
  c.fillStyle=gradient(c.createLinearGradient(0,shore,0,h),[
    [0,'#ffcd94'],[.11,'#d87c80'],[.35,'#705687'],[.64,'#323a66'],[1,'#101937']]);
  c.fillRect(0,shore,w,depth);
  fadeColor(c,cx,shore,depth*.6,depth*.76,'#ffefae','#ff9e6e00');
  for(let i=0;i<740;i++){
    const y=rand()*.66,x=(rand()-.5)*(i%3?w:depth*(.26+y));
    c.fillStyle=Math.abs(x)<depth*(.075+y*.29)?'#fff8bdba':i%2?'#ffe3bc55':'#4630593b';
    c.fillRect(cx+x,shore+depth*y,depth*(.01+rand()*.12),.3+rand()*1.3);
  }
  fadeColor(c,cx,shore,w*.62,depth*.038,'#fffde1','#ffeacc00');
  // One lit cottage for each month. The nearest roofs frame the water.
  for(const s of [-1,1]){
    c.save();c.translate(cx,shore);c.scale(s,1);
    const span=Math.min(cx,w-cx);
    const bank=x=>depth*(.05+.37*(x/span)**1.6);
    for(let i=0;i<150;i++){
      const x=span*(.21+.79*rand()),y=bank(x);
      const size=(.1+rand()*.38)*Math.min(depth,x);
      polygon(c,[[x-size*.25,y],[x,y-size],[x+size*.25,y]],'#393458');
    }
    for(let i=0;i<6;i++){
      const x=span*(.265+.72*((i+.45)/6)**1.35),y=bank(x);
      const u=Math.min(span*(.051+i*.012),depth*(.09+i*.046));
      c.save();c.translate(x,y);c.scale(u,u);
      c.fillStyle='#2b2546';c.fillRect(-.55,-.66,1.11,.75);
      polygon(c,[[-.76,-.62],[-.12,-1.12],[.77,-.62]],'#2b2546');
      line(c,[[-.75,-.64],[-.12,-1.16],[.75,-.64]],'#ffe2c7',.077);
      for(const dx of [-.36,.11]){
        c.fillStyle='#ffef9e';c.fillRect(dx,-.46,.21,.27);
        fadeColor(c,dx+.1,-.33,.64,.64,'#ffad37c9','#ff641f00');
      }
      c.restore();
      fadeColor(c,x,y+u*.36,u*.56,u*.81,'#ffb35688','#ffa63700');
    }
    // Snow crust along the near bank and a few foreground firs.
    for(let i=0;i<90;i++){
      const x=span*(.19+.84*rand()),u=depth*(.015+.045*rand());
      ellipse(c,x,bank(x),u,u*.19,'#3a3057');
    }
    for(let i=0;i<19;i++){
      const x=span*(.7+rand()*.39),size=depth*(.18+rand()*.83)*(x/span)**4;
      const y=bank(x)+depth*.32;
      for(let j=0;j<4;j++){
        const b=y-size*j*.185,r=size*(.22-.036*j);
        polygon(c,[[x-r,b],[x,b-size*.45],[x+r,b]],'#151e3e');
      }
    }
    c.restore();
  }
  const ground=shore+depth*.51;
  ellipse(c,cx,h,w*1.5,h-ground+depth*.06,
    gradient(c.createLinearGradient(0,ground-depth*.06,0,h),[[0,'#ffdbaa'],[.07,'#bd8896'],[.22,'#41426a'],[.48,'#1c284e'],[1,'#101736']]));
  // Two figures, linked hands and long shadows in the first light.
  c.save();c.translate(cx,ground);c.scale(depth/200,depth/200);
  for(const s of [-1,1]){
    c.save();c.scale(s,1);c.translate(19,0);
    if(s===1)c.scale(.91,.91);
    ellipse(c,8,8,27,3,'#41294875',.25);
    for(const x of [-7,5])box(c,x-3,-28,7,29,2,'#20213d');
    line(c,[[-11,-40],[-16,-28],[-20,-24]],'#28213a',6);
    polygon(c,[[-16,-15],[-12,-46],[0,-51],[12,-46],[17,-15]],s===1?'#ac3140':'#26305b');
    line(c,[[-16,-16],[-12,-46],[0,-51],[12,-46],[17,-16]],'#ffce8c',1.4);
    ellipse(c,0,-58,14,14,'#322038');
    box(c,-13,-50,26,5,2,s===1?'#ffbb62':'#ce4045');
    if(s===1)ellipse(c,1,-49,10,14,'#3b2134',-.08);
    ellipse(c,0,-64,14,11,s===1?'#d43442':'#343964');
    box(c,-15,-64,30,6,3,s===1?'#ff6751':'#52618d');
    ellipse(c,2,-76,4.5,4.5,'#fff4c8');
    c.restore();
  }
  c.restore();
  return c.canvas;
}

function makeFinale(c,exit,chime){
  const letter=$('letter'),pages=[...$('pages').children],prev=$('previous'),next=$('next');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dots=pages.map(()=>document.createElement('i'));
  $('pageDots').replaceChildren(...dots);
  $('town').classList.add('dawn');
  let page=-1,t=reduced?4:0,w,h,shore,painting,painted=false;
  function turn(index){
    if(index===pages.length){exit();return}
    if(index<0)return;
    page=index;
    pages.forEach((p,i)=>{p.hidden=i!==page;dots[i].classList.toggle('lit',i===page)});
    prev.disabled=page===0;
    next.querySelector('span').textContent=page===pages.length-1?'返回小镇':'下一页';
    letter.hidden=false;
    if(prev.disabled&&document.activeElement===prev)next.focus({preventScroll:true});
  }
  next.onclick=()=>turn(page+1);
  prev.onclick=()=>turn(page-1);
  function key(k){
    if(k==='escape'){exit();return}
    if(page<0)return;
    if(k==='arrowright')turn(page+1);
    if(k==='arrowleft')turn(page-1);
  }
  function resize(){
    w=innerWidth;h=innerHeight;
    const wide=w>h&&h<=680;
    const cx=w*(wide ? .77 : .5);
    // Keep the couple above the controls even with a phone's bottom safe area.
    const safeBottom=parseFloat(getComputedStyle(letter).getPropertyValue('--safe-bottom'))||0;
    const reserve=wide?0:Math.max(0,safeBottom+58-h*.078);
    const depth=h*(wide ? .41 : .215);
    shore=h-depth-reserve;
    if(painting)painting.width=0;
    painting=paintDawn(w,h,cx,shore,depth);
    painted=false;
  }
  resize();
  const rand=randomStream(2026);
  const sparks=Array.from({length:144},()=>({
    angle:rand()*TAU,dist:.22+rand()*.94,size:.6+rand()**3*3,speed:.48+rand(),x:rand(),y:rand()
  }));
  const ease=u=>{u=clamp(u,0,1);return u*u*(3-2*u)};
  function gather(){
    const y0=h*(.346-.035*clamp((1.14-w/h)/.69,0,1))*.933;
    const reach=Math.hypot(w/2,h-y0),r=Math.min(h*.65,w*.6);
    c.save();c.translate(w/2,y0);
    // Twelve staggered stars sweep up from both sides of the path.
    for(let i=0;i<12;i++){
      const side=i%2?1:-1,delay=Math.floor(i/2)*.115;
      for(let j=16;j>=0;j--){
        const u=(t-delay-j*.014)/1.26;
        if(u<0||u>1)continue;
        const x=side*(1-u)*(w*.46+Math.sin(u*TAU+delay*3)*r*.36);
        const y=(1-u)*(h*(.36+delay*.4)-Math.sin(u*Math.PI)*r*.34);
        c.globalAlpha=ease(u*6)*(1-j/17);
        if(j===0){
          fadeColor(c,x,y,33,33,'#ffb537','#ffa63200');
          starMark(c,x,y,8,'#fffce5');
        }else ellipse(c,x,y,3-j*.15,3-j*.15,'#fff8ae');
      }
    }
    const burst=ease((t-1.35)/1.1);
    if(burst>0){
      c.globalAlpha=burst;
      fadeColor(c,0,0,reach*burst,reach*burst,'#fffad3','#ffac3b00');
      for(const [i,p] of sparks.entries()){
        const a=p.angle+t*.07,len=reach*burst*p.dist;
        if(i%3===0){
          const da=.004+p.size*.008;
          polygon(c,[[0,0],[Math.cos(a-da)*len,Math.sin(a-da)*len],[Math.cos(a+da)*len,Math.sin(a+da)*len]],'#fff8ae55');
        }
        const x=Math.cos(a)*len,y=Math.sin(a)*len;
        starMark(c,x,y,p.size*2,'#fffce1');
      }
      fadeColor(c,0,0,w*burst,20*burst,'#ffffff','#ffce4900');
      starMark(c,0,0,burst*r*.42,'#fffde6');
    }
    c.restore();
  }
  function animate(dt){
    if(reduced&&painted)return;
    t+=dt;
    c.save();
    if(t<2.72)gather();
    if(t>=2.72){
      c.drawImage(painting,0,0,w,h);
      painted=true;
      if(!reduced)for(const p of sparks){
        const x=p.x*w+Math.sin(t*p.speed)*7,y=(1-(p.y+t*p.speed*.016)%1)*h;
        const alpha=.5+.49*Math.sin(t*p.speed*2+p.angle);
        c.globalAlpha=alpha*(y<shore*.8&&Math.abs(x-w/2)<w*.38 ? .17 : .86);
        if(p.size>2.7){
          fadeColor(c,x,y,15,15,'#ffc35888','#ffc35800');
          starMark(c,x,y,p.size,'#fff3b8');
        }else ellipse(c,x,y,p.size,p.size,'#ffecb1');
      }
    }
    // Cross through warm light, with no abrupt cut between the two horizons.
    if(t<4){
      c.globalAlpha=t<2.72?ease((t-1.94)/.78):1-ease((t-2.72)/1.28);
      c.fillStyle='#fff4ce';c.fillRect(0,0,w,h);
    }
    c.restore();
    if(page<0&&t>=3.64){chime();turn(0)}
  }
  return {resize,key,animate,get intro(){return t<2.72},dispose(){
    painting.width=0;letter.hidden=true;$('town').classList.remove('dawn');
    next.onclick=prev.onclick=null;
  }};
}
