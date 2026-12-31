'use strict';
const $=id=>document.getElementById(id);
function boot(){
  const canvas=$('world'),ctx=canvas.getContext('2d',{alpha:false});
  if(!ctx){$('error').hidden=false;return}
  const player={x:0,z:0,yaw:0},street=makeStreet(ctx,player);
  let gallery=null,finale=null;
  function resize(){
    const w=innerWidth,h=innerHeight;
    if(!w||!h)return;
    const ratio=Math.min(2,devicePixelRatio,Math.sqrt(2000000/(w*h)));
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
    street.resize(w,h);
    gallery?.resize();
    finale?.resize();
  }
  resize();window.addEventListener('resize',resize);
  const map=$('atlas'),stick=$('joystick'),knob=$('knob'),hint=$('hint'),label=$('doorLabel');
  const instruction=matchMedia('(pointer:fine)').matches?'拖动摇杆或用方向键，走近亮灯的小屋':'拖动摇杆，走近亮灯的小屋';
  hint.querySelector('span').textContent=instruction;
  const seen=new Set(),keys=new Set(),stickDir={x:0,y:0};
  let active=null,moved=false,changing=false;
  function resetInput(){
    active=null;keys.clear();stickDir.x=stickDir.y=0;
    stick.classList.remove('drag');knob.style.transform='';
  }
  function drag(e){
    if(active!==e.pointerId)return;
    const rect=stick.getBoundingClientRect(),r=(rect.width-28)*.33;
    const x=e.clientX-rect.left-rect.width/2,y=e.clientY-rect.top-rect.height/2;
    const length=Math.max(r,Math.hypot(x,y));
    stickDir.x=x/length;stickDir.y=y/length;
    knob.style.transform='translate('+stickDir.x*r+'px,'+stickDir.y*r+'px)';
  }
  stick.onpointerdown=e=>{
    if(active!==null||changing||finale)return;
    active=e.pointerId;stick.setPointerCapture(active);stick.classList.add('drag');drag(e);
  };
  stick.onpointermove=drag;
  stick.onlostpointercapture=stick.onpointerup=stick.onpointercancel=e=>{if(e.pointerId===active)resetInput()};
  const arrows=['arrowup','arrowdown','arrowleft','arrowright','w','a','s','d'];
  window.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&gallery){gallery.turnAround();return}
    const k=e.key.toLowerCase();
    if(map.open||changing)return;
    if(finale){
      if(!e.repeat)finale.key(k);
      return;
    }
    if(!arrows.includes(k))return;
    e.preventDefault();keys.add(k);
  });
  window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur',resetInput);
  document.addEventListener('visibilitychange',resetInput);
  for(const home of homes){
    const pin=document.createElement('div');
    pin.className='housePin';pin.id='pin'+home.id;
    pin.innerHTML='<svg viewBox="0 0 24 24"><path d="m2 11 10-9 10 9m-17-3v13h14V8M10 21v-7h4v7"/></svg>'+String(home.id).padStart(2,'0');
    Object.assign(pin.style,{left:(50+home.side*34)+'%',top:mapY(home.z)});
    $('plan').append(pin);
  }
  function mapY(z){return 96+(z-1)*93/(end+1)+'%'}
  $('guide').onclick=()=>{
    if(changing||gallery||finale)return;
    resetInput();
    $('progress').textContent='已到访 '+seen.size+' / '+homes.length+' 栋小屋';
    $('marker').style.left=(50+player.x*6)+'%';$('marker').style.top=mapY(player.z);
    map.showModal();
  };
  map.querySelector('button').onclick=()=>map.close();
  map.onclick=e=>{
    const r=map.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)map.close();
  };
  const audio=musicBox();
  $('music').onclick=()=>audio.toggle();
  document.addEventListener('visibilitychange',()=>audio.visibility());
  const fade=fn=>{
    changing=true;resetInput();$('veil').classList.add('lit');
    setTimeout(()=>{
      fn();$('veil').classList.remove('lit');
      setTimeout(()=>{changing=false},350);
    },370);
  };
  let current;
  async function enterRoom(home,push=true){
    let album;
    changing=true;resetInput();$('loading').hidden=false;
    try{
      album=await loadAlbum(home.id);
    }catch(error){
      console.error(error);
      $('loading').textContent='画框加载失败，请检查相册文件后重试';
      setTimeout(()=>{
        player.x=home.side*1.65;changing=false;
        $('loading').hidden=true;$('loading').textContent='正在布置画框…';
      },1800);
      return;
    }
    $('loading').hidden=true;
    current=home;
    seen.add(home.id);$('pin'+home.id).classList.add('seen');
    audio.chime();
    fade(()=>{
      // Save an unobstructed view of this stretch of road for the opening door.
      street.draw(time,phase,walk,false);
      const outside=surface(canvas.width,canvas.height);
      outside.drawImage(canvas,0,0);
      gallery=makeGallery(album,ctx,exitRoom,resetInput,outside.canvas);
      if(push)history.pushState({house:home.id},'','#house-'+home.id);
    });
  }
  function arrive(push=true){
    resetInput();
    finale=makeFinale(ctx,exitRoom,audio.chime);
    if(push)history.pushState({dawn:true},'','#dawn');
  }
  function exitRoom(){
    if(changing||(!gallery&&!finale))return;
    if(history.state?.house||history.state?.dawn)history.back();else returnToTown();
  }
  function returnToTown(){
    fade(()=>{
      if(finale){
        finale.dispose();finale=null;
        player.x=player.yaw=0;player.z=homes[homes.length-1].z+.53;
      }else{
        gallery.dispose();gallery=null;
        player.x=current.side*1.78;player.z=current.z+.53;
        player.yaw=current.side*1.35;
      }
      label.hidden=true;
    });
  }
  window.addEventListener('popstate',()=>{
    if(finale||gallery)returnToTown();
    else if(history.state?.dawn)arrive(false);
    else if(history.state?.house)enterRoom(homes[history.state.house-1],false);
  });
  if(location.hash.startsWith('#house-')||location.hash==='#dawn')history.replaceState(null,'',location.pathname+location.search);
  const v={x:0,y:0};
  let time=0,phase=0,walk=0;
  function updateInput(){
    const down=(a,b)=>Number(keys.has(a)||keys.has(b));
    const x=stickDir.x+down('arrowright','d')-down('arrowleft','a');
    const y=stickDir.y+down('arrowdown','s')-down('arrowup','w');
    const length=Math.hypot(x,y);
    const scale=length<.105||changing||map.open?0:1/Math.max(1,length);
    v.x=x*scale;v.y=y*scale;
  }
  function move(dt){
    const speed=Math.hypot(v.x,v.y),d=3.2*dt;
    if(speed){
      moved=true;
      const delta=Math.atan2(-v.x,-v.y)-player.yaw;
      player.yaw+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-dt*15));
    }
    let z=clamp(player.z+v.y*d,-end,.95);
    const idx=clamp(Math.round((-z-start)/spacing),0,rows-1);
    const center=-start-idx*spacing;
    // When pushing sideways near a porch, guide the last few steps toward its door.
    if(player.x*v.x>.7&&Math.abs(v.y)<.37&&Math.abs(z-center)<1.55){
      z+=clamp(center+.16-z,-d*.85,d*.85);
    }
    const dz=z-center;
    // Keep clear of the corners and low eaves. The path widens at every doorstep.
    const approach=clamp(1-Math.abs(dz-.22)/2.16,0,1);
    const limit=1.51+1.48*approach;
    const x=clamp(player.x+v.x*d,-limit,limit);
    const travelled=Math.hypot(x-player.x,z-player.z);
    player.x=x;player.z=z;
    const near=homes[idx*2+(x>=0?1:0)],distance=Math.hypot(x-near.x,dz);
    if(distance<.83&&!changing&&!map.open)enterRoom(near);
    label.hidden=distance>2.05||changing;
    if(!label.hidden){
      const proj=street.project(near.x,near.z,time);
      label.textContent=near.title;
      label.style.left=clamp(proj.x,58,innerWidth-58)+'px';
      label.style.top=clamp(proj.y-2.46*proj.scale,88,innerHeight-90)+'px';
    }
    const lastRow=idx===rows-1&&(dz<-.5||(current?.id===12&&dz<1));
    hint.classList.toggle('gone',moved&&!lastRow);
    if(lastRow&&!hint.dataset.finish){
      hint.querySelector('span').textContent='再往前走，有一封写给你的信';
      hint.dataset.finish='1';
    }
    if(z<=-end+.5&&!changing&&!map.open)arrive();
    const last=Math.floor(phase/Math.PI);
    phase+=travelled*4.76;
    walk+=((travelled>0?speed:0)-walk)*(1-Math.exp(-dt*14));
    if(last!==Math.floor(phase/Math.PI))street.printStep(time);
  }
  let prev=performance.now();
  function frame(now){
    requestAnimationFrame(frame);
    const dt=Math.min(.065,(now-prev)/1000);prev=now;
    if(document.hidden)return;
    updateInput();
    if(gallery){gallery.animate(dt,v);return}
    time+=dt;
    if(!finale)move(dt);
    else walk*=Math.exp(-dt*14);
    if(!finale||finale.intro)street.draw(time,phase,walk,true);
    finale?.animate(dt);
  }
  requestAnimationFrame(frame);
}
function musicBox(){
  let ctx,on=false;
  const button=$('music'),music=new Audio();
  music.preload='none';
  music.src='resources/以乐-小宇 (钢琴版_翻奏_ 张震岳).wav';
  music.loop=true;
  music.volume=.5;
  function bell(note,delay){
    if(!on)return;
    const osc=ctx.createOscillator(),env=ctx.createGain(),t=ctx.currentTime+delay;
    osc.frequency.value=440*2**((note-69)/12);
    env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(.055,t+.026);
    env.gain.exponentialRampToValueAtTime(.0001,t+2.5);
    osc.connect(env).connect(ctx.destination);osc.start(t);osc.stop(t+2.6);
  }
  function visibility(){
    if(!on||document.hidden){
      music.pause();ctx?.suspend();
      return;
    }
    ctx.resume();
    music.play().catch(error=>{
      if(error.name==='AbortError')return;
      console.error('背景音乐播放失败',error);
      setEnabled(false);
    });
  }
  function setEnabled(enabled){
    on=enabled;
    button.setAttribute('aria-pressed',String(on));
    button.setAttribute('aria-label',on?'关闭音乐':'播放音乐');
    visibility();
  }
  return {toggle(){
    ctx??=new (window.AudioContext||window.webkitAudioContext)();
    setEnabled(!on);
  },visibility,chime(){[79,83,86].forEach((n,i)=>bell(n,i*.13))}};
}
boot();
