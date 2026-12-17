import * as T from './three.module.min.js';
import {V,pi,random,paint,fire,group,box,cylinder,ball,line,ring,batch,glow,bake,add} from './render.js';
const ash=paint(0x858078,.74,0,1),stone=paint(0x938a79,.64),basalt=paint(0x545256,.76),
  iron=paint(0x47464a,.38,.78), copper=paint(0xb8874b,.33,.68),timber=paint(0x573526,.62,0,3),
  clay=paint(0xaca089),coal=paint(0x241f21,.6),oak=paint(0x805437,.56,0,3),
  pane=fire(0xffa54a,2.7),wick=fire(0xffcc77,8),deep=paint(0x20151a,.8),
  roof=paint(0x423943,.6,0,1),moss=paint(0x494932,.92);
const paving=paint(0x807879,.225,0,2);
const blue=fire(0x63e6ec,1.8);
function skyDome(scene,atlas){
  const material=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{atlas:{value:atlas}},
    vertexShader:`varying vec3 dir;
    void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 dir; uniform sampler2D atlas;
    float f(vec2 p){return texture2D(atlas,fract(p)*.49+.004).b;}
    void main(){
      vec3 d=normalize(dir);float h=max(d.y,0.);
      float dist=length(d-normalize(vec3(.19,.57,-1.)));
      vec2 uv=d.xz/(h+.17)*.15;
      float cloud=f(uv)*.85+f(uv*2.1)*.36+f(uv*5.)*.14;
      vec3 col=mix(vec3(.305,.404,.468),vec3(.042,.096,.2),smoothstep(.0,.9,h));
      col+=vec3(.28,.35,.39)*exp(-dist*3.)+.51*(cloud-.83);
      col+=vec3(.41,.42,.34)*(1.-smoothstep(.06,.064,dist))+.1*exp(-dist*16.);
      gl_FragColor=vec4(col,1.);
    }`});
  const sky=add(scene,new T.Mesh(new T.SphereGeometry(68,24,12),material));sky.renderOrder=10;
  return sky;
}
function arch(g,x,y,z,r,width,depth,mat=stone,count=19) {
  for(let i=0;i<count;i++){
    const a=(i+.5)*pi/count,rad=r+width/2;
    box(g,mat,x+rad*Math.cos(a),y+rad*Math.sin(a),z,2*rad*Math.tan(pi/(2*count))*.985,
      width+(i===(count-1)/2?.14:0),depth+(i%2)*.03,a-pi/2);
  }
}
function door(g,x,z){
  const d=group(g,x,0,z);
  box(d,deep,0,1,0,1.82,2.1,.14);
  for(let i=0;i<10;i++){
    const u=(i-4.5)*.146,h=1.77+Math.sqrt(.55-u*u);
    box(d,i%3?oak:timber,u,h/2,.09,.14,h,.07);
  }
  for(const s of [-1,1]){
    for(let i=0;i<5;i++)box(d,stone,.87*s,.21+i*.362,.1,.25,.345,.34);
    for(const h of [.35,1.7]){
      box(d,iron,s*.51,h,.16,.5,.084,.046);
      ball(d,copper,s*.29,h,.185,.04);
    }
  }
  ring(d,copper,.29,.99,.19,.089,.018);
  arch(d,0,1.8,.1,.74,.25,.28);
  box(d,stone,0,.06,.33,2.1,.13,.8);
  box(d,basalt,0,2.87,.2,1.38,.36,.22);
  for(const s of [-1,1])box(d,copper,s*.07,2.87,.325,.035,.24,.04,-s*.55)
}
function windowBox(g,x,y,z,lit){
  box(g,timber,x,y,z,.97,1.48,.13);
  box(g,lit?pane:iron,x,y,z+.074,.8,1.29,.045);
  for(let i=-1;i<=1;i++)box(g,timber,x+i*.22,y,z+.108,.035,1.3,.042);
  for(let i=-2;i<=2;i++)box(g,timber,x,y+i*.236,z+.111,.86,.035,.044);
  for(const s of [-1,1])box(g,oak,x,y+s*.72,z+.06,1.16,.11,.28);
}
function house(g,side,z,rng,home){
  const wall=group(g,3.77*side,0,z);
  wall.rotation.y=-side*pi/2;
  const w=6,h=6.1+rng()*1.3;
  box(wall,ash,0,1.61,-1.98,w,3.22,4);
  box(wall,clay,0,3.16+(h-3.16)/2,-1.8,w,h-3.16,4.4);
  for(const y of [.22,3.15,3.5,h-.3])box(wall,timber,0,y,y<3?.08:.46,w,.19,.23);
  for(const x of [-2.9,-1.48,0,1.48,2.9]){
    box(wall,timber,x,(h+3.27)/2,.46,.16,h-3.27,.17);
    box(wall,timber,x,2.92,.28,.16,.9,.19,0,0,.72);
  }
  for(const x of [-2.8,2.8])box(wall,timber,x,1.6,.08,.31,3.2,.3);
  for(const s of [-1,1]){
    box(wall,timber,s*2.18,(h+3.6)/2,.45,.132,h-3.3,.16,s*.44);
    windowBox(wall,s*.735,4.71,.46,rng()>.24);
    windowBox(wall,s*1.95,1.67,.07,home||rng()>.46);
  }
  door(wall,0,.055);
  box(wall,roof,0,h+.68,-1,6.23,.3,4.65,0,0,.64);
  for(let i=0;i<9;i++)box(wall,roof,0,h-.53+i*.308,.76-i*.419,6.28,.105,.54,0,0,.57);
  box(wall,ash,1.78,h+1.4,-1.54,.67,3.2,.73);
  box(wall,stone,1.78,h+2.97,-1.54,.78,.14,.84);
  if(home){
    for(let i=0;i<3;i++)box(wall,oak,-1.55,2.7,.53+i*.31,.09,.09,.38);
    box(wall,copper,-1.55,2.39,1.09,.11,.68,.095);
    box(wall,timber,-1.55,2.26,1.09,.14,.67,1.02);
    for(const s of [-1,1])box(wall,copper,-1.48,2.26,1.09+s*.09,.04,.4,.052,0,0,s*.52);
  }
}
function barrel(g,x,z,s){
  const b=group(g,x,0,z);b.scale.setScalar(s);
  cylinder(b,oak,0,.27,0,.36,.54,.43);
  cylinder(b,oak,0,.78,0,.43,.51,.36);
  for(const h of [.09,.26,.78,.98])cylinder(b,iron,0,h,0,h<.2||h>.9?.387:.418,.06);
  cylinder(b,timber,0,1.035,0,.337,.025);
}
function column(g,x,z,h){
  const pillar=group(g,x,0,z);
  for(let i=0;i<8;i++){
    const t=(i+.5)/8;
    cylinder(pillar,i%2?basalt:stone,0,t*h,0,.56-.11*t,h/8-.015,.56-.11*t-.014,12);
  }
  for(const y of [0,h-.5]){
    box(pillar,basalt,0,y+.14,0,1.56,.28,1.56);
    cylinder(pillar,stone,0,y+.355,0,.79,.19,.67,12);
  }
  for(const y of [.69,1.02,h-1,h-.64])cylinder(pillar,copper,0,y,0,.59,.052);
  for(let i=0;i<8;i++){
    const a=i*pi/4;
    cylinder(pillar,stone,.47*Math.cos(a),h/2,.47*Math.sin(a),.085,h-1.65,.068,6)
  }
}
function seal(g,z,y,s){
  const d=group(g,0,y,z);d.scale.setScalar(s);
  ring(d,copper,0,0,0,.87,.04);
  ring(d,blue,0,0,.015,.77,.016);
  for(let i=0;i<24;i++){
    const a=i*pi/12;
    box(d,blue,Math.cos(a)*.97,Math.sin(a)*.97,.02,.025,i%3?.09:.21,.035,a-pi/2);
  }
  for(const side of [-1,1])for(const w of [-1,1])
    line(d,blue,V(0,w*1.07,.05),V(side*.36,0,.05),.023);
  box(d,wick,0,.01,.05,.014,1.76,.024);
}
export function location(abyss,renderer,mat,halo){
  const rng=random(abyss?91:53),scene=new T.Scene(),g=group(scene),lights=[],glows=[],colliders=[];
  const chest=group(scene,-2.09,.58,6.45);
  const occlude=(x,z,r)=>colliders.push({x,z,r});
  const emit=(x,y,z,cyan=false,power=1)=>{
    const c=cyan?0x68ecff:0xff8833;
    const origin=V(x,y,z);
    const k=lights.length;
    lights.push({position:origin,power:power,base:cyan?V(1.8,9,12):V(16,5.8,1.24),k});
    const flare=glow(scene,halo,x,y,z,c,cyan?5:3.3,.56);
    glows.push({flare,k});
    if(!cyan){
      const flame=ball(g,wick,x,y,z,.087,.195,.087,8);
      flame.rotation.z=.13;
      cylinder(g,iron,x,y-.19,z,.113,.11,.187);
      cylinder(g,iron,x,y+.268,z,.17,.123,.04,6);
      for(const side of [-1,1])cylinder(g,iron,x+side*.118,y,z,.014,.48);
      glow(scene,halo,x,y,z,c,.84,.87)
    }
  };
  if(!abyss){
    skyDome(scene,mat.uniforms.atlas.value);
    box(g,paving,0,-.11,1,7.6,.22,28);
    for(const side of [-1,1]){
      for(let i=0;i<4;i++)house(g,side,9-i*6,rng,side===-1&&i===0);
      for(let j=0;j<24;j++){
        const z=11.5-j;
        box(g,stone,side*2.98,.033,z,1.35,.081,.977);
        box(g,basalt,side*2.24,.026,z,.17,.105,.98);
        if(j%4===0){
          const x=side*(2.74+rng()*.52);
          barrel(g,x,z,.86+rng()*.42);occlude(x,z,.46);
        }
      }
      for(const z of [7.2,1.1,-5.1]){
        const x=side*2.8;
        box(g,iron,3.25*side,2.65,z,1.08,.061,.06);
        cylinder(g,iron,x,2.53,z,.02,.34);
        emit(x,2.18,z,false,1.32);
      }
      for(let j=0;j<11;j++){
        const x=side*(2+rng()*16),z=-17-rng()*14,h=9+rng()*14;
        cylinder(g,ash,x,h*.5,z,1.75,h,1.6,9);
        cylinder(g,roof,x,h+2.8,z,2.1,6,.036,9);
        for(let k=0;k<5;k++)box(g,pane,x,h-k*1.9,z+1.64,.17,.62,.09);
      }
    }
    box(g,ash,0,3.8,12.4,10,8,.7);
    windowBox(g,0,2,11.75,true);
    for(const s of [-1,1]){
      box(g,ash,s*3.8,3.5,-10.2,4.3,7,1.22);
      for(let j=0;j<6;j++)box(g,j%2?stone:basalt,s*1.91,.23+j*.47,-9.46,.58,.46,1.21);
      cylinder(g,ash,s*3.28,5.1,-10.4,1.3,10.2,1.21,12);
      cylinder(g,roof,s*3.28,11.85,-10.4,1.55,3.7,.04,12);
      emit(s*1.85,1.76,-8.73);
    }
    box(g,ash,0,5.94,-10.22,7,3.13,1.25);
    for(let j=-11;j<=11;j++){
      const u=j*.144,h=2.75+Math.sqrt(1.64**2-u*u);
      box(g,ash,u,(h+5.1)/2,-10.24,.145,5.1-h,1.17)
    }
    arch(g,0,2.73,-9.55,1.61,.53,1.25);
    arch(g,0,2.73,-9.47,2.16,.12,1.21,basalt,25);
    for(let j=-5;j<=5;j++)box(g,stone,j*.61,7.18,-10.2,.39,.51,.94);
    box(g,deep,0,2.21,-10.94,3.4,4.55,.33);
    seal(g,-10.735,2.1,1.13);
    emit(0,2,-9.94,true,2);
    for(const z of [4,-3]){
      for(let j=-5;j<5;j++){
        const point=i=>V(i*.67,4.71+.037*i*i,z);
        line(g,timber,point(j),point(j+1),.014);
        const height=.42+rng()*.32;
        const banner=cylinder(g,j%3?paint(0x963327):paint(0xb99560),j*.67+.33,4.7+.037*(j+.5)**2-height/2,z,.018,height,.285,3);
        banner.scale.z=.025;
      }
    }
  } else {
    // Guild chest. The lid rotates about the back edge and has its own draw call.
    occlude(-2.09,6.76,.62);
    const crate=group(g,-2.09,0,6.76);
    box(crate,timber,0,.29,0,1.07,.58,.62);
    for(let j=0;j<4;j++)box(crate,oak,0,.077+j*.14,.311,1,.126,.021);
    box(crate,iron,0,.54,0,1.1,.08,.66);
    box(crate,blue,0,.585,0,.87,.03,.42);
    box(chest,oak,0,.092,.31,1.1,.184,.68);
    for(const s of [-1,1]){
      box(crate,iron,s*.4,.278,.01,.09,.54,.66);
      box(chest,iron,s*.4,.103,.31,.097,.212,.704);
      for(let j=0;j<4;j++)ball(crate,copper,s*.4,.077+j*.14,.344,.023);
    }
    box(chest,copper,0,.02,.66,.176,.22,.045);
    ball(chest,blue,0,.007,.688,.034);
    batch(chest,mat.main);
    box(g,paving,0,-.17,-5,16,.34,38);
    box(g,ash,0,10,-4,17,1.4,39);
    for(const s of [-1,1]){
      box(g,ash,s*7.6,4.75,-4,1,9.5,38);
      for(let i=0;i<7;i++){
        const z=10-i*5;
        column(g,s*3.35,z,5.52);occlude(s*3.35,z,.85);
        if(s===1){
          arch(g,0,5.46,z,3.13,.57,.95,stone);
          arch(g,0,5.46,z,3.69,.19,1.07,basalt);
          ring(g,copper,0,7.86,z+.23,.38,.05);
        }
        const sideArc=group(g,s*3.36,5.36,z-2.5);
        sideArc.rotation.y=pi/2;
        arch(sideArc,0,0,0,2.21,.47,.86,basalt,13);
        if((i+(s>0?1:0))%2===0){
          const x=s*2.54;
          emit(x,1.86,z+.32,false,2.2);
          line(g,iron,V(s*3,1.16,z),V(x,1.7,z+.32),.056);
        } else {
          const x=s*2.94;
          for(let j=0;j<13;j++){
            const link=ring(g,iron,x,5.18-j*.185,z+.64,.122,.02);
            link.rotation.y=j%2?1.18:.21;
          }
          cylinder(g,copper,x,2.79,z+.64,.13,.39,.047);
        }
        const vault=group(g,s*6.91,2.1,z-2.5);
        vault.rotation.y=pi/2;
        arch(vault,0,0,0,1.4,.34,.4,stone,12);
        box(vault,coal,0,-.32,0,2.69,3.56,.13);
        for(let j=-4;j<=4;j++)cylinder(vault,iron,j*.27,-.29,s*.14,.04,3.51);
        if(i%2)emit(s*6,1.2,z-2.5,true,.76)
      }
      for(let j=0;j<33;j++)box(g,stone,s*1.98,.018,11.5-j,.22,.058,.98);
      for(const z of [8,-6,-15]){
        for(let j=0;j<11;j++){
          const h=.09+rng()*.31,x=s*(1.62+rng()*.6);
          const cz=z+rng()*.35;
          cylinder(g,clay,x,h*.5,cz,.039,h,.036,7);
          ball(g,wick,x,h+.046,cz,.022,.055,.024,6)
        }
        emit(s*1.99,.38,z+.23,false,.55);
      }
    }
    box(g,ash,0,4.7,13,16,9.5,1);
    box(g,ash,0,4.7,-21.82,16,9.5,1);
    for(let j=0;j<5;j++)box(g,stone,0,.076+j*.15,-16.75-j*.8,5.1,.152,7-j*.8);
    arch(g,0,2.92,-20.8,2.27,.61,1.3,stone);
    for(const side of [-1,1]){
      box(g,basalt,2.55*side,1.6,-20.8,.6,2.97,1.3);
      emit(side*2.33,2.16,-18.8,false,1.3);
    }
    seal(g,-20.95,2.96,2.19);
    emit(0,2.05,-19.54,true,3);
    for(let i=0;i<5;i++){
      const r=ring(g,i===0?blue:copper,0,.025,-11,1.91+i*.12,.02);r.rotation.x=-pi/2;
    }
    for(let i=0;i<9;i++){
      const a=2*pi*i/9;
      box(g,blue,1.72*Math.cos(a),.018,-11+1.72*Math.sin(a),.062,.013,.22,0,-a);
    }
    emit(0,.38,-11,true,1.48);
    for(let i=0;i<5;i++)glow(scene,halo,0,.26+.24*i,-11,0x4aefff,3.3-.45*i,.29);
  }
  for(let i=0;i<(abyss?360:265);i++){
    const x=(rng()>.5?1:-1)*(.65+rng()*(abyss?5:2.9)),z=11-rng()*(abyss?31:20);
    const r=.018+.106*rng()**2;
    const y=(!abyss&&Math.abs(x)>2.25?.08:0);
    const pebble=ball(g,i%3?basalt:stone,x,y,z,r,r*.73,r*1.54,5);pebble.rotation.y=rng()*4;
    if(i%3===0&&Math.abs(x)>2)for(let j=0;j<6;j++)line(g,moss,V(x,y,z),V(x-.18+rng()*.39,y+.1+rng()*.3,z+rng()*.13),.023,.001,3);
  }
  batch(g,mat.main,true);
  const shadows=bake(renderer,g,mat,abyss?-5:0);
  scene.add(g);
  scene.background=new T.Color(abyss?0x13252e:0x536983);
  const dust=new T.BufferGeometry();
  const pts=[];
  for(let j=0;j<620;j++)pts.push((rng()-.5)*11,rng()*8,12-rng()*35);
  dust.setAttribute('position',new T.Float32BufferAttribute(pts,3));
  const motes=add(scene,new T.Points(dust,new T.PointsMaterial({size:.028,color:abyss?0xffc780:0xcbeeff,transparent:true,opacity:.54,depthWrite:false})));
  const u=mat.uniforms;
  function update(t,camera,reduced,opened){
    if(abyss)chest.rotation.x=opened?-(reduced?1:Math.min(1,opened*2.8))*1.52:0;
    const pos=camera.position;
    u.vault.value=abyss;
    u.shadowMap.value=shadows.rt.depthTexture;u.sunMatrix.value.copy(shadows.sunMatrix);
    u.clockTime.value=t;
    u.sky.value.set(...(abyss?[.079,.16,.205]:[.2,.326,.47]));
    u.sun.value.set(...(abyss?[.25,.47,.64]:[1.3,1.86,2.38]));
    u.fogTint.value.set(...(abyss?[.018,.044,.061]:[.072,.129,.185]));
    u.fogDensity.value=abyss?.044:.045;
    if(!reduced){motes.position.y=Math.sin(t*.6)*.43;motes.position.x=Math.sin(t*.37)*.5}
    for(const l of lights)l.dist=l.position.distanceTo(pos);
    lights.sort((a,b)=>a.dist-b.dist);
    for(let j=0;j<4;j++){
      const l=lights[j],f=reduced?1:1+.057*Math.sin(8*t+l.k)+.03*Math.cos(22*t);
      const fade=Math.min(1,(lights[4].dist-l.dist)*1.2);
      u.lamps.value[j].copy(l.position);u.flames.value[j].copy(l.base).multiplyScalar(l.power*f*fade);
    }
    for(const {flare,k} of glows)flare.material.opacity=reduced?.53:.52+Math.sin(8*t+k)*.05;
  }
  return {scene,update,colliders};
}
