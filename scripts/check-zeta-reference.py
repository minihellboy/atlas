#!/usr/bin/env python3
"""Independent numerical sweep; run from the repo root:
    uv run --with mpmath python scripts/check-zeta-reference.py
Writes the audit and compact offline test references. Node must support TS stripping.
These checks measure approximation errors; they do not certify a zero-free region.
"""
import subprocess,json,mpmath as mp
from pathlib import Path
mp.mp.dps=60
js='''import {zeta,zetaGrid,theta,hardyZ,hardyZImag,criticalZeros} from './src/scenes/zeta/math.ts';
const sigmas=Float64Array.from({length:31},(_,i)=>-1+i/10), ts=Float64Array.from({length:161},(_,j)=>j/2);
const re=new Float64Array(sigmas.length*ts.length), im=new Float64Array(re.length);zetaGrid(sigmas,ts,re,im);
const points=[];for(let j=0;j<ts.length;j++)for(let i=0;i<sigmas.length;i++){const s=sigmas[i],t=ts[j];if(s===1&&t===0)continue;const v=zeta(s,t,{re:0,im:0});points.push([s,t,v.re,v.im,re[j*sigmas.length+i],im[j*sigmas.length+i]])}
console.log(JSON.stringify({points,hardy:Array.from({length:801},(_,i)=>{let t=i/10;return [t,theta(t),hardyZ(t),hardyZImag(t)]}),zeros:criticalZeros(80)}));'''
data=json.loads(subprocess.check_output(['node','--input-type=module','-e',js],text=True))
worst={'zeta_absolute':(0,None),'zeta_scaled':(0,None),'grid_scalar':(0,None),'theta_absolute':(0,None),'hardy_absolute':(0,None),'hardy_imaginary':(0,None),'zero_ordinate':(0,None)}
def record(k,e,p):
 if e>worst[k][0]:worst[k]=(float(e),p)
for s,t,re,im,gr,gi in data['points']:
 v=mp.zeta(mp.mpc(s,t));err=abs(mp.mpc(re,im)-v)
 record('zeta_absolute',err,[s,t]);record('zeta_scaled',err/max(1,abs(v)),[s,t]);record('grid_scalar',abs(complex(re-gr,im-gi)),[s,t])
for t,th,z,zi in data['hardy']:
 record('theta_absolute',abs(mp.mpf(th)-mp.siegeltheta(t)),t)
 record('hardy_absolute',abs(mp.mpf(z)-mp.siegelz(t)),t)
 record('hardy_imaginary',abs(zi),t)
zeros=[]
k=1
while not zeros or zeros[-1]<=80:
 zeros.append(mp.im(mp.zetazero(k)))
 k+=1
for i,g in enumerate(data['zeros']):record('zero_ordinate',abs(g-zeros[i]),i+1)
report={'reference':'mpmath '+mp.__version__,'decimal_precision':mp.mp.dps,'grid':'sigma=-1,-0.9,...,2; t=0,0.5,...,80; excludes pole','grid_points':len(data['points']),'hardy_points':len(data['hardy']),'zeros_found':len(data['zeros']),'reference_zeros_to_80':sum(g<=80 for g in zeros),'next_reference_zero':float(zeros[-1]),'max_errors':worst}
Path('research/quasirh-numerics.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report,indent=2))
fixture={'reference':report['reference'],'decimal_precision':60,'zeta':[],'hardy':[],'zeros':[float(g) for g in zeros if g<=80]}
for s,t in [(-1,0),(-1,0.1),(-1,30),(-1,80),(0,0),(0,0.1),(0,30),(0,80),(0.125,20),(0.5,0),(0.5,0.1),(0.5,14.134725141734695),(0.5,30),(0.5,80),(0.875,3),(1,0.001),(1,1),(1,80),(2,0),(2,40),(2,80),(1-1e-10,0),(1+1e-10,0)]:
 v=mp.zeta(mp.mpc(s,t));fixture['zeta'].append([s,t,float(v.real),float(v.imag)])
for t in [0,0.1,1,2.7,5,7,10,14.134725141734695,20,30,50,65,80]:
 fixture['hardy'].append([t,float(mp.siegeltheta(t)),float(mp.siegelz(t))])
Path('tests/fixtures/zeta-reference.json').write_text(json.dumps(fixture,indent=2)+'\n')
