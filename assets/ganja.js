// 간자 던지기(물어보기 세 걸음): 네모 간자 6개를 진짜 윷처럼 던진다. 시안 '시안\간자던지기_시안.html'에서 옮김(2026-12-23)
// 쓰는 법: GANJA.throw(소리함수) → {vals:[여섯 숫자], sum}, GANJA.rest() → 가지런히 놓인 처음 모습
(function(){
'use strict';
const FACES=[[1,2,3],[4,5,6],[7,8,9],[10,11,12],[13,14,15],[16,17,18]];
const rnd=n=>{const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0]%n;};
const R=(a,b)=>a+Math.random()*(b-a);

/* ───────── 1. 물리: 네모 막대 6개의 강체 계산 ───────── */
const HL=1.35,HW=0.31,H=[HL,HW,HW],N=6,G=36,DT=1/240,WX=4.5,WZ=3.4;
const IX=(2*HW*HW)/3,IY=(HL*HL+HW*HW)/3,INV=[1/IX,1/IY,1/IY];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
// 축 세 개(a[0]=길이 방향)를 세계 좌표로
function axes(q){const[x,y,z,w]=q;return[[1-2*(y*y+z*z),2*(x*y+z*w),2*(x*z-y*w)],[2*(x*y-z*w),1-2*(x*x+z*z),2*(y*z+x*w)],[2*(x*z+y*w),2*(y*z-x*w),1-2*(x*x+y*y)]];}
const nrm=q=>{const l=Math.hypot(q[0],q[1],q[2],q[3]);return q.map(v=>v/l);};
const qm=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
const qa=(ax,t)=>{const s=Math.sin(t/2);return[ax[0]*s,ax[1]*s,ax[2]*s,Math.cos(t/2)];};
function iinv(b,v){const a=b.a,o=[0,0,0];for(let k=0;k<3;k++){const d=dot(a[k],v)*INV[k];o[0]+=a[k][0]*d;o[1]+=a[k][1]*d;o[2]+=a[k][2]*d;}return o;}
// 막대끼리 닿는지 볼 점: 긴 모서리 네 줄을 촘촘히
const PTS=[];for(let i=0;i<=12;i++)for(const s of[-1,1])for(const t of[-1,1])PTS.push([-HL+HL*i/6,s*HW,t*HW]);
const CORN=PTS.filter(p=>Math.abs(p[0])>HL-1e-6);
const wpt=(b,p)=>{const a=b.a;return[b.p[0]+a[0][0]*p[0]+a[1][0]*p[1]+a[2][0]*p[2],b.p[1]+a[0][1]*p[0]+a[1][1]*p[1]+a[2][1]*p[2],b.p[2]+a[0][2]*p[0]+a[1][2]*p[1]+a[2][2]*p[2]];};

function contact(list,A,B,pt,n,dep,e,mu){
  const ra=[pt[0]-A.p[0],pt[1]-A.p[1],pt[2]-A.p[2]],rb=B?[pt[0]-B.p[0],pt[1]-B.p[1],pt[2]-B.p[2]]:null;
  const t1=Math.abs(n[1])>.8?nrm3(cross(n,[1,0,0])):nrm3(cross(n,[0,1,0])),t2=cross(n,t1);
  const row=d=>{const ca=iinv(A,cross(ra,d));let k=1+dot(cross(ca,ra),d),cb=null;if(B){cb=iinv(B,cross(rb,d));k+=1+dot(cross(cb,rb),d);}return{d,ca,cb,k:1/k,l:0};};
  const c={A,B,ra,rb,mu,r:[row(n),row(t1),row(t2)],b:0};
  const vn=rel(c,n);
  c.b=Math.max(vn<-1.2?-e*vn:0,Math.min(6,Math.max(0,dep-.008)*28));
  c.hit=vn<-1.6?-vn:0;list.push(c);
}
const nrm3=v=>{const l=Math.hypot(v[0],v[1],v[2])||1;return[v[0]/l,v[1]/l,v[2]/l];};
function rel(c,d){const A=c.A,B=c.B;let v=dot(A.v,d)+dot(cross(A.w,c.ra),d);if(B)v-=dot(B.v,d)+dot(cross(B.w,c.rb),d);return v;}
function push(c,r,l){const A=c.A,B=c.B;for(let k=0;k<3;k++){A.v[k]+=r.d[k]*l;A.w[k]+=r.ca[k]*l;if(B){B.v[k]-=r.d[k]*l;B.w[k]-=r.cb[k]*l;}}}

function simulate(){
  const bs=[],SX=[-1.25,0,1.25,-1.1,.1,1.1];for(let i=5;i>0;i--){const lo=i>2?3:0,j=lo+Math.floor(Math.random()*(i-lo+1));[SX[i],SX[j]]=[SX[j],SX[i]];}
  for(let i=0;i<N;i++){
    // 화면 앞쪽 바깥에서 한 줌으로 쥐고 있다가 위로 던진다
    let q=qm(qa([0,1,0],R(-1.2,1.2)),qa([1,0,0],R(0,6.283)));
    const b={p:[SX[i]+R(-.3,.3),1+(i%3)*.9,5.4+(i>2?1.6:0)],q:nrm(q),v:[SX[i]*1.3+R(-1.6,1.6),R(7,11.5),i>2?R(-9.5,-6.8):R(-11.8,-8.2)],w:null,inn:false};
    b.a=axes(b.q);
    const s=R(-16,16),y=R(-5,5),z=R(-4,4);
    b.w=[0,1,2].map(k=>b.a[0][k]*s+(k===1?y:0)+b.a[2][k]*z);
    bs.push(b);
  }
  const frames=[],hits=[];let still=0,step=0,ok=false;
  for(;step<240*5;step++){
    if(step%4===0)frames.push(bs.map(b=>[...b.p,...b.q]));
    const cs=[];
    for(const b of bs){b.v[1]-=G*DT;b.a=axes(b.q);b.far=0;}
    for(const b of bs){
      const c=CORN.map(p=>wpt(b,p));
      if(!b.inn&&c.every(p=>p[2]<WZ))b.inn=true;
      for(const p of c){
        if(p[1]<0)contact(cs,b,null,p,[0,1,0],-p[1],.42,.5);
        if(p[0]>WX)contact(cs,b,null,p,[-1,0,0],p[0]-WX,.35,.1);
        if(p[0]<-WX)contact(cs,b,null,p,[1,0,0],-WX-p[0],.35,.1);
        if(p[2]<-WZ)contact(cs,b,null,p,[0,0,1],-WZ-p[2],.35,.1);
        if(b.inn&&p[2]>WZ)contact(cs,b,null,p,[0,0,-1],p[2]-WZ,.35,.1);
      }
    }
    for(let i=0;i<N;i++)for(let j=0;j<N;j++){
      if(i===j)continue;const A=bs[i],B=bs[j],d=[A.p[0]-B.p[0],A.p[1]-B.p[1],A.p[2]-B.p[2]];
      if(dot(d,d)>8.1)continue;
      for(const p of PTS){
        const w=wpt(A,p),r=[w[0]-B.p[0],w[1]-B.p[1],w[2]-B.p[2]];
        const ly=dot(r,B.a[1]);if(ly>HW||ly<-HW)continue;const lz=dot(r,B.a[2]);if(lz>HW||lz<-HW)continue;const lx=dot(r,B.a[0]);if(lx>HL||lx<-HL)continue;
        const l=[lx,ly,lz];let m=0,md=9;for(let k=0;k<3;k++){const e=H[k]-Math.abs(l[k]);if(e<md){md=e;m=k;}}
        const s=l[m]<0?-1:1,n=[B.a[m][0]*s,B.a[m][1]*s,B.a[m][2]*s];
        contact(cs,A,B,w,n,md,.3,.35);
      }
    }
    let hit=0;for(const c of cs)if(c.hit>hit)hit=c.hit;
    if(hit)hits.push([step*DT,hit]);
    for(let it=0;it<12;it++)for(const c of cs){
      const r0=c.r[0];let l=(c.b-rel(c,r0.d))*r0.k,o=r0.l;r0.l=Math.max(0,o+l);push(c,r0,r0.l-o);
      const mx=c.mu*r0.l;
      for(let k=1;k<3;k++){const r=c.r[k];l=-rel(c,r.d)*r.k;o=r.l;r.l=Math.max(-mx,Math.min(mx,o+l));push(c,r,r.l-o);}
    }
    let mv=0;
    for(const b of bs){
      for(let k=0;k<3;k++){b.v[k]*=.9992;b.w[k]*=.997;b.p[k]+=b.v[k]*DT;}
      const w=b.w,dq=qm([w[0],w[1],w[2],0],b.q);b.q=nrm(b.q.map((v,k)=>v+dq[k]*DT*.5));
      mv=Math.max(mv,dot(b.v,b.v)+dot(w,w)*.3);
    }
    still=mv<.05?still+1:0;if(still>50){ok=true;break;}
  }
  frames.push(bs.map(b=>[...b.p,...b.q]));
  return judge(bs,frames,hits,ok);
}

/* 다 멈춘 뒤: 윗면이 뚜렷한지, 숫자 자리가 다른 막대에 가리지 않는지, 겹친 막대가 있는지 */
const CAM=[0,9.6,6.1];
function judge(bs,frames,hits,ok){
  let bad=ok?0:5,lap=0;const top=[];
  for(const b of bs){
    b.a=axes(b.q);
    const ny=b.a[1][1],nz=b.a[2][1],k=Math.abs(ny)>Math.abs(nz)?(ny>0?0:2):(nz>0?1:3),up=Math.max(Math.abs(ny),Math.abs(nz)),lo=Math.min(Math.abs(ny),Math.abs(nz));
    top.push(k);if(up<.88||lo>.22)bad+=3;
    if(CORN.some(p=>{const c=wpt(b,p);return Math.abs(c[0])>WX+.15||Math.abs(c[2])>WZ+.15;}))bad+=3;
    if(b.p[1]>HW+.07)lap++;
  }
  bs.forEach((b,i)=>{
    const ax=k=>top[i]===k,f=ax(0)?[0,1,0]:ax(1)?[0,0,1]:ax(2)?[0,-1,0]:[0,0,-1];
    for(const u of[-.24,0,.24])for(const t of[-.2,.2]){
      const p=wpt(b,[u,f[1]*HW+(f[1]?0:t),f[2]*HW+(f[2]?0:t)]);
      if(bs.some((o,j)=>j!==i&&blocked(p,o))){bad++;return;}
    }
  });
  const dig=sink(bs);if(dig>.05)bad+=3; // 서로 파고든 채 멈춘 것은 버린다
  return{frames,hits,top,bad,lap,dig,end:bs.map(b=>({a:b.a}))};
}
// 막대 겉의 점(모서리 12줄)이 다른 막대 속으로 들어간 가장 깊은 값
const SKIN=[];for(let i=0;i<=40;i++)for(const s of[-1,1])for(const u of[-1,1])SKIN.push([-HL+HL*i/20,s*HW,u*HW]);
for(const e of[-1,1])for(let i=1;i<8;i++)for(const s of[-1,1]){const m=-HW+HW*i/4;SKIN.push([e*HL,s*HW,m],[e*HL,m,s*HW]);}
function sink(bs){let mx=0;for(const A of bs)for(const B of bs){if(A===B)continue;for(const p of SKIN){const w=wpt(A,p),r=[w[0]-B.p[0],w[1]-B.p[1],w[2]-B.p[2]];mx=Math.max(mx,Math.min(...H.map((h,k)=>h-Math.abs(dot(r,B.a[k])))));}}return mx;}
function blocked(p,o){ // 카메라에서 p까지 가는 길을 막대 o가 막는지
  const d=[CAM[0]-p[0],CAM[1]-p[1],CAM[2]-p[2]],r=[p[0]-o.p[0],p[1]-o.p[1],p[2]-o.p[2]];let t0=.002,t1=1;
  for(let k=0;k<3;k++){const e=dot(r,o.a[k]),f=dot(d,o.a[k]);if(Math.abs(f)<1e-9){if(Math.abs(e)>H[k])return false;continue;}
    let a=(-H[k]-e)/f,b=(H[k]-e)/f;if(a>b)[a,b]=[b,a];t0=Math.max(t0,a);t1=Math.min(t1,b);if(t0>t1)return false;}
  return true;
}
// 숫자는 물리와 따로 고르게 뽑고(네 면이 똑같이 1/4), 위로 멈춘 면에 그 숫자가 오도록 막대를 새긴다.
async function makeThrow(){
  let best=null;const t=performance.now(),want=Math.random()<.75?1:0;
  for(let n=0;n<90;n++){
    const s=simulate();s.score=s.bad*10+(s.lap>=want?0:2);s.tries=n+1;
    if(!best||s.score<best.score)best=s;best.tries=n+1;
    if(!best.score||(performance.now()-t>1500&&best.score<3)||performance.now()-t>4000)break;await new Promise(r=>setTimeout(r));
  }
  best.ms=performance.now()-t;
  best.bars=best.top.map((k,i)=>{
    const vals=FACES[i].concat(0),pick=rnd(4),lab=[0,0,0,0];for(let f=0;f<4;f++)lab[(k+f)%4]=vals[(pick+f)%4];
    // 멈췄을 때 숫자가 되도록 바로 서 보이게 새기는 방향을 정한다
    const a=best.end[i].a,n=[a[1],a[2],a[1].map(v=>-v),a[2].map(v=>-v)][k],c=cross(n,a[0]),mode=Math.abs(a[0][2])>Math.abs(c[2])?0:1,s=(mode?c[2]:a[0][2])>0?-1:1;
    return{lab,mode,s,v:vals[pick]};
  });
  return best;
}

/* ───────── 2. 그리기: WebGL2 (그림자 포함) ───────── */
const cv=document.getElementById('ganja');if(!cv)return;
let gl=cv.getContext('webgl2',{antialias:true,alpha:false});
const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)o[c*4+r]+=a[k*4+r]*b[c*4+k];return o;};
function look(e,t,u){const z=nrm3([e[0]-t[0],e[1]-t[1],e[2]-t[2]]),x=nrm3(cross(u,z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,e),-dot(y,e),-dot(z,e),1]);}
const persp=(f,as,n,r)=>new Float32Array([f/as,0,0,0,0,f,0,0,0,0,(r+n)/(n-r),-1,0,0,2*r*n/(n-r),0]);
const ortho=(s,n,r)=>new Float32Array([1/s,0,0,0,0,1/s,0,0,0,0,-2/(r-n),0,0,0,-(r+n)/(r-n),1]);
const SUN=nrm3([-.45,1,.28]),LVP=mul(ortho(8.5,1,30),look(SUN.map(v=>v*15),[0,0,0],[0,0,-1]));
let P,U={},SP,SU,vao,fvao,SM=2048,stex,sfb;
function prog(v,f){const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,'#version 300 es\nprecision highp float;\n'+s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h));gl.attachShader(p,h);}gl.bindAttribLocation(p,0,'pos');gl.bindAttribLocation(p,1,'nor');gl.linkProgram(p);return p;}
function initGL(){
  P=prog(`in vec3 pos,nor;uniform mat4 M,V,L;out vec3 lp,ln,wp;out vec4 sp;void main(){lp=pos;ln=nor;vec4 w=M*vec4(pos,1.);wp=w.xyz;sp=L*w;gl_Position=V*w;}`,
  `in vec3 lp,ln,wp;in vec4 sp;out vec4 o;uniform mat4 M;uniform vec3 S,C;uniform int kind,mode;uniform float sg,seed,glow;uniform ivec4 lab;uniform sampler2D atlas;uniform highp sampler2DShadow sh;
  float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
  float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float shade(float bias){vec3 c=sp.xyz*.5+.5;c.z-=bias;float s=0.;for(int x=-2;x<=2;x++)for(int y=-2;y<=2;y++)s+=texture(sh,c+vec3(vec2(x,y)*1.1/2048.,0));return s/25.;}
  void main(){
    if(kind==0){
      vec2 q=abs(wp.xz)-vec2(4.6,3.5)+.7;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-.7;
      vec3 bg=vec3(.918,.953,.984),mat=vec3(.985,.965,.925)-.012*ns(wp.xz*26.);
      float line=smoothstep(.035,.015,abs(d+.2));mat=mix(mat,vec3(.79,.66,.47),line*.55);
      float aa=fwidth(d);vec3 c=mix(mat,bg,smoothstep(-aa,aa,d));
      c*=mix(vec3(.66,.66,.74),vec3(1),shade(.0008));o=vec4(c,1);return;}
    vec3 n=ln,e=vec3(1.35,.31,.31)-abs(lp);
    // 모서리를 살짝 둥글린 느낌
    vec3 b=smoothstep(.055,0.,e)*sign(lp);n=normalize(ln+b*(1.-abs(ln))*.8);
    vec3 N=normalize(mat3(M)*n),Vw=normalize(C-wp);
    vec2 g=vec2(lp.x*1.1+seed*7.,(abs(ln.y)>.5?lp.z:lp.y)*9.+seed*3.);
    if(abs(ln.x)>.5)g=vec2(length(lp.yz-vec2(.1))*9.,seed);
    float gr=ns(g+ns(g*vec2(1.5,.6))*1.6);
    vec3 col=mix(vec3(.93,.80,.60),vec3(.975,.885,.72),gr);if(abs(ln.x)>.5)col*=.9;
    if(abs(ln.x)<.5){
      int f=ln.y>.5?0:ln.z>.5?1:ln.y<-.5?2:3,v=lab[f];
      if(v>0){vec3 up=mode==0?vec3(sg,0,0):sg*cross(ln,vec3(1,0,0)),rt=cross(up,ln);
        vec2 uv=vec2(dot(lp,rt),dot(lp,up))/.6+.5;
        vec2 dx=dFdx(uv),dy=dFdy(uv);
        if(all(greaterThan(uv,vec2(.01)))&&all(lessThan(uv,vec2(.99)))){vec2 t=(vec2(float(v%5),float(v/5))+vec2(uv.x,1.-uv.y))/vec2(5.,4.);
          float a=textureGrad(atlas,t,dx/vec2(5.,-4.),dy/vec2(5.,-4.)).r;a*=mix(1.,.1,glow*step((mat3(M)*ln).y,.6));col=mix(col,vec3(.145,.17,.42),a*.96);}}
    }
    float df=max(dot(N,S),0.),s=shade(.0016)*smoothstep(0.,.15,df);
    vec3 c=col*(vec3(.50,.51,.56)+vec3(.60,.57,.50)*df*s);
    c+=.10*pow(max(dot(N,normalize(S+Vw)),0.),40.)*s;
    c=mix(c,c*vec3(1.05,1.0,.93)+vec3(.05,.03,0.),glow*max(N.y,0.));
    o=vec4(c,1);}`);
  SP=prog(`in vec3 pos;uniform mat4 M,V;void main(){gl_Position=V*M*vec4(pos,1.);}`,`void main(){}`);
  for(const k of['M','V','L','S','C','kind','mode','sg','seed','glow','lab','atlas','sh'])U[k]=gl.getUniformLocation(P,k);
  SU={M:gl.getUniformLocation(SP,'M'),V:gl.getUniformLocation(SP,'V')};
  const mk=d=>{const a=gl.createVertexArray();gl.bindVertexArray(a);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),gl.STATIC_DRAW);for(const i of[0,1]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,24,i*12);}return a;};
  const d=[];for(let k=0;k<3;k++)for(const s of[-1,1]){const u=(k+1)%3,v=(k+2)%3;for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){const p=[0,0,0],n=[0,0,0];p[k]=s*H[k];p[u]=a*H[u];p[v]=b*H[v];n[k]=s;d.push(...p,...n);}}
  vao=mk(d);const F=40;fvao=mk([-F,0,-F,0,1,0,-F,0,F,0,1,0,F,0,F,0,1,0,-F,0,-F,0,1,0,F,0,F,0,1,0,F,0,-F,0,1,0]);
  stex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,stex);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,SM,SM);
  for(const[k,v]of[[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
  sfb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,sfb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,stex,0);gl.drawBuffers([gl.NONE]);
  gl.enable(gl.DEPTH_TEST);
  const c=document.createElement('canvas');c.width=1280;c.height=1024;const x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,1280,1024);x.fillStyle='#fff';x.textAlign='center';x.textBaseline='alphabetic';
  for(let v=1;v<=18;v++){x.font='700 '+(v>9?178:204)+'px GmarketSans,sans-serif';const m=x.measureText(v),cx=(v%5)*256+128,cy=(v/5|0)*256+128;x.fillText(v,cx+(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2,cy+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2);
    if(v===6||v===9)x.fillRect(cx-46,cy+92,92,14);} // 6과 9를 헷갈리지 않게 밑줄
  const t=gl.createTexture();gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  const an=gl.getExtension('EXT_texture_filter_anisotropic');if(an)gl.texParameterf(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,8);
}
const model=s=>{const a=axes(s.slice(3));return new Float32Array([...a[0],0,...a[1],0,...a[2],0,s[0],s[1],s[2],1]);};
let cur=null,bars=null,glow=[0,0,0,0,0,0];
function draw(){
  if(!gl||!P||!cur)return;
  const dpr=Math.min(2,devicePixelRatio||1),w=Math.round(cv.clientWidth*dpr),h=Math.round(cv.clientHeight*dpr);if(!w)return;if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}
  const as=w/h,Ms=cur.map(model);
  const f=Math.min(3.05,2.2*as);
  gl.bindFramebuffer(gl.FRAMEBUFFER,sfb);gl.viewport(0,0,SM,SM);gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(SP);gl.uniformMatrix4fv(SU.V,false,LVP);gl.bindVertexArray(vao);
  for(const m of Ms){gl.uniformMatrix4fv(SU.M,false,m);gl.drawArrays(gl.TRIANGLES,0,36);}
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);gl.clearColor(.918,.953,.984,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.useProgram(P);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,stex);gl.uniform1i(U.sh,0);gl.uniform1i(U.atlas,1);
  gl.uniformMatrix4fv(U.V,false,mul(persp(f,as,.5,60),look(CAM,[0,0,.12],[0,1,0])));gl.uniformMatrix4fv(U.L,false,LVP);gl.uniform3fv(U.S,SUN);gl.uniform3fv(U.C,CAM);
  gl.uniform1i(U.kind,0);gl.uniformMatrix4fv(U.M,false,new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]));gl.bindVertexArray(fvao);gl.drawArrays(gl.TRIANGLES,0,6);
  gl.uniform1i(U.kind,1);gl.bindVertexArray(vao);
  Ms.forEach((m,i)=>{const b=bars[i];gl.uniformMatrix4fv(U.M,false,m);gl.uniform4i(U.lab,...b.lab);gl.uniform1i(U.mode,b.mode);gl.uniform1f(U.sg,b.s);gl.uniform1f(U.seed,i*1.37+.4);gl.uniform1f(U.glow,glow[i]);gl.drawArrays(gl.TRIANGLES,0,36);});
}

