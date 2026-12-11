"""Duygu eğilimi küresi; aynı bileşen ölçümü BroadcastChannel ile Zeta kalbine iletir."""
import json, time
import streamlit as st
import streamlit.components.v1 as components

_HTML = """<style>body{margin:0;background:transparent;font-family:system-ui,sans-serif;color:#eef0f3;text-align:center}
canvas{width:210px;height:210px}div{letter-spacing:.06em;font-size:15px;font-weight:600}small{display:block;color:#9aa3ae;font-size:12px}</style>
<canvas width=420 height=420></canvas><div></div><script>const d=__DATA__;
const ch=new BroadcastChannel('sn-bio');ch.postMessage(d);setTimeout(()=>ch.postMessage(d),1500);
document.querySelector('div').innerHTML='';document.querySelector('div').textContent=d.label?d.label.toLocaleUpperCase('tr'):'ANALİZ BEKLENİYOR';
if(d.test)document.querySelector('div').insertAdjacentHTML('beforeend','<small>sentetik test verisi</small>');
const c=document.querySelector('canvas').getContext('2d'),P=[...Array(520)].map((_,i)=>{const y=1-2*(i+.5)/520,r=Math.sqrt(1-y*y),a=i*2.39996,k=i%4?1:Math.random()*.8;return[Math.cos(a)*r*k,y*k,Math.sin(a)*r*k]});
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
function draw(ms){const t=calm?0:ms/3200;c.clearRect(0,0,420,420);let g=c.createRadialGradient(150,130,10,210,210,175);
g.addColorStop(0,'rgba(255,240,205,.75)');g.addColorStop(.35,'rgba(170,135,75,.45)');g.addColorStop(.85,'rgba(35,30,24,.85)');g.addColorStop(1,'rgba(215,220,228,.6)');
c.fillStyle=g;c.beginPath();c.arc(210,210,175,0,7);c.fill();
for(const[x,y,z]of P){const X=x*Math.cos(t)+z*Math.sin(t),Z=z*Math.cos(t)-x*Math.sin(t);c.fillStyle=`rgba(255,226,170,${.2+(Z+1)*.35})`;c.fillRect(210+X*168,210+y*168,1.5+Z+1,1.5+Z+1)}
c.strokeStyle='rgba(240,243,248,.35)';for(let i=0;i<3;i++){c.beginPath();c.ellipse(210,210,175,Math.abs(Math.sin(t+i))*70+4,i*1.05-.5,0,7);c.stroke()}requestAnimationFrame(draw)}requestAnimationFrame(draw)</script>"""


def render(cfg: dict, metrics: dict, reco) -> None:
    last = st.session_state.get("last_fetch_epoch")
    test = bool(cfg["test_mode"])
    real = not test and last and (st.session_state.get("last_payload") or {}).get("source") != "test_mode"
    ok = metrics.get("is_valid") and (test or real)
    data = {"bpm": round(float(metrics["bpm"]), 1) if ok else None, "test": test,
            "age": 0 if test or not last else round(time.time() - last, 2),
            "label": reco.label if reco and ok else None, "hz": reco.hz if reco and ok else None}
    components.html(_HTML.replace("__DATA__", json.dumps(data).replace("<", "\\u003c")), height=260)
