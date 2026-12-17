"""Run the same Chrome/Chromium gameplay checks on a project subpath or GitHub Pages."""
from hashlib import sha256
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from threading import Thread
from urllib.request import urlopen
from playwright.sync_api import sync_playwright, expect
import base64, shutil, sys, time

hashes = {path:digest for digest,path in (line.split() for line in Path('SHA256SUMS').read_text().splitlines())}
public = 'https://eidolon-game.github.io/eidolon-web/'
prefix = '/eidolon-web/'

def serve(directory):
    class Host(SimpleHTTPRequestHandler):
        def __init__(self,*args,**kw):
            super().__init__(*args,directory=directory,**kw)
        def translate_path(self,path):
            if not path.startswith(prefix):
                return '/does-not-exist'
            return super().translate_path('/'+path[len(prefix):])
        def log_message(self,*args):
            pass
    server = ThreadingHTTPServer(('127.0.0.1',0), Host)
    Thread(target=server.serve_forever,daemon=True).start()
    return 'http://127.0.0.1:'+str(server.server_port)+prefix

def verify_bytes():
    deadline = time.monotonic()+120
    for path,digest in hashes.items():
        link = root+path.removesuffix('index.html')
        while True:
            try:
                with urlopen(link,timeout=15) as response:
                    data = response.read()
                    assert response.url==link and sha256(data).hexdigest()==digest, link
                break
            except (OSError,AssertionError):
                if root!=public or time.monotonic()>deadline:
                    raise
                time.sleep(5)
        print('OK',path,len(data),digest,flush=True)

def play(browser, name, width, height, touch=False, english=False):
    errors, requests = [], []
    page = browser.new_page(viewport={'width': width, 'height': height},
                            has_touch=touch, is_mobile=touch, reduced_motion='reduce' if english else 'no-preference')
    page.on('pageerror', lambda e: (errors.append(str(e)),print('Page error',e,flush=True)))
    page.on('requestfailed', lambda r: errors.append(r.url[:120]))
    page.on('request', lambda r: requests.append(r.url))
    page.on('console', lambda m: errors.append(m.text[:160]) if m.type == 'error' else None)
    resp = page.goto(url, timeout=30000)
    assert resp and resp.status == 200 and page.url == url
    assert sha256(resp.body()).hexdigest() == hashes['basic/index.html']
    assert page.locator('img').count() == 3
    loc = page.locator
    expect(loc('#begin')).to_be_enabled()
    assert page.evaluate('Array.from(document.images).every(i=>i.complete && i.naturalWidth>0)')
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    assert set(requests) == {page.url}, requests
    def press(selector):
        item=loc(selector)
        (item.tap if touch else item.click)()
    if english:
        press('#lang')
    press('#help')
    expect(loc('#reduced')).to_be_checked(checked=english)
    press('#next')
    if not touch:
        press('#audio')
        expect(loc('#audio')).to_have_attribute('aria-pressed', 'true')
    press('#begin')
    expect(loc('#objective')).to_contain_text('Follow' if english else 'Segui')
    if touch:
        press('#pause')
    else:
        page.keyboard.press('Escape')
    expect(loc('#heading')).to_be_visible()
    press('#next')
    expect(loc('#panel')).not_to_be_visible()
    if not touch:
        page.keyboard.down('d')
        expect(loc('#heading')).to_be_visible(timeout=45000)
        expect(loc('#heading')).to_have_text('Sei caduto')
        page.keyboard.up('d')
        press('#next')
        expect(loc('#hp')).to_have_attribute('aria-valuenow','4')
        page.mouse.click(width*.5,height*.5,button='right')
        expect(loc('#dodge')).to_have_class('circle wait')
    if touch:
        cdp=page.context.new_cdp_session(page)
        def point(id, selector, offset=0):
            r=loc(selector).bounding_box()
            assert r and r['width']>=44 and r['height']>=44
            return dict(id=id,x=r['x']+r['width']/2+offset,y=r['y']+r['height']/2)
        def send(kind,*pts):
            cdp.send('Input.dispatchTouchEvent',dict(type='touch'+kind,touchPoints=list(pts)))
        send('Start',point(1,'#stick'))
        right=point(1,'#stick',39)
        send('Move',right)
    else:
        page.keyboard.down('ArrowRight')
    expect(loc('#objective')).to_contain_text('0/2',timeout=24000)
    expect(loc('#cue')).to_contain_text('Dodge' if english else 'Schiva',timeout=24000)
    if touch:
        send('Start',right,point(2,'#hit'))
    else:
        page.mouse.move(width*.69,height*.5)
        page.mouse.down()
    expect(loc('#objective')).to_contain_text('1/2',timeout=24000)
    expect(loc('#cue')).to_contain_text('Checkpoint',timeout=24000)
    if touch:
        send('End')
        send('Start',point(1,'#stick'))
        send('Move',right)
    else:
        page.mouse.up()
    expect(loc('#cue')).to_contain_text('voice' if english else 'voce',timeout=24000)
    expect(loc('#use')).to_be_visible(timeout=24000)
    if touch:
        send('End')
        press('#use')
    else:
        page.keyboard.up('ArrowRight')
        page.keyboard.press('e')
    expect(loc('#heading')).to_have_text('The dormitory' if english else 'Il dormitorio')
    press('#next')
    expect(loc('#heading')).to_have_text('The front door' if english else 'La porta di casa')
    press('#next')
    expect(loc('#heading')).to_have_text('End of excerpt' if english else 'Fine dell’estratto')
    expect(loc('#story')).to_contain_text('Noah')
    press('#next')
    expect(loc('#objective')).to_contain_text('Follow' if english else 'Segui')
    assert len(requests)==1 and not errors, (requests,errors)
    print(f'PASS Basic {name} {width}x{height} {"touch" if touch else "keyboard+mouse"} start, combat, gate, anomaly, exit, ending, restart. 3 images. 1 document. 0 errors.',flush=True)
    page.close()



