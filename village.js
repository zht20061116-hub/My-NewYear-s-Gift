'use strict';
// Bake the static geometry and its lighting together, keeping draw calls low on phones.
const cube=new THREE.BoxGeometry(),ball=new THREE.SphereGeometry(1,10,7),rock=new THREE.DodecahedronGeometry(1,0);
const smallBall=new THREE.SphereGeometry(1,6,4);
const cylinders=new Map();
function cylinder(top=1,n=10){
  const key=top+':'+n;
  if(!cylinders.has(key))cylinders.set(key,new THREE.CylinderGeometry(top,1,1,n));
  return cylinders.get(key);
}
const townMaterial=new THREE.MeshBasicMaterial({vertexColors:true});
const rand=randomStream(351);
class Builder{
  constructor(){
    this.pos=[];this.rgb=[];this.index=[];this.lights=[];
    this.matrix=new THREE.Matrix4();this.temp=new THREE.Matrix4();
  }
  local(x,y,z,angle,fn){
    const matrix=this.matrix;
    this.matrix=matrix.clone().multiply(new THREE.Matrix4().makeRotationY(angle).setPosition(x,y,z));
    fn();this.matrix=matrix;
  }
  part(geo,color,x,y,z,w,h,d,rz=0,rx=0,ry=0){
    const matrix=this.temp.makeRotationFromEuler(new THREE.Euler(rx,ry,rz)).scale(new THREE.Vector3(w,h,d)).setPosition(x,y,z).premultiply(this.matrix);
    const normal=new THREE.Matrix3().getNormalMatrix(matrix);
    const offset=this.pos.length/3,p=new THREE.Vector3(),n=new THREE.Vector3();
    const col=new THREE.Color(Math.abs(color)),{position,normal:norm}=geo.attributes;
    for(let i=0;i<position.count;i++){
      p.fromBufferAttribute(position,i).applyMatrix4(matrix);
      n.fromBufferAttribute(norm,i).applyNormalMatrix(normal);
      this.pos.push(p.x,p.y,p.z);
      const shade=color<0?1:.64+.33*n.y-.16*n.x-.16*n.z;
      const sun=color<0?0:Math.max(0,n.y*.55-n.z*.75-n.x*.3);
      this.rgb.push(col.r*(shade+.28*sun),col.g*(shade+.08*sun),col.b*(shade+.25-.17*sun));
    }
    if(geo.index)for(const i of geo.index.array)this.index.push(i+offset);
    else for(let i=0;i<position.count;i++)this.index.push(i+offset);
  }
  box(...args){this.part(cube,...args)}
  round(color,x,y,z,w,h,d,...angles){this.part(Math.max(w,h,d)<.19?smallBall:ball,color,x,y,z,w,h,d,...angles)}
  pole(color,x,y,z,r,h,top=1,sides=10,rz=0,rx=0){
    this.part(cylinder(top,sides),color,x,y,z,r,h,r,rz,rx);
  }
  glow(x,y,z,size,col=0xff953c,power=.68){
    const p=new THREE.Vector3(x,y,z).applyMatrix4(this.matrix);
    this.lights.push({p,size,col,power});
  }
  mesh(){
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(this.pos,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(this.rgb,3));
    geo.setIndex(this.index);
    return new THREE.Mesh(geo,townMaterial);
  }
}
const snow=0xd4e4ff,wood=0x643a3a,trim=0x482937,brass=0xe29847,iron=0x39364b;
function addWindow(b,x,y,z,w,h,shutters=true){
  b.box(trim,x,y,z,w+.19,h+.2,.11);
  b.box(0xe79f58,x,y,z+.06,w+.055,h+.055,.052);
  b.box(-0xffb333,x,y,z+.092,w,h,.018);
  b.box(-0xffe58c,x,y-.06*h,z+.103,w*.89,h*.82,.016);
  for(const dx of [-1,1]){
    b.box(wood,x+dx*w*.5,y,z+.12,.055,h+.095,.055);
    if(shutters){
      b.box(0x514050,x+dx*(w*.5+.155),y,z+.04,.215,h,.11);
      for(const dy of [-.28,.28])b.box(0x93604b,x+dx*(w*.5+.155),y+dy*h,z+.1,.215,.06,.05);
    }
  }
  b.box(wood,x,y,z+.135,.04,h,.04);
  b.box(wood,x,y+.08*h,z+.135,w,.046,.045);
  b.box(wood,x,y-h/2-.08,z+.07,w+.29,.12,.25);
  b.round(snow,x,y-h/2,z+.165,w*.62,.068,.118);
  b.glow(x,y,z+.28,w*2.55,0xff7c28,.49);
}
function buildHouse(b,home){
  const {side:s,x,z,id}=home;
  const wall=[0xcf7053,0x659999,0xdca568,0xa35c60,0x758dc2,0xcd785a][(id-1)%6];
  const doorColor=[0x276161,0xa7352b,0x774143,0x2b6672][(id-1)%4];
  const roof=[0x803a38,0x604154,0x60415c,0x924037][(id-1)%4];
  const eave=2.55+rand()*.27, rise=1.83+rand()*.48,peak=eave+rise;
  b.local(x,0,z,-s*1.035,()=>{
    b.box(wall,0,eave/2,-1.8,4.08,eave,3.56);
    b.box(0x73545a,0,.17,-1.8,4.24,.34,3.7);
    for(let i=0;i<11;i++){
      const tint=new THREE.Color(wall).multiplyScalar(.99-.12*(i%2)-.16*Math.abs(i-5)/5);
      b.box(tint.getHex(),0,.39+i*.222,-1.8,4.115,.211,3.612);
    }
    for(const dx of [-2,2]){
      b.box(wood,dx,eave*.5,.02,.15,eave,.14);
      b.box(wood,dx,eave*.5,-3.54,.15,eave,.14);
      b.local(dx,0,-1.8,Math.sign(dx)*Math.PI/2,()=>{
        for(const xx of [-.86,.86])addWindow(b,xx,1.4,.07,.72,.89);
      });
    }
    b.box(trim,0,eave-.09,-1.78,4.32,.19,3.8);
    // Triangular timber gable and deep, snow-covered eaves.
    const gable=new THREE.Shape();
    gable.moveTo(-2.09,0);gable.lineTo(2.09,0);gable.lineTo(0,rise);gable.closePath();
    b.part(new THREE.ExtrudeGeometry(gable,{depth:3.65,bevelEnabled:false}),wall,0,eave,-3.62,1,1,1);
    for(let i=-3;i<=3;i++){
      const h=rise*(1-Math.abs(i)*.238);
      b.box(wood,i*.5,eave+h*.5,.05,.085,h,.09);
    }
    const a=Math.atan(rise/2.09),length=2.48/Math.cos(a);
    for(const dx of [-1,1]){
      const cy=peak-1.24*Math.tan(a);
      b.box(roof,dx*1.24,cy,-1.8,length,.25,4.6,-a*dx);
      b.box(wood,dx*1.24,cy-.01,.5,length+.03,.24,.13,-a*dx);
      b.box(snow,dx*1.24,cy+.23,-1.8,length+.12,.28,4.62,-a*dx);
      for(let j=0;j<12;j++){
        b.round(snow,dx*(j+.5)*.204,peak+.22-(j+.5)*.204*Math.tan(a),.49,.205,.14+rand()*.09,.13,-a*dx);
        b.round(snow,dx*2.46,peak+.2-2.46*Math.tan(a),.31-j*.39,.16,.135+rand()*.1,.32);
      }
      for(let j=1;j<10;j++){
        const v=j*.246;
        b.round(-0xffe295,dx*v,peak-.23-v*Math.tan(a),.55,.047,.062,.047);
        b.glow(dx*v,peak-.23-v*Math.tan(a),.62,.43,0xff992d,.82);
      }
    }
    b.box(0x904f4a,s*1.25,peak-.53,-2.62,.5,1.64,.56);
    b.box(0x693f42,s*1.25,peak+.2,-2.62,.68,.17,.71);
    b.round(snow,s*1.25,peak+.32,-2.62,.43,.122,.46);
    addWindow(b,0,eave+.56,.126,.62,.68,false);
    for(const dx of [-1,1])addWindow(b,dx*1.285,1.32,.056,.77,.99);
    b.box(trim,0,1.05,.071,1.21,2.12,.16);
    b.box(-0xffc469,0,1.06,.16,1.025,1.99,.04);
    b.box(doorColor,0,1.045,.19,.964,1.953,.053);
    b.box(trim,0,1.54,.226,.67,.66,.053);
    b.box(-0xffcf60,0,1.54,.26,.58,.56,.016);
    b.box(wood,0,1.54,.28,.045,.56,.035);
    b.box(wood,0,1.54,.28,.58,.045,.035);
    b.glow(0,1.54,.38,1.12,0xffac46);
    b.round(-0xffcf64,.354,.945,.278,.065,.065,.067);
    for(let i=0;i<15;i++){
      const t=TAU*i/15;
      b.part(rock,i%2?0x234732:0x38734d,Math.sin(t)*.215,1.31+Math.cos(t)*.215,.319,.09,.09,.065);
      if(i%3===0)b.round(0xeb3630,Math.sin(t)*.215,1.31+Math.cos(t)*.215,.38,.039,.039,.04);
    }
    for(let i of [-1,1])b.round(0xff4033,i*.075,1.54,.4,.108,.065,.055,i*.3);
    b.box(wood,0,2.218,.18,1.51,.12,.77,.0,.22);
    b.box(snow,0,2.324,.18,1.6,.135,.79,.0,.22);
    b.box(0x725456,0,.09,.37,1.46,.18,.71);
    b.box(0x967776,0,.044,.8,1.68,.088,.33);
    b.glow(0,.47,.51,2.24,0xff872b,.22);
    for(let i=0;i<7;i++)b.round(snow,s*(.94+rand()*1.18),.08,.15+rand()*.22,.32,.14+rand()*.15,.24);
  });
}
function pine(b,x,z,h,decorated=false){
  b.pole(wood,x,h*.15,z,h*.044,h*.3,.7,7);
  for(let k=0;k<4;k++){
    const w=h*(.257-k*.041),y=h*(.32+k*.179),height=h*(.408-k*.033);
    const r=rand()*.7;
    b.part(cylinder(0,9),k%2?0x184251:0x235061,x,y,z,w,height,w,0,0,r);
    b.part(cylinder(0,9),snow,x,y+h*.035,z,w*.86,height*.9,w*.86,0,0,r);
    if(h<6&&k<3){
      for(let j=0;j<9;j++){
        const t=j*TAU/9+r;
        b.part(rock,snow,x+w*.694*Math.sin(t),y-height*.31,z+w*.694*Math.cos(t),w*.21,height*(.126+.07*rand()),w*.21);
      }
    }
    if(decorated&&k<3){
      for(let j=0;j<11;j++){
        const t=(j+.4*k)*TAU/11,xx=x+w*.99*Math.sin(t),zz=z+w*.99*Math.cos(t);
        const yy=y-height*.48+Math.sin(3*t)*.03;
        b.round(-0xffda67,xx,yy,zz,.042,.042,.042);
        b.glow(xx,yy,zz,.4,0xff9221,.89);
      }
    }
  }
}
function lamp(b,x,z){
  b.pole(iron,x,.18,z,.16,.36,.86);
  b.pole(iron,x,1.24,z,.067,2.17,.71);
  for(const y of [.33,.46,2.15,2.27])b.pole(brass,x,y,z,.095,.055);
  b.pole(iron,x,2.35,z,.095,.17,2.13,6);
  b.pole(-0xffeea3,x,2.67,z,.158,.48,1.4,6);
  for(let i=0;i<6;i++){
    const t=TAU*i/6;
    b.pole(iron,x+.2*Math.sin(t),2.67,z+.2*Math.cos(t),.018,.5,1,5,-.12*Math.sin(t),.12*Math.cos(t));
  }
  b.pole(iron,x,3.015,z,.319,.21,.14,6);
  b.pole(snow,x,3.065,z,.31,.2,.18,6);
  b.round(brass,x,3.2,z,.052,.069,.052);
  b.glow(x,2.68,z+.24,2.22,0xff982d,.89);
  b.glow(x,2.66,z+.25,.79,0xffcb66,.89);
}
function fence(b,x,z,len){
  const steps=Math.round(len/.42);
  for(let k=0;k<=steps;k++){
    const zz=z+len*(k/steps-.5),h=k%steps===0?.88:.68;
    b.box(wood,x,h/2,zz,.155,h,.185);
    b.round(snow,x,h,zz,.136,.073,.148);
  }
  for(let y of [.22,.54])b.box(0x805055,x,y,z,.112,.105,len);
  b.box(snow,x,.606,z,.128,.066,len);
}
function makeStreet(scene,lights){
  const chunks=[];
  for(let i=0;i<rows;i++)for(const s of [-1,1]){
    const home=homes[i*2+(s>0?1:0)],z=home.z;
    const b=new Builder();
    buildHouse(b,home);
    pine(b,s*4.34,z+2.26,3.65+rand()*.87,true);
    pine(b,s*5.92,z+2.98,5+rand()*2);
    pine(b,s*3.85,z+3.57,1.8+rand()*.7);
    pine(b,s*7.6,z+1.7,6+rand()*2);
    pine(b,s*8.4,z+4.2,5+rand()*3);
    fence(b,s*3.06,z+2.86,2.5);
    fence(b,s*2.94,z-1.8,1.8);
    lamp(b,s*2.82,z+3.6);
    for(let k=0;k<29;k++){
      const dz=rand()*spacing-2.96;
      if(dz>-.94&&dz<1.38)continue;
      b.part(rock,snow,s*(2.75+rand()*.6),-.05,z+dz,.27+rand()*.46,.17+rand()*.22,.26+rand()*.61);
    }
    if(i===0){
      pine(b,s*4.72,1.75,5.38);
      pine(b,s*3.92,2.5,3.35,true);
      fence(b,s*3.08,2.14,4.6);
      for(let k=0;k<19;k++)b.round(snow,s*(2.99+rand()*.6),-.02,k*.3-.38,.36+rand()*.5,.22+rand()*.26,.49);
    }
    const mesh=b.mesh();scene.add(mesh);lights.push(...b.lights);
    chunks.push({mesh,z});
  }
  const b=new Builder();
  for(const s of [-1,1]){
    for(let k=0;k<24;k++)pine(b,s*(3.14+rand()*10),-end+3-rand()*16,2+rand()*5);
    fence(b,s*2.94,-end-1,6.4);
    lamp(b,s*2.82,-end+1.5);
  }
  scene.add(b.mesh());lights.push(...b.lights);
  return chunks;
}
function makeWalker(scene){
  const root=new THREE.Group(),torso=new THREE.Group();
  scene.add(root);root.add(torso);
  const red=0xf13232,darkRed=0xb21927,cream=0xfff0c8,leather=0x9b4722,hair=0x44212a;
  const b=new Builder();
  b.pole(red,0,.585,0,.324,.523,.68,24);
  b.round(red,0,.796,0,.263,.142,.25);
  b.pole(darkRed,0,.34,0,.33,.072,.99,24);
  b.pole(cream,0,.37,0,.332,.032,1,24);
  for(let k=0;k<3;k++)b.round(brass,0,.48+k*.12,-.299+k*.025,.032,.032,.031);
  b.round(hair,0,1.115,.022,.412,.387,.402);
  b.round(0xffb78c,0,1.093,-.08,.379,.333,.369);
  for(const s of [-1,1]){
    b.round(hair,s*.327,1.063,-.121,.084,.204,.126,s*.25);
    b.round(0x2f1927,s*.139,1.083,-.424,.028,.052,.021);
    b.round(-0xff8670,s*.217,1.005,-.367,.056,.033,.029);
    b.round(hair,s*.12,1.305,-.33,.196,.095,.091,s*.38);
  }
  for(let k=-3;k<=3;k++)b.round(hair,k*.093,.99,.305-k*k*.012,.102,.15,.108,k*.09);
  b.round(red,0,1.331,0,.432,.359,.429);
  b.round(red,-.049,1.52,.018,.321,.185,.308,-.19);
  b.pole(darkRed,0,1.259,0,.45,.155,.998,32);
  b.pole(red,0,1.283,0,.457,.131,.973,32);
  b.pole(cream,0,1.249,0,.46,.031,1,32);
  for(let k=0;k<28;k++){
    const t=k*TAU/28;
    b.part(rock,cream,Math.sin(t)*.451,1.31,Math.cos(t)*.451,.032,.032,.034);
  }
  b.round(cream,-.09,1.757,.055,.148,.144,.146);
  for(let k=0;k<11;k++)b.part(rock,cream,-.09+.106*Math.sin(k*2.4),1.765+.065*Math.cos(k*2.4),.057+.068*Math.sin(k*1.2),.069,.067,.074);
  b.round(0xe36b1f,0,.833,0,.367,.12,.36);
  b.round(0xffb82c,0,.889,0,.381,.118,.372);
  b.round(0xffcf40,-.26,.868,.226,.112,.084,.092);
  for(const s of [-1,1])b.box(0x723520,s*.16,.682,.234,.052,.328,.09,s*.22);
  b.box(0x69301e,0,.593,.32,.395,.349,.162);
  b.box(0xcb682b,0,.595,.339,.376,.337,.171);
  for(let k=0;k<7;k++)b.box(0xffbd7c,k*.05-.15,.465,.427,.023,.009,.005);
  b.box(0xf29942,0,.687,.376,.404,.158,.147);
  b.box(0x76382b,0,.613,.454,.067,.156,.029);
  b.box(-0xffcf68,0,.604,.476,.075,.059,.022);
  torso.add(b.mesh());
  const arms=[],legs=[];
  for(const s of [-1,1]){
    const arm=new Builder(),leg=new Builder();
    arm.round(red,s*.048,-.122,0,.111,.219,.114,s*.32);
    arm.pole(cream,s*.105,-.263,0,.104,.058,1,12,s*.24);
    arm.round(0x542f39,s*.11,-.34,0,.091,.108,.096);
    const hand=arm.mesh();hand.position.set(.236*s,.79,0);torso.add(hand);arms.push(hand);
    leg.pole(0x30314a,0,-.141,0,.095,.28,1.19,12);
    leg.pole(0x733825,0,-.259,0,.109,.159,1.05,12);
    leg.pole(0xbd6635,0,-.206,0,.121,.052,1,12);
    leg.round(0x583032,0,-.335,-.033,.121,.086,.161);
    leg.round(0x372538,0,-.375,-.033,.123,.047,.16);
    const foot=leg.mesh();foot.position.set(.14*s,.424,0);root.add(foot);legs.push(foot);
  }
  const scarf=new Builder();
  scarf.box(0xffac1c,-.207,0,0,.46,.132,.056);
  for(const x of [-.33,-.39])scarf.box(cream,x,0,0,.027,.13,.062);
  for(let k=0;k<4;k++)scarf.box(0xed8623,-.47,k*.034-.05,0,.078,.015,.045);
  const tail=scarf.mesh();tail.position.set(-.23,.872,.29);torso.add(tail);
  return {root,animate(time,phase,walk){
    torso.position.y=Math.sin(time*2.7)*.011+Math.abs(Math.sin(phase))*.055*walk;
    torso.rotation.z=.036*Math.sin(phase)*walk;
    tail.rotation.z=.48+.12*Math.sin(time*4)-walk*.26;
    tail.rotation.y=.56+.17*Math.cos(time*3)+walk*.48;
    for(let k=0;k<2;k++){
      const f=Math.sin(phase)*(k?1:-1);
      arms[k].rotation.x=-f*.59*walk;
      legs[k].rotation.x=f*.62*walk;
      legs[k].position.y=.424+Math.max(0,(k?1:-1)*Math.cos(phase))*.1*walk;
    }
  }};
}
