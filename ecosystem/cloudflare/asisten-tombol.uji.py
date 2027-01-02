import http.server, threading, json, os, sys
from playwright.sync_api import sync_playwright
R='/home/claude/fiks-simka-putra/'; O='/home/claude/uji-mushaf/ai/'; os.makedirs(O,exist_ok=True)
CARI=[R+'deploy',R+'ecosystem/cloudflare/baru','/tmp/statis']
def cari(p):
    p=p.split('?')[0]
    if p in('/','/index.html'): return R+'ecosystem/cloudflare/baseline-index.html'
    if p.endswith('/'): p+='index.html'
    if p=='/portal.css': return R+'ecosystem/cloudflare/baseline-portal.css'
    if p in('/portal-motion.css','/nuris-appearance.css'): return R+'ecosystem/cloudflare'+p if 'motion' in p else R+'ecosystem'+p
    if p.startswith('/mutabaah/') and not os.path.isfile(R+'deploy'+p): return '/tmp/bm/out'+p[9:]
    if p.startswith('/simka/'): return '/tmp/bs/dist'+p[6:]
    for a in (R+'deploy'+p,'/tmp/bs/dist'+p,R+'ecosystem/shared'+p):
        if os.path.isfile(a): return a
    return R+'deploy'+p
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(self,p): return cari(p)
    def log_message(self,*a): pass
    def do_GET(self):
        f=cari(self.path)
        if f.endswith('.html') and os.path.isfile(f):
            s=open(f).read()
            if f.startswith(R+'ecosystem/cloudflare'): s=s.replace('</head>','<link rel="stylesheet" href="/portal-motion.css"><link rel="stylesheet" href="/nuris-glass.css"><script defer src="/nuris-glass.js"></script></head>')
            elif '/tmp/b' in f: s=s.replace('</head>','<link rel="stylesheet" href="/nuris-glass.css"><link rel="stylesheet" href="/nuris-mutabaah.css"><script defer src="/nuris-glass.js"></script></head>',1)
            b=s.encode(); self.send_response(200); self.send_header('content-type','text/html'); self.end_headers(); self.wfile.write(b); return
        super().do_GET()
    def do_POST(self):
        self.send_response(401); self.send_header('content-type','application/json'); self.end_headers(); self.wfile.write(b'{"ok":false,"error":{"message":"uji"}}')
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8771),H); threading.Thread(target=srv.serve_forever,daemon=True).start()
U={'username':'pimpinan','nama':'Ust. Contoh Uji','role':'pimpinan','musyrif_master':''}
S={'id':'x','nama':'Contoh Uji','username':'pimpinan','role':'KASIE_KEPESANTRENAN','unit':'ALL','is_active':True}
def jawab(u,d):
    if u.endswith('/kepesantrenan/session'): return {'ok':True,'mutabaahUser':U,'simkaUser':S,'simkaPutriUser':S,'apps':{'yaumiyyah':True,'mutabaah':True,'simka':True,'simka-putri':True}}
    if u.endswith('/kepesantrenan/query'): return {'data':[],'error':None,'count':0}
    if u.endswith('/tugas/saya'): return {'ok':True,'tugas':[{'id':'juz','judul':'Tanda juz hafalan','jumlah':5,'satuan':'santri','rincian':'5 santri','tautan':'mutabaah:santri'}]}
    if u.endswith('/tugas/asisten'): return {'ok':True,'peran':'musyrif','santri':[{'id':'S1','nama':'Ahmad Contoh Fiktif','unit':'SMP Ikhwan','tingkat':'7','halaqah':'A','kamar':'1','h':True,'k':True}],'rincian':{'juz':['S1']}}
    f=d.get('fn')
    if f:
        D={'me':U,'getHalaqahList':[],'getNotifikasi':{'halaqah':[],'setoran':{'pekan_lewat':0,'lewat':[],'berjalan':[]},'periode':{'nama':'Genap','tahun_ajaran':'2026/2027'},'ujian':None,'diabaikan':0},'getSyncStatus':{'configured':True,'pending':0}}
        return {'ok':True,'data':D[f]} if f in D else {'ok':False,'error':'uji'}
    return {'ok':True,'items':[],'user':{'username':'pimpinan','nama':'Contoh Uji','admin':True,'koordinator':[],'units':[],'unitAmpu':[]},'students':[],'kamars':[],'periodes':[]}
