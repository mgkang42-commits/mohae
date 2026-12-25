// 물어보기(점찰): 나무 지장보살 마하살 음성 세 번(assets/sound/jijang.mp3) → 속으로 묻기 → 간자 6개를 세 번 던져 합(던지는 그림과 숫자는 ganja.js) → 189개 답 + 오늘의 십선 카드
// 물음은 받지 않고, 고른 답도 어디에도 저장하지 않는다. 자료는 ask-data.js(엑셀에서 자동 생성).
(function(){
  const D=window.ASK; if(!D)return;
  const $=id=>document.getElementById(id);
  let calls=0,throwNo=0,sums=[];

  // 문구 채우기
  $('firstLine').textContent='나무 지장보살 마하살 음성을 따라 함께 되뇌어요.';
  document.querySelectorAll('.fixedT').forEach(e=>e.textContent=D.fixed);
  const WG='마음에 걸리는 답이 나오면',wg=D.caut.find(g=>g.g===WG);
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  if(wg)$('worry').innerHTML='<h3>'+WG+'</h3>'+wg.items.map(i=>'<p>'+esc(i)+'</p>').join('');
  $('cautList').innerHTML=D.caut.filter(g=>g.g!==WG).map(g=>'<h3>'+esc(g.g)+'</h3><ul>'+g.items.map(i=>'<li>'+esc(i)+'</li>').join('')+'</ul>').join('');

  // 효과음: 파일 없이 브라우저에서 나무 부딪는 소리를 만든다
  let AC=null,soundOn=true;
  function clack(vol,freq,when){
    if(!soundOn||!AC)return;
    const t=AC.currentTime+(when||0),len=0.07;
    const buf=AC.createBuffer(1,Math.floor(AC.sampleRate*len),AC.sampleRate),ch=buf.getChannelData(0);
    for(let i=0;i<ch.length;i++)ch[i]=(Math.random()*2-1)*Math.pow(1-i/ch.length,6);
    const src=AC.createBufferSource();src.buffer=buf;
    const bp=AC.createBiquadFilter();bp.type='bandpass';bp.frequency.value=freq;bp.Q.value=6;
    const g=AC.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(0.001,t+len);
    const o=AC.createOscillator();o.type='sine';o.frequency.setValueAtTime(freq*0.45,t);
    const og=AC.createGain();og.gain.setValueAtTime(vol*0.5,t);og.gain.exponentialRampToValueAtTime(0.001,t+0.05);
    src.connect(bp).connect(g).connect(AC.destination);o.connect(og).connect(AC.destination);
    src.start(t);o.start(t);o.stop(t+0.06);
  }
  const sb=$('soundBtn');
  sb.onclick=()=>{soundOn=!soundOn;sb.textContent=soundOn?'소리 켜짐':'소리 꺼짐';sb.setAttribute('aria-pressed',String(soundOn));};

  function show(id){
    ['s1','s2','s3','s4'].forEach(s=>$(s).hidden=s!==id);
    $('worry').hidden=!(id==='s3'||id==='s4')||!wg;
    $(id).scrollIntoView({behavior:'smooth',block:'start'});
  }
  const CHANT='나무 지장보살 마하살',AT=[0,4.4,8.6],END=12.9; // 세 번이 시작되는 때와 전체 길이(초)
  const voice=new Audio('assets/sound/jijang.mp3');voice.preload='auto';
  let mute=null; // 음성을 못 트는 기기는 같은 빠르기로 글자만 보여 준다
  function chantAt(t){
    calls=AT.filter(s=>t>=s).length;
    document.querySelectorAll('.ask-dots i').forEach((d,i)=>d.classList.toggle('on',i<calls));
    $('nameEcho').textContent=calls?CHANT:'';
  }
  const chantDone=()=>{clearInterval(mute);mute=null;chantAt(END);show('s2');};
  function silent(){
    if(mute)return;const t0=Date.now()-voice.currentTime*1000;
    mute=setInterval(()=>{const t=(Date.now()-t0)/1000;t>=END?chantDone():chantAt(t);},100);
  }
  voice.ontimeupdate=()=>{if(!voice.paused)chantAt(voice.currentTime);};
  voice.onended=chantDone;
  voice.onpause=()=>{if(!voice.ended&&!$('s1').hidden){$('callBtn').disabled=false;$('callBtn').textContent='이어서 부르기';}}; // 전화 등으로 끊겼을 때
  $('callBtn').textContent='함께 부르기';
  $('callBtn').onclick=()=>{
    $('callBtn').disabled=true;$('callBtn').textContent='함께 불러요';
    const p=voice.play();if(p)p.catch(silent);
  };
  $('readyBtn').onclick=()=>{show('s3');GANJA.ready();};
  // 막대가 실제로 부딪힌 순간과 세기에 맞춰 소리를 낸다
  function knocks(hits){let last=-1;for(const [t,v] of hits){if(t-last<.028)continue;last=t;clack(Math.min(.6,.05*v),1200+Math.random()*1100,t);}}
  $('rollBtn').onclick=async()=>{
    const btn=$('rollBtn');btn.disabled=true; // 앞 숫자들은 새 결과가 나올 때까지 그대로 둔다
    if(soundOn)try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();AC.resume();}catch(e){}
    const r=await GANJA.throw(knocks);
    $('calc').innerHTML=r.vals.map(v=>'<span>'+v+'</span>').join('<i>+</i>')+'<i>=</i><span class="sum">'+r.sum+'</span>';
    sums.push(r.sum);$('t'+throwNo).textContent=r.sum;throwNo++;
    if(throwNo<3){btn.textContent='마음블록 굴리기 ('+(throwNo+1)+'/3)';btn.disabled=false;GANJA.ready();}
    else{const n=sums.reduce((a,b)=>a+b,0);$('tAll').textContent=n;btn.hidden=true;$('tAll').scrollIntoView({behavior:'smooth',block:'nearest'});setTimeout(()=>result(n),2200);}
  };
  // 십선 카드 → 순례 코스 한 줄 (짝은 십선카드_순례코스_짝.csv)
  const WD='일월화수목금토';
  function tourFor(c){
    const el=$('askTour');el.hidden=true;el.textContent='';
    const T=window.TOUR||[],t=c&&c.tour&&T.find(x=>x.id===c.tour);if(!t)return;
    const now=new Date(),open=d=>t.wdays&&t.wdays.length?t.wdays.includes(d.getDay()):(d.getDate()!==31&&t.days.includes(d.getDate()%10||10));
    let when='';for(let i=0;i<14;i++){const d=new Date(now.getFullYear(),now.getMonth(),now.getDate()+i);if(open(d)){when=i===0?'오늘':(d.getMonth()+1)+'월 '+d.getDate()+'일('+WD[d.getDay()]+')';break;}}
    const k=document.createElement('span');k.className='tl-k';k.textContent='이 카드 들고, 나와의 여행';
    const s=document.createElement('span');s.textContent=(t.n.startsWith(t.r)?t.n:t.r+' '+t.n)+(when?'. 다음 장날은 '+when+(t.night?' 저녁':'')+'이에요. ':'. ');
    const a=document.createElement('a');a.href='tour.html#'+t.id;a.textContent='코스 보기 →';
    el.append(k,s,a);el.hidden=false;
  }
  let curCard=null;
  // 십선 카드 그림 (2026-12-21): 카드 이름 → assets/sipseon/sNN.jpg
  const SIP=['생명 아끼기','조금 나누기','맑은 몸가짐','참말 하기','고운 말','잇는 말','말 아끼기','욕심 덜기','화 내려놓기','바로 보기'];
  const sipImg=c=>{const i=SIP.indexOf(c.n);return i<0?'':'assets/sipseon/s'+String(i+1).padStart(2,'0')+'.jpg';};
  function result(n){
    $('card').classList.remove('flip');
    if(n===0){
      curCard=null;
      $('num').innerHTML='0<small> 텅 빈 마음블록</small>';$('answer').textContent=D.zero;$('cardArea').hidden=true;$('cardDl').hidden=true;
    }else{
      const a=D.ans[n],c=D.cards[a.c];curCard=c;
      $('num').innerHTML=n+'<small>번</small>';$('answer').textContent=a.t;$('cardArea').hidden=false;$('cardDl').hidden=false;
      $('cN').textContent=c.n;$('cV').textContent=c.v;$('cK').textContent=c.k;$('cD').textContent=c.do;$('cO').textContent='전통 십선: '+c.old;
      const im=sipImg(c);$('cImg').hidden=!im;if(im)$('cImg').src=im;
      tourFor(c);
    }
    show('s4');
  }
  // 실천 카드 이미지 받기 (물음과 답은 넣지 않고 카드만)
  $('cardDl').onclick=()=>{
    if(!curCard||!window.MOHAE)return;const c=curCard;
    window.MOHAE.downloadCard({file:'지금머해_실천카드_'+c.n+'.png',bg:'#EAF3FB',accent:'#D45A24',
      kicker:'지금머해? 오늘의 십선 카드',title:c.n,sub:c.v,titleSize:100,img:sipImg(c)||undefined,
      blocks:[{label:'오늘 지킬 것',text:c.k,big:true},{label:'오늘의 실천',text:c.do},{label:'',text:'전통 십선 · '+c.old}]});
  };
  const flip=()=>$('card').classList.toggle('flip');
  $('cardWrap').onclick=flip;
  $('cardWrap').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();flip();}};
  $('againBtn').onclick=()=>{
    calls=0;throwNo=0;sums=[];voice.currentTime=0;$('callBtn').disabled=false;$('callBtn').textContent='함께 부르기';$('nameEcho').textContent='';
    document.querySelectorAll('.ask-dots i').forEach(d=>d.classList.remove('on'));
    ['t0','t1','t2','tAll'].forEach(t=>$(t).textContent='·');$('calc').textContent='';
    $('rollBtn').textContent='마음블록 굴리기 (1/3)';$('rollBtn').disabled=false;$('rollBtn').hidden=false;GANJA.rest();show('s1');
  };
  // 검토용: ask.html?n=132 처럼 번호를 붙이면 그 답을 바로 보여 준다(화면에는 단추 없음)
  const q=new URLSearchParams(location.search).get('n');
  if(q!==null&&/^\d+$/.test(q)&&+q<=189)result(+q);
})();
