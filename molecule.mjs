import * as THREE from './assets/three.module.js';
import {PAIR} from './engine.mjs';
let renderer, scene, camera, world, host, resizeObserver, frame, current, mode, reduced=false, yaw=-.15, pitch=.08;
let pointer, failure=false, geometry;
const materials=new Map(), labels=new Map();
const colors={A:0xf4c665,T:0xfa9caa,G:0x83edc3,C:0xc3b1fa,U:0xfa9caa};
const mat=(color,roughness=.3)=>{const key=`${color}:${roughness}`;if(!materials.has(key))materials.set(key,new THREE.MeshStandardMaterial({color,roughness,metalness:.08}));return materials.get(key);};
function sphere(position,radius,color,parent=world){const mesh=new THREE.Mesh(geometry,mat(color));mesh.position.set(...position);mesh.scale.setScalar(radius);parent.add(mesh);return mesh;}
function rod(a,b,color,radius=.045,parent=world){const av=new THREE.Vector3(...a),bv=new THREE.Vector3(...b),delta=bv.clone().sub(av);const mesh=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,delta.length(),8),mat(color));mesh.position.copy(av.add(bv).multiplyScalar(.5));mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());parent.add(mesh);mesh.userData.disposable=true;return mesh;}
function textSprite(letter,position){
 if(!labels.has(letter)){const canvas=document.createElement('canvas');canvas.width=canvas.height=96;const ctx=canvas.getContext('2d');ctx.font='bold 70px Trebuchet MS';ctx.fillStyle='#102c39';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(letter,48,51);labels.set(letter,new THREE.SpriteMaterial({map:new THREE.CanvasTexture(canvas),depthTest:false}));}
 const sprite=new THREE.Sprite(labels.get(letter));sprite.position.set(position[0],position[1],position[2]+.24);sprite.scale.set(.32,.32,1);sprite.renderOrder=5;world.add(sprite);
}
function enzyme(role,position){
 const group=new THREE.Group();group.position.set(...position);group.userData.actor=true;group.userData.homeY=position[1];world.add(group);
 const color={helicase:0xf4c665,primase:0xfa9caa,polymerase:0x83edc3,ligase:0xc3b1fa}[role];
 const body=sphere([0,0,0],.53,color,group);body.scale.set(.55,.6,.42);
 sphere([-.3,-.43,.12],.16,color,group);sphere([.3,-.43,.12],.16,color,group);
 for(const x of [-.21,.21]){sphere([x,.12,.36],.18,0xfffaf0,group);sphere([x+.025,.12,.52],.079,0x102c39,group);sphere([x+.003,.15,.582],.024,0xffffff,group);}
 rod([-.11,-.16,.43],[.11,-.16,.43],0x102c39,.025,group);
 for(const x of [-.55,.55])sphere([x,-.1,.02],.15,color,group);
 if(role==='helicase'||role==='polymerase'){
   const helmet=sphere([0,.46,0],.53,role==='helicase'?0xffe8a3:0xc1ffe5,group);helmet.scale.set(.57,.19,.45);
   rod([-.55,.36,.42],[.55,.36,.42],color,.06,group);
 }else if(role==='primase'){sphere([0,.61,0],.17,0xffe1e7,group);rod([0,.68,0],[0,.91,0],0xfa9caa,.10,group);}
 else{rod([-.10,-.29,.43],[0,-.39,.44],0xffe8a3,.035,group);rod([0,-.39,.44],[.21,-.17,.44],0xffe8a3,.035,group);}
 return group;
}
function clear(){if(!world)return;for(const object of [...world.children]){object.traverse(o=>{if(o.userData.disposable)o.geometry.dispose();});world.remove(object);}}
function build(){
 clear();const s=current;const template=s?.template||['A','T','G','C','A','C','T','G','A','T','C','G'];const n=template.length;
 const step=9.2/(n-1), positions={top:[],bottom:[]},newPositions={top:[],bottom:[]};
 const opened=mode==='home'?0:s.open;
 for(let i=0;i<n;i++){
  const x=(i-(n-1)/2)*step,theta=i*.75;
  const spread=s?.complete?2.0:1.45;
  const p=i<opened?[x,spread,0]:[x,Math.cos(theta)*.85,Math.sin(theta)*.85];
  const q=i<opened?[x,-spread,0]:[x,-Math.cos(theta)*.85,-Math.sin(theta)*.85];
  positions.top.push(p);positions.bottom.push(q);
  sphere(p,.12,0xf4c665);sphere(q,.12,0xf4c665);
  // Bases sit inward from their original sugar–phosphate backbones.
  const bp=i<opened?[x,p[1]-.29,0]:[x,p[1]*.66,p[2]*.66];
  const bq=i<opened?[x,q[1]+.29,0]:[x,q[1]*.66,q[2]*.66];
  sphere(bp,.20,colors[template[i]]);sphere(bq,.20,colors[PAIR[template[i]]]);
  if(i<opened){textSprite(template[i],bp);textSprite(PAIR[template[i]],bq);}
  if(i>=opened){rod(p,q,0x91acaf,.035);}
  else if(s){
   for(const row of ['top','bottom']){
    const v=s[row][i];if(!v){newPositions[row].push(null);continue;}
    const y=row==='top'?spread-.8:-spread+.8;const np=[x,y,0];newPositions[row].push(np);
    sphere(np,.12,v.type==='rna'?0xfa9caa:0x83edc3);
    const b=[x,row==='top'?y+.25:y-.25,0];sphere(b,.20,colors[v.base]);
    rod(row==='top'?bp:bq,b,0x96bab6,.032);textSprite(v.base,b);
   }
  }
  if(i>0){rod(positions.top[i-1],p,0xf4c665,.055);rod(positions.bottom[i-1],q,0xf4c665,.055);}
 }
 if(s)for(const row of ['top','bottom'])for(let i=1;i<opened;i++){
  const a=newPositions[row][i-1],b=newPositions[row][i];if(!a||!b)continue;
  const id=`${row}-${i}`;
  const nick=s.cleaned?s.seams.some(x=>x.id===id)&&!s.sealed.includes(id):row==='top'?i===1:i%s.config.chunk===0||i%s.config.chunk===s.config.chunk-1;
  if(!nick)rod(a,b,0x83edc3,.055);
  else{const middle=[(a[0]+b[0])/2,a[1],a[2]];sphere(middle,.075,0xf4c665);}
 }
 if(mode==='home'){
  enzyme('helicase',[-4.7,2.1,.7]);enzyme('primase',[-2.6,-2.2,.8]);enzyme('polymerase',[4.6,-1.8,.8]);enzyme('ligase',[3.2,2.0,.8]);
 }else{
  const role=host.dataset.role||'helicase';const x=-4.6+(Math.min(opened,n)/n)*9.2;
  enzyme(role,[Math.min(4.9,x),0,1.1]);
 }
 // Soft floating cell vesicles make the molecular space feel alive.
 for(const [x,y,z,r] of [[-5,0,-2,.25],[2,2.6,-2,.18],[5,2,-3,.3],[-2,-2.9,-2,.14]])sphere([x,y,z],r,0x365963);
 draw();
}
function draw(){if(!renderer||!host)return;world.rotation.y=yaw;world.rotation.x=pitch;world.rotation.z=mode==='home'?.12:0;renderer.render(scene,camera);}
function animate(t){frame=requestAnimationFrame(animate);if(reduced||document.hidden)return;for(const o of world.children)if(o.userData.actor)o.position.y=o.userData.homeY+Math.sin(t*.0017+o.position.x)*.08;draw();}
function fit(){if(!renderer||!host)return;const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.position.z=mode==='home'?14:Math.max(6.8,15.5/camera.aspect);camera.updateProjectionMatrix();draw();}
function init(){
 try{
  renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setClearColor(0x102c39,0);renderer.outputColorSpace=THREE.SRGBColorSpace;
  scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(36,1,.1,100);camera.position.set(0,0,14);world=new THREE.Group();scene.add(world);
  geometry=new THREE.SphereGeometry(1,20,14);scene.add(new THREE.HemisphereLight(0xe5ffed,0x334057,2));
  const key=new THREE.DirectionalLight(0xffffff,3);key.position.set(-4,7,9);scene.add(key);const fill=new THREE.DirectionalLight(0xa5ffe1,1.6);fill.position.set(5,-3,4);scene.add(fill);
  renderer.domElement.setAttribute('aria-label','Rotatable 3D DNA model. Drag to rotate, or use the rotate buttons.');renderer.domElement.setAttribute('role','img');
  renderer.domElement.addEventListener('pointerdown',e=>{pointer={x:e.clientX,y:e.clientY};renderer.domElement.setPointerCapture(e.pointerId);});
  renderer.domElement.addEventListener('pointermove',e=>{if(!pointer)return;const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;yaw+=dx*.006;pitch=Math.max(-.8,Math.min(.8,pitch+dy*.005));pointer={x:e.clientX,y:e.clientY};draw();});
  renderer.domElement.addEventListener('pointerup',()=>{pointer=null;});renderer.domElement.addEventListener('pointercancel',()=>{pointer=null;});
  renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();});renderer.domElement.addEventListener('webglcontextrestored',()=>{build();});
  resizeObserver=new ResizeObserver(fit);frame=requestAnimationFrame(animate);return true;
 }catch{failure=true;return false;}
}
export function updateMolecule(element,state,view='game',reduce=false,role='helicase'){
 if(!element)return;host=element;current=state;mode=view;reduced=reduce;host.dataset.role=role;
 if(failure||(!renderer&&!init())){host.classList.add('fallback');host.innerHTML='<p>3D preview unavailable on this device. The DNA workspace below is fully playable.</p>';return;}
 resizeObserver.disconnect();resizeObserver.observe(host);host.append(renderer.domElement);build();fit();
}
export function rotateMolecule(direction){yaw+=direction*.3;draw();}
export function resetMolecule(){yaw=-.15;pitch=.08;draw();}
