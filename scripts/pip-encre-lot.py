"""Passe tous les sprites de public/pip à l encre dans public/pip-ink (les originaux restent intacts)."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from multiprocessing import Pool
from importlib import import_module
ink = import_module('pip-encre').ink
from PIL import Image
SRC=os.path.join(os.path.dirname(__file__), '..', 'public', 'pip'); DST=os.path.join(os.path.dirname(__file__), '..', 'public', 'pip-ink')
jobs=[]
for root,_,files in os.walk(SRC):
    for f in files:
        if f.endswith(('.png','.webp')): jobs.append(os.path.join(root,f))
def run(path):
    rel=os.path.relpath(path,SRC); out=os.path.join(DST,rel); os.makedirs(os.path.dirname(out),exist_ok=True)
    tmp=out+'.tmp.png'; ink(path,tmp); im=Image.open(tmp).copy(); os.remove(tmp)
    if out.endswith('.webp'): im.save(out,'WEBP',quality=88,method=6)
    else: im.save(out,'PNG',optimize=True)
    return rel
if __name__=='__main__':
    with Pool(os.cpu_count()) as p:
        done=p.map(run,jobs)
    print(len(done))
