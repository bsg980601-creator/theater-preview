// 무대 위를 움직이는 공연자 (r29 · 연출가 «실제로 무용, 풍물, 기악합주 하는 장면을 만들어서 올려보자»)
// ① 부채춤 군무: 춤사위(손·몸) + 대형 이동  ② 판굿: 원진 돌기
// 근거: 부채춤은 1954 김백봉 창작, 모란 부채로 꽃·나비·파도 대형(en.wikipedia Buchaechum). 사위 순서·박자·동선은 [가정: 실제 안무를 옮긴 것이 아님]
// 자리(o.x,o.z)는 바꾸지 않고 그리는 위치만 옮긴다 → 도면·적합성·저장은 «시작 자리» 기준 그대로
import * as THREE from 'three';
import {CYC} from './people.js';
const TAU=2*Math.PI, mix=(a,b,k)=>a+(b-a)*k, ez=k=>{ k=Math.max(0,Math.min(1,k)); return k*k*k*(k*(k*6-15)+10); };
/* ── 춤사위 ── 좌표 = 사람 기준 m(키 1.65), 앞 +z, 오른손 −x. p 손, d 부채가 뻗는 쪽, n 부챗면이 보는 쪽 / sl 옆기울기, tw 비틀기, ln 앞숙임, dip 굽힘, hy 고개 */
const m=h=>({p:[-h.p[0],h.p[1],h.p[2]],d:[-h.d[0],h.d[1],h.d[2]],n:[-h.n[0],h.n[1],h.n[2]],h:[-h.h[0],h.h[1],h.h[2]]});
const H=(p,d,n,h=d)=>({p,d,n,h});   // h 손끝 방향(안 쓰면 d). 원인(r29): 부채를 바깥으로 눕히는 사위에서 손까지 같이 눕혀 손목이 반대로 꺾임 → 부채는 주먹을 가로질러 쥔다
const OPEN=H([-.50,1.27,.26],[-.52,.78,.30],[.15,.1,1]), HIGH=H([-.30,1.72,.20],[-.35,.93,.05],[0,-.05,1]), CHEST=H([-.15,1.16,.38],[-.62,.72,.15],[0,.1,1],[.45,.80,.45]), LOW=H([-.40,1.0,.30],[-.80,-.10,.45],[0,.75,.65]),
  CROSS=H([.10,1.10,.38],[.40,.85,.2],[0,.1,1],[.75,.45,.35]), FRONT=H([-.20,1.08,.46],[-.30,.15,.95],[0,1,-.1]), FACE=H([-.10,1.20,.38],[-.30,.95,.05],[0,0,1],[.30,.85,.35]);
const BLOOM=H([-.17,1.70,.24],[-.16,.98,.05],[0,-.05,1]);
const P=(R,L,o={})=>({R,L:m(L),sl:0,tw:0,ln:0,dip:0,hy:0,...o});
export const SAWI={ open:P(OPEN,OPEN), high:P(HIGH,HIGH,{ln:-.06}), chest:P(CHEST,CHEST,{ln:.05,dip:.035}), low:P(LOW,LOW,{ln:.10,dip:.05}),
  diagR:P(HIGH,LOW,{sl:-.10,tw:.18,hy:.22}), diagL:P(LOW,HIGH,{sl:.10,tw:-.18,hy:-.22}), wrapR:P(CROSS,OPEN,{tw:.28,sl:.06,hy:.2,dip:.03}), wrapL:P(OPEN,CROSS,{tw:-.28,sl:-.06,hy:-.2,dip:.03}),
  petal:P(FRONT,FRONT,{ln:.20,dip:.05}), face:P(FACE,LOW,{sl:.07,tw:-.12,hy:-.12,dip:.03}), bloom:P(BLOOM,BLOOM,{ln:-.08}) };
