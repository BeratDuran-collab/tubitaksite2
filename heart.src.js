import * as T from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {MeshSurfaceSampler} from 'three/examples/jsm/math/MeshSurfaceSampler.js';
const stage=document.querySelector('.stage'),low=innerWidth<640||navigator.hardwareConcurrency<=4,calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const box=document.createElement('div');box.id='heart3d';stage.append(box);
const note=document.createElement('div');note.className='hnote';note.textContent='Anatomik model yükleniyor';box.append(note);
const R=new T.WebGLRenderer({antialias:!low,alpha:true});R.setPixelRatio(Math.min(devicePixelRatio,low?1:1.75));R.localClippingEnabled=true;box.append(R.domElement);
const S=new T.Scene,C=new T.PerspectiveCamera(32,1,.1,50);C.position.set(0,.5,6.6);
const O=new OrbitControls(C,R.domElement);O.target.set(0,.2,0);Object.assign(O,{enableDamping:true,enablePan:false,minDistance:3,maxDistance:8,autoRotate:!calm,autoRotateSpeed:.8});
let resume;O.addEventListener('start',()=>{clearTimeout(resume);O.autoRotate=false});O.addEventListener('end',()=>resume=setTimeout(()=>O.autoRotate=!calm,2500));
S.add(new T.HemisphereLight(0x9fc4ff,0x1a0830,1.5));for(const[c,i,p]of[[0xffffff,1.6,[2,3,4]],[0x7a3cff,3,[-4,0,-2]],[0x1d8cff,2.5,[4,-1,-3]]]){const l=new T.DirectionalLight(c,i);l.position.set(...p);S.add(l)}
const time={value:0},plane=new T.Plane(new T.Vector3(0,0,-1),0),walls=[],heart=new T.Group;S.add(heart);
function mat(color,glow,opacity,flow){const m=new T.MeshStandardMaterial({color,roughness:.5,metalness:.25,transparent:opacity<1,opacity,side:T.DoubleSide,depthWrite:opacity>.6});
 m.onBeforeCompile=s=>{s.uniforms.t=time;s.vertexShader='varying vec3 wp;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nwp=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader='uniform float t;varying vec3 wp;\n'+s.fragmentShader.replace('#include <dithering_fragment>',`#include <dithering_fragment>
  float f=pow(1.-abs(dot(normalize(normal),normalize(vViewPosition))),2.5);
  float p=pow(.5+.5*sin(wp.y*14.-t*4.),12.)*${flow.toFixed(2)};
  gl_FragColor.rgb+=vec3(${glow})*(f*.8+p);`)};
 m.customProgramCacheKey=()=>glow+flow;return m}
const M={cor:mat(0xb04a7a,'1.,.35,.75',1,.7),vein:mat(0x3b4fae,'.3,.5,1.',1,.35),art:mat(0x8a3f68,'.55,.3,1.',.94,.3),wall:mat(0x6a2f55,'.2,.55,1.',.72,.04),inner:mat(0xb88aa8,'.6,.4,1.',1,0)};
new GLTFLoader().load('heart.glb',g=>{const root=g.scene,b=new T.Box3;root.updateMatrixWorld(true);root.traverse(o=>{let n='';for(let p=o;p;p=p.parent)n+=p.name.toLowerCase();if(o.isMesh&&/atrium|ventricle/.test(n))b.expandByObject(o)});
 const size=b.getSize(new T.Vector3),s=2.5/size.length(),floor=new T.Plane(new T.Vector3(0,1,0),size.y*s/2+.3);M.art.clippingPlanes=[floor];M.vein.clippingPlanes=[floor];
 root.position.copy(b.getCenter(new T.Vector3)).multiplyScalar(-s);root.scale.multiplyScalar(s);heart.add(root);heart.updateMatrixWorld(true);const ventr=[];
 root.traverse(o=>{if(!o.isMesh)return;let n='';for(let p=o;p&&p!==root;p=p.parent)n+=p.name.toLowerCase();
  const k=/coronary_artery|descending_artery|marginal|diagonal/.test(n)?'cor':/vein|vena|sinus/.test(n)?'vein':/artery|aort|trunk/.test(n)?'art':/papillary|valve/.test(n)?'inner':'wall';
  if(!o.geometry.attributes.normal)o.geometry.computeVertexNormals();o.material=M[k];if(k==='wall'){walls.push(o);if(/ventricle/.test(n))ventr.push(o)}});
 twigs(ventr);note.textContent='Sürükle: döndür · Tekerlek / iki parmak: yakınlaştır · İnce kılcal dallar temsilidir'},undefined,()=>note.textContent='3D model yüklenemedi (heart.glb)');
// Temsili ince dallanma: modelde bulunmayan arteriyol/venül görünümü, ventrikül yüzeyinde.
function twigs(meshes){const pts=[],p=new T.Vector3,n=new T.Vector3,d=new T.Vector3;
 for(const m of meshes){const s=new MeshSurfaceSampler(m).build(),cloud=[];for(let i=0;i<2500;i++){s.sample(p,n);cloud.push(p.clone().applyMatrix4(m.matrixWorld))}
  const near=q=>cloud.reduce((a,c)=>c.distanceToSquared(q)<a.distanceToSquared(q)?c:a);
  const grow=(a,dir,depth)=>{let cur=a;for(let i=0;i<4;i++){d.copy(dir).multiplyScalar(.045).add(p.randomDirection().multiplyScalar(.025));const nx=near(cur.clone().add(d));if(nx===cur)break;pts.push(cur,nx);dir=nx.clone().sub(cur).normalize();cur=nx;if(depth&&i%2)grow(cur,dir.clone().add(p.randomDirection()).normalize(),depth-1)}};
  for(let i=0;i<(low?8:18);i++)grow(cloud[i*37],new T.Vector3().randomDirection(),2)}
 heart.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color:0x9a7bff,transparent:true,opacity:.45,blending:T.AdditiveBlending})))}
// Spektral halkalar (kalbin arkasında, kameraya dönük) ve parçacık atmosferi
const back=new T.Group;S.add(back);const rings=[...Array(low?4:7)].map((_,i)=>{const g=new T.BufferGeometry().setFromPoints([...Array(181)].map(()=>new T.Vector3));
 const l=new T.Line(g,new T.LineBasicMaterial({color:i%2?0x7b4dff:0x2f9bff,transparent:true,blending:T.AdditiveBlending}));l.frustumCulled=false;back.add(l);return l});
const dots=new T.Points(new T.BufferGeometry().setFromPoints([...Array(low?180:600)].map(()=>new T.Vector3().randomDirection().multiplyScalar(1.5+Math.random()*2))),new T.PointsMaterial({color:0x9fc8ff,size:.018,transparent:true,opacity:.6}));S.add(dots);
// Etiketler: yalnızca ölçülen değer gösterilir
const tags=['BPM','SİNYAL','RİTİM','FREKANS'].map(k=>{const e=document.createElement('div');e.className='htag';e.innerHTML=k+'<b>N/A</b>';box.append(e);return e.lastChild});
let data=null;new BroadcastChannel('sn-bio').onmessage=e=>{data={...e.data,at:Date.now()-e.data.age*1000}};
const cut=document.createElement('button');cut.className='hcut';cut.textContent='Kesit görünümü';box.append(cut);
cut.onclick=()=>{const on=!M.wall.clippingPlanes?.length;M.wall.clippingPlanes=on?[plane]:[];M.wall.needsUpdate=true;cut.textContent=on?'Tam görünüm':'Kesit görünümü'};
let seen=true;new IntersectionObserver(e=>seen=e[0].isIntersecting).observe(box);
new ResizeObserver(()=>{const w=box.clientWidth,h=box.clientHeight;if(w&&h){R.setSize(w,h,false);C.aspect=w/h;C.updateProjectionMatrix()}}).observe(box);
let phase=0,last=0;R.setAnimationLoop(ms=>{if(!seen||document.hidden)return;const t=ms/1000,dt=Math.min(t-last,.05);last=t;time.value=calm?0:t;
 const fresh=data&&data.bpm&&Date.now()-data.at<30000,live=fresh&&!data.test;
 phase+=dt*(fresh?data.bpm:60)/60;const x=phase%1,beat=calm?0:Math.exp(-((x-.12)**2)/.004)+.5*Math.exp(-((x-.36)**2)/.006);
 heart.scale.setScalar(1-beat*(fresh?.035:.012));
 tags[0].textContent=fresh?data.bpm+(data.test?' (test)':''):'N/A';tags[1].textContent=live?'Canlı':fresh?'Sentetik test':'Bağlantı bekleniyor';
 tags[2].textContent=fresh?Math.round(60000/data.bpm)+' ms RR':'N/A';tags[3].textContent=fresh&&data.hz?data.hz+' Hz öneri':'N/A';
 tags.forEach((b,i)=>{const a=t*(calm?0:.12)+i*Math.PI/2;b.parentNode.style.transform=`translate(-50%,-50%) translate(${Math.cos(a)*box.clientWidth*.38}px,${Math.sin(a)*box.clientHeight*.34}px)`});
 back.quaternion.copy(C.quaternion);rings.forEach((l,i)=>{const p=l.geometry.attributes.position,u=((calm?0:t*.09)+i/rings.length)%1,r=1.1+u*1.3;
  for(let k=0;k<=180;k++){const a=k/180*Math.PI*2,w=r+Math.sin(a*9+t*2+i)*.03+Math.sin(a*23-t*3)*.015*(1+beat);p.setXYZ(k,Math.cos(a)*w,Math.sin(a)*w,-1.6)}p.needsUpdate=true;l.material.opacity=(1-u)*.55});
 dots.rotation.y=calm?0:t*.02;O.update();R.render(S,C)});
