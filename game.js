'use strict';
const $=id=>document.getElementById(id);
function boot(){
  let renderer;
  try{renderer=new THREE.WebGLRenderer({canvas:$('world'),antialias:true,alpha:false})}
  catch(e){$('error').hidden=false;return}
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(52,1,.08,95);
  scene.fog=new THREE.FogExp2(0xffcfb4,.033);
  const glow=glowTexture(),shade=shadowTexture();
  const plane=new THREE.Mesh(new THREE.PlaneGeometry(1024/48,4096/48),new THREE.MeshBasicMaterial({map:paintSnow()}));
  plane.rotation.x=-Math.PI/2;plane.position.z=2048/48-73;scene.add(plane);
  const horizon=new THREE.Mesh(new THREE.PlaneGeometry(220,156),new THREE.MeshBasicMaterial({color:0xffdec6}));
  horizon.position.set(0,-.06,-60);horizon.rotation.x=-Math.PI/2;scene.add(horizon);
  const lights=[],chunks=makeStreet(scene,lights),hero=makeWalker(scene);
  const player=hero.root.position;
  function decal(tex,w,h,color,opacity,y){
    const obj=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color,map:tex,transparent:true,opacity,depthWrite:false}));
    obj.rotation.x=-Math.PI/2;obj.position.y=y;scene.add(obj);return obj;
  }
  const shadow=decal(shade,1.24,1.87,0x423861,.57,.014);
  const contact=decal(shade,.98,.58,0x281e3a,.67,.017);
  const tracks=Array.from({length:28},()=>decal(shade,.19,.32,0x535f94,0,.009));
  let step=0;
  function printStep(){
    const mark=tracks[step%tracks.length];mark.visible=true;
    mark.material.opacity=.48;
    const yaw=hero.root.rotation.y,side=step++%2?.14:-.14;
    mark.position.set(player.x+side*Math.cos(yaw)+.12*Math.sin(yaw),.009,player.z-side*Math.sin(yaw)+.12*Math.cos(yaw));
    mark.rotation.z=yaw;
  }
  const particleScale={value:1},time={value:0};
  function particles(data,flakes){
    const geo=new THREE.BufferGeometry();
    const pos=[],colors=[],sizes=[];
    for(const {p,col,size,power} of data){
      pos.push(...p.toArray());sizes.push(size);
      colors.push((col>>16)/255,((col>>8)&255)/255,(col&255)/255,power);
    }
    geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    geo.setAttribute('tint',new THREE.Float32BufferAttribute(colors,4));
    geo.setAttribute('size',new THREE.Float32BufferAttribute(sizes,1));
    const mat=new THREE.ShaderMaterial({
      uniforms:{map:{value:glow},scale:particleScale,clock:time},
      vertexShader:`
        attribute vec4 tint;attribute float size;
        uniform float clock,scale;varying vec4 vTint;
        void main(){
          vec3 p=position;
          ${flakes?`p.y=mod(p.y-clock*(.27+.14*sin(p.x*17.)),8.)-.3;
          p.x+=sin(clock*.73+p.z)*.19;
          p.z=cameraPosition.z-mod(p.z+cameraPosition.z,19.);`:''}
          vec4 mv=modelViewMatrix*vec4(p,1.);
          gl_Position=projectionMatrix*mv;
          gl_PointSize=clamp(size*scale/max(-mv.z,.01),1.,440.);
          vTint=vec4(tint.rgb,tint.a*smoothstep(.4,1.7,-mv.z)*(1.-smoothstep(11.,37.,-mv.z))*(.91+.09*sin(3.*clock+p.x*13.+p.z)));
        }`,
      fragmentShader:`uniform sampler2D map;varying vec4 vTint;void main(){
        float a=${flakes?'1.-smoothstep(.16,.5,length(gl_PointCoord-.5))':'texture2D(map,gl_PointCoord).a'};
        gl_FragColor=vec4(vTint.rgb,vTint.a*a);
      }`,
      blending:flakes?THREE.NormalBlending:THREE.AdditiveBlending,transparent:true,depthWrite:false
    });
    const cloud=new THREE.Points(geo,mat);
    cloud.frustumCulled=false;scene.add(cloud);
  }
  particles(lights,false);
  particles(Array.from({length:510},()=>({p:new THREE.Vector3((rand()-.5)*21,rand()*8,rand()*19),size:.015+rand()*.036,col:0xfffafa,power:.45+rand()*.49})),true);
  const sunlight=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,color:0xffb451,opacity:.32,blending:THREE.AdditiveBlending,depthTest:false,depthWrite:false}));
  sunlight.renderOrder=3;scene.add(sunlight);
  let gallery=null;
  let narrow=0,dist=5,height=2.55,pitch=.16;
  function resize(){
    const w=innerWidth,h=innerHeight;
    renderer.setPixelRatio(Math.min(2,devicePixelRatio,Math.sqrt(2000000/(w*h))));
    renderer.setSize(w,h,false);
    camera.aspect=w/h;narrow=clamp((1.15-camera.aspect)/.7,0,1);
    dist=5+narrow*2.98;height=2.55+narrow*2.12;pitch=.16+.073*narrow;
    camera.fov=52+19*narrow;camera.updateProjectionMatrix();
    const f=.5/Math.tan(camera.fov*Math.PI/360);
    particleScale.value=f*h*renderer.getPixelRatio();
    scene.background?.dispose();
    scene.background=paintSky(w/h,.5-Math.tan(pitch)*f);
    gallery?.resize();
  }
  resize();window.addEventListener('resize',resize);
  const map=$('atlas'),stick=$('joystick'),knob=$('knob'),hint=$('hint'),label=$('doorLabel');
  const instruction=matchMedia('(pointer:fine)').matches?'拖动摇杆或用方向键，走近亮灯的小屋':'拖动摇杆，走近亮灯的小屋';
  hint.querySelector('span').textContent=instruction;
  const seen=new Set(),keys=new Set(),stickDir=new THREE.Vector2();
  let active=null,moved=false,changing=false,inRoom=false;
  function resetInput(){
    active=null;keys.clear();stickDir.set(0,0);
    stick.classList.remove('drag');knob.style.transform='';
  }
  function drag(e){
    if(active!==e.pointerId)return;
    const rect=stick.getBoundingClientRect(),r=(rect.width-28)*.33;
    stickDir.set(e.clientX-rect.left-rect.width/2,e.clientY-rect.top-rect.height/2).divideScalar(r).clampLength(0,1);
    knob.style.transform='translate('+stickDir.x*r+'px,'+stickDir.y*r+'px)';
  }
  stick.onpointerdown=e=>{
    if(active!==null||changing||inRoom)return;
    active=e.pointerId;stick.setPointerCapture(active);stick.classList.add('drag');drag(e);
  };
  stick.onpointermove=drag;
  stick.onlostpointercapture=stick.onpointerup=stick.onpointercancel=e=>{if(e.pointerId===active)resetInput()};
  const arrows=['arrowup','arrowdown','arrowleft','arrowright','w','a','s','d'];
  window.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&gallery){gallery.turnAround();return}
    if(e.key==='Escape'&&inRoom&&!changing){exitRoom();return}
    const k=e.key.toLowerCase();
    if(!arrows.includes(k)||map.open||changing||inRoom)return;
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
    if(changing||gallery)return;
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
    if(home.id<=3){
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
    }
    current=home;
    seen.add(home.id);$('pin'+home.id).classList.add('seen');
    audio.chime();
    fade(()=>{
      if(album){
        // Save an unobstructed view of this stretch of road for the opening door.
        const outside=surface(renderer.domElement.width,renderer.domElement.height);
        hero.root.visible=shadow.visible=contact.visible=false;
        renderer.render(scene,camera);
        outside.drawImage(renderer.domElement,0,0);
        hero.root.visible=shadow.visible=contact.visible=true;
        gallery=makeGallery(album,renderer,exitRoom,resetInput,outside.canvas);
      }else{
        inRoom=true;
        $('roomTitle').textContent=home.title;$('roomText').textContent=home.message;
        $('town').inert=true;$('room').hidden=false;$('back').focus({preventScroll:true});
      }
      if(push)history.pushState({house:home.id},'','#house-'+home.id);
    });
  }
  function exitRoom(){
    if(changing||(!gallery&&!inRoom))return;
    if(history.state?.house)history.back();else returnToTown();
  }
  function returnToTown(){
    fade(()=>{
      gallery?.dispose();gallery=null;
      player.x=current.side*1.78;player.z=current.z+.53;
      hero.root.rotation.y=current.side*1.35;
      $('town').inert=false;$('room').hidden=true;inRoom=false;
      label.hidden=true;
    });
  }
  $('back').onclick=exitRoom;
  window.addEventListener('popstate',()=>{
    if(inRoom||gallery)returnToTown();
    else if(history.state?.house)enterRoom(homes[history.state.house-1],false);
  });
  if(location.hash.startsWith('#house-'))history.replaceState(null,'',location.pathname+location.search);
  const v=new THREE.Vector2(),proj=new THREE.Vector3();
  let phase=0,walk=0;
  function updateInput(){
    const down=(a,b)=>Number(keys.has(a)||keys.has(b));
    v.set(down('arrowright','d')-down('arrowleft','a'),down('arrowdown','s')-down('arrowup','w'));
    v.add(stickDir).clampLength(0,1);
    if(v.length()<.105||changing||map.open)v.set(0,0);
  }
  function move(dt){
    const speed=v.length(),d=3.2*dt;
    if(speed){
      moved=true;
      const target=Math.atan2(-v.x,-v.y),rot=hero.root.rotation;
      rot.y+=Math.atan2(Math.sin(target-rot.y),Math.cos(target-rot.y))*(1-Math.exp(-dt*15));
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
    player.set(x,0,z);
    const near=homes[idx*2+(x>=0?1:0)],distance=Math.hypot(x-near.x,dz);
    if(distance<.83&&!changing&&!map.open)enterRoom(near);
    label.hidden=distance>2.05||changing;
    if(!label.hidden){
      proj.set(near.x,2.57,near.z).project(camera);
      label.textContent=near.id<=3?['一月','二月','三月'][near.id-1]+'小屋':near.title;
      label.style.left=clamp((1+proj.x)*innerWidth/2,58,innerWidth-58)+'px';
      label.style.top=clamp((1-proj.y)*innerHeight/2,88,innerHeight-90)+'px';
    }
    const reached=z<=-end+.5;
    hint.classList.toggle('gone',moved&&!reached);
    if(reached&&!hint.dataset.finish){
      hint.querySelector('span').textContent='抵达晨光 · 向后走可返回小镇';
      hint.dataset.finish='1';
    }
    const last=Math.floor(phase/Math.PI);
    phase+=travelled*4.76;
    walk+=((travelled>0?speed:0)-walk)*(1-Math.exp(-dt*14));
    if(last!==Math.floor(phase/Math.PI))printStep();
    for(const mark of tracks){
      mark.material.opacity=Math.max(0,mark.material.opacity-dt*.057);
      mark.visible=mark.material.opacity>0;
    }
    shadow.position.set(x,.014,z+.41);contact.position.set(x,.017,z);
    hero.animate(time.value,phase,walk);
  }
  let prev=performance.now();
  const intro=matchMedia('(prefers-reduced-motion: reduce)').matches?0:1;
  function frame(now){
    const dt=Math.min(.065,(now-prev)/1000);prev=now;
    if(inRoom||document.hidden)return;
    updateInput();
    if(gallery){gallery.animate(dt,v);return}
    time.value+=dt;
    move(dt);
    const introT=intro*Math.max(0,1-time.value/1.85)**3;
    camera.position.set(player.x*(.53+narrow*.16),height+introT*1.28,player.z+dist+introT*1.73);
    camera.rotation.x=-pitch-introT*.071;
    for(const chunk of chunks)chunk.mesh.visible=chunk.z<camera.position.z+3&&chunk.z>player.z-37;
    sunlight.position.set(camera.position.x,height-.64,camera.position.z-30);
    const finish=clamp((-player.z-end+10)/10,0,1);
    sunlight.scale.set(19+finish*9,13+finish*6,1);
    sunlight.material.opacity=.32+.35*finish;
    scene.fog.density=.033+.05*finish;
    renderer.render(scene,camera);
  }
  renderer.setAnimationLoop(frame);
}
function musicBox(){
  let ctx,on=false,timer,index=0;
  const button=$('music'),tune=[76,79,83,86,83,79,74,0,72,76,79,83,81,76,74,0,71,74,79,81,79,74,69,0,67,71,74,76,74,71,67,0];
  function bell(note,delay=0,vol=.055){
    if(!on||!note)return;
    const osc=ctx.createOscillator(),env=ctx.createGain(),t=ctx.currentTime+delay;
    osc.frequency.value=440*2**((note-69)/12);
    env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(vol,t+.026);
    env.gain.exponentialRampToValueAtTime(.0001,t+2.5);
    osc.connect(env).connect(ctx.destination);osc.start(t);osc.stop(t+2.6);
  }
  function beat(){
    bell(tune[index]);
    if(index%4===0)bell([48,55,45,52,43,50,48,55][index/4],0,.046);
    index=(index+1)%tune.length;
  }
  function visibility(){
    clearInterval(timer);
    if(on&&!document.hidden){ctx.resume();beat();timer=setInterval(beat,540)}
    else ctx?.suspend();
  }
  return {toggle(){
    ctx??=new (window.AudioContext||window.webkitAudioContext)();
    on=!on;button.setAttribute('aria-pressed',String(on));
    button.setAttribute('aria-label',on?'关闭音乐':'播放音乐');visibility();
  },visibility,chime(){[79,83,86].forEach((n,i)=>bell(n,i*.13))}};
}
boot();
