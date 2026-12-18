# Une el motor web en un solo index.html y lo deja en los assets de la app Android.
import os, sys
here = os.path.dirname(os.path.abspath(__file__))
src = os.path.join(here, 'src')
html = open(os.path.join(src, 'index.html'), encoding='utf-8').read()
css = open(os.path.join(src, 'style.css'), encoding='utf-8').read()
order = ['i18n.js', 'data.js', 'real_tracks.js', 'sim.js', 'render.js', 'render3d.js', 'fx3d.js', 'cars_art.js', 'ui.js', 'extra.js', 'quick.js', 'depth.js', 'career.js', 'endurance.js', 'net.js', 'champfind.js', 'season.js', 'weather.js', 'mandos.js', 'disc.js', 'native.js']
js = '\n'.join(open(os.path.join(src, f), encoding='utf-8').read() for f in order)
# v6.12: diccionario de inglés dentro del motor (y copia para la app nativa)
lang_en = open(os.path.join(src, 'lang_en.json'), encoding='utf-8').read()
js = js.replace('/*LANG_EN*/{}', lang_en.replace('\n', ''), 1)
# todos los archivos comparten el ámbito global: un nombre repetido pisa al otro sin avisar (pasó con SPONSORS y smooth01)
import re, sys
seen = {}
for f in order:
    for m in re.finditer(r'^(?:function|var)\s+([A-Za-z_$][\w$]*)', open(os.path.join(src, f), encoding='utf-8').read(), re.M):
        n = m.group(1)
        if n in seen and seen[n] != f:
            sys.exit('Nombre global repetido: %s (en %s y %s)' % (n, seen[n], f))
        seen.setdefault(n, f)
html = html.replace('/*CSS*/', css).replace('/*JS*/', js)
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(here, '..', 'app', 'src', 'main', 'assets', 'index.html')
os.makedirs(os.path.dirname(out), exist_ok=True)
open(out, 'w', encoding='utf-8').write(html)
# Three.js (motor 3D) va aparte, como script clásico junto al index.html
import shutil
shutil.copyfile(os.path.join(here, 'vendor', 'three.min.js'), os.path.join(os.path.dirname(out), 'three.min.js'))
shutil.copyfile(os.path.join(here, 'vendor', 'supabase.min.js'), os.path.join(os.path.dirname(out), 'supabase.min.js'))
shutil.copyfile(os.path.join(src, 'lang_en.json'), os.path.join(os.path.dirname(out), 'lang_en.json'))
print(out, len(html))