/* ── 한 바탕 = 굿거리 꼴 8장단 ── [시작 장단, 사위]. lag = 옆 사람과 어긋나는 시간(물결) */
const PH=[[0,'chest'],[.5,'open'],[1,'diagR'],[1.5,'diagL'],[2,'wrapR'],[2.5,'open'],[3,'wrapL'],[3.5,'high'], [4,'petal'],[4.5,'bloom'],[5,'petal'],[5.5,'bloom'],[6,'low'],[6.5,'face'],[7,'diagL'],[7.5,'open']];
export const DANCE_LEN=8;
const lagAt=b=>{ const k=ez((b-2.8)/1.3)*(1-ez((b-5.9)/.9)); return .62*k; };   // 꽃 대형에서만 물결처럼 한 사람씩 늦게
export function dancePose(t,i,n){
  const b0=((t/CYC)%DANCE_LEN+DANCE_LEN)%DANCE_LEN, b=((b0-lagAt(b0)*i/n)+DANCE_LEN)%DANCE_LEN; let a=PH.length-1; for(let q=0;q<PH.length;q++) if(PH[q][0]<=b) a=q;
  const A=SAWI[PH[a][1]], B=SAWI[PH[(a+1)%PH.length][1]], t1=a+1<PH.length?PH[a+1][0]:DANCE_LEN, u=(b-PH[a][0])/(t1-PH[a][0]), k=ez((u-.06)/.90), kh=ez((u-.0)/.86);   // 몸이 먼저, 손이 뒤따른다
  const v=(x,y)=>x.map((q,j)=>mix(q,y[j],k)), arc=Math.sin(Math.PI*k), out={};
  for(const s of 'RL'){ const x=A[s], y=B[s], p=v(x.p,y.p), far=Math.hypot(...x.p.map((q,j)=>q-y.p[j])); p[2]+=.10*arc*Math.min(1,far/.5); p[0]+=(s==='R'?-1:1)*.05*arc; out[s]={p,d:v(x.d,y.d),n:v(x.n,y.n),h:v(x.h,y.h)}; }   // 손은 직선이 아니라 앞·바깥으로 둥글게
  // 원인(검증 r29 흠 4): 원으로 모여드는 동안(약 10초) 옆 사람을 0.75m 로 스치며 부채가 머리를 지남 → 그동안은 두 부채를 머리 위로 모아 든다
  { const f=ez((b0-2.95)/.28)*(1-ez((b0-3.45)/.35)); if(f>0) for(const s of 'RL'){ const g=SAWI.bloom[s]; for(const q of 'pdnh') out[s][q]=out[s][q].map((x,j)=>mix(x,g[q][j],f)); } }
  if(i%2){ const f=ez((b-3.7)/.4)*(1-ez((b-5.7)/.4)); out.R.p[1]+=.11*f; out.L.p[1]+=.11*f; }   // 꽃: 이웃과 부채 높이를 엇갈려 서로 뚫지 않게(검증 r29 흠 4)
  { const f=ez((Math.min(out.R.p[1],out.L.p[1])-1.5)/.15); out.L.p[2]-=.055*f; out.R.p[2]+=.02*f; }   // 원인(검증 r29 후보2 흠 5): 머리 위 부채 두 장이 같은 면에 겹쳐 얼룩 → 한 장을 뒤로
  for(const q of ['sl','tw','ln','dip','hy']) out[q]=mix(A[q],B[q],kh); out.dip+=.012*(1-Math.cos(TAU*b*2)); return out; }
/* ── 대형 ── 무대 가운데 기준 [x,z,보는 각(0=객석)]. 원 자리 각 a 에서 보는 쪽: 도는 쪽 = π−a, 안쪽 = 3π/2−a, 바깥 = π/2−a
   원인(시험 25-3): 보는 각을 atan2 로 구하면 도는 중에 ±π 를 넘으며 값이 튀어 한 프레임에 몸이 돌아감 → a 를 그대로 써서 이어지게 */
const ringPos=(a,r)=>[Math.cos(a)*r,Math.sin(a)*r*.92];
const line=(i,n)=>{ const f=Math.ceil(n/2), row=i<f?0:1, c=row?n-f:f, j=row?i-f:i; return [(j-(c-1)/2)*1.75,row?-1.5:.5,0]; }, vee=(i,n)=>{ const q=i-(n-1)/2; return [q*1.36,1.3-Math.abs(q)*.95,-q*.06]; };
// 줄 → 삼각 → 원 자리 짝: 8명 순열 4만 가지를 다 재서 이동 속도와 서로 스치는 거리가 가장 좋은 것(에셋제작/people/formation_opt.py)
const VS=[4,5,6,7,3,0,1,2], RS=[6,5,4,3,7,0,1,2], A0=-2.7489, T=[1.2,2.7,4.15,5.6,6.83], MV=[1.4,1.2,1.2,1.1,1.15];
export function danceSpot(t,i,n){ const b=((t/CYC)%DANCE_LEN+DANCE_LEN)%DANCE_LEN, a=A0+RS[i%8]*TAU/8-Math.max(0,b-T[1])*TAU/(DANCE_LEN-T[1]);   // 한 바퀴 돌아 제자리로
  const turn=TAU*Math.round((Math.PI-(A0+RS[i%8]*TAU/8-.6))/TAU), F=[line(i,n),vee(VS[i%8],n),[...ringPos(a,2.35),Math.PI-a-turn],[...ringPos(a,1.45),1.5*Math.PI-a-turn],[...ringPos(a,2.1),Math.PI/2-a-turn],line(i,n)]; F[5][2]=TAU*Math.round((Math.PI/2-turn-(A0+RS[i%8]*TAU/8-TAU*.9))/TAU);
  let q=0; T.forEach((x,j)=>{ if(x<=b) q=j+1; }); if(!q) return F[0]; const k=ez((b-T[q-1])/MV[q-1]), A=F[q-1], B=F[q]; return [mix(A[0],B[0],k),mix(A[1],B[1],k),mix(A[2],B[2],k)]; }
