import * as T from './three.module.min.js';
import {surfaces,hazeTexture,V} from './render.js';
import {location} from './world.js';
import {sword,crawler} from './actors.js';

const $=id=>document.getElementById(id), clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export async function init(context,unavailable){
  const canvas=$('view'),renderer=new T.WebGLRenderer({canvas,context});
  renderer.autoClear=false;
  let shaderFailed=false;
  renderer.debug.onShaderError=(gl,program,v,f)=>{
    shaderFailed=true;console.error(gl.getProgramInfoLog(program),gl.getShaderInfoLog(v),gl.getShaderInfoLog(f))
  };
  const mat=await surfaces(),halo=hazeTexture();
  const streets=location(false,renderer,mat,halo);
  const vault=location(true,renderer,mat,halo);
  const camera=new T.PerspectiveCamera(68,1,.034,90);
  camera.rotation.order='YXZ';
  const gear=new T.Scene();gear.add(camera);
  const blade=sword(camera,mat.hand),monster=crawler(vault.scene,mat.main,halo);
  const touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
  document.body.classList.toggle('touch',touch);
  let lite=touch||/SwiftShader|llvmpipe/i.test(context.getParameter(context.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL||context.RENDERER));
  let budget=310000;
  let reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
  let zone=0,mode='title',aura=0,clock=0,stride=0,yaw=0,pitch=0,speed=0,atk=0,inv=0,dodge=0,hitTime=0;
  let opened=0,focus=0,health=4,enemy={},checkpoint=0,notice='',prompt='',inspected=false,echo=false;
  let x=0,z=9.8,dx=0,dz=0,drag=null,stick=null,queued=false,evade=false,output=null,sound=false;
  const keys=new Set(),pressed=new Set();
  const page=$('panel'),cue=$('notice'),use=$('use');
  const events=['pointerup','pointercancel','lostpointercapture'];
  const pointer=(id,fn)=>{
    const el=$(id);
    el.onpointerdown=e=>{
      if(mode!=='play')return;
      e.preventDefault();el.setPointerCapture(e.pointerId);fn(e);
    };
    el.oncontextmenu=e=>e.preventDefault();
    for(const ev of events)el.addEventListener(ev,e=>release(e.pointerId));
  };
  function release(id){
    pressed.delete(id);
    if(drag?.id===id)drag=null;
    if(stick===id){dx=dz=0;stick=null;$('stick').firstElementChild.style.transform=''}
  }
  function clear(){
    release(stick);drag=null;pressed.clear();keys.clear();queued=evade=false;
  }
  function resize(){
    drawn='';
    const width=innerWidth,height=innerHeight;
    camera.aspect=width/height;
    camera.fov=camera.aspect<.85?82:68;camera.updateProjectionMatrix();
    const ratio=Math.min(devicePixelRatio,Math.sqrt((lite?budget:1650000)/(width*height)));
    renderer.setSize(Math.max(1,Math.round(width*ratio)),Math.max(1,Math.round(height*ratio)),false);
    $('quality').textContent=lite?'Leggera':'Alta';
  }
  $('quality').onclick=()=>{lite=!lite;resize()};
  $('sound').onclick=()=>{
    if(!window.AudioContext)return;
    output??=new AudioContext();output.resume();sound=!sound;
    $('sound').textContent=sound?'Audio on':'Audio off';
    $('sound').setAttribute('aria-pressed',String(sound));tone(349,260,.2,.09)
  };
  function tone(hz,end,duration,gain=.06){
    if(!sound)return;
    const now=output.currentTime,osc=output.createOscillator(),amp=output.createGain();
    osc.type='triangle';osc.frequency.value=hz;osc.frequency.exponentialRampToValueAtTime(end,now+duration);
    amp.gain.value=gain;amp.gain.exponentialRampToValueAtTime(.0001,now+duration);
    osc.connect(amp);amp.connect(output.destination);osc.start();osc.stop(now+duration)
  }
  function message(s,time=2.45){notice=s;aura=time}
  function title(){
    mode='title';focus=0;clear();zone=0;z=9.85;x=-.22;yaw=.235;pitch=.12;
    $('title').hidden=false;document.body.classList.remove('play');
    $('hud').hidden=$('pause').hidden=true;
    page.close();
  }
  const guide=touch?'Muovi la leva a sinistra e trascina a destra per guardarti intorno. Tieni premuto Colpisci da vicino, Schiva quando le zampe si alzano. Tocca il pulsante dorato per interagire.':
    'WASD o frecce per muoverti. Trascina per guardarti intorno, oppure usa J e L. Tieni premuto Spazio o clicca per colpire. Maiusc o Q per schivare. E per interagire. Esc per la pausa, R per il checkpoint.';
  const dialogs={
    help:['Valdris','Comandi',guide,'Indietro'],
    pause:['Kael Veyr','Pausa',guide,'Riprendi'],
    dead:['Catacombe · Piano I','Sei caduto','Lo Strisciante si solleva prima di scattare. Schiva al segnale e colpisci appena torna a terra.','Riprova'],
    night:['Valdris · Sera','Il dormitorio','Ho consegnato il rapporto alla Gilda. Dello Strisciante ho scritto tutto. Della voce, nulla.','Torna a casa'],
    door:['Casa Veyr · Mattino','Sulla soglia','Un bambino mi corre incontro. «Fratellone! Sei tornato!»\n\n«Mamma… chi è?»','Ascolta'],
    end:['Prima Discesa','Fine dell’estratto','«Kael, che domande. È Noah, tuo fratello.»\n\nIeri, quando sono uscito da questa porta, avevo solo una sorella.','Gioca ancora']
  };
  function panel(name){
    clear();mode=name;
    const [a,b,c,d]=dialogs[name];
    $('chapter').textContent=a;$('heading').textContent=b;$('story').textContent=c;$('next').textContent=d;
    $('retry').hidden=name!=='pause';$('quit').hidden=!['end','dead','pause'].includes(name);
    $('motion').hidden=!['help','pause'].includes(name);
    if(!page.open)page.showModal();
    $('next').focus({preventScroll:true});$('text').scrollTop=0;
  }
  function resume(){
    previous=0;mode='play';clear();page.close();document.activeElement?.blur();
    $('title').hidden=true;document.body.classList.add('play');
    $('pause').hidden=$('hud').hidden=false;
    hud();
  }
  function start(at=0){
    checkpoint=at;health=4;zone=at===0?0:1;
    z=[9.85,10.6,-6.6][at];x=0;yaw=0;pitch=-.05;
    atk=inv=dodge=hitTime=stride=speed=opened=focus=0;echo=false;inspected=false;
    enemy={x:0,z:-1.3,angle:0,hp:at===1?5:0,wind:0,lunge:0,hurt:0,cd:.55,stride:0,dying:0};
    message(at?'Checkpoint · Catacombe':'Kael Veyr  ·  Prima missione per la Gilda',2.7);
    resume();
  }
  $('begin').onclick=()=>start();$('help').onclick=()=>panel('help');
  $('pause').onclick=()=>panel('pause');$('quit').onclick=title;
  $('retry').onclick=()=>start(checkpoint);
  $('reduced').checked=reduced;$('reduced').onchange=e=>reduced=e.target.checked;
  $('next').onclick=()=>{
    if(mode==='help'){title();$('begin').focus()}
    else if(mode==='pause')resume();
    else if(mode==='night'){zone=0;focus=0;x=.1;z=9.4;yaw=1.6;pitch=-.02;panel('door')}
    else if(mode==='door')panel('end');
    else start(mode==='dead'?checkpoint:0)
  };
  page.oncancel=e=>{e.preventDefault();if(mode==='pause'||mode==='help')$('next').click()};
  function pause(){if(mode==='play')panel('pause')}
  function interact(){
    if(mode!=='play')return;
    if(prompt==='gate'){start(1);tone(140,43,1.2)}
    else if(prompt==='exit'){tone(420,246,1);panel('night')}
    else if(prompt==='chest'){
      opened=.001;health=4;tone(317,660,.56);message('Unguento della Gilda · Salute ripristinata')
    }
    else if(prompt==='home'){inspected=true;message('Casa Veyr · Mia sorella mi aspetta per cena.',3)}
  }
  use.onclick=interact;
  pointer('view',e=>{
    if(e.button===2){evade=true;return}
    drag={x:e.clientX,y:e.clientY,id:e.pointerId,length:0,touch:e.pointerType==='touch'};
  });
  canvas.addEventListener('pointermove',e=>{
    if(e.pointerId!==drag?.id)return;
    const a=e.clientX-drag.x,b=e.clientY-drag.y;
    drag.length+=Math.abs(a)+Math.abs(b);
    yaw-=.005*a;pitch=clamp(pitch-.004*b,-1.05,1.1);
    drag.x=e.clientX;drag.y=e.clientY;
  });
  canvas.addEventListener('pointerup',e=>{
    if(e.pointerId===drag?.id&&!drag.touch&&drag.length<9)queued=true;
  },true);
  function moveStick(e){
    const r=$('stick').getBoundingClientRect();
    const ax=e.clientX-r.left-r.width/2,az=e.clientY-r.top-r.height/2;
    const div=Math.max(30,Math.hypot(ax,az));
    dx=Math.abs(ax)<div*.19?0:ax/div;dz=Math.abs(az)<div*.19?0:az/div;
    $('stick').firstElementChild.style.transform='translate('+dx*28+'px,'+dz*28+'px)';
  }
  pointer('stick',e=>{stick=e.pointerId;moveStick(e)});
  $('stick').onpointermove=e=>{if(stick===e.pointerId)moveStick(e)};
  pointer('hit',e=>{pressed.add(e.pointerId);queued=true});
  pointer('dodge',()=>evade=true);
  $('hit').onclick=e=>{if(e.detail===0)queued=true};
  $('dodge').onclick=e=>{if(e.detail===0)evade=true};
  addEventListener('keydown',e=>{
    if(mode!=='play'||e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.code==='Escape'){e.preventDefault();pause();return}
    if(e.target.tagName==='BUTTON'&&e.code==='Space')return;
    if(!/^(Key[WASDREQLJ]|Arrow(Up|Down|Left|Right)|Shift(Left|Right)|Space)$/.test(e.code))return;
    e.preventDefault();if(e.repeat)return;
    if(e.code==='KeyE')interact();
    else if(e.code==='KeyR')start(checkpoint);
    else if(e.code==='KeyQ'||e.code.startsWith('Shift'))evade=true;
    else {keys.add(e.code);if(e.code==='Space')queued=true}
  });
  addEventListener('keyup',e=>keys.delete(e.code));
  document.addEventListener('ultrastop',()=>{
    mode='stopped';clear();
    if(output)output.suspend().catch(()=>{});
  },{once:true});
  addEventListener('blur',pause);addEventListener('resize',()=>{clear();resize()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
  function collide(px,pz,target,radius){
    const ax=px-target.x,az=pz-target.z,d=Math.hypot(ax,az);
    if(d>=radius||!d)return [px,pz];
    return [target.x+ax*radius/d,target.z+az*radius/d];
  }
  const down=(...k)=>Number(k.some(i=>keys.has(i)));
  function update(dt){
    const e=enemy;
    atk=Math.max(0,atk-dt);dodge=Math.max(0,dodge-dt);inv=Math.max(0,inv-dt);
    aura-=dt;hitTime=Math.max(0,hitTime-dt);e.dying=Math.max(0,e.dying-dt);
    yaw+=(down('KeyJ')-down('KeyL'))*dt*1.86;
    const ax=dx+down('KeyD','ArrowRight')-down('KeyA','ArrowLeft');
    let az=dz+down('KeyS','ArrowDown')-down('KeyW','ArrowUp');
    if(evade&&dodge<=0){
      dodge=1.25;inv=.59;tone(180,43,.25);
    }
    if(dodge>1.02&&!ax&&!az)az=1;
    speed=Math.min(1,Math.hypot(ax,az));
    const scale=dt*(dodge>1.02?7.8:3.65)/Math.max(1,Math.hypot(ax,az));
    let nextX=x+(ax*Math.cos(yaw)+az*Math.sin(yaw))*scale;
    let nextZ=z+(az*Math.cos(yaw)-ax*Math.sin(yaw))*scale;
    for(const c of (zone?vault:streets).colliders)[nextX,nextZ]=collide(nextX,nextZ,c,c.r+.3);
    if(e.hp>0)[nextX,nextZ]=collide(nextX,nextZ,e,2.04);
    x=clamp(nextX,zone?-5.93:-2.95,zone?5.93:2.95);
    z=clamp(nextZ,zone?-19.52:-8.45,zone?11.45:11.32);
    const lastStep=Math.floor(stride/Math.PI);
    stride+=speed*dt*9;
    if(opened)opened+=dt;
    if(lastStep!==Math.floor(stride/Math.PI))tone(zone?103:87,32,.13,.033);
    const d=Math.hypot(e.x-x,e.z-z);
    const facing=(-(e.x-x)*Math.sin(yaw)-(e.z-z)*Math.cos(yaw))/Math.max(.01,d);
    const aim=e.hp?clamp((5-d)*.094,0,.275)*clamp(2*facing-1,0,1):0;
    focus+=(aim-focus)*Math.min(1,dt*4);
    e.hurt=Math.max(0,e.hurt-dt);e.lunge=Math.max(0,e.lunge-dt);e.cd-=dt;
    if((queued||pressed.size||keys.has('Space'))&&!atk){
      atk=.51;tone(350,64,.14);
      if(e.hp&&d<2.95&&facing>.19){
        e.hp--;e.hurt=.21;tone(88,36,.17,.19);
        if(!e.hp){checkpoint=2;e.dying=.7;e.wind=0;message('Checkpoint · La via è libera',2.65)}
      }
    }
    queued=evade=false;
    if(e.hp){
      e.angle=Math.atan2(x-e.x,z-e.z);
      if(e.wind>0){
        e.wind=Math.max(0,e.wind-dt);
        if(!e.wind){
          e.lunge=.28;e.cd=1.07;
          if(!inv&&Math.hypot(x-e.tx,z-e.tz)<1.57){
            health--;hitTime=.35;inv=.5;tone(74,29,.28,.21);
            if(!health){panel('dead');return}
          }
        }
      }else if(d<2.28&&e.cd<=0){
        e.wind=.94;e.tx=x;e.tz=z;tone(127,481,.72)
      }else if(d<10.5&&d>2.06){
        const step=dt*1.81;
        e.x+=Math.sin(e.angle)*step;e.z+=Math.cos(e.angle)*step;e.stride+=dt*7;
        for(const c of vault.colliders)[e.x,e.z]=collide(e.x,e.z,c,c.r+.55);
      }
    }
    if(zone&&checkpoint===2&&!echo&&Math.hypot(x,z+11)<2.25){
      echo=true;message('[Una voce incomprensibile] «La testa…»',3.1);tone(156,388,1.9)
    }
    hud();
  }
  function hud(){
    const e=enemy;
    const target=e.hp?e:{x:0,z:zone?(echo?-20.4:-11):-9.7};
    const distance=Math.hypot(x-target.x,z-target.z);
    prompt=zone?(checkpoint===2&&echo&&distance<3.75?'exit':''):(distance<3.42?'gate':x<-1.24&&Math.abs(z-9)<1.83&&!inspected?'home':'');
    if(zone&&!opened&&Math.hypot(x+2.09,z-6.76)<1.72)prompt='chest';
    const label=zone?e.hp?'Sconfiggi lo Strisciante':echo?'Raggiungi la scala':'Raggiungi la luce al centro':'Segui le lanterne fino al varco';
    const obj='<small>'+(zone?'Abisso · Catacombe':'Valdris · Casa Veyr')+'</small>'+label;
    if($('objective').innerHTML!==obj)$('objective').innerHTML=obj;
    const a=Math.atan2(x-target.x,z-target.z)-yaw,angle=Math.atan2(Math.sin(a),Math.cos(a));
    const marker=$('marker');
    marker.hidden=!!prompt||(e.hp>0&&distance<8&&Math.abs(angle)<.65);
    marker.textContent=Math.abs(angle)>.5?(angle>0?'‹':'›'):'◇';
    marker.style.left=clamp(50-angle*55,9,91)+'%';
    $('life').setAttribute('aria-valuenow',health);
    [...$('life').children].forEach((n,i)=>n.classList.toggle('empty',i>=health));
    $('boss').hidden=!e.hp||distance>8;
    $('boss').lastElementChild.value=e.hp;
    $('dodge').classList.toggle('wait',dodge>0);
    const line=e.wind>0?'Schiva · Affondo!':aura>0?notice:'';
    if(cue.textContent!==line)cue.textContent=line;
    use.hidden=!prompt;
    if(prompt){
      const text=(touch?'':'[E]  ')+({gate:'Scendi nell’Abisso',exit:'Risali a Valdris',home:'Esamina la porta',chest:'Esamina lo scrigno'})[prompt];
      if(use.textContent!==text)use.textContent=text;
    }
    $('damage').style.opacity=hitTime*(reduced?1:2.7);
  }
  let drawn='',previous=0,frames=0,total=0,advised=false;
  function draw(stamp){
    if(document.body.classList.contains('unavailable'))return;
    const elapsed=previous?(stamp-previous)/1000:0;
    previous=stamp;
    const dt=Math.min(Math.max(elapsed,0),.16);clock+=dt;
    if(mode==='play'){
      if(elapsed>0&&elapsed<1.5){frames++;total+=elapsed}
      if(total>3){
        if(frames/total<24&&!lite){lite=true;resize();message('Grafica leggera attivata')}
        else if(frames/total<19&&budget>145000){budget=145000;resize()}
        else if(frames/total<11&&!advised){message('Prestazioni basse · Basic 2D in alto a destra',4);advised=true}
        total=frames=0;
      }
      for(let rem=dt;rem>0&&mode==='play';rem-=1/60)update(Math.min(rem,1/60));
    }
    const bob=reduced||mode!=='play'?0:.027*speed*Math.sin(stride);
    camera.position.set(x,1.57+bob+(zone?Math.max(0,-z-13.1)*.17:0),z);
    camera.rotation.set(pitch+(reduced?0:.003*Math.sin(clock*1.5)-focus),yaw,0,'YXZ');
    camera.updateMatrixWorld(true);
    const room=zone?vault:streets;
    room.update(clock,camera,reduced,opened);
    mat.uniforms.beast.value.set(enemy.hp?enemy.x:98,0,enemy.z||0);
    if(zone)monster(enemy,clock);
    renderer.clear();renderer.render(room.scene,camera);
    if(mode==='play'||mode==='pause'||mode==='dead'){
      blade(atk?1-atk/.51:0,clock,stride,reduced);
      renderer.clearDepth();renderer.render(gear,camera)
    }
    if(shaderFailed)throw Error('Shader 3D');
  }
  function loop(stamp){
    if(document.body.classList.contains('unavailable'))return;
    try {if(mode==='play'||mode!==drawn||(mode==='title'&&!reduced&&stamp-previous>85)){draw(stamp);drawn=mode}}
    catch(error){console.error(error);unavailable('Rendering interrotto. Riprova o continua in Basic.');return}
    requestAnimationFrame(loop)
  }
  resize();title();draw(0);
  $('begin').textContent='Inizia la discesa';$('begin').disabled=false;
  requestAnimationFrame(loop)
}