def inside(page, *ids):
    boxes = []
    rects=page.evaluate("""ids=>ids.map(id=>{
        const e=document.getElementById(id),r=e.getBoundingClientRect();
        if(!e.checkVisibility())throw Error(id+' hidden');
        return r.toJSON()
    })""",list(ids))
    for selector,r in zip(ids,rects):
        w,h = page.viewport_size.values()
        x,y,a,b = r['x'],r['y'],r['x']+r['width'],r['y']+r['height']
        assert x>=-.5 and y>=-.5 and a<=w+.5 and b<=h+.5,(selector,w,h,r)
        for name,u,v,c,d in boxes:
            assert x>=c or u>=a or y>=d or v>=b, (selector,name,r,boxes)
        boxes.append((selector,x,y,a,b))

def rendered(page):
    # Sample the middle of a screenshot, away from HTML labels, without reading game state.
    frame=base64.b64encode(page.screenshot(type='png',scale='css')).decode()
    colors=page.evaluate("""async frame=>{
        const image=new Image();image.src='data:image/png;base64,'+frame;await image.decode();
        const c=document.createElement('canvas');c.width=c.height=64;
        const ctx=c.getContext('2d');
        ctx.drawImage(image,image.width*.22,image.height*.36,image.width*.56,image.height*.29,0,0,64,64);
        const pixels=ctx.getImageData(0,0,64,64).data;
        const shades=new Set();
        for(let i=0;i<pixels.length;i+=4)shades.add((pixels[i]>>3)*1024+(pixels[i+1]>>3)*32+(pixels[i+2]>>3));
        return shades.size
    }""",frame)
    assert colors>25, f'Insufficient 3D detail ({colors} shades)'

