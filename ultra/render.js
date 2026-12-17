import * as T from './three.module.min.js';
export const V = (x=0,y=0,z=0)=>new T.Vector3(x,y,z);
export const pi=Math.PI;
export function random(seed){
  return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
}
export const paint=(c,rough=.7,metal=0,surface=0,emissive=0)=>({c,rough,metal,surface,emissive});
export const fire=(c,k=2)=>paint(c,1,0,0,k);
export function add(parent,obj,x=0,y=0,z=0){
  parent.add(obj);obj.position.set(x,y,z);return obj;
}
export const group=(...args)=>add(args.shift(),new T.Group(),...args);
const unitBox=new T.BoxGeometry(), shapes=new Map();
function geometry(k,f){ if(!shapes.has(k))shapes.set(k,f());return shapes.get(k) }
export function mesh(parent,geo,paint,x,y,z){
  const m=add(parent,new T.Mesh(geo,null),x,y,z);
  m.userData.finish=paint;
  return m;
}
export function box(g,p,x,y,z,w,h,d,rz=0,ry=0,rx=0){
  const m=mesh(g,unitBox,p,x,y,z);m.scale.set(w,h,d);m.rotation.set(rx,ry,rz,'YXZ');return m
}
export function cylinder(g,p,x,y,z,r,h,top=r,n=12){
  const ratio=top/r;
  const m=mesh(g,geometry('c'+n+':'+ratio,()=>new T.CylinderGeometry(ratio,1,1,n)),p,x,y,z);
  m.scale.set(r,h,r);return m;
}
export function line(g,p,a,b,r,t=r,n=8){
  const direction=b.clone().sub(a), c=a.clone().add(b).multiplyScalar(.5);
  const m=cylinder(g,p,c.x,c.y,c.z,r,direction.length(),t,n);
  m.quaternion.setFromUnitVectors(V(0,1,0),direction.normalize());return m;
}
export function ball(g,p,x,y,z,w,h=w,d=w,n=12){
  const m=mesh(g,geometry('b'+n,()=>new T.SphereGeometry(1,n,Math.max(4,n/2))),p,x,y,z);
  m.scale.set(w,h,d);return m;
}
export function ring(g,p,x,y,z,r,t){
  return mesh(g,geometry('o'+r+'-'+t,()=>new T.TorusGeometry(r,t,r<.2?4:5,r<.2?10:36)),p,x,y,z);
}
// Pack static pieces in model space. Derive UVs in metres from their real dimensions.
export function batch(root,material,split=false){
  root.updateWorldMatrix(true,true);
  const inv=root.matrixWorld.clone().invert();
  const cells=new Map();
  const v=V(),nn=V(),col=new T.Color(),tr=new T.Matrix4(),nm=new T.Matrix3();
  root.traverse(m=>{
    if(!m.isMesh)return;
    tr.multiplyMatrices(inv,m.matrixWorld);nm.getNormalMatrix(tr);
    // Coarse cells let the frustum discard side chambers and buildings behind the player.
    const key=split?Math.floor((tr.elements[12]+2)/4)+','+Math.floor((tr.elements[14]+2.5)/5):0;
    if(!cells.has(key))cells.set(key,{pos:[],normal:[],uv:[],tint:[],props:[],indices:[]});
    const {pos,normal,uv,tint,props,indices}=cells.get(key);
    const p=m.userData.finish,geo=m.geometry, attr=geo.attributes;
    const start=pos.length/3;
    col.set(p.c);
    for(let i=0;i<attr.position.count;i++){
      v.fromBufferAttribute(attr.position,i).applyMatrix4(tr);
      nn.fromBufferAttribute(attr.normal,i).applyMatrix3(nm).normalize();
      pos.push(v.x,v.y,v.z);normal.push(nn.x,nn.y,nn.z);
      const uv0=attr.uv;
      let u=uv0?uv0.getX(i):0,b=uv0?uv0.getY(i):0;
      if(geo===unitBox){
        const axis=Math.floor(i/8),s=m.scale;
        u*=axis===0?s.z:s.x;b*=axis===1?s.z:s.y;
        if(p.surface===3&&s.x>s.y)[u,b]=[b,u];
      }else { u*=m.scale.x*4;b*=m.scale.y*2 }
      uv.push(u,b);
      tint.push(col.r,col.g,col.b);
      props.push(p.rough,p.metal,p.surface,p.emissive);
    }
    if(geo.index)for(const index of geo.index.array)indices.push(start+index);
    else for(let i=0;i<attr.position.count;i++)indices.push(start+i)
  });
  root.clear();
  for(const {pos,normal,uv,tint,props,indices} of cells.values()){
    const buffer=new T.BufferGeometry();
    for(const [name,data,k] of [['position',pos,3],['normal',normal,3],['uv',uv,2],['tint',tint,3],['props',props,4]])
      buffer.setAttribute(name,new T.Float32BufferAttribute(data,k));
    buffer.setIndex(indices);buffer.computeBoundingSphere();
    root.add(new T.Mesh(buffer,material));
  }
  return root;
}
async function heightAtlas(){
  const size=512;
  const names=['basalt','ashlar','cobbles','oak'];
  const pixels=new Uint8Array(4*size*size*4);
  await Promise.all(names.map(async(name,i)=>{
    const resp=await fetch('./'+name+'.bin');
    const heights=new Uint8Array(await resp.arrayBuffer());
    if(!resp.ok||heights.length!==size*size)throw Error('Superficie '+name);
    const get=(x,y)=>heights[(y&511)*512+(x&511)];
    const gain=[1.1,1.7,1.8,1.3][i];
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      let dx=(get(x-1,y)-get(x+1,y))*gain,dy=(get(x,y-1)-get(x,y+1))*gain;
      const off=((y+(i>>1)*512)*1024+x+(i%2)*512)*4;
      pixels[off]=Math.max(0,Math.min(255,127+dx));
      pixels[off+1]=Math.max(0,Math.min(255,127+dy));
      pixels[off+2]=get(x,y);pixels[off+3]=255;
    }
  }));
  const map=new T.DataTexture(pixels,1024,1024,T.RGBAFormat);
  map.generateMipmaps=true;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.needsUpdate=true;
  return map;
}
const vertexShader=`
attribute vec3 tint;
attribute vec4 props;
varying vec3 P,N,C;
varying vec4 M;
varying vec2 st;
varying vec4 shadowPos;
uniform mat4 sunMatrix;
void main(){
  vec4 wp=modelMatrix*vec4(position,1.);
  P=wp.xyz; N=mat3(modelMatrix)*normal;
  C=tint;M=props;st=uv;
  gl_Position=projectionMatrix*viewMatrix*wp;
  shadowPos=sunMatrix*wp;
}`;
const fragmentShader=`
uniform sampler2D atlas;
uniform sampler2D shadowMap;
uniform vec3 lamps[4],flames[4],fogTint,sky,sun,beast;
uniform float fogDensity,clockTime;
uniform bool weapon,vault;
varying vec3 P,N,C;
varying vec4 M,shadowPos;
varying vec2 st;
const vec3 sunDir=vec3(-.37,.795,-.48);
float sat(float x){return clamp(x,0.,1.);}
vec3 light(vec3 l,vec3 v,vec3 n,float r,vec3 albedo,float metallic){
  float nl=sat(dot(n,l));
  vec3 h=normalize(l+v);
  float nv=max(dot(n,v),.05), nh=sat(dot(n,h));
  float a=max(.005,r*r*r*r);
  float d=nh*nh*(a-1.)+1.;
  float k=.125*(r+1.)*(r+1.);
  float ggx=a/(12.566*d*d*mix(nv,1.,k)*mix(nl,1.,k));
  vec3 f=mix(vec3(.045),albedo,metallic);
  f+=(1.-f)*pow(1.-sat(dot(v,h)),5.);
  return nl*(albedo*(1.-metallic)*.31831+min(ggx,35.)*f);
}
void main(){
  vec3 view=cameraPosition-P;
  float dst=length(view);
  vec3 v=view/dst;
  vec3 n=normalize(N);
  vec2 coord=st*vec2(.58);
  if(M.z>.5)coord=st/3.2;
  if(M.z>1.5)coord=st/2.7;
  if(M.z>2.5)coord=st/1.55;
  vec2 cell=vec2(mod(floor(M.z+.5),2.),floor((M.z+.5)/2.));
  vec3 sample0=textureGrad(atlas,(cell+fract(coord)*.993+.0035)*.5,dFdx(coord)*.5,dFdy(coord)*.5).rgb;
  vec3 tangent=normalize(abs(n.y)>.96?vec3(1.,0.,0.):cross(vec3(0.,1.,0.),n));
  vec3 binormal=cross(n,tangent);
  vec2 bump=sample0.xy*2.-1.;
  float relief=M.y>.5?.065:(M.z<.5?.35:.74);
  vec3 nn=normalize(n+relief*(tangent*bump.x+binormal*bump.y));
  float t=sample0.b;
  float wet=step(1.5,M.z)*(1.-step(2.5,M.z));
  float patches=.5+.5*sin(P.x*3.+2.*cos(P.z*3.5)+P.z*4.);
  float pool=wet*(1.-smoothstep(.08,.26,patches+.17*t));
  nn=normalize(mix(nn,n,.74*pool));
  float r=clamp(M.x+(t-.6)*.21+wet*patches*.16-pool*.13,.12,1.);
  vec3 albedo=C*mix(.22+2.*t*t,1.,M.y*.8);
  float ao=clamp(.56+P.y*.75,.5,1.);
  vec3 q=shadowPos.xyz/shadowPos.w*.5+.5;
  float shadow=1.;
  if(!weapon && min(q.x,q.y)>0. && max(q.x,q.y)<1.){
    vec2 texel=1./vec2(textureSize(shadowMap,0));
    float bias=.0008+.0012*(1.-sat(dot(n,sunDir)));
    vec4 z=vec4(texture2D(shadowMap,q.xy).x,texture2D(shadowMap,q.xy+texel).x,
      texture2D(shadowMap,q.xy+vec2(texel.x,0.)).x,texture2D(shadowMap,q.xy+vec2(0.,texel.y)).x);
    shadow=.12+.22*dot(step(vec4(q.z-bias),z),vec4(1.));
  }
  float rim=pow(1.-sat(dot(nn,v)),3.);
  vec3 rgb=sky*(albedo*(.44+.35*nn.y)+(.12+rim)*mix(.045,.53,M.y)+.08*wet);
  if(weapon || pool>.01){
    vec3 reflected=reflect(-v,nn);
    float glint=smoothstep(.61,.75,reflected.y);
    rgb+=sky*(.04+.7*glint)*(.2+rim)*(M.y+.62*pool);
  }
  rgb+=sun*light(sunDir,v,nn,r,albedo,M.y)*shadow;
  for(int i=0;i<4;i++){
    vec3 dl=lamps[i]-P;
    float d2=dot(dl,dl);
    if(d2>64.)continue;
    float amt=1.-smoothstep(16.,64.,d2);
    rgb+=flames[i]*light(normalize(dl),v,nn,r,albedo,M.y)*amt/(.4+d2);
  }
  float under=length(P.xz-beast.xz);
  float contact=1.-.83*(1.-smoothstep(.35,1.45,under))*(1.-smoothstep(.0,.15,P.y));
  // Contact shading beneath the columns, barrel rows and cobbled gutters.
  if(!weapon && P.y<.35){
    vec2 anchor=vec2(abs(P.x)-(vault?3.35:2.95),vault?mod(P.z+2.5,5.)-2.5:mod(P.z-1.5,4.)-2.);
    contact*=mix(vault?.26:.39,1.,smoothstep(vault?.69:.31,vault?1.86:.97,length(anchor)));
    if(!vault)contact*=1.-.42*smoothstep(1.75,2.32,abs(P.x));
  }
  rgb*=weapon?1.:mix(ao,1.,sat(n.y))*contact;
  rgb+=M.w*C;
  float haze=weapon?0.:1.-exp(-fogDensity*max(dst-1.,0.)*(1.+.45*exp(-max(P.y,0.))));
  rgb=mix(rgb,fogTint,haze);
  rgb=rgb*(2.51*rgb+.03)/(rgb*(2.43*rgb+.59)+.14);
  gl_FragColor=vec4(pow(max(rgb,vec3(0.)),vec3(.4545)),1.);
}`;
export async function surfaces(){
  const uniforms={
    atlas:{value:await heightAtlas()},lamps:{value:Array.from({length:4},()=>V())},
    flames:{value:Array.from({length:4},()=>V())},beast:{value:V(99,0,0)},
    sky:{value:V()},sun:{value:V()},fogTint:{value:V()},fogDensity:{value:.055},
    clockTime:{value:0},weapon:{value:false},vault:{value:false},sunMatrix:{value:new T.Matrix4()},
    shadowMap:{value:null}
  };
  const main=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader});
  const hand=new T.ShaderMaterial({uniforms:{...uniforms,weapon:{value:true}},vertexShader,fragmentShader});
  return {main,hand,uniforms};
}
// The sun and stonework do not move. Capture one orthographic depth map per location.
export function bake(renderer,root,material,z){
  const rt=new T.WebGLRenderTarget(1024,1024);
  rt.depthTexture=new T.DepthTexture(1024,1024);
  const ortho=new T.OrthographicCamera(-18,18,18,-18,.1,75);
  ortho.position.set(-14.8,31.8,z-19.2);
  ortho.lookAt(0,0,z);
  const temp=new T.Scene();
  temp.add(root);
  temp.overrideMaterial=new T.MeshDepthMaterial({side:T.DoubleSide});
  renderer.setRenderTarget(rt);
  renderer.clear();renderer.render(temp,ortho);renderer.setRenderTarget(null);
  temp.overrideMaterial.dispose();
  const sunMatrix=new T.Matrix4().multiplyMatrices(ortho.projectionMatrix,ortho.matrixWorldInverse);
  return {rt,sunMatrix};
}
export function hazeTexture(){
  const data=new Uint8Array(128*128*4);
  for(let i=0;i<128*128;i++){
    const d=Math.hypot((i%128)-63.5,Math.floor(i/128)-63.5)/64;
    data.set([255,255,255,Math.round(255*Math.max(0,1-d)**3)],i*4)
  }
  const map=new T.DataTexture(data,128,128,T.RGBAFormat);
  map.needsUpdate=true;map.magFilter=T.LinearFilter;return map;
}
export function glow(parent,map,x,y,z,color,size,power){
  const m=new T.SpriteMaterial({map,color,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:power});
  const obj=add(parent,new T.Sprite(m),x,y,z);obj.scale.setScalar(size);return obj;
}
