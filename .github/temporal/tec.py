import subprocess, re, time, base64, io, sys
from PIL import Image
def adb(*a, t=60): return subprocess.run(['adb', *a], capture_output=True, timeout=t).stdout
def sh(c): return adb('shell', c).decode(errors='replace')
def nodos():
    for _ in range(4):
        sh('uiautomator dump /sdcard/d.xml'); x = adb('exec-out', 'cat', '/sdcard/d.xml').decode(errors='replace')
        if '<node' in x: break
        time.sleep(1)
    r = []
    for n in re.findall(r'<node [^>]*>', x):
        g = lambda k: re.search(k + r'="([^"]*)"', n)[1]
        r.append(dict(t=g(' text'), d=g('content-desc'), c=g('class'), f=g('focused') == 'true', b=list(map(int, re.findall(r'-?\d+', g('bounds'))))))
    return r
def busca(txt):
    for n in nodos():
        if txt in (n['t'], n['d']): return n
def toca(txt, espera=2.5):
    n = busca(txt)
    if not n: print('NO ESTA', txt, [m['t'] or m['d'] for m in nodos() if m['t'] or m['d']]); return False
    b = n['b']; sh(f'input tap {(b[0]+b[2])//2} {(b[1]+b[3])//2}'); time.sleep(espera); return True
def ver(caso):
    ime = re.findall(r'type=ime[^\n]*?frame=\[(-?\d+),(-?\d+)\]\[(\d+),(\d+)\][^\n]*?visible=(\w+)', sh('dumpsys window'))
    arr = next((int(i[1]) for i in ime if i[4] == 'true' and int(i[3]) > int(i[1])), None)
    if arr is None:
        m = re.search(r'touchable region=SkRegion\(\(\d+,(\d+)', sh('dumpsys window InputMethod')); arr = int(m[1]) if m else None
    foco = [n for n in nodos() if n['f'] and 'EditText' in n['c']]
    f = foco[0] if foco else None
    print('SIN DATOS' if not f or arr is None else 'bien' if f['b'][3] <= arr else 'TAPADO', caso, 'teclado desde', arr, 'campo', f and (f['d'], f['b']))
    im = Image.open(io.BytesIO(adb('exec-out', 'screencap', '-p'))).convert('RGB'); im.thumbnail((400, 800)); o = io.BytesIO(); im.save(o, 'JPEG', quality=55)
    s = base64.b64encode(o.getvalue()).decode()
    print('FOTO', caso, len(s))
    for i in range(0, len(s), 4000): print('B64', caso, s[i:i+4000])
    sys.stdout.flush()
def cierra():
    if 'mInputShown=true' in sh('dumpsys input_method'): sh('input keyevent 4'); time.sleep(1.5)
sh('settings put secure show_ime_with_hard_keyboard 1')
P = 'io.github.pabloaixa.bingus'
print(adb('install', '-r', 'prueba.apk', t=240)); sh(f'monkey -p {P} -c android.intent.category.LAUNCHER 1'); time.sleep(15)
ver('inicio')
for x in ('Continue', 'Continuar'):
    if busca(x): toca(x); break
sh('input keyevent 0'); toca('Password'); sh('input text secreta1'); time.sleep(1); ver('entrar')
toca('Show password'); ver('entrar-ojo'); cierra()
for x in ('I don’t have an account', 'No account yet', 'Create account'):
    if busca(x): toca(x); break
for i, x in enumerate(('Your name', 'Email', 'Password', 'Repeat the password')):
    toca(x) and ver(f'crear{i}')
print([n['t'] or n['d'] for n in nodos() if n['t'] or n['d']]); cierra()
sh(f"am start -a android.intent.action.VIEW -d 'bingus://prueba' {P}"); time.sleep(4); ver('prueba')
toca('Fijo') and ver('fijo'); cierra()
sh('input swipe 500 1500 500 500 300'); time.sleep(1); toca('Abajo') and ver('abajo'); cierra()
toca('Abajo') and ver('abajo-otra-vez'); cierra()
sh('input swipe 500 700 500 1900 300'); time.sleep(1); toca('Abrir'); ver('dialogo-sin')
toca('Clave') and ver('dialogo'); toca('Show password') and ver('dialogo-ojo'); toca('Otra') and ver('dialogo-otra')
cierra(); ver('dialogo-cerrado')
