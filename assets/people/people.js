// 실제 사람 모양 공연자 (r28 · 연출가 «최대한 사실적으로, 지금은 너무 딱딱함 — 실제 국악연주·풍물공연·창극 모티브»)
// 모델 4종(에셋제작/people/rig.py) + 손이 악기에 닿게 하는 두 마디 팔 계산 + 장단에 맞춘 움직임
import * as THREE from 'three';
import {makeFan} from './dance.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z), Q=()=>new THREE.Quaternion(), DIR='assets/people/';
// pn = 쉬는 자세에서 오른손 손바닥이 보는 쪽(왼손은 x 반대), h = 모델이 맞는 키
export const KIND={ m_seat:{h:1.7,pn:[1,0,0],seat:true}, f_seat:{h:1.65,pn:[.25,.6,.75],seat:true}, m_stand:{h:1.7,pn:[1,0,0]}, f_stand:{h:1.65,pn:[.25,.6,.75]}, f_pung:{h:1.65,pn:[1,0,0]} };
const lib={};
export const kindOf=o=>{ const f=o.person==='f'; return o.sit? (o.chair? null : f?'f_seat':'m_seat') : o.pung? (f?'f_pung':'m_stand') : f?'f_stand':'m_stand'; };
export function loadKind(k,loader,ready){ if(lib[k]) return lib[k]; const a=lib[k]={scene:null};
  loader.load(DIR+k+'.glb',g=>{ g.scene.updateMatrixWorld(true); const R={}, P={}; g.scene.traverse(b=>{ if(b.isBone){ const n=b.userData.name||b.name, key=n.replace(/([a-z])\.?([RL])$/,'$1$2'); b.name=key; R[key]=b.getWorldQuaternion(Q()); P[key]=b.getWorldPosition(V()); } });
    a.rest=R; a.pos=P; a.scene=g.scene; ready(k); },undefined,e=>{ a.failed=true; console.warn('사람 모델을 못 읽어 도형으로 보임:',k,e?.message||e); }); return a; }
const ORDER=['hips','spine','chest','neck','head','thighR','shinR','footR','thighL','shinL','footL','upperarmR','forearmR','handR','fingR','upperarmL','forearmL','handL','fingL'];
const PAR={spine:'hips',chest:'spine',neck:'chest',head:'neck'}; for(const s of 'RL') Object.assign(PAR,{['upperarm'+s]:'chest',['forearm'+s]:'upperarm'+s,['hand'+s]:'forearm'+s,['fing'+s]:'hand'+s,['thigh'+s]:'hips',['shin'+s]:'thigh'+s,['foot'+s]:'shin'+s});
// 옷 색: 원래 무늬·주름은 두고 천 색만 바꾼다 (m_seat 붉은 홍주의, f_* 초록 치마)
const MASK={ m_seat:'smoothstep(0.02,0.09,diffuseColor.r-max(diffuseColor.g,diffuseColor.b)*2.6)', f_seat:'smoothstep(0.006,0.03,diffuseColor.g-diffuseColor.r*1.5)' }, GAIN={m_seat:3.2,f_seat:9.};
/* 옷 눌림: 무릎 위·앞에 놓인 악기 자리에서 옷자락만 악기 밑(또는 뒤)으로 누른다. 원인(검증 r28 A4): 무릎 옷자락이 가야금 윗면보다 최대 15cm 높아 줄 위로 올라옴
   CL: x 반폭, z 앞뒤, y 아랫면 높이(+기울기·x) / r 이 있으면 누운 통(장구·북) 뒤로 민다. 좌표 = 악기 기준 m */
