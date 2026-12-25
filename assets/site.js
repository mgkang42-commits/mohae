// 지금머해? 공통 스크립트: 휴대폰 메뉴 · 공유 · 메인 상태 고르기
// 고른 답·공유 내용은 어디에도 저장하지 않는다.
(function(){
const $=id=>document.getElementById(id);
const SITE='https://mohae.me/';

// 다른 쪽에서 #주소로 들어왔을 때: 그림·서체가 늦게 뜨며 밀린 자리를 다 읽힌 뒤 다시 맞춤
window.addEventListener('load',()=>{const h=decodeURIComponent(location.hash.slice(1));const el=h&&document.getElementById(h);if(el)el.scrollIntoView();});

// 알림
function toast(msg){const t=$('toast');if(!t)return;t.textContent=msg;t.classList.add('show');clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('show'),2600);}

// 공유: 휴대폰은 기본 공유 창, 안 되면 글과 주소 복사
async function share(text){
  if(navigator.share){try{await navigator.share({title:'지금머해?',text,url:SITE});}catch(e){}return;}
  try{await navigator.clipboard.writeText(text+'\n'+SITE);toast('주소 복사했어요. 붙여 넣기만 하면 돼요.');}
  catch(e){toast('주소를 복사해 주세요: '+SITE);}
}
document.querySelectorAll('[data-share]').forEach(b=>b.addEventListener('click',()=>share(b.dataset.share)));

// 카드 이미지 내려받기 (2026-12-20): 감정 카드·십선 카드·순례 코스 카드. 방문자 기기에서 그림을 만들어 바로 저장
// o.draw 가 있으면 그 함수가 그림을 그리고, 막히면 아래 글 카드로 대신함
// o = {file, bg, accent, kicker, title, sub, img, blocks:[{label,text,big}]}
// 그림은 card-img.js(글자로 담은 그림)에서 가져옴: 파일을 바로 열어도(file://) 캔버스가 막히지 않게
let imgLib=null;
const needImgs=()=>imgLib||(imgLib=new Promise(r=>{if(window.CARD_IMG)return r();const sc=document.createElement('script');sc.src='assets/card-img.js';sc.onload=sc.onerror=()=>r();document.head.appendChild(sc);}));
const loadImg=async src=>{await needImgs();const d=window.CARD_IMG&&window.CARD_IMG[src];return new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=d||src;});};
function wrapText(x,text,maxW){
  const out=[];String(text).split('\n').forEach(par=>{
    let line='';
    par.split(' ').forEach(w=>{
      const t=line?line+' '+w:w;
      if(x.measureText(t).width<=maxW){line=t;return;}
      if(line)out.push(line);
      if(x.measureText(w).width>maxW){let s='';for(const ch of w){if(x.measureText(s+ch).width>maxW){out.push(s);s=ch;}else s+=ch;}line=s;}
      else line=w;
    });
    if(line)out.push(line);
  });
  return out;
}
function roundRect(x,a,b,w,h,r){x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath();}
async function cardImage(o,noImg){
  await Promise.all(['700 40px GmarketSans','500 40px GmarketSans','400 40px Pretendard','600 40px Pretendard'].map(f=>document.fonts.load(f).catch(()=>{})));
  const W=1080,H=1350,cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d');
  const img=o.img&&!noImg?await loadImg(o.img):null,logo=noImg?null:await loadImg('assets/logo.png');
  const MW=W-240,BOTTOM=H-200;
  // 글이 넘치면 조금씩 줄여 다시 그리고, 남으면 가운데로 내림
  const render=(s,y0)=>{
    x.clearRect(0,0,W,H);x.fillStyle=o.bg;x.fillRect(0,0,W,H);
    roundRect(x,56,56,W-112,H-112,48);x.fillStyle='#fff';x.fill();
    x.textAlign='center';x.textBaseline='alphabetic';
    let y=y0;
    x.fillStyle=o.accent;x.font='500 '+Math.round(34*s)+'px GmarketSans';x.fillText(o.kicker||'',W/2,y);y+=24;
    if(img){const h=Math.round(330*s),w=img.width*h/img.height;x.drawImage(img,(W-w)/2,y+10,w,h);y+=h+20;}else y+=20;
    const ts=Math.round((o.titleSize||84)*s);
    x.fillStyle='#2C3474';x.font='700 '+ts+'px GmarketSans';
    wrapText(x,o.title||'',MW).forEach(l=>{y+=ts+12;x.fillText(l,W/2,y);});
    if(o.sub){y+=10;x.fillStyle='#5A6070';x.font='400 '+Math.round(32*s)+'px Pretendard';wrapText(x,o.sub,MW).forEach(l=>{y+=Math.round(46*s);x.fillText(l,W/2,y);});}
    (o.blocks||[]).forEach(b=>{
      y+=Math.round(34*s);
      if(b.label){x.fillStyle=b.color||o.accent;x.font='700 '+Math.round(28*s)+'px GmarketSans';y+=Math.round(30*s);x.fillText(b.label,W/2,y);y+=Math.round(6*s);}
      const fs=Math.round((b.big?40:34)*s),lh=Math.round((b.big?58:50)*s);
      x.fillStyle=b.dim?'#5A6070':b.big?'#2C3474':'#222638';x.font=(b.big?'700 ':'400 ')+fs+'px Pretendard';
      wrapText(x,b.text||'',MW).forEach(l=>{y+=lh;x.fillText(l,W/2,y);});
    });
    return y;
  };
  let s=1,end=render(s,150);
  while(end>BOTTOM&&s>0.62){s-=0.06;end=render(s,150);}
  if(end<BOTTOM-40)render(s,150+Math.round((BOTTOM-end)/2));
  // 왼쪽 위 작은 날짜 (감정 카드, 2026-12-22)
  if(o.date){x.textAlign='left';x.fillStyle='#5A6070';x.font='500 26px Pretendard';x.fillText(o.date,110,112);}
  if(logo){const h=54,w=logo.width*h/logo.height;x.drawImage(logo,110,H-56-54-44,w,h);}
  else{x.textAlign='left';x.fillStyle='#2C3474';x.font='700 40px GmarketSans';x.fillText('지금머해?',110,H-56-44-14);}
  x.textAlign='right';x.fillStyle='#5A6070';x.font='500 28px GmarketSans';x.fillText('mohae.me',W-110,H-56-44-14);
  return cv;
}
const toBlob=cv=>new Promise((ok,no)=>{try{cv.toBlob(b=>b?ok(b):no(new Error('blob')),'image/png');}catch(e){no(e);}});
// 카드 미리보기 창 (2026-12-20): 먼저 그림을 보여 주고, 거기서 저장
// PC: [이미지 저장] → 다운로드 폴더 / 휴대폰: [사진에 저장 · 보내기] → 공유 창(안 되면 내려받기), 그림 길게 눌러 저장도 됨
let busy=false,modal=null,back=null,curBlob=null,curName='';
const touch=()=>matchMedia('(pointer:coarse)').matches;
function saveFile(){
  const a=document.createElement('a');a.href=URL.createObjectURL(curBlob);a.download=curName;
  document.body.appendChild(a);a.click();
  setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},4000);
  toast('다운로드 폴더에 저장했어요.');
}
function buildModal(){
  modal=document.createElement('div');modal.className='cm';modal.hidden=true;
  modal.innerHTML='<div class="cm-box" role="dialog" aria-modal="true" aria-labelledby="cmT">'
   +'<h2 class="cm-t" id="cmT">카드 미리보기</h2>'
   +'<div class="cm-img"><p class="cm-wait">카드를 만들고 있어요…</p><img alt="" hidden></div>'
   +'<p class="cm-hint" hidden>그림을 길게 눌러도 저장돼요.</p>'
   +'<div class="cm-btns"><button type="button" class="btn btn-primary cm-save" disabled></button><button type="button" class="btn btn-ghost cm-close">닫기</button></div></div>';
  document.body.appendChild(modal);
  const q=s=>modal.querySelector(s);
  q('.cm-close').onclick=closeModal;
  modal.addEventListener('click',e=>{if(e.target===modal)closeModal();});
  document.addEventListener('keydown',e=>{
    if(modal.hidden)return;
    if(e.key==='Escape'){e.preventDefault();closeModal();}
    if(e.key==='Tab'){const f=[...modal.querySelectorAll('button:not([disabled])')];if(!f.length)return;const i=f.indexOf(document.activeElement);
      if(e.shiftKey&&i<=0){e.preventDefault();f[f.length-1].focus();}else if(!e.shiftKey&&i===f.length-1){e.preventDefault();f[0].focus();}}
  });
  q('.cm-save').onclick=async()=>{
    if(!curBlob)return;
    if(touch()){
      const f=new File([curBlob],curName,{type:'image/png'});
      if(navigator.canShare&&navigator.canShare({files:[f]})){
        try{await navigator.share({files:[f]});return;}catch(e){if(e.name==='AbortError')return;}
      }
    }
    saveFile();
  };
}
function closeModal(){if(!modal||modal.hidden)return;modal.hidden=true;document.body.classList.remove('cm-open');if(back&&back.focus)back.focus();}
async function downloadCard(o){
  if(busy)return;busy=true;
  if(!modal)buildModal();
  const q=s=>modal.querySelector(s),img=q('img'),save=q('.cm-save');
  back=document.activeElement;curBlob=null;curName=o.file;
  img.hidden=true;img.removeAttribute('src');q('.cm-wait').hidden=false;q('.cm-wait').textContent='카드를 만들고 있어요…';
  q('.cm-hint').hidden=true;save.disabled=true;save.textContent=touch()?'저장 · 보내기':'이미지 저장';
  modal.hidden=false;document.body.classList.add('cm-open');q('.cm-close').focus();
  try{
    let b;
    try{b=await toBlob(await (o.draw?o.draw({loadImg,roundRect,wrapText}):cardImage(o)));} // o.draw: 따로 그리는 카드(순례 코스)
    catch(e){b=await toBlob(await cardImage(o,true));} // 그림 때문에 막히면 글만으로 다시
    curBlob=b;
    // 길게 눌러 저장이 되도록 그림은 data 주소로 띄움
    img.src=await new Promise(r=>{const fr=new FileReader();fr.onload=()=>r(fr.result);fr.readAsDataURL(b);});
    img.alt=(o.title||'지금머해?')+' 카드';img.hidden=false;q('.cm-wait').hidden=true;
    q('.cm-hint').hidden=!touch();save.disabled=false;save.focus();
  }catch(e){q('.cm-wait').textContent='카드를 만들지 못했어요. 닫고 다시 눌러 주세요.';}
  busy=false;
}
window.MOHAE={downloadCard,toast};