def ultra(browser,width,height,touch=False):
    dpr=3 if touch and width<height else 1
    page = browser.new_page(viewport=dict(width=width,height=height),has_touch=touch,is_mobile=touch,device_scale_factor=dpr)
    page.set_default_timeout(30000)
    errors,requests=[],[]
    page.on('pageerror',lambda e: (errors.append(str(e)),print(e,flush=True)))
    page.on('requestfailed',lambda r: errors.append(r.url))
    page.on('request',lambda r: requests.append(r.url))
    page.on('console',lambda m: (errors.append(m.text[:200]),print(m.text[:200],flush=True)) if m.type=='error' else None)
    loc=page.locator
    def press(selector):
        item=loc('#'+selector)
        (item.tap if touch else item.click)()
    start=time.monotonic()
    resp=page.goto(root+'ultra/')
    assert sha256(resp.body()).hexdigest()==hashes['ultra/index.html']
    expect(loc('#begin')).to_be_enabled(timeout=30000)
    ready=time.monotonic()-start
    info=page.evaluate("""()=>{
        const c=document.querySelector('#view'),gl=c.getContext('webgl2');
        const ext=gl.getExtension('WEBGL_debug_renderer_info');
        return [gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER),c.width,c.height]
    }""")
    assert info[1]>100 and info[2]>100
    if touch:
        assert info[1]*info[2]<=311500
        assert page.evaluate('devicePixelRatio')==dpr
    print('Ready',width,height,'DPR',dpr,'%.2fs'%ready,info,flush=True)
    inside(page,'basic','begin','help','sound','quality')
    press('help')
    expect(loc('#heading')).to_have_text('Comandi')
    press('next')
    press('begin')
    expect(loc('#objective')).to_contain_text('Segui')
    if touch:
        inside(page,'pause','basic','life','objective','stick','hit','dodge')
        press('pause')
    else:
        page.keyboard.press('Escape')
    expect(loc('#heading')).to_have_text('Pausa')
    inside(page,'next','retry','quit')
    press('next')
    if touch:
        cdp=page.context.new_cdp_session(page)
        def point(idx,selector,off=0):
            r=loc('#'+selector).bounding_box()
            assert r and r['width']>=44 and r['height']>=44
            return dict(id=idx,x=r['x']+r['width']/2,y=r['y']+r['height']/2+off)
        def send(kind,*pts):
            cdp.send('Input.dispatchTouchEvent',dict(type='touch'+kind,touchPoints=list(pts)))
        up=point(1,'stick',-34)
        def walk():
            send('Start',point(1,'stick'))
            send('Move',up)
        def stop():
            send('End')
        def use():
            press('use')
    else:
        def walk():
            page.keyboard.down('w')
        def stop():
            page.keyboard.up('w')
        def use():
            page.keyboard.press('e')
        page.mouse.move(width/2,height/2)
        page.mouse.down()
        page.mouse.move(width/2+110,height/2)
        expect(loc('#marker')).to_have_text('‹')
        page.mouse.move(width/2,height/2)
        page.mouse.up()
        expect(loc('#marker')).to_have_text('◇')
        page.mouse.click(width/2,height/2,button='right')
        expect(loc('#dodge')).to_have_class('wait')
    rendered(page)
    page.evaluate("""()=>{
        window.samples=[];
        requestAnimationFrame(function sample(t){samples.push(t);requestAnimationFrame(sample)})
    }""")
    walk()
    expect(loc('#use')).to_contain_text('Scendi',timeout=60000)
    stop()
    if touch:
        inside(page,'stick','hit','dodge','use')
    use()
    expect(loc('#objective')).to_contain_text('Sconfiggi')
    rendered(page)
    walk()
    expect(loc('#boss')).to_be_visible(timeout=35000)
    if touch:
        send('Start',up,point(2,'hit'))
    else:
        page.keyboard.down('Space')
    expect(loc('#objective')).to_contain_text('Raggiungi',timeout=45000)
    stop()
    if touch:
        press('pause')
        press('retry')
    else:
        page.keyboard.up('Space')
        page.keyboard.press('r')
    expect(loc('#life')).to_have_attribute('aria-valuenow','4')
    expect(loc('#objective')).to_contain_text('Raggiungi')
    walk()
    expect(loc('#objective')).to_contain_text('Raggiungi la scala',timeout=35000)
    expect(loc('#use')).to_contain_text('Risali',timeout=45000)
    stop()
    fps=page.evaluate('()=>(samples.length-1)*1000/(samples.at(-1)-samples[0])')
    use()
    expect(loc('#heading')).to_have_text('Il dormitorio')
    press('next')
    expect(loc('#heading')).to_have_text('Sulla soglia')
    press('next')
    expect(loc('#heading')).to_have_text('Fine dell’estratto')
    expect(loc('#story')).to_contain_text('Noah')
    press('next')
    expect(loc('#objective')).to_contain_text('Segui')
    expected={root+key.removesuffix('index.html') for key in hashes if key.startswith('ultra/') and not key.endswith('.txt')}
    assert set(requests)==expected and not errors,(set(requests)^expected,errors)
    print(f'PASS Ultra {width}x{height} {"touch" if touch else "keyboard+mouse"} ready {ready:.2f}s, {fps:.1f} rAF/s. Pause, gate, combat, checkpoint, exit, ending, restart. {len(requests)} requests. 0 errors.',flush=True)
    if not touch:
        # Trigger real WebGL context loss during the next run, after earning a checkpoint.
        walk()
        expect(loc('#use')).to_contain_text('Scendi',timeout=60000)
        stop()
        use()
        expect(loc('#notice')).to_contain_text('Checkpoint')
        page.evaluate("""()=>{
            const gl=document.querySelector('#view').getContext('webgl2');
            const extension=gl.getExtension('WEBGL_lose_context');
            if(!extension)throw Error('WEBGL_lose_context unavailable');
            extension.loseContext();
        }""")
        expect(loc('#fallback')).to_be_visible()
        expect(loc('#reason')).to_contain_text('ricominciare da capo')
        expect(loc('#fallback .primary')).to_be_focused()
        expect(loc('#hud')).to_be_hidden()
        page.keyboard.press('Escape')
        expect(loc('#panel')).to_be_hidden()
        loc('#fallback .primary').click()
        expect(page).to_have_url(url)
        press('begin')
        expect(loc('#objective')).to_contain_text('Segui')
        assert not errors,errors
        print('PASS WebGL context lost after checkpoint, suspension message, restart required, Basic playable',flush=True)
    page.close()

