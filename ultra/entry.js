'use strict';
(() => {
  const canvas = document.querySelector('#view');
  function unavailable(message) {
    if (document.body.classList.contains('unavailable')) return;
    document.body.className = 'unavailable';
    document.dispatchEvent(new Event('ultrastop'));
    document.querySelector('header').hidden = true;
    if (message) document.querySelector('#reason').textContent = message;
    const panel = document.querySelector('#panel');
    if (panel.open) panel.close();
    document.querySelector('#fallback').hidden = false;
    document.querySelector('#fallback .primary').focus({preventScroll:true});
  }
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    unavailable('La grafica 3D si è interrotta. Partita sospesa. Per giocare devi ricominciare da capo in Ultra o in Basic.');
  });
  const gl = canvas.getContext('webgl2', {alpha:false, antialias:false, powerPreference:'default'});
  if (!gl) return unavailable();
  const timer = setTimeout(()=>unavailable('La scena impiega troppo tempo a caricarsi. Puoi riprovare oppure giocare in Basic.'), 28000);
  import('./game.js').then(m => m.init(gl,unavailable)).catch(error => {
    console.warn('Ultra', error.message);
    unavailable('Una risorsa 3D non è disponibile su questo dispositivo. Puoi riprovare oppure giocare in Basic.');
  }).finally(()=>clearTimeout(timer));
})();