// 휴대폰 메뉴
const mnav=$('mnav'),openB=$('menuOpen'),closeB=$('menuClose');
if(mnav&&openB&&closeB){
  const setMenu=on=>{mnav.classList.toggle('open',on);document.body.classList.toggle('menu-open',on);openB.setAttribute('aria-expanded',on);(on?closeB:openB).focus();};
  openB.onclick=()=>setMenu(true);closeB.onclick=()=>setMenu(false);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&mnav.classList.contains('open'))setMenu(false);});
  mnav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>setMenu(false)));
}

// 메인: 오늘의 카드. 일상 상황 30가지(사용자 원고 '24가지 일상상황.docx' 2026-12-18 + 사용자 검토표 '오늘의카드_30가지_검토표.csv' 2026-12-19)
// e 감정 · t 상황 · s 지금 상태 · w 모해의 한마디 · c 카드(1 지금머해? / 2 내비둬 / 3 다잘될거야)
const list=$('sits');
if(list){
  const C={
   1:{n:'지금머해?',d:'내 감정을 알아차리고 바라봐',tag:'한 걸음'},
   2:{n:'내비둬',d:'쫓지 말고 내버려둬',tag:'두 걸음'},
   3:{n:'다잘될거야',d:'지금 이대로도 충분해',tag:'세 걸음'}};
  const S=[
   {e:'짜증',t:'일도 잘 안 풀리는데 신경 쓰게 만들 때',s:'작은 일에도 날이 서 있는 중이야',w:'숨 한 번 고르면 다시 제자리로 오게 되어 있어.',c:1},
   {e:'분노',t:'내 말을 중간에 끊고 멋대로 말하고, 나를 무시할 때',s:'화가 치밀어 오르는 중이야',w:'화를 삼키지 않아도 괜찮은 때가 와.',c:2},
   {e:'원망',t:'"다 쟤 때문이야" 하고 계속 탓하고 있을 때',s:'남 탓으로 돌리고 싶은 마음이야',w:'원망을 내려놓아야 결국 내가 살아나.',c:2},
   {e:'억울',t:'내가 한 게 아닌데 나만 혼나고 오해받을 때',s:'내 마음을 몰라줘서 속상한 중이야',w:'진심은 늦게라도 제 모양을 찾게 되어 있어.',c:2},
   {e:'들뜸',t:'끌어당김하던 연인으로부터 연락이 왔을 때',s:'마음이 앞서 붕 떠 있는 중이야',w:'바람이 불어와도 항상 네가 1번이야.',c:1},
   {e:'조급',t:'먼저 다가가야 선택받을 것 같아서 서두를 때',s:'기다림을 견디기 어려운 중이야',w:'가만히 있어도 저절로 이루어지는 경험을 해 봐.',c:3},
   {e:'집착',t:'답장 안 오는데 카톡방만 계속 들락날락할 때',s:'모든 상황을 내가 통제하고 싶은 마음이야',w:'쫓아가지 말고 가만히 있어 봐, 다 잘되게 되어 있어.',c:2},
   {e:'욕심',t:'있으면서도 더 갖고 싶은 마음이 들 때',s:'욕심으로 불안과 걱정을 감추려는 마음이야',w:'지금 이대로도 충분해.',c:3},
   {e:'비교',t:'친구 인스타 보다가 괜히 내 모습이 작아질 때',s:'남과 나를 자꾸 비교하는 중이야',w:'남의 계절과 내 계절은 원래 달라.',c:2},
   {e:'미련',t:'끝난 일이나 예전 사진을 괜히 다시 볼 때',s:'지난 걸 못 놓고 있는 중이야',w:'우리에게 필요한 건, 놓았을 때 비로소 사랑받는 경험이야.',c:2},
   {e:'후회',t:'"아까 그 말 하지 말걸" 계속 생각할 때',s:'지나간 일을 되감는 중이야',w:'그때의 나는 당시 최선을 다한 거야.',c:1},
   {e:'의심',t:'"잘했어"라는 말을 듣고도 "진짜 맞나?" 할 때',s:'있는 그대로 못 믿는 중이야',w:'신뢰받아 본 적이 없다고 착각하며 살아서 그래, 잘 찾아봐~',c:1},
   {e:'걱정',t:'아직 오지도 않은 내일 일을 미리 걱정할 때',s:'안 일어난 일과 미리 싸우는 중이야~ 우리 특기지',w:'어떻게 해 보려고 하지 말고 그 걱정과 함께 있어 봐. 스스로 흘러갈 때까지.',c:1},
   {e:'불안',t:'이유 없이 밤에 폰 끄기 싫고 계속 스크롤할 때',s:'왠지 모르게 마음이 불안해, 속이 불편하고',w:'이 불안한 마음은 어디서 시작된 걸까? 그저 묻기만 해 봐. 곧 사라질 거야.',c:1},
   {e:'고민',t:'뭘 먹을지 고르다 결국 원래 먹던 거 먹을 때',s:'이쪽도 저쪽도 못 고르는 중이야',w:'뭘 골라도 그 길 위에서 답을 만들면 돼. 어때? 멋지지 않아?',c:3},
   {e:'쫓음',t:'좋아해 달라고 먼저 계속 연락하고 매달릴 때',s:'사랑받고 싶어서 그(녀)를 쫓아가는 중이야',w:'쫓지 않아도 너를 사랑해 주는 사람은 많아. 그 사람들과 함께하는 게 더 행복한 거야.',c:2},
   {e:'자책',t:'안 된 일을 다 "내 잘못이야"라고 생각할 때',s:'모든 걸 내 탓으로 돌리는 중이야',w:'모든 게 네 탓은 아니야. 있는 그대로의 너로 살아가면 돼.',c:2},
   {e:'위축',t:'여러 명 앞에서 말하려다 그냥 조용히 있을 때',s:'눈치 보며 작아지는 중이네?',w:'작아진 모습도 너고, 다시 펴는 것도 너야. 그런 너와 함께 있어 주면 돼.',c:1},
   {e:'위선',t:'속은 싫은데 "응, 완전 좋아!" 하고 웃을 때',s:'속마음을 숨기고 착한 척하는 중이야',w:'가끔 위선도 필요해. 다만 판단의 기준은 네가 우선이면 돼.',c:3},
   {e:'애씀',t:'잘 보이려고 억지로 일할 때',s:'인정받고 싶어서 자신을 닦달하는 중이야',w:'왜 굳이 너를 증명해 보이려 애쓰는 거지? 그것에 대한 답을 먼저 찾아봐.',c:1},
   {e:'피로',t:'침대에 그냥 쓰러져 있을 때',s:'몸도 마음도 다 닳은 중이야',w:'오늘은 눕는 것만으로도 제 몫을 한 거야. 자신에게 수고했다고 말해 줘.',c:1},
   {e:'무기력',t:'물 마시러 가기도 귀찮아서 그냥 누워 있을 때',s:'아무것도 하기 싫어. 번아웃이야~',w:'멈춘 시간은 고장이 아니라 내일을 위한 움직임이야. 가만히 있어도 돼.',c:3},
   {e:'외로움',t:'사람 많은 데 있는데도 혼자 있는 기분일 때',s:'내 편은 하나도 없는 것 같아',w:'타인과의 연결보다 나 자신과의 연결이 우선이야. 나를 사랑해 줘.',c:1},
   {e:'허무함',t:'열심히 끝냈는데 갑자기 멍하고 텅 빈 기분일 때',s:'다 하고 나니 허전한 마음이야',w:'텅 빈 자리에도 새 숨이 들어올 틈이 생겨. 그 틈을 허락해 봐~ 내 운명이 바뀔걸?',c:3},
   // 25~28: Claude 초안(2026-12-19), 29~30: 사용자(2026-12-19). 30가지 모두 사용자 검토본
   {e:'슬픔',t:'혼자 있다가 이유 없이 눈물이 날 때',s:'마음에 비가 내리는 중이야',w:'울어도 괜찮아. 눈물은 마음이 스스로를 씻어 내는 방법이야.',c:3},
   {e:'우울',t:'며칠째 기분이 가라앉아 아무것도 즐겁지 않을 때',s:'마음이 깊이 가라앉아 있는 중이야',w:'가라앉은 날도 너의 하루야. 창문 한 번 열고 숨 한 번 쉬어 보자. 혼자 버거우면 가까운 사람에게 꼭 말해 줘.',c:1},
   {e:'서러움',t:'아픈데 혼자 약 사러 나갈 때',s:'서러운 마음이 목까지 차오른 중이야',w:'서러운 건 네가 약해서가 아니라 따뜻함이 필요하다는 뜻이야. 오늘은 네가 너를 챙겨 줘.',c:3},
   {e:'기쁨',t:'오래 바라던 일이 드디어 이루어졌을 때',s:'기쁨이 넘쳐흐르는 중이야',w:'지금 이 기쁨을 오롯이 느껴 봐. 좋은 순간도 알아차릴 때 더 오래 남아.',c:1},
   {e:'보상',t:'내가 먼저 챙겨주고 양보했는데, 상대는 당연하게만 여길 때',s:'해준 만큼 돌려받고 싶은 마음이야',w:'상대방을 향한 마음을 나에게 돌려 봐. 그런 나를 먼저 아끼고 사랑해 줘.',c:2},
   {e:'결핍',t:'나만 뒤처진 것 같고 무언가 부족해 보일 때',s:'열등감을 느끼고 있는 중이야',w:'그런 \'나\'일수록 더 함께하고 보살피고 사랑해 줘.',c:3}];

  // 직접 쓰기 낱말 사전 (낱말사전_초안.md, 2026-12-19 사용자 수정본 + 추가 후보 반영)
  // S와 같은 순서. 낱말은 띄어쓰기를 뺀 앞부분. 첫 낱말이 감정 이름이라 2점, 나머지는 1점
  const K=[
   ['짜증','열받','빡치','빡쳐','빡침','신경질','거슬','끼어들','빵빵','새치기','성가시','답답','안풀리','안풀려','풀리지않','꼬여','꼬였','막혀','막혔','킹받','짱나','짱난','어이없','어이가없','기가막','시끄러','층간소음','느려터','렉걸','오래걸','승질','기분나빠','기분나쁘','기분나빴','기분이나빠','기분이나쁘','기분이나빴','기분잡','기분상해','기분상했'],
   ['분노','화나','화가','화났','분해','열불','말끊','끊고','끊어','무시당','무시하','욱하','욱해','폭발','뚜껑','혈압','부들','못참','참을수없','소리지르','싸웠','싸움','갑질','막말','반말','대들'],
   ['원망','때문이야','때문에','탓이야','탓하','미워','밉다','미운','남탓','걔때문','쟤때문','원수','앙심','복수','용서못','용서가안'],
   ['억울','오해','누명','나만혼','몰라줘','몰라주','서운','뒤집어씌','덤터기','독박','나만당','혼났','오해받','해명','잘못도없'],
   ['들뜸','들떠','들뜬','설레','설렘','신나','연락왔','연락이왔','두근두근','붕떠','썸타','썸남','썸녀','고백받','데이트','소개팅','날아갈','기대돼','기대된','월급날','여행가'],
   ['조급','급해','빨리','서둘','초조','못기다','기다리기힘','선택받','들이대','뒤처','언제쯤','아직도','늦었','늦을까','마감','속타','애가타','빨리빨리'],
   ['집착','답장','읽씹','안읽씹','카톡','연락이안','연락안와','들락','계속확인','통제','찾아가','안읽','읽고도','프사','프로필','상태메시지','스토리','염탐','몰래보','전화안받','부재중'],
   ['욕심','장바구니','사고싶','갖고싶','가지고싶','지르','질렀','쇼핑','결제','택배','직구','지름신','할인','세일','품절','한정판','탕진','카드값','할부'],
   ['비교','인스타','부럽','부러워','남들은','다들잘','초라','못났','친구는','누구는','걔는','입사동기','동기는','동기가','동기들','연봉','결혼했','집샀','승진했','잘나가','비해'],
   ['미련','예전사진','옛날','그리워','그립','헤어진','전애인','전남친','전여친','못잊','놓지못','보고싶','첫사랑','옛사랑','추억','그시절','다시만나','돌아가고싶','아쉬워','아쉽'],
   ['후회','말걸','할걸','괜히했','괜히말','되돌리','그때왜','실수','잘못했','왜그랬','이불킥','흑역사','망쳤','놓쳤','아깝'],
   ['의심','진짜맞','믿기지','못믿','믿을수','빈말','진심일까','칭찬','거짓말','속은','속는','놀리는','비꼬','꿍꿍이','확신이안'],
   ['걱정','어떡하','어떻게하지','큰일','망하면','잘못되면','시험','면접','내일','승진','합격','입찰','계약','건강','아파','결과','수술','병원','검사','대출','이자','취업','이직','노후','월세','전세','떨어지면','안되면'],
   ['불안','잠이안','잠안와','못자','스크롤','새벽','가슴이답답','속이불편','고통','두근','심장','불길','쎄해','예감','무서워','겁나','두려','떨려','긴장','공황','숨막혀','숨막히','숨막힌','숨이막','손떨'],
   ['고민','못고르','결정','뭐먹','뭘먹','메뉴','선택장애','갈팡질팡','망설','이랬','저랬','할까','말까','어떡할지','어느쪽','둘중','결정장애','헷갈','모르겠','그만둘까','퇴사할까','살까','갈까'],
   ['쫓음','쫓아','매달','좋아해줘','사랑받고','먼저연락','짝사랑','붙잡','인정','관심받','사랑해줘','질투','차였','거절당','밀당','선톡','나만좋아'],
   ['자책','내잘못','내탓','나때문','한심','바보같','죄책','다내가','내가잘못','쓸모없','무능','민폐','폐끼','실망시','내가못나'],
   ['위축','눈치','작아지','쭈글','주눅','소심','발표','말못하','부끄','기죽','자신없','쫄려','쫄았','낯가','어색','창피','망신','목소리가작'],
   ['위선','착한척','웃는척','괜찮은척','좋은척','싫은데','거절못','맞춰주','맞춰줘','억지웃음','가면쓰','가면을','연기하','거절을못','비위','아부','맞장구','속으론','겉으론'],
   ['애씀','애써','잘보이','인정받','억지로','버티','무리하','증명','완벽','야근','밤샘','철야','쉴틈','쉬지못','혹사','과로','잘해야','갓생'],
   ['피로','피곤','지쳐','지친','녹초','쓰러','졸려','기운없','몸이무거','몸살','잠못잤','기진맥진','방전','체력','퇴근','월요일','눈이감'],
   ['무기력','귀찮','하기싫','아무것도','번아웃','의욕','누워만','다싫','손에안잡','귀차니즘','늘어져','재미없','노잼','침대밖'],
   ['외로','혼자','쓸쓸','내편','아무도','고독','소외','친구없','아무도없','고립','따돌','혼밥','혼술','생일인데','연락올사람'],
   ['허무','허전','텅빈','공허','멍해','멍하','끝나고나니','의미없','허탈','현타','뭐하나싶','덧없','보람없','헛수고','다끝났'],
   ['슬픔','슬퍼','슬프','눈물','울고싶','울었','울컥','엉엉','펑펑','눈시울','먹먹'],
   ['우울','가라앉','축처','축쳐','처져','울적','기분이바닥','다운돼','꿀꿀'],
   ['서러움','서러워','서럽','서러운','서글','혼자아파','아무도안챙','챙겨주는사람'],
   ['기쁨','기뻐','기쁘','기쁜','행복','합격했','붙었','성공했','해냈','이뤘','이루어졌','뿌듯','고마워','감사'],
   ['보상','보상심리','준만큼','해준만큼','본전','아까워','손해','당연하게','갚아','되돌려','기대','서운해','챙겨줬는데','나만손해','생색','기브앤테이크'],
   ['결핍','부족','모자라','빈자리','목말라','채워지지','굶주','나만없','갈증','결여','채우고싶','허기','헛헛','자격지심','자존감','학벌','가난','열등감','뒤처진','뒤쳐진']];
  // 마음이 아주 힘든 글: 카드를 돌리지 않고 차분한 글만 보여 줌 (2026-12-19 사용자: 제안 문구만, 상담 전화 안내 없음)
  const HARD=['죽고싶','죽어버리','자살','사라지고싶','없어지고싶','살기싫','끝내고싶','자해','살고싶지않','죽는게나','죽었으면','뛰어내리','유서','세상떠나고싶','그만살'];
  const HARD_MSG='많이 힘들었겠어요. 이 마음은 혼자 견디지 않아도 돼요. 믿을 수 있는 사람에게 지금 이 마음을 꼭 이야기해 주세요.';
  const BACK='<div class="fan3" aria-hidden="true"><img src="assets/step1.png" alt=""><img src="assets/step2.png" alt=""><img src="assets/step3.png" alt=""><span class="mark">?</span></div><p>상황을 고르거나 마음을 적으면<br>세 장 가운데 한 장이 와요</p>';

  // 글 → 상황 번호. 띄어쓰기를 빼고, 낱말 바로 앞 '안' / 바로 뒤 '없'·'안'은 부정으로 보고 뺀다
  function match(text){
    const s=text.replace(/\s+/g,'');
    if(HARD.some(w=>s.includes(w)))return {hard:true};
    let best=null;
    K.forEach((ws,i)=>{
      let score=0,long=0;
      ws.forEach((w,j)=>{
        let from=0,idx,ok=false;
        while((idx=s.indexOf(w,from))!==-1){
          const b=s[idx-1],a=s[idx+w.length];
          if(b!=='안'&&a!=='없'&&a!=='안'){ok=true;break;}
          from=idx+1;
        }
        if(ok){score+=j===0?2:1;long=Math.max(long,w.length);}
      });
      if(score&&(!best||score>best.score||(score===best.score&&long>best.long)))best={i,score,long};
    });
    return best;
  }

  const face=$('tface'),reading=$('reading'),stage=$('stage'),tcard=stage.querySelector('.tcard');
  const combo=$('combo'),feel=$('feel');
  const still=matchMedia('(prefers-reduced-motion: reduce)');
  const phone=matchMedia('(max-width:860px)');
  let cur=null,timer=null,run=0;

  // 카드 앞면 그리기 (그림 안에 카드 이름과 풀이 글이 이미 들어 있어서 글자를 따로 쓰지 않는다)
  function draw(n,cls){
    const c=C[n];
    face.className='tface k'+n+(cls?' '+cls:'');
    face.innerHTML='<span class="tag">'+c.tag+'</span><img src="assets/step'+n+'.png" alt="'+c.n+' 카드: '+c.d+'">';
  }
  // 세 장이 빠르게 돌다가 점점 느려지며 고른 카드에서 멈춤
  function spin(target,done){
    clearTimeout(timer);const me=++run;
    if(still.matches){draw(target,'');done();return;}
    const gaps=[70,70,75,80,90,105,125,150,185,230];
    let n=((target-2)%3+3)%3+1,k=0; // 열 번 돌고 나서 바로 다음 장이 고른 카드가 되도록
    (function step(){
      if(me!==run)return;
      if(k===gaps.length){draw(target,'land');done();return;}
      face.style.setProperty('--d',gaps[k]+'ms');
      draw(n,'');void face.offsetWidth;face.classList.add('spin');
      n=n%3+1;timer=setTimeout(step,gaps[k]);k++;
    })();
  }
  // 결과 아래 순례 코스 한 줄 (2026-12-20). 코스 자료는 tour-data.js. 우울·힘든 글·안 걸린 글에는 붙이지 않음
  const TOUR_SKIP=['우울'];
  function tourLine(e){
    const el=$('rTour');if(!el)return;el.hidden=true;el.textContent='';
    const T=window.TOUR||[];if(!e||TOUR_SKIP.includes(e))return;
    const c=T.find(x=>(x.moods||[]).includes(e));if(!c)return;
    const W='일월화수목금토',now=new Date();
    const open=d=>c.wdays&&c.wdays.length?c.wdays.includes(d.getDay()):(d.getDate()!==31&&c.days.includes(d.getDate()%10||10));
    let when='';for(let i=0;i<14;i++){const d=new Date(now.getFullYear(),now.getMonth(),now.getDate()+i);
      if(open(d)){when=i===0?'오늘':(d.getMonth()+1)+'월 '+d.getDate()+'일('+W[d.getDay()]+')';break;}}
    const k=document.createElement('span');k.className='tl-k';k.textContent='이런 마음일 땐, 가 보기';
    const t=document.createElement('span');t.textContent=(c.n.startsWith(c.r)?c.n:c.r+' '+c.n)+(c.why?' · '+c.why:'')+(when?'. 다음 장날은 '+when+(c.night?' 저녁':'')+'이에요. ':'. ');
    const a=document.createElement('a');a.href='tour.html#'+c.id;a.textContent='코스 보기 →';
    el.append(k,t,a);el.hidden=false;
  }
  // 결과 아래 물어보기 한 줄 (2026-12-20). 순례 한 줄과 같은 조건: 우울·힘든 글·안 걸린 글에는 붙이지 않음
  function askLine(e){
    const el=$('rAsk');if(!el)return;
    el.hidden=!e||TOUR_SKIP.includes(e);
  }
  // 결과 보여 주기. r = {c, sit, state, word, alt, hard, e}
  function reveal(r){
    reading.classList.remove('show');tcard.hidden=false;
    if(phone.matches)stage.scrollIntoView({behavior:still.matches?'auto':'smooth',block:'start'});
    const fill=()=>{
      $('rSit').textContent=r.sit||'';$('rSit').hidden=!r.sit;
      $('rState').textContent=r.state;
      $('rWordLine').hidden=!r.word;$('rWord').textContent=r.word||'';
      $('rGo').hidden=!!r.hard;$('rShare').hidden=!!r.hard;$('rAlt').hidden=!r.alt;if($('rMed'))$('rMed').hidden=!!r.hard;
      if(!r.hard){$('rGo').textContent=C[r.c].tag+' 해 보기 →';$('rGo').href='try.html#step'+r.c;}
      tourLine(r.hard?null:r.e);askLine(r.hard?null:r.e);
      void reading.offsetWidth;reading.classList.add('show');
    };
    if(r.hard){clearTimeout(timer);run++;tcard.hidden=true;fill();return;}
    spin(r.c,fill);
  }

  // ── 골라 보기: 누르면 24개가 한 번에 펼쳐지는 목록 ──
  const opts=[];
  S.forEach((p,i)=>{
    const li=document.createElement('li');
    li.className='sit';li.id='opt'+i;li.setAttribute('role','option');li.setAttribute('aria-selected','false');li.tabIndex=-1;
    li.innerHTML='<span class="emo"></span><span class="txt"></span>';
    li.querySelector('.emo').textContent=p.e;li.querySelector('.txt').textContent=p.t;
    li.onclick=()=>pick(i);
    list.appendChild(li);opts.push(li);
  });
  function openList(on,focusIdx){
    list.hidden=!on;combo.setAttribute('aria-expanded',on);
    if(on){const k=focusIdx!=null?focusIdx:Math.max(0,opts.findIndex(o=>o.getAttribute('aria-selected')==='true'));opts[k].focus();}
  }
  function pick(i){
    const p=S[i];
    opts.forEach(o=>o.setAttribute('aria-selected','false'));opts[i].setAttribute('aria-selected','true');
    $('comboEmo').textContent=p.e;$('comboEmo').hidden=false;$('comboText').textContent=p.t;
    openList(false);if(!phone.matches)combo.focus();
    cur={s:p.s,c:p.c,e:p.e,t:p.t,w:p.w};
    reveal({c:p.c,sit:p.t+' · '+p.e,state:p.s,word:p.w,e:p.e});
  }
  combo.onclick=()=>openList(list.hidden);
  combo.addEventListener('keydown',e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();openList(true);}});
  list.addEventListener('keydown',e=>{
    const k=opts.indexOf(document.activeElement);if(k<0)return;
    const go=n=>{e.preventDefault();opts[(n+opts.length)%opts.length].focus();};
    if(e.key==='ArrowDown')go(k+1);else if(e.key==='ArrowUp')go(k-1);
    else if(e.key==='Home')go(0);else if(e.key==='End')go(opts.length-1);
    else if(e.key==='Enter'||e.key===' '){e.preventDefault();pick(k);}
    else if(e.key==='Escape'){e.preventDefault();openList(false);combo.focus();}
  });

  // ── 직접 쓰기 ──
  function readFeel(){
    const v=feel.value.trim();
    if(!v){toast('한 줄만 적어 주세요.');feel.focus();return;}
    const m=match(v);
    if(m&&m.hard){cur=null;reveal({hard:true,state:HARD_MSG});return;}
    if(!m){cur={s:'알아차리고 적어 본 것만으로 벌써 한 걸음이에요.',c:1,e:'알아차림',t:'',w:''};
      reveal({c:1,state:'알아차리고 적어 본 것만으로 벌써 한 걸음이에요.',word:'비슷한 상황을 골라 볼까요?',alt:true});return;}
    const p=S[m.i];cur={s:p.s,c:p.c,e:p.e,t:p.t,w:p.w};
    reveal({c:p.c,sit:'내 글에서 찾은 마음: '+p.e+' · '+p.t,state:p.s,word:p.w,e:p.e});
  }
  $('feelGo').onclick=readFeel;
  feel.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();readFeel();}});

  // ── 탭 ──
  const tabs=[$('tabPick'),$('tabWrite')],panels=[$('panelPick'),$('panelWrite')];
  function setTab(k,focus){
    tabs.forEach((t,j)=>{t.setAttribute('aria-selected',j===k);t.tabIndex=j===k?0:-1;panels[j].hidden=j!==k;});
    if(focus)tabs[k].focus();
  }
  tabs.forEach((t,j)=>{
    t.onclick=()=>setTab(j);
    t.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();setTab(1-j,true);}});
  });
  $('rAlt').onclick=()=>{setTab(0);document.getElementById('pick').scrollIntoView({behavior:still.matches?'auto':'smooth'});openList(true);};

  // 메인: 오늘의 한마디 (2026-12-20). 날짜로 30장 가운데 하나를 고름(저장 없음). 우울 카드는 빼고
  const tw=$('todayWord');
  if(tw){
    const pool=S.map((p,i)=>i).filter(i=>S[i].e!=='우울'),d=new Date();
    const i=pool[Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5)%pool.length];
    $('twW').textContent=S[i].w;$('twE').textContent=S[i].e;tw.hidden=false;
    $('twPick').onclick=()=>{setTab(0);$('pick').scrollIntoView({behavior:still.matches?'auto':'smooth',block:'start'});pick(i);};
  }

  // 답하기 쪽: 감정 카드 30장 모아 보기 (2026-12-20). 누르면 위 카드에서 그 카드를 뽑음
  const wall=$('cardWall');
  if(wall){
    [1,2,3].forEach(n=>{
      const g=document.createElement('div');g.className='wall-g k'+n;
      const h=document.createElement('h3');h.innerHTML='<span class="tag"></span> <span class="nm"></span> <small></small>';
      h.querySelector('.tag').textContent=C[n].tag;h.querySelector('.nm').textContent=C[n].n;h.querySelector('small').textContent=C[n].d;
      const ul=document.createElement('ul');
      S.forEach((p,i)=>{if(p.c!==n)return;
        const li=document.createElement('li'),b=document.createElement('button');b.type='button';
        b.innerHTML='<b></b><span></span>';b.querySelector('b').textContent=p.e;b.querySelector('span').textContent=p.t;
        b.setAttribute('aria-label',p.e+' 카드 뽑기: '+p.t);
        b.onclick=()=>{setTab(0);if(!phone.matches)$('pick').scrollIntoView({behavior:still.matches?'auto':'smooth',block:'start'});pick(i);};
        li.appendChild(b);ul.appendChild(li);});
      g.append(h,ul);wall.appendChild(g);
    });
  }

  // 감정 카드 이미지 받기 (주소 복사 대신, 2026-12-20)
  const BG={1:'#E9F3EB',2:'#F4F4DC',3:'#FCECE4'},AC={1:'#3A68A8',2:'#667D52',3:'#D45A24'};
  $('rShare').onclick=()=>{
    if(!cur)return;
    window.MOHAE.downloadCard({file:'지금머해_감정카드_'+cur.e+'.png',bg:BG[cur.c],accent:AC[cur.c],
      kicker:'지금머해? 감정 카드 · '+C[cur.c].tag+' '+C[cur.c].n,img:'assets/step'+cur.c+'.png',
      title:cur.e,sub:cur.t,titleSize:96,date:(d=>d.getFullYear()+'. '+(d.getMonth()+1)+'. '+d.getDate()+'.')(new Date()),
      // 지금 상태는 차분하게, 모해의 한마디는 주황 이름표 + 굵게 (2026-12-22)
      blocks:[{label:'지금 상태',text:cur.s,dim:true}].concat(cur.w?[{label:'모해의 한마디',text:cur.w,big:true,color:'#D45A24'}]:[])});
  };
  $('rReset').onclick=()=>{
    clearTimeout(timer);run++;reading.classList.remove('show');cur=null;tcard.hidden=false;tourLine(null);askLine(null);
    face.className='tface back';face.innerHTML=BACK;
    opts.forEach(o=>o.setAttribute('aria-selected','false'));
    $('comboEmo').hidden=true;$('comboText').textContent='상황 고르기';
    if(!panels[0].hidden)combo.focus();else{feel.value='';feel.focus();}
  };
}
})();