def rt(route):
    q=route.request; H={'access-control-allow-origin':'*','access-control-allow-headers':'*'}
    if q.method=='OPTIONS': return route.fulfill(status=204,headers=H)
    try: d=json.loads(q.post_data or '{}')
    except Exception: d={}
    route.fulfill(status=200,headers=H,content_type='application/json',body=json.dumps(jawab(q.url.split('?')[0],d)))
B='http://127.0.0.1:8771'; APP=sys.argv[1].split(',')
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    for nama,w,h,t in [('hp',390,844,True),('kecil',320,640,True),('tablet',800,1280,True),('pc',1440,900,False)]:
        c=b.new_context(viewport={'width':w,'height':h},has_touch=t,is_mobile=t); c.route('**/supabase.co/**',rt); c.route('**/*.supabase.co/**',rt); c.route('**/ai/tanya',lambda r:r.fulfill(status=200,content_type='application/json',body='{"ok":true,"jawab":"1. Buka Setor\\n2. Simpan","aksi":[{"id":"setor","label":"Buka Setor"}]}'))
        c.add_init_script("localStorage.setItem('mut_token','uji');localStorage.setItem('mut_user',"+json.dumps(json.dumps(U))+")")
        pg=c.new_page(); err=[]; pg.on('pageerror',lambda e:err.append(str(e)[:120]))
        pg.goto(B+'/'); pg.wait_for_timeout(1800)
        print('==',nama,'beranda',pg.evaluate("""()=>{const a=document.querySelector('.topbar .nuris-ai-btn')?.getBoundingClientRect(),l=document.querySelector('.nuris-bell')?.getBoundingClientRect(),k=document.querySelector('#logout').getBoundingClientRect();return {ai:a&&[a.x,a.y,a.width],lonceng:l&&[l.x,l.y],keluar:k.right,lebar:document.documentElement.scrollWidth,kotak:!!document.querySelector('.as-bilah')}}"""))
        pg.screenshot(path=O+nama+'-beranda.png')
        pg.click('.topbar .nuris-ai-btn'); pg.wait_for_timeout(400); pg.screenshot(path=O+nama+'-beranda-buka.png'); pg.click('.as-tutup')
        for a in APP:
            pg.evaluate("a=>location.hash=a",a); pg.wait_for_timeout(8000 if a=="mutabaah" else 2500)
            f=next((x for x in pg.frames if x!=pg.main_frame and x.url.startswith(B+'/'+a.replace('simka-putri','simka')+'/')),None)
            if f: f.add_style_tag(content='[data-sonner-toaster],.nuris-push-ajak{display:none!important}')
            r=f and f.evaluate("""()=>{const L=document.querySelectorAll('.nuris-ai-btn'),b=L[0];if(!b)return null;const r=b.getBoundingClientRect(),n=b.nextElementSibling,e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {n:L.length,x:r.x|0,y:r.y|0,lebar:r.width,sesudah:n&&(n.getAttribute('aria-label')||n.querySelector?.('button')?.getAttribute('aria-label')||n.tagName),terlihat:b.contains(e),geser:document.documentElement.scrollWidth-innerWidth}}""")
            print(nama,a,r); pg.screenshot(path=O+f'{nama}-{a}.png')
            if r:
                f.click('.nuris-ai-btn'); pg.wait_for_timeout(300); o=pg.is_visible('#nuris-asisten')
                if a in('mutabaah','yaumiyyah'): pg.screenshot(path=O+f'{nama}-{a}-buka.png')
                if nama=='hp' and a=='yaumiyyah':
                    pg.fill('#as-tulis','Bagaimana cara mengisi setoran?'); pg.click('.as-kirim'); pg.wait_for_timeout(700); print('jawab',pg.inner_text('.as-jawab').replace('\n',' | '))
                    f.evaluate("document.querySelector('.nuris-ai-btn').remove()"); pg.wait_for_timeout(100); print('pasang lagi',f.evaluate("document.querySelectorAll('.nuris-ai-btn').length"))
                ex=f.get_attribute('.nuris-ai-btn','aria-expanded')
                if pg.is_visible('.as-tutup'): 
                    if f.evaluate("1") and not (w<1100): f.click('.nuris-ai-btn')
                    else: pg.click('.as-tutup')
                pg.wait_for_timeout(150); print('   buka',o,ex,'tutup',not pg.is_visible('#nuris-asisten'),'pil',pg.evaluate("document.querySelector('#as-pil')?.hidden"))
        pg.evaluate("location.hash='beranda'"); pg.wait_for_timeout(200); pg.click('#logout'); pg.wait_for_timeout(500); print('keluar: tombol',pg.locator('.nuris-ai-btn').count(),'ERR',sorted(set(err)))
        c.close()
    b.close()
