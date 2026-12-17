import * as T from './three.module.min.js';
import {V,paint,fire,group,box,cylinder,ball,line,ring,batch,glow,pi} from './render.js';
const brass=paint(0xf1ae57,.28,.72),steel=paint(0xc2d5e4,.22,.72),
  hide=paint(0x5c3927,.55,0,3),iron=paint(0x495363,.29,.68);
export function sword(camera,mat){
  const arm=group(camera),g=group(arm);
  // Camera faces -Z. The guard pivots at Kael's wrist.
  line(g,hide,V(.09,-.25,.31),V(0,-.056,.04),.084,.062,12);
  line(g,iron,V(.06,-.177,.21),V(.012,-.072,.057),.09,.076,12);
  for(let i=0;i<3;i++)line(g,brass,V(.059-i*.021,-.16+i*.042,.19-i*.06),V(.054-i*.021,-.152+i*.042,.18-i*.06),.09-i*.005,.09-i*.005,12);
  cylinder(g,hide,0,-.012,0,.022,.28);
  ball(g,brass,0,-.159,0,.035,.043,.035);
  ball(g,hide,0,0,0,.068,.077,.052);
  for(let j=0;j<4;j++){
    ball(g,hide,-.022,-.047+j*.031,.023,.045,.02,.035);
    ball(g,iron,-.034,-.047+j*.031,.048,.031,.016,.018)
  }
  ball(g,hide,.02,.043,.042,.027,.057,.024).rotation.z=.83;
  const guard=.102;
  for(const s of [-1,1]){
    line(g,brass,V(0,guard,0),V(s*.135,guard+.024,0),.029,.015);
    line(g,brass,V(s*.135,guard+.024,0),V(s*.173,guard+.074,0),.021,.002);
    line(g,iron,V(0,.125,.002),V(s*.12,.145,.002),.012,.008);
  }
  ball(g,brass,0,.119,0,.046,.062,.024);
  ball(g,paint(0x71b8be,.16,.42,0,.24),0,.119,.024,.018,.024,.01);
  // Four planes converge on the central ridge, tapering to a real point.
  const pts=[],uv=[];
  for(const s of [-1,1])for(const face of [-1,1]){
    const strip=[[.148,.046,.011],[.27,.036,.01],[.91,.022,.008],[1.043,.0002,.0002]];
    function part(i,edge){
      const [h,w,d]=strip[i];
      pts.push(edge?w*s:0,h,edge?0:face*d);uv.push(edge?.1:0,h)
    }
    for(let j=0;j<3;j++){
      const seq=[[j,0],[j,1],[j+1,1],[j+1,1],[j+1,0],[j,0]];
      if(s*face<0)seq.reverse();
      for(const v of seq)part(...v)
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();
  const blade=new T.Mesh(geo,null);blade.userData.finish=steel;g.add(blade);
  for(let j=0;j<6;j++)box(g,brass,0,.196+j*.022,.011,.003,.014,.002,j%2?.5:-.5);
  batch(g,mat);
  return (phase,t,stride,reduced)=>{
    const ratio=Math.min(1,camera.aspect/1.44),swing=Math.sin(phase*pi);
    const bob=reduced?0:.013*Math.sin(stride);
    arm.position.set(.253*ratio-.215*swing,-.238+bob+.13*swing,-.438-.084*swing);
    arm.scale.setScalar(Math.max(.57,ratio));
    arm.rotation.set(-.98+.58*swing+.015*Math.cos(t*2),-.08+swing*.32,-.21+1.75*swing,'YXZ');
  };
}
const shell=paint(0x4c4250,.25,.43),plate=paint(0x75616a,.34,.38),
  ivory=paint(0xd7b198,.4),flesh=paint(0x6b2520,.44),ember=fire(0xff4520,4);
export function crawler(scene,mat,halo){
  const rig=group(scene),torso=group(rig),legs=[],eyes=[];
  ball(torso,flesh,0,0,.04,.47,.36,.81,16);
  ball(torso,shell,0,.14,-.43,.55,.45,.84,18);
  for(let i=0;i<6;i++){
    const z=-.88+i*.225,y=.25+.065*Math.sin(i*.66);
    ball(torso,i%2?shell:plate,0,y,z,.5+.054*Math.sin(i*.7),.293,.264,14);
    for(const s of [-1,1]){
      line(torso,shell,V(s*.34,y+.04,z),V(s*.71,y+.27,z-.29),.124,.003);
      line(torso,ember,V(s*.49,y-.096,z),V(s*.531,y-.02,z+.075),.015,.006);
    }
  }
  ball(torso,plate,0,0,.62,.435,.345,.397);
  for(const s of [-1,1]){
    ball(torso,shell,s*.23,.14,.81,.223,.16,.14).rotation.z=s*.49;
    for(let j=0;j<3;j++){
      const x=s*(.11+j*.113),y=.062+j*.052,z=1.005-j*.034;
      ball(torso,ember,x,y,z,.068-j*.012,.046,.065,10).rotation.z=s*.42;
      eyes.push([x,y,z])
    }
    for(let j=0;j<3;j++){
      const a=V(s*(.19+j*.085),-.05,.85-j*.09),b=V(s*(.33+j*.115),-.21,.99-j*.053);
      line(torso,shell,a,b,.103,.079);
      line(torso,ivory,b,V(s*.086,-.37-j*.05,1.19-j*.025),.071,.002)
    }
    line(torso,shell,V(s*.21,.19,.59),V(s*.56,.67,.18),.104,.004)
  }
  batch(torso,mat);
  for(const [x,y,z] of eyes)glow(torso,halo,x,y,z+.085,0xff3c0a,.55,.57);
  for(let j=0;j<4;j++)for(const s of [-1,1]){
    const hip=group(rig,.29*s,0,.55-.38*j),knee=group(hip),leg=group(knee);
    const dz=.62-.39*j, height=.63+.14*Math.sin(pi*j/3);
    const a=V(0,0,0),b=V(s*(.79+.13*Math.sin(j)),height,dz*.56);
    const c=V(s*(1.17+.14*Math.sin(j)),.035,dz*.94);
    line(leg,shell,a,b,.104,.085);line(leg,plate,b,c,.099,.047);
    ball(leg,plate,b.x,b.y,b.z,.122);
    line(leg,ivory,b,V(b.x+s*.125,b.y+.23,b.z-.101),.052,.003);
    line(leg,shell,c,V(c.x+s*.12,-.54,dz),.056,.003);
    batch(leg,mat);legs.push({hip,j,s});
  }
  return (e,t)=>{
    rig.visible=e.hp>0||e.dying>0;
    if(!rig.visible)return;
    const k=e.hp>0?1:e.dying/.7,warn=e.wind>0?1-e.wind/.94:0;
    rig.position.set(e.x,.56*k,e.z);rig.rotation.y=e.angle;
    rig.scale.y=Math.max(.02,k);
    torso.position.y=.044*Math.sin(4*t)+warn*.44+e.hurt*.61;
    torso.rotation.x=-.43*warn+e.hurt;
    torso.position.z=e.lunge*.93;
    for(const {hip,j,s} of legs){
      const swing=Math.sin(e.stride+j*pi+(s===1?pi:0));
      hip.rotation.y=swing*.23;
      hip.rotation.z=s*(Math.max(0,swing)*.19+warn*(j===0?.49:.012));
    }
  };
}
