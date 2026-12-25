// 지금머해? 명상 타이머 (해 보기 쪽, 2026-12-20)
// 1~60분, 거꾸로 가는 시계. 소리: 싱잉볼 / 죽비 / 끔. 시작 1번, 끝 3번.
// 소리는 브라우저에서 만들어 냄. 녹음 파일이 생기면 assets/sound/bowl.mp3, assets/sound/jukbi.mp3 로 넣으면 그 파일을 먼저 씀.
// 아무것도 저장하지 않는다.
(function(){
const $=id=>document.getElementById(id);
if(!$('timer'))return;

const FILES={bowl:'assets/sound/bowl.mp3',jukbi:'assets/sound/jukbi.mp3'};
const STAGES=[ // 지난 시간 비율이 이보다 작을 때 보여 줄 문구 (한 걸음 1/5, 두 걸음 2/5, 세 걸음 2/5)
  {to:.2,i:0,t:'지금머해? 마음을 나에게로 데려와요'},
  {to:.6,i:1,t:'내비둬. 그 감정과 그냥 있어 봐요'},
  {to:1.01,i:2,t:'다잘될거야. 들고 나는 숨을 바라봐요'}];
const C=2*Math.PI*100;

let min=3,total=180000,left=180000,endAt=0,tick=null,state='idle',ctx=null,lock=null;
const title0=document.title;
const ring=$('tRing'),steps=[...document.querySelectorAll('.med-steps li')];
ring.style.strokeDasharray=C;

// ── 소리 ──
function ac(){if(!ctx){const A=window.AudioContext||window.webkitAudioContext;if(A)ctx=new A();}if(ctx&&ctx.state==='suspended')ctx.resume();return ctx;}
function bowl(when){ // 싱잉볼: 배음 여러 개가 길게 울리며 사라짐
  const a=ac();if(!a)return;const t=a.currentTime+when,out=a.createGain();out.gain.value=.5;out.connect(a.destination);
  [[196,1,9],[197.2,.6,9],[541,.35,6],[1058,.16,4],[1750,.07,2.5]].forEach(([f,g,d])=>{
    const o=a.createOscillator(),v=a.createGain();o.type='sine';o.frequency.value=f;
    v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(g,t+.02);v.gain.exponentialRampToValueAtTime(.0001,t+d);
    o.connect(v).connect(out);o.start(t);o.stop(t+d+.1);});
  // 치는 순간의 짧은 소리
  const n=noise(a,.05),bp=a.createBiquadFilter(),v=a.createGain();bp.type='bandpass';bp.frequency.value=2400;bp.Q.value=2;
  v.gain.setValueAtTime(.25,t);v.gain.exponentialRampToValueAtTime(.001,t+.05);n.connect(bp).connect(v).connect(out);n.start(t);
}
function jukbi(when){ // 죽비: 대나무가 '탁' 맞부딪는 짧고 마른 소리
  const a=ac();if(!a)return;const t=a.currentTime+when;
  const n=noise(a,.12),bp=a.createBiquadFilter(),v=a.createGain();bp.type='bandpass';bp.frequency.value=1500;bp.Q.value=4;
  v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(1,t+.002);v.gain.exponentialRampToValueAtTime(.001,t+.11);
  n.connect(bp).connect(v).connect(a.destination);n.start(t);
  const o=a.createOscillator(),g=a.createGain();o.frequency.setValueAtTime(820,t);o.frequency.exponentialRampToValueAtTime(560,t+.08);
  g.gain.setValueAtTime(.35,t);g.gain.exponentialRampToValueAtTime(.001,t+.09);o.connect(g).connect(a.destination);o.start(t);o.stop(t+.1);
}
function noise(a,sec){const b=a.createBuffer(1,Math.ceil(a.sampleRate*sec),a.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const s=a.createBufferSource();s.buffer=b;return s;}
const fileOk={};
function ring1(kind,when){
  if(kind==='off')return;
  if(fileOk[kind]!==false){ // 녹음 파일이 있으면 그것으로
    setTimeout(()=>{const au=new Audio(FILES[kind]);au.play().then(()=>{fileOk[kind]=true;}).catch(()=>{fileOk[kind]=false;(kind==='bowl'?bowl:jukbi)(0);});},when*1000);
    return;
  }
  (kind==='bowl'?bowl:jukbi)(when);
}
function sound(times){const k=(document.querySelector('input[name="tSnd"]:checked')||{}).value||'bowl';const gap=k==='bowl'?3.2:.9;for(let i=0;i<times;i++)ring1(k,i*gap);}

// ── 화면 ──
const mmss=ms=>{const s=Math.ceil(ms/1000);return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');};
function paint(){
  $('tTime').textContent=mmss(left);
  ring.style.strokeDashoffset=C*(1-left/total);
  if(state==='idle'){$('tStage').textContent='시간을 정하고 시작해요';steps.forEach(s=>s.classList.remove('on'));return;}
  if(state==='done'){$('tStage').textContent='다 잘될 거예요. 수고했어요';steps.forEach(s=>s.classList.remove('on'));return;}
  const st=STAGES.find(x=>1-left/total<x.to);
  if(state==='paused')$('tStage').textContent='잠깐 멈췄어요';else $('tStage').textContent=st.t;
  steps.forEach((s,i)=>s.classList.toggle('on',i===st.i));
  document.title=mmss(left)+' · 명상 중';
}
function setMin(m){min=Math.max(1,Math.min(60,m));$('tMin').textContent=min;total=left=min*60000;
  document.querySelectorAll('.t-quick button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.m===min));
  $('tMinus').disabled=min<=1;$('tPlus').disabled=min>=60;paint();}
function setBtns(){
  $('tStart').textContent={idle:'시작',running:'잠깐 멈춤',paused:'이어서',done:'다시 시작'}[state];
  $('timer').classList.toggle('running',state==='running'||state==='paused');
  $('tSet').querySelectorAll('button,input').forEach(el=>{el.disabled=state==='running'||state==='paused';});
  if(state==='idle'||state==='done')setMin(min);
}
async function wake(on){
  try{if(on&&'wakeLock'in navigator&&!lock){lock=await navigator.wakeLock.request('screen');lock.addEventListener('release',()=>{lock=null;});}
      if(!on&&lock){await lock.release();lock=null;}}catch(e){}
}
function loop(){
  left=Math.max(0,endAt-Date.now());paint();
  if(left<=0){clearInterval(tick);state='done';sound(3);wake(false);document.title=title0;setBtns();paint();sat=min;$('tCard').hidden=false;}
}

// ── 단추 ──
$('tStart').onclick=()=>{
  ac();
  if(state==='idle'||state==='done'){if(state==='done'){total=left=min*60000;}$('tCard').hidden=true;state='running';endAt=Date.now()+left;sound(1);}
  else if(state==='running'){state='paused';left=Math.max(0,endAt-Date.now());clearInterval(tick);wake(false);setBtns();paint();return;}
  else if(state==='paused'){state='running';endAt=Date.now()+left;}
  clearInterval(tick);tick=setInterval(loop,250);wake(true);setBtns();loop();
};
$('tReset').onclick=()=>{clearInterval(tick);state='idle';wake(false);document.title=title0;$('tCard').hidden=true;setBtns();};
// 명상을 끝까지 마치면: '오늘 앉은 카드' 그림 받기 (세 걸음 자랑하기 대신, 2026-12-20)
let sat=0;
$('tCard').onclick=()=>{
  if(!sat||!window.MOHAE)return;const d=new Date();
  window.MOHAE.downloadCard({file:'지금머해_오늘앉은카드_'+sat+'분.png',bg:'#FCECE4',accent:'#D45A24',
    kicker:'지금머해? 오늘 앉은 카드',img:'assets/step3.png',title:'오늘 '+sat+'분,',sub:'',titleSize:100,
    blocks:[{label:'',text:'지금 여기에 있었어요',big:true},{label:'',text:d.getFullYear()+'년 '+(d.getMonth()+1)+'월 '+d.getDate()+'일 · 다잘될거야'}]});
};
// 다른 쪽에서 try.html?m=3#meditate 처럼 오면 그 시간으로 맞춤
const qm=+new URLSearchParams(location.search).get('m');
$('tMinus').onclick=()=>setMin(min-1);
$('tPlus').onclick=()=>setMin(min+1);
document.querySelectorAll('.t-quick button').forEach(b=>b.onclick=()=>setMin(+b.dataset.m));
$('tTry').onclick=()=>{ac();sound(1);};
// 다른 창을 보고 돌아오면: 시간 다시 맞추고, 화면 켜 두기 다시 요청
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&state==='running'){wake(true);loop();}});

setMin(qm>=1&&qm<=60?Math.round(qm):3);setBtns();
})();