const CL={ lap:{x:.78,z:[-.11,.12],y:.02,s:0}, ajaeng_dae:{x:.84,z:[-.17,.10],y:.105,s:-.16,top:.38}, ajaeng_sanjo:{x:.65,z:[-.18,.10],y:.09,s:-.15,top:.38}, haegeum:{x:.36,z:[-.02,.10],y:.045,s:0}, janggu:{x:.42,r:.245}, sori_buk:{x:.28,r:.21}, pungmul_buk:{x:.22,r:.235} };
const clothOf=id=>HAND[id]?.lap? CL.lap : CL[id];
function cloth(m,u,flip){ const pre=m.onBeforeCompile, key=m.customProgramCacheKey.call(m); m.onBeforeCompile=sh=>{ pre?.call(m,sh); Object.assign(sh.uniforms,u);
    sh.vertexShader='attribute float aArm; varying float vArm; uniform mat4 uCA,uCB; uniform vec4 uC1; uniform vec4 uC2;\n'+sh.vertexShader.replace('#include <skinning_vertex>',`#include <skinning_vertex>
  vArm=aArm; if(uC1.x>0.){ vec3 b0=transformed; vec3 q=(uCA*vec4(transformed,1.)).xyz; float mx=(1.-smoothstep(uC1.x,uC1.x+.10,abs(q.x)))*(1.-aArm);
    if(uC2.x>0.){ float r=uC2.x, e=q.y-r, lim=-sqrt(max(0.,r*r-e*e))-.012; float my=1.-smoothstep(2.*r-.02,2.*r+.06,q.y); float b=.10, o=max(0.,q.z-lim+b); q.z-=(o-b*(1.-exp(-o/b)))*mx*my*(1.-smoothstep(r+.05,r+.2,q.z)); }   /* 원인(검증 2차 새 흠): 한 면에 딱 붙이면 겉감·안감이 겹쳐 검은 실금 → 앞뒤 순서를 지키며 압축 */
    else { float lim=uC1.w+uC2.y*q.x, mz=smoothstep(uC1.y-.10,uC1.y-.005,q.z)*(1.-smoothstep(uC1.z+.01,uC1.z+.14,q.z)), up=q.y-lim; float b=.05, o=max(0.,up+b), tp=mix(min(.24,uC2.z),uC2.z,(b0.x>0.?smoothstep(.04,.11,b0.x):smoothstep(.10,.20,-b0.x))*(1.-smoothstep(.33,.42,b0.y))); q.y-=(o-b*(1.-exp(-o/b)))*mx*mz*(1.-smoothstep(tp,tp+.13,up)); }   /* 원인(검증 3차 결함 1): 윗선을 통째로 올리니 고름·허리띠까지 끌려 내려가 찢김 → 무릎(몸 중심에서 10cm 밖·높이 42cm 아래)만 더 누른다 */   /* 원인(검증 2차 23-4): .24 부터 덜 눌러 남자 왼무릎 꼭대기가 아쟁 줄 위로 남음 */
    transformed=(uCB*vec4(q,1.)).xyz; }`);
    /* 원인(검증 3차 결함 2): 팔을 접으면 소매 주름이 뒤집혀 안쪽 면이 보이고, 양면 재질이 그 면의 빛 방향을 뒤집어 검은 구멍처럼 보임 → 소매는 안쪽 면도 바깥 천과 같은 방향으로 빛을 받는다 */
    if(flip) sh.fragmentShader='varying float vArm;\n'+sh.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nif(!gl_FrontFacing && vArm>.2){ normal=-normal; }'); }; m.customProgramCacheKey=()=>key+'|cloth'+(flip?1:0); }
function armAttr(q){ const g=q.geometry; if(g.attributes.aArm) return; const si=g.attributes.skinIndex, sw=g.attributes.skinWeight, A=new Float32Array(si.count), isA=q.skeleton.bones.map(b=>/^(upperarm|forearm|hand|fing)/.test(b.name)), gx=['getX','getY','getZ','getW'];
  for(let i=0;i<si.count;i++){ let a=0; for(const f of gx) if(isA[si[f](i)]) a+=sw[f](i); A[i]=Math.min(1,a*2); } g.setAttribute('aArm',new THREE.BufferAttribute(A,1)); }
export function pressCloth(r,id,inst){   // inst = 악기 좌표계(바닥 0) 오브제. 없으면 끔
  const c=inst&&clothOf(id); for(const d of r.cloth||[]){ const u=d.userData.u; if(!c){ u.uC1.value.x=0; continue; } d.updateWorldMatrix(true,false); inst.updateWorldMatrix(true,false);
    u.uCA.value.copy(inst.matrixWorld).invert().multiply(d.matrixWorld); u.uCB.value.copy(u.uCA.value).invert(); u.uC1.value.set(c.x,c.z?.[0]||0,c.z?.[1]||0,c.y||0); u.uC2.value.set(c.r||0,c.s||0,c.top||.24,0); } }
function tint(m,kind,col){ if(!MASK[kind]||!col) return; const c=new THREE.Color(col); m.onBeforeCompile=sh=>{ sh.uniforms.uCl={value:c}; sh.fragmentShader='uniform vec3 uCl;\n'+sh.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>\n{ float mk=${MASK[kind]}; float lu=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)); diffuseColor.rgb=mix(diffuseColor.rgb, uCl*min(1.6,lu*${GAIN[kind].toFixed(1)}), mk); }`); }; m.customProgramCacheKey=()=>'tint'+kind; }
// 치맛자락: 몸이 가는 반대쪽으로 쏠리고(uSw.xy, m) 돌 때 감기며(uSw.z, rad) 밑단이 물결친다(uSw.w). 원인(r29): 선 여성 치마가 굳은 원뿔이라 춤출 때 인형처럼 보임
function sway(m,u){ m.onBeforeCompile=sh=>{ sh.uniforms.uSw=u; sh.uniforms.uSt=u.t; sh.vertexShader='uniform vec4 uSw; uniform float uSt;\n'+sh.vertexShader.replace('#include <skinning_vertex>',`#include <skinning_vertex>
  { float sk=clamp((1.08-transformed.y)/1.0,0.,1.); sk*=sk; float an=atan(transformed.x,transformed.z), tw=uSw.z*sk, rr=1.+uSw.w*sk*(.55+.45*sin(an*5.+uSt*4.2)); vec2 q=transformed.xz*rr; transformed.xz=vec2(q.x*cos(tw)+q.y*sin(tw),-q.x*sin(tw)+q.y*cos(tw))+uSw.xy*sk; transformed.y+=length(uSw.xy)*.12*sk*step(.02,transformed.y); }`); }; m.customProgramCacheKey=()=>'sway'; }
export function makeBody(kind,h,col,skirt){
  const a=lib[kind]; if(!a?.scene) return null; const c=a.scene.clone(true), src=[],dst=[],B={},sw={}; a.scene.traverse(q=>src.push(q)); c.traverse(q=>dst.push(q)); const map=new Map(src.map((q,i)=>[q,dst[i]])), parts=[];
  c.traverse(q=>{ if(q.isBone) B[q.name]=q; });
  src.forEach((q,i)=>{ if(!q.isSkinnedMesh) return; const d=dst[i]; d.bind(new THREE.Skeleton(q.skeleton.bones.map(b=>map.get(b)),q.skeleton.boneInverses),q.bindMatrix); d.material=q.material.clone(); d.material.metalness=0; if(q.material.map) /* 흰 옷·피부가 워크 라이트에서 날아감 → 조금 낮추고, 여성 모델은 원래 사진처럼 따뜻하게 */ (/^f_s/.test(kind)||/fhead/.test(q.name))? d.material.color.setRGB(.80,.70,.61) : d.material.color.setScalar(.80); d.material.side=q.material.side; if(d.material.map){ d.material.map.anisotropy=8; tint(d.material,kind,col); } else if(/skirt/.test(q.material.name)&&skirt) d.material.color.set(skirt); if(kind==='f_stand'&&/skirt/.test(q.material.name)){ sw.value=new THREE.Vector4(); sw.t={value:0}; sway(d.material,sw); } d.castShadow=d.receiveShadow=true; d.frustumCulled=false; parts.push(d); });
  const cl=[]; if(KIND[kind].seat) for(const d of parts) if(d.material.map){ armAttr(d); d.userData.u={uCA:{value:new THREE.Matrix4()},uCB:{value:new THREE.Matrix4()},uC1:{value:new THREE.Vector4()},uC2:{value:new THREE.Vector4()}}; cloth(d.material,d.userData.u,kind==='m_seat'); cl.push(d); }
  const g=new THREE.Group(), k=h/KIND[kind].h; g.scale.setScalar(k); g.add(c); return {g,parts,rig:{B,k,kind,rest:a.rest,pos:a.pos,g,sticks:{},cloth:cl,sw:sw.value?sw:null}};
}
/* ── 장단 (12칸 = 한 장단, 굿거리 꼴 [가정: 실제 가락을 채보한 것이 아니라 움직임용]) ── */
export const SLOT=.26, CYC=12*SLOT, PAT={ janggR:[0,3,4,7,8,9,10], janggL:[0,5,6,11], bukR:[0,4,6,9], bukL:[3,10], two:[0,6], twoL:[3,9], one:[0], kkw:[0,2,3,5,6,8,9,11], pluck:[0,2,3,5,6,7,9,10] };
function lift(pat,t){ const x=((t/SLOT)%12+12)%12; let p=-99,n=99; for(const b of pat) for(const c of [b-12,b,b+12]){ if(c<=x&&c>p) p=c; if(c>x&&c<n) n=c; } const u=(x-p)/(n-p); return Math.sin(Math.PI*Math.pow(u,1.25))*Math.min(1,(n-p)/2.4); }
const wood='#8a5f35', S_=(l,r,c=wood,ball=0,bc='#e9dcc0')=>({l,r,c,ball,bc});
/* 악기마다 손 — p 손이 닿는 곳, d 손끝 방향, n 손바닥이 보는 쪽, c 손가락 굽힘(라디안) · tip 이 있으면 채를 쥐고 그 점을 친다(좌표 = 악기 기준, 앞 +z)
   근거: 장구 오른손 열채·왼손 궁채, 소리북 왼손 맨손·오른손 북채, 거문고 오른손 술대, 양금 오른손 대나무 채 (assets/gugak.json feature) */
export const HAND={
  gayageum_jeongak:{lap:1,R:{p:[-.5,.16,-.02],d:[.25,-.45,.8],n:[.1,-1,-.4],c:.75,m:'pluck'},L:{p:[.0,.17,-.02],d:[-.1,-.3,.9],n:[0,-1,-.3],c:.35,m:'press'}},
  geomungo:{lap:1,R:{grip:[-.46,.25,-.08],tip:[-.5,.10,.02],st:S_(.2,.004,'#c9a86a'),d:[-.1,-.6,.7],n:[.6,-.6,-.2],c:1.2,a:.05,pat:'pluck'},L:{p:[-.06,.17,-.02],d:[-.2,-.3,.9],n:[0,-1,-.3],c:.45,m:'press'}},
  ajaeng_dae:{R:{p:[-.48,.32,-.05],d:[.1,-.4,.85],n:[.5,-.8,0],c:1.1,m:'bow'},L:{p:[.02,.25,-.06],d:[-.1,-.35,.9],n:[0,-1,-.3],c:.35,m:'press'}},
  yanggeum:{R:{grip:[-.10,.50,-.22],tip:[-.02,.40,-.02],st:S_(.26,.004,'#d9c08a'),d:[.1,-.3,.9],n:[.7,-.7,0],c:1.15,a:.07,pat:'pluck'},L:{p:[.22,.40,-.14],d:[-.3,-.2,.9],n:[0,-1,0],c:.3}},
  janggu:{R:{grip:[-.40,.37,-.24],tip:[-.305,.24,-.02],st:S_(.30,.005,'#d8bf86'),d:[.3,-.35,.85],n:[.8,-.5,0],c:1.35,a:.16,pat:'janggR'},L:{grip:[.42,.35,-.22],tip:[.31,.24,0],st:S_(.28,.008,'#7a4a24',.024,'#c9a064'),d:[-.3,-.35,.85],n:[-.8,-.5,0],c:1.35,a:.15,pat:'janggL'}},
  sori_buk:{R:{grip:[-.26,.50,-.18],tip:[-.05,.387,.0],st:S_(.25,.013,'#b98d55'),d:[.35,-.2,.9],n:[.8,-.5,0],c:1.35,a:.2,pat:'bukR'},L:{p:[.21,.28,-.06],d:[-.2,-.5,.85],n:[-1,-.1,0],c:.15,m:'pat',pat:'bukL',a:.09}},
  jwago:{R:{grip:[-.24,.53,-.28],tip:[-.09,.50,-.12],st:S_(.22,.011,wood,.028,'#b33'),d:[.2,.1,.95],n:[.8,-.5,0],c:1.35,a:.11,pat:'two'},L:{grip:[.24,.53,-.28],tip:[.09,.50,-.12],st:S_(.22,.011,wood,.028,'#b33'),d:[-.2,.1,.95],n:[-.8,-.5,0],c:1.35,a:.11,pat:'twoL'}},
  jing:{R:{grip:[-.31,.40,-.27],tip:[-.03,.40,.0],st:S_(.33,.012,wood,.04,'#d8d2c4'),d:[.3,0,.95],n:[.8,-.5,0],c:1.35,a:.13,pat:'one'}},
  haegeum:{turn:.22,lean:.15,R:{off:[.15,-.06,.0],d:[.5,.05,.8],n:[.3,.9,-.2],c:1.0,m:'bow'},L:{d:[-.55,.35,.6],n:[-.7,-.2,-.6],c:1.15,m:'press'}},
  daegeum:{R:{d:[.15,.55,.75],n:[.2,.5,-.8],c:.9,m:'fing'},L:{d:[-.75,.35,.5],n:[-.2,-.1,-1],c:.95,m:'fing'},tilt:.10,yaw:-.12,turn:-.30},
  piri:{R:{d:[.62,.45,.55],n:[.5,-.2,-.85],c:.95,m:'fing'},L:{d:[-.62,.45,.55],n:[-.5,-.2,-.85],c:.95,m:'fing'}},
  kkwaenggwari:{R:{off:[-.12,.0,.03],sk:[.11,.095,.048],st:S_(.2,.007,wood,.017,'#caa46a'),d:[.4,.3,.8],n:[.8,-.4,0],c:1.35,a:.07,pat:'kkw'},L:{d:[.0,.5,.8],n:[-.4,0,-.9],c:1.1}},
  pungmul_buk:{R:{sk:[.1,.02,.1],st:S_(.26,.013,'#b98d55'),d:[.4,-.1,.9],n:[.8,-.5,0],c:1.35,a:.18,pat:'bukR',sg:[-.30,.36,.34],stp:[-.135,.24,.50]},L:{d:[-.2,-.3,.9],n:[-.3,-.9,0],c:.8,sg:[.0,.40,.46]}},
  yonggo:{R:{sk:[.08,-.06,.08],st:S_(.28,.011,wood),d:[.2,-.3,.9],n:[.8,-.5,0],c:1.35,a:.16,pat:'two'},L:{sk:[-.08,-.06,.08],st:S_(.28,.011,wood),d:[-.2,-.3,.9],n:[-.8,-.5,0],c:1.35,a:.16,pat:'twoL'}},
  sogo:{R:{sk:[.245,.19,.018],st:S_(.24,.008,wood),d:[.5,.2,.8],n:[.8,-.4,0],c:1.35,a:.12,pat:'bukR'},L:{d:[0,.4,.9],n:[-.9,0,-.2],c:1.3}},
  janggu_carry:{R:{grip:[-.46,.40,-.10],tip:[-.31,.25,.0],st:S_(.25,.005,'#d8bf86'),d:[.2,-.5,.8],n:[.8,-.5,0],c:1.35,a:.17,pat:'janggR'},L:{grip:[.44,.40,-.06],tip:[.31,.25,.02],st:S_(.23,.008,'#7a4a24',.024,'#c9a064'),d:[-.2,-.5,.8],n:[-.8,-.5,0],c:1.35,a:.17,pat:'janggL'},carry:1},
  jing_carry:{R:{sk:[.34,.03,-.05],st:S_(.26,.012,wood,.035,'#d8d2c4'),d:[.5,0,.8],n:[.8,-.4,0],c:1.35,a:.16,pat:'one'},L:{d:[0,.3,.9],n:[-.4,-.8,0],c:1.35}},
  buchae:{R:{d:[-.15,.75,.6],n:[.9,0,-.3],c:1.25,m:'baIlim'}},
  nonggi:{R:{d:[.5,0,.85],n:[.9,0,.2],c:1.3},L:{d:[-.5,0,.85],n:[-.9,0,.2],c:1.3}},
};
for(const [a,b] of [['gayageum_sanjo','gayageum_jeongak'],['ajaeng_sanjo','ajaeng_dae'],['sanjo_daegeum','daegeum'],['sogeum','daegeum'],['danso','piri'],['taepyeongso','piri'],['saenghwang','piri']]) HAND[a]=HAND[b];
HAND.ajaeng_sanjo={...HAND.ajaeng_dae,R:{...HAND.ajaeng_dae.R,p:[-.36,.28,-.05]},L:{...HAND.ajaeng_dae.L,p:[.04,.22,-.06]}};
HAND.nabal={R:{...HAND.piri.R,off:[0,-.03,-.13]},L:{...HAND.piri.L,off:[0,-.035,-.155]}};
const mal=(x,y,z,g,l,r,ball,bc,a,p)=>({grip:[x+g[0],y+g[1],z+g[2]],tip:[x,y,z],st:S_(l,r,wood,ball,bc),d:[x<0?.25:-.25,.05,.95],n:[x<0?.8:-.8,-.5,0],c:1.35,a,pat:p});
Object.assign(HAND,{
  daego:{R:mal(-.18,1.32,-.355,[-.08,.10,-.26],.36,.016,0,0,.2,'two'),L:mal(.18,1.36,-.355,[.08,.10,-.26],.36,.016,0,0,.2,'twoL')},
  modeumbuk:{R:mal(-.14,.93,-.10,[-.10,.16,-.26],.34,.012,0,0,.2,'bukR'),L:mal(.14,.93,-.10,[.10,.16,-.26],.34,.012,0,0,.2,'twoL')},
  unra:{R:mal(-.12,.50,.0,[-.14,-.02,-.27],.28,.006,.013,'#d8b070',.07,'kkw')},
  pyeonjong:{R:mal(-.295,.86,-.05,[-.10,-.04,-.30],.34,.009,.028,'#caa46a',.1,'two')}, pyeongyeong:{R:mal(-.295,.86,-.03,[-.10,-.04,-.30],.34,.009,.028,'#caa46a',.1,'two')},
  chuk:{R:{p:[-.02,.80,-.04],d:[.5,.2,.85],n:[.8,-.2,-.3],c:1.35,m:'up'},L:{p:[.02,.70,-.04],d:[-.5,.2,.85],n:[-.8,-.2,-.3],c:1.35,m:'up'}},
  mic_hand:{R:{off:[-.035,-.03,.02],d:[.45,.35,.6],n:[.8,0,-.4],c:1.35}}, beona:{R:{off:[-.03,-.02,0],d:[.1,.2,.95],n:[.9,0,0],c:1.35}},
  jabara_carry:{R:{d:[.35,.2,.9],n:[.95,0,-.1],c:.8},L:{d:[-.35,.2,.9],n:[-.95,0,-.1],c:.8}},
  bipa:{R:{d:[.55,-.35,.6],n:[.2,-.2,-.95],c:.85,m:'pluck'},L:{d:[-.2,.7,.5],n:[-.5,.2,-.85],c:1.1,m:'press'}},
  nagak:{R:{d:[.45,.35,.8],n:[.85,.2,-.2],c:.8},L:{d:[-.45,.35,.8],n:[-.85,.2,-.2],c:.8}},
  bak:{R:{d:[.4,.2,.85],n:[.6,-.3,-.6],c:1.2},L:{d:[-.4,-.1,.85],n:[-.6,.3,-.6],c:1.2}},
});
for(const k of ['ajaeng_dae','ajaeng_sanjo']) HAND[k].lean=.20;
export const isLap=id=>!!HAND[id]?.lap;
// 앉아 무릎에 얹는 악기(가야금·거문고): 오른쪽 머리는 무릎 위, 왼쪽 꼬리는 바닥 [가정: 무릎 높이 0.27m]
export const LAP={x:.17,y:.135,rz:-.15};
// 앉은 사람 몸통 중심 ~ 악기 뒷면 거리. 실제 사람 모형은 무릎·치마가 앞으로 0.35~0.43m 나온다
export const seatGap=(id,it)=> isLap(id)? .20 : /^ajaeng/.test(id)? .17 : it.hold? .2 : .27;
const UP=V(0,1,0), basis=(d,n)=>{ const z=d.clone().normalize(), y=n.clone().addScaledVector(z,-n.dot(z)).normalize(), x=V().crossVectors(y,z); return Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z)); };
const rx=(a)=>Q().setFromAxisAngle(V(1,0,0),a), ry=a=>Q().setFromAxisAngle(V(0,1,0),a), rz=a=>Q().setFromAxisAngle(V(0,0,1),a);
/* spec = {id 악기, R/L {p:[x,y,z] 사람 기준 m}, map(좌표)→사람 기준, calm 머리에 쓴 것이 있으면 작게} */
export function poseBody(r,spec,t,seed=0){
  const K=KIND[r.kind], k=r.k, f=r.kind==='f_seat'||r.kind==='f_stand', H=HAND[spec.id]||{}, seat=K.seat, dn=spec.dance, pun=!!spec.pung, w=2*Math.PI/CYC, calm=spec.calm?.35:1, ph=seed*.7;
  const D={}, M={}, rest=r.rest, pos=r.pos, set=(b,q,p)=>{ D[b]=q; const a=PAR[b]; M[b]=p||M[a].clone().add(pos[b].clone().sub(pos[a]).applyQuaternion(D[a])); };
  // 몸: 숨 + 장단 따라 흔들림 (연주 중이면 조금 크게)
  const on=H.R||H.L?1:.35, sw=Math.sin(w*t*2+ph)*.028*(pun?2:1)*on*calm, nod=Math.sin(w*t*2+ph+.8)*.03*(pun?1.8:1)*on*calm, br=Math.sin(t*1.5+ph)*.008;
  const wk=spec.walk; const knee=pun? .16+.26*(.5-.5*Math.cos(4*w*t)) : 0, L1=.33,L2=.40, dy=wk? (-.93*Math.pow(wk.st/k/2,2)-.012-.010*Math.cos(4*Math.PI*wk.u))*wk.w : pun&&spec.v>0? -.068-.016*Math.cos(4*w*t) /* 원인(r29): 보폭 끝(앞뒤 0.24m)에서 다리 길이가 모자라 디딘 발이 들리고 4.9cm 밀림 → 두 발이 벌어질 때 몸을 낮춘다 */ : pun? -(L1+L2)*(1-Math.cos(knee))*1.02 : dn? -dn.dip : 0;
  set('hips',Q(),pos.hips.clone().add(V(pun?-Math.sin(2*w*t)*(spec.v>0?.008:.03):0,dy,0)));
  const lean=(seat? (H.lean|| (H.lap?.10:H.R?.05:.0)) : pun?.06:0)+br; set('spine',rz(sw).multiply(rx(lean*.5))); set('chest',rz(sw*1.4).multiply(ry(sw*.8+(H.turn||0))).multiply(rx(lean)));
  if(dn){ set('spine',rz(-dn.sl*.5).multiply(ry(dn.tw*.35)).multiply(rx(dn.ln*.45+br))); set('chest',rz(-dn.sl).multiply(ry(dn.tw)).multiply(rx(dn.ln+br))); }
  set('neck',rz(sw*.6).multiply(rx(lean*.8+nod*.5))); set('head',rz(sw*.4+(H.tilt||0)).multiply(ry((H.yaw||0)+Math.sin(t*.37+ph)*.05*calm)).multiply(rx((H.lap?.24:seat&&H.R&&!H.tilt&&spec.floor?.14:.03)+nod)));
  if(dn){ set('neck',rz(-dn.sl*.6).multiply(ry(dn.tw*.8)).multiply(rx(dn.ln*.6))); set('head',rz(-dn.sl*.5-dn.hy*.35).multiply(ry(dn.tw*.4+dn.hy)).multiply(rx(dn.ln*.35+.04))); }
  if(pos.thighR) for(const s of 'RL'){ /* 원인(r28 연출가 «딱딱함»): 두 발이 붙박이라 손이 1.5cm 만 움직임 → 오금질을 키우고 한 발씩 들어 제자리 걸음 */ const up=pun?.34*Math.max(0,Math.sin(2*w*t)*(s==='R'?1:-1)):0; if(wk||spec.v>0){ /* 원진 돌기: 발목 자리를 정해 두 마디로 푼다 — 디딘 동안 발이 바닥에서 미끄러지지 않게 이동 속도만큼 뒤로 */ const T=CYC/2, u=(((wk?wk.u:t/T)+(s==='R'?0:.5))%1+1)%1, sd=.56, st=wk? wk.st*wk.w/k /* 장면 사이 걷기(r30): 걸음은 시간이 아니라 «간 거리»로 센다 → 빨라지고 느려져도 디딘 발이 안 밀린다 */ : spec.v*T*sd/k, z0=u<sd? st*(.5-u/sd) : st*(-.5+(1-Math.cos(Math.PI*(u-sd)/(1-sd)))/2), rr=(spec.r||1e4)/k, fx=pos['foot'+s].x, fy=z0/rr, z=(rr-fx)*Math.sin(fy), ex=(rr-fx)*(1-Math.cos(fy)) /* 원인(검증 r29 후보2 흠 3): 몸은 원을 도는데 발은 곧게 뒤로 가 작은 원에서 4.4cm 밀림 → 발도 원 가운데(+x)를 축으로 휜 길을 간다 */, y=u<sd?0:(wk?.09*wk.w:.12)*Math.sin(Math.PI*(u-sd)/(1-sd)); const a0=pos['shin'+s].clone().sub(pos['thigh'+s]), b0=pos['foot'+s].clone().sub(pos['shin'+s]), la=Math.hypot(a0.y,a0.z), lb=Math.hypot(b0.y,b0.z), hp=M.hips.clone().add(pos['thigh'+s].clone().sub(pos.hips)), vy=pos['foot'+s].y+y-hp.y, vz=pos['foot'+s].z+z-hp.z, D0=Math.min(Math.hypot(vy,vz),(la+lb)*.999), th=Math.atan2(vz,-vy), A1=Math.acos(Math.max(-1,Math.min(1,(la*la+D0*D0-lb*lb)/(2*la*D0)))), B1=Math.acos(Math.max(-1,Math.min(1,(lb*lb+D0*D0-la*la)/(2*lb*D0)))), r0=Math.atan2(a0.z,-a0.y), r1=Math.atan2(b0.z,-b0.y); const lean=rz(Math.asin(ex/Math.max(.1,-vy))); set('thigh'+s,lean.clone().multiply(rx(-(th+A1-r0)))); set('shin'+s,lean.clone().multiply(rx(-(th-B1-r1)))); set('foot'+s,ry(fy).multiply(rx(u<sd?0:.45*(wk?wk.w:1)*Math.sin(Math.PI*(u-sd)/(1-sd))*(u<(1+sd)/2?1:-.3)))); continue; }
    set('thigh'+s,rx(-knee-up)); set('shin'+s,rx(knee+up*.9)); set('foot'+s,Q()); }
  const hand={};
  for(const s of 'RL'){ const sx=s==='R'?-1:1, h=H[s], A=spec[s]; let P,d,n,c=.3, tip=null;
    if(dn){ P=V(...dn[s].p).multiplyScalar(k); P.y-=dn.dip*k; d=V(...dn[s].h); n=V(...dn[s].n); c=1.05; }
    else if(A){ P=V(...A); d=V(...h.d); n=V(...h.n); c=h.c;
      if(h.st){ const u=lift(PAT[h.pat],t), tp=V(...spec['tip'+s]); P.y+=h.a*.55*u; P.z-=h.a*.35*u; d.y+=.5*u; tip=tp.add(V(0,h.a*1.5*u,-h.a*.5*u)); }
      else if(h.m==='pluck'){ const u=lift(PAT.pluck,t); P.y+=.018*u; P.x+=.035*Math.sin(w*t+ph); c+=.35*u; }
      else if(h.m==='press'){ const e=.5+.5*Math.sin(w*3*t+ph); P.x+=.045*Math.sin(w*1.5*t+ph)*(spec.id==='haegeum'?0:1); P.y+=.006*Math.sin(t*34)*e; c+=.06*Math.sin(t*34)*e; }
      else if(h.m==='fing') c+=.10*Math.sin(t*7+sx); else if(h.m==='bow') P.x+=.03*Math.sin(w*4*t); else if(h.m==='pat') P.x+=h.a*lift(PAT[h.pat],t);
      else if(h.m==='baIlim'){ const a=w*.5*t+ph; P.add(V(-.10*(.5+.5*Math.sin(a)),.16*(.5+.5*Math.sin(a+.6)),.05*Math.sin(a*2))); }
      if(pun&&!h.st||pun) P.y+=dy*k; if(tip&&pun) tip.y+=dy*k;
    } else if(seat){ P=V(sx*(f?.15:.27),(f?.33:.31)*k,(f?.25:.24)*k); d=V(-sx*.25,-.35,.9); n=V(0,-1,-.2); c=.35; }
    else if(f){ P=V(sx*.02,.99*k,s==='R'?.30:.28); d=V(-sx*.85,-.25,.1); n=V(0,-.1,-1); c=.3; if(spec.id==='buchae'){ const a=w*.5*t+ph; P=V(.10+.16*(.5-.5*Math.cos(a)),(.98+.08*Math.sin(a))*k,.33); d=V(-.1,-.1,1); n=V(-.3,-.9,0); } }
    else { P=V(sx*.235,.85*k,.05+.01*Math.sin(t*.9+ph+sx)+(wk? .15*wk.w*Math.cos(2*Math.PI*wk.u)*sx : 0)); if(wk) P.y+=dy*k; d=V(sx*.05,-1,.12); n=V(-sx,0,0); c=.45; }
    if(tip){ d.normalize(); const pg=P.clone().addScaledVector(d,-.15*k*pos['hand'+s].distanceTo(pos['fing'+s])).addScaledVector(n.clone().normalize(),.025*k), v=tip.clone().sub(pg), L=v.length(), e=L-h.st.l-(h.st.ball||0)*.6; if(L>.02) P.addScaledVector(v,e/L); }   // 원인(검증 r28 B2): 쥔 자리와 칠 자리 사이가 채 길이와 달라 채 끝이 4~13cm 헛침 → 손을 그만큼 옮김
    P.divideScalar(k); tip?.divideScalar(k); d.normalize(); hand[s]=P;
    const u='upperarm'+s, e='forearm'+s, hb='hand'+s, fb='fing'+s, p0=M.chest.clone().add(pos[u].clone().sub(pos.chest).applyQuaternion(D.chest)), l1=pos[u].distanceTo(pos[e]), l2=pos[e].distanceTo(pos[hb]), lh=pos[hb].distanceTo(pos[fb]);
    const W=P.clone().addScaledVector(d,-lh*1.15), dv=W.clone().sub(p0); let L=dv.length(); r.over=Math.max(r.over||0,(L-(l1+l2))*k); L=Math.min(L,(l1+l2)*.998); dv.normalize(); W.copy(p0).addScaledVector(dv,L);
    const a=(l1*l1-l2*l2+L*L)/(2*L), pole=A&&s==='L'&&/daegeum|sogeum/.test(spec.id)? V(.55,-.45,.75) /* 원인(검증 r28 A2): 왼팔이 가슴 앞을 건너는데 팔꿈치를 뒤로 꺾어 위팔이 몸속에 묻힘 → 앞으로 내민다 */ : dn? V(sx*.75,-.75,-.25) : A||seat? V(sx*(/daegeum|sogeum/.test(spec.id||'')&&s==='R'?1:.75),-.7,-.35) : V(sx*.35,-.1,-1); pole.addScaledVector(dv,-pole.dot(dv)).normalize();
    const E=p0.clone().addScaledVector(dv,a).addScaledVector(pole,Math.sqrt(Math.max(0,l1*l1-a*a)));
    const aim=(from,to,base)=>Q().setFromUnitVectors(from.clone().applyQuaternion(base).normalize(),to.clone().normalize()).multiply(base);
    set(u,aim(pos[e].clone().sub(pos[u]),E.clone().sub(p0),D.chest),p0); set(e,aim(pos[hb].clone().sub(pos[e]),W.clone().sub(E),D[u]));
    const rd=pos[fb].clone().sub(pos[hb]), rn=V(K.pn[0]*(s==='R'?1:-1),K.pn[1],K.pn[2]); set(hb,basis(d,n).multiply(basis(rd,rn).invert()));
    const ax=V().crossVectors(d,n).normalize(); set(fb,Q().setFromAxisAngle(ax,c).multiply(D[hb]));
    if(dn){ let m=r.fans?.[s]; if(!m){ m=(r.fans??={})[s]=makeFan(); r.g.add(m); r.newStick=true; } m.position.copy(M[hb]).addScaledVector(d,lh*.9); const fd=V(...dn[s].d).normalize(), fx=V().crossVectors(fd,V(...dn[s].n)).normalize(); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(fx,fd,V().crossVectors(fx,fd))); }
    if(tip){ let m=r.sticks[s]; if(!m){ const q=h.st; m=r.sticks[s]=new THREE.Group(); const mk=(g,col)=>{ const x=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:col,roughness:.6})); x.castShadow=true; m.add(x); return x; }; mk(new THREE.CylinderGeometry(q.r,q.r*1.15,q.l+.07,10).translate(0,(q.l-.07)/2,0),q.c); if(q.ball) mk(new THREE.SphereGeometry(q.ball,16,12).translate(0,q.l,0),q.bc); m.scale.setScalar(1/k); r.g.add(m); r.newStick=true; }
      const pg=M[fb].clone().addScaledVector(n.clone().normalize(),.025); m.position.copy(pg); m.quaternion.setFromUnitVectors(UP,tip.sub(pg).normalize()); }
  }
  for(const b of ORDER){ const o=r.B[b]; if(!o||!D[b]) continue; const a=PAR[b], q=D[b].clone().multiply(rest[b]); if(a){ const pq=D[a].clone().multiply(rest[a]).invert(); o.quaternion.copy(pq.clone().multiply(q)); } else { o.quaternion.copy(q); o.position.copy(M.hips); } }
  if(r.sw){ const q=spec.sw; r.sw.value.set(...(q||[0,0,0,0])); r.sw.t.value=t; }
  r.dy=dy*k; r.handR=hand.R; r.headP=M.head.clone().multiplyScalar(k); r.headQ=D.head.clone(); r.head0=pos.head.clone().multiplyScalar(k); return r;
}
// 악기 + 사람 위치 → 손 자리(사람 기준 m). toP: 악기 기준 점 → 사람 기준 점
export function specFor(id,toP,grip,opt={}){ const H=HAND[id], s={id,...opt}; if(!H) return s; s.floor=!grip;
  for(const q of 'RL'){ const h=H[q]; if(!h) continue; if(h.sg&&opt.sit){ s[q]=h.sg; if(h.stp) s['tip'+q]=h.stp; } else if(h.grip&&toP){ s[q]=toP(h.grip); s['tip'+q]=toP(h.tip); } else if(h.p&&toP) s[q]=toP(h.p); else if(grip?.[q]){ s[q]=h.off? grip[q].map((v,i)=>v+h.off[i]) : grip[q]; if(h.sk) s['tip'+q]=grip[q].map((v,i)=>v+h.sk[i]); } } return s; }
export const hasHand=id=>!!HAND[id];