/* ── 사람별 움직임 ── o.act={k:'fan',i,n} | {k:'ring',r,a}. 돌려줌: 시작 자리에서 얼마나 [dx,dz,도는 각], 속도 m/s */
export const RING_V=.62;
export function actAt(act,t){
  if(act.k==='fan'){ const p=danceSpot(t,act.i,act.n), o=line(act.i,act.n), q=danceSpot(t+.05,act.i,act.n); return {dx:p[0]-o[0],dz:p[1]-o[1],yaw:p[2]-o[2],v:Math.hypot(q[0]-p[0],q[1]-p[1])/.05}; }
  if(act.k==='ring'){ const da=-t*RING_V/act.r, a=act.a+da; return {dx:(Math.cos(a)-Math.cos(act.a))*act.r,dz:(Math.sin(a)-Math.sin(act.a))*act.r,yaw:-da,v:RING_V}; }   // z 는 객석 쪽이 + 라서 각이 줄면 위에서 봐 시계 반대
  return {dx:0,dz:0,yaw:0,v:0}; }
// 치마가 늦게 따라온다: 조금 전(0.12초) 속도를 사람이 보는 쪽 기준으로
export function swayAt(act,t){ const e=.08, a=actAt(act,t-.12-e), b=actAt(act,t-.12+e), vx=(b.dx-a.dx)/(2*e), vz=(b.dz-a.dz)/(2*e); let w=b.yaw-a.yaw; w=Math.atan2(Math.sin(w),Math.cos(w))/(2*e); const y=(act.yaw0||0)+b.yaw, c=Math.cos(y), s=Math.sin(y), lx=vx*c-vz*s, lz=vx*s+vz*c, L=Math.hypot(lx,lz), k=L>0? Math.min(.16,L*.13)/L : 0; return [-lx*k,-lz*k,Math.max(-.45,Math.min(.45,-w*.22)),Math.min(.10,.015+L*.05+Math.abs(w)*.04)]; }
/* ── 부채 ── 주름진 부채꼴 + 깃털 술. 원점 = 손잡이(사북), +y 로 펼침, 면은 ±z */
let FG=null; const rib=18, R0=.07, R1=.34, SP=2.75;
function fanGeo(){ if(FG) return FG; const pos=[],col=[],idx=[],c=new THREE.Color(), put=(a,r,z,h)=>{ pos.push(Math.sin(a)*r,Math.cos(a)*r,z); c.set(h); col.push(c.r,c.g,c.b); };
  const rows=[[R0,'#d9a3ae'],[.15,'#c9607e'],[.22,'#a3204a'],[.275,'#c4527a'],[R1,'#d9a9b8']];
  for(let i=0;i<=rib*2;i++){ const a=-SP/2+SP*i/(rib*2), z=(i%2?1:-1)*.5; for(const [r,h] of rows) put(a,r,z*.028*(r/R1),h); }
  const w=rows.length; for(let i=0;i<rib*2;i++) for(let j=0;j<w-1;j++){ const q=i*w+j; idx.push(q,q+1,q+w, q+1,q+w+1,q+w); }
  // 깃털 술: 가장자리를 따라 들쭉날쭉한 두 겹
  for(let L=0;L<2;L++) for(let i=0;i<110;i++){ const a=-SP/2+SP*(i+.5)/110, d=SP/110*(1.1+.5*Math.sin(i*7.3)), r=R1+.045+.022*Math.sin(i*3.7+L*2), z=(L?1:-1)*(.006+.012*Math.abs(Math.sin(i*2.1))), q=pos.length/3; put(a-d*.8,R1-.02,0,'#cf8ba1'); put(a+d*.8,R1-.02,0,'#cf8ba1'); put(a+.02*Math.sin(i*5.1),r,z,'#e6cfd6'); idx.push(q,q+1,q+2); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setIndex(idx); g.computeVertexNormals(); return FG=g; }
let RG=null; function ribGeo(){ if(RG) return RG; const P=[],I=[]; for(let i=0;i<=rib;i++){ const a=-SP/2+SP*i/rib, w=i%rib?.0022:.006, x=Math.cos(a)*w, y=-Math.sin(a)*w, q=P.length/3; for(const z of [-.004,.004]) P.push(-x,-y,z, x,y,z, Math.sin(a)*.2+x*.6,Math.cos(a)*.2+y*.6,z, Math.sin(a)*.2-x*.6,Math.cos(a)*.2-y*.6,z); for(const s of [0,4]) I.push(q+s,q+s+1,q+s+2,q+s,q+s+2,q+s+3); } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setIndex(I); g.computeVertexNormals(); return RG=g; }
export function makeFan(){ const g=new THREE.Group(), a=new THREE.Mesh(fanGeo().clone(),new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.75})), b=new THREE.Mesh(ribGeo().clone(),new THREE.MeshStandardMaterial({color:'#5a2a1c',side:THREE.DoubleSide,roughness:.5})); a.castShadow=b.castShadow=true; a.receiveShadow=true; g.add(a,b); return g; }
