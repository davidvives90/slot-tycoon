# Une el motor web en un solo index.html y lo deja en los assets de la app Android.
import os, sys
here = os.path.dirname(os.path.abspath(__file__))
src = os.path.join(here, 'src')
html = open(os.path.join(src, 'index.html'), encoding='utf-8').read()
css = open(os.path.join(src, 'style.css'), encoding='utf-8').read()
order = ['data.js', 'real_tracks.js', 'sim.js', 'render.js', 'render3d.js', 'cars_art.js', 'ui.js', 'extra.js', 'quick.js', 'depth.js', 'native.js']
js = '\n'.join(open(os.path.join(src, f), encoding='utf-8').read() for f in order)
html = html.replace('/*CSS*/', css).replace('/*JS*/', js)
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(here, '..', 'app', 'src', 'main', 'assets', 'index.html')
os.makedirs(os.path.dirname(out), exist_ok=True)
open(out, 'w', encoding='utf-8').write(html)
# Three.js (motor 3D) va aparte, como script clásico junto al index.html
import shutil
shutil.copyfile(os.path.join(here, 'vendor', 'three.min.js'), os.path.join(os.path.dirname(out), 'three.min.js'))
print(out, len(html))