/* ───────── 3. 진행 ───────── */
const calm=matchMedia('(prefers-reduced-motion:reduce)');
let next=null;
const anim=(ms,fn)=>new Promise(res=>{const t0=performance.now();(function f(){const t=Math.min(1,(performance.now()-t0)/ms);fn(t);draw();t<1?requestAnimationFrame(f):res();})();});
const mix=(a,b,t)=>a.map((s,i)=>{const o=b[i],d=s[3]*o[3]+s[4]*o[4]+s[5]*o[5]+s[6]*o[6]<0?-1:1,p=[0,1,2].map(k=>s[k]+(o[k]-s[k])*t);return p.concat(nrm([3,4,5,6].map(k=>s[k]*(1-t)+o[k]*d*t)));});
function rest(){
  bars=FACES.map(f=>({lab:[f[0],f[1],f[2],0],mode:0,s:1,v:0}));
  cur=FACES.map((f,i)=>[(i-2.5)*1.05,HW,0,...qa([0,1,0],Math.PI/2)]);glow.fill(0);draw();
}
const ready=()=>{next=next||makeThrow();}; // 다음 던지기를 미리 계산해 둔다
async function toss(onHits){
  glow.fill(0);const job=next||makeThrow();next=null;let T;
  if(gl&&!calm.matches){
    const from=cur,out=from.map((s,i)=>[(i-2.5)*.35,1.4,8,...s.slice(3)]);
    await anim(360,t=>{cur=mix(from,out,t*t);}); // 쓸어 모으기
    T=await job;bars=T.bars;if(onHits)onHits(T.hits);
    const fr=T.frames;
    await anim((fr.length-1)/60*1000,t=>{const x=t*(fr.length-1),i=Math.min(fr.length-2,x|0);cur=mix(fr[i],fr[i+1],x-i);});
  }
  T=await job;bars=T.bars;cur=T.frames[T.frames.length-1];
  await anim(260,t=>glow.fill(t));
  const vals=T.bars.map(b=>b.v);
  return{vals,sum:vals.reduce((a,b)=>a+b,0)};
}
function start(){
  if(gl)try{initGL();}catch(e){gl=null;}
  if(!gl)cv.parentElement.hidden=true; // 3D를 못 쓰는 기기는 숫자만 보여 준다
  rest();
}
cv.addEventListener('webglcontextlost',e=>e.preventDefault());
cv.addEventListener('webglcontextrestored',()=>{initGL();draw();});
rest();
(document.fonts?document.fonts.load('700 40px GmarketSans','18'):Promise.resolve()).catch(()=>{}).then(start);
new ResizeObserver(draw).observe(cv);
window.GANJA={throw:toss,rest,ready};
})();