def entries(browser):
    page=browser.new_page()
    for path in ['','basic','ultra']:
        link=root+path
        dest=link+('/' if path else '')
        resp=page.goto(link)
        assert resp.status==200 and page.url==dest
        assert sha256(resp.body()).hexdigest()==hashes[dest[len(root):]+'index.html']
        expect(page.locator('#begin')).to_be_enabled(timeout=30000)
        if not path:
            page.locator('#begin').click()
            expect(page.locator('#objective')).to_contain_text('Segui')
            page.keyboard.press('Escape')
            expect(page.locator('#heading')).to_have_text('Pausa')
        print('PASS entry',link,'->',page.url,flush=True)
    for dest in ('basic','ultra'):
        page.locator('#'+dest).click()
        expect(page).to_have_url(root+dest+'/')
        expect(page.locator('#begin')).to_be_enabled(timeout=30000)
    print('PASS Ultra -> Basic -> Ultra',flush=True)
    page.close()

def fallback(browser):
    page=browser.new_page(viewport=dict(width=320,height=480),is_mobile=True,has_touch=True)
    page.goto(root+'ultra/')
    expect(page.locator('#fallback')).to_be_visible()
    page.locator('#fallback .primary').tap()
    expect(page).to_have_url(url)
    page.locator('#begin').tap()
    expect(page.locator('#objective')).to_contain_text('Segui')
    page.close()
    print('PASS WebGL disabled -> Basic 2D',flush=True)

if __name__=='__main__':
    root = public if sys.argv[1]==public else serve(sys.argv[1])
    url=root+'basic/'
    verify_bytes()
    with sync_playwright() as pw:
        chrome=shutil.which('google-chrome') or shutil.which('chromium')
        browser=pw.chromium.launch(executable_path=chrome,args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        print('Chrome',browser.version,root,flush=True)
        ultra(browser,1280,720)
        ultra(browser,390,844,True)
        ultra(browser,844,390,True)
        entries(browser)
        browser.close()
        # The Canvas game runs in a separate process with the original browser defaults.
        # Software WebGL switches would force the runner to composite Canvas 2D via ANGLE.
        browser=pw.chromium.launch(executable_path=chrome)
        play(browser,'desktop',1280,720)
        play(browser,'mobile',390,844,True)
        play(browser,'landscape',844,390,True,True)
        browser.close()
        no_gl=pw.chromium.launch(executable_path=chrome,args=['--disable-webgl'])
        fallback(no_gl)
        no_gl.close()
