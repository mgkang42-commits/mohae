// 지금머해? 순례 투어: 오늘의 장날 · 장날/마음으로 고르기 · 코스 자세히
// 자료는 tour-data.js(window.TOUR, 순례코스_검토표.csv에서 자동 생성). 날짜는 방문자 기기 시계로만 계산하고 아무것도 저장하지 않는다.
(function(){
const T=window.TOUR||[];if(!T.length)return;
const $=id=>document.getElementById(id);
const WD='일월화수목금토';
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const COLORS=['t1','t2','t3','t4'];
const page=document.body.dataset.page==='tour'?'':'tour.html';

const opensOn=(c,d)=>{
 if(c.wdays&&c.wdays.length)return c.wdays.includes(d.getDay());
 const n=d.getDate();if(n===31)return false; // 31일은 장마다 달라 넣지 않음
 const k=n%10===0?10:n%10;return c.days.includes(k);
};
const dayLbl=c=>c.wdays&&c.wdays.length?c.wdays.map(w=>WD[w]).join('·')+(c.night?' 저녁':''):c.days.join('·')+'일';
const md=d=>(d.getMonth()+1)+'월 '+d.getDate()+'일('+WD[d.getDay()]+')';
const after=d0=>{for(let i=1;i<14;i++){const d=new Date(d0.getFullYear(),d0.getMonth(),d0.getDate()+i);const l=T.filter(c=>opensOn(c,d));if(l.length)return[d,l];}return[d0,[]];};

function card(c,o={}){
 return `<a class="tcard-s" data-c="${c.id}" href="${page}#${c.id}">
  <span class="tday${c.night?' night':''}">${esc(dayLbl(c))}</span>
  <span class="tname">${esc(c.n)}</span><span class="treg">${esc(c.r)}</span>
  ${o.mood!==false&&c.moods.length?`<span class="tmood">이런 마음에 · ${esc(c.moods.join(' · '))}</span>`:''}
  <span class="tgo">코스 자세히 →</span></a>`;
}

// 오늘의 장날 (메인·순례 쪽 공통)
const box=$('todayMarket');
if(box){
 const now=new Date();const today=T.filter(c=>opensOn(c,now));
 let base=now,shown=today,title;
 if(today.length)title=`오늘은 ${md(now)},<br><em>${esc(today.map(c=>c.n).join(' · '))}</em>이 열려요`;
 else{const[d1,l1]=after(now);base=d1;shown=l1;title=`오늘은 ${md(now)}, 장이 쉬는 날.<br>다음 장날은 <em>${md(d1)}</em>이에요`;}
 const[nx,nl]=after(base);
 box.querySelector('.tm-title').innerHTML=title;
 box.querySelector('.tm-row').innerHTML=shown.slice(0,2).map(c=>card(c,{mood:false})).join('')+
  `<a class="tcard-s next" href="${page}#pickTour"><span class="tday">그다음 장날</span><span class="tname">${md(nx)}</span><span class="troute">${esc(nl.map(c=>c.n).join(', '))}</span><span class="tgo">코스 고르기 →</span></a>`;
}

// 메인: 순례 코스 카드 (코스가 주인공, 장날은 작은 이름표). 가까운 장날 순으로 세 개
const mt=$('mainTour');
if(mt){
 const now=new Date();
 const next=c=>{for(let i=0;i<14;i++){const d=new Date(now.getFullYear(),now.getMonth(),now.getDate()+i);if(opensOn(c,d))return[i,d];}return[99,null];};
 const r=T.map(c=>[c,...next(c)]).sort((a,b)=>a[1]-b[1]).slice(0,3);
 mt.innerHTML=r.map(([c,i,d])=>`<a class="tcard-s course" href="tour.html#${c.id}">
  <span class="treg">${esc(c.r)} · ${esc(c.n)}</span>
  <span class="tname">${esc(c.why)}</span>
  ${c.moods.length?`<span class="tmood">이런 마음에 · ${esc(c.moods.join(' · '))}</span>`:''}
  <span class="tday${c.night?' night':''}">${d?(i===0?'오늘 장날':'다음 장날 '+md(d)):esc(dayLbl(c))}</span>
  <span class="tgo">코스 자세히 →</span></a>`).join('');
}

// 순례 쪽: 장날 / 마음으로 고르기
const list=$('tourList');
if(list){
 const sub=$('tourSub'),ans=$('tourAns');
 const tabs=[$('tabDay'),$('tabMood')];
 const groups=[['all','전체'],['1','1·6일'],['2','2·7일'],['3','3·8일'],['4','4·9일'],['5','5·10일'],['wk','주말 저녁']]
  .filter(([k])=>k==='all'||T.some(c=>k==='wk'?c.wdays&&c.wdays.length:c.days.includes(+k)));
 const moods=[...new Set(T.flatMap(c=>c.moods))].sort((a,b)=>a.localeCompare(b,'ko'));
 let mode='day';
 function chips(items,sel){sub.innerHTML=items.map(([k,l])=>`<button class="chip" type="button" data-k="${esc(k)}" aria-pressed="${k===sel}">${esc(l)}</button>`).join('');}
 function showDay(k){chips(groups,k);ans.hidden=true;
  const r=T.filter(c=>k==='all'||(k==='wk'?c.wdays&&c.wdays.length:c.days.includes(+k)));
  list.innerHTML=r.map(c=>card(c)).join('');}
 function showMood(k){chips(moods.map(m=>[m,m]),k);
  if(!k){ans.hidden=false;ans.innerHTML='<p>지금 마음에 가까운 걸 하나 눌러 보세요. 그 마음에 맞는 길을 권해 드려요.</p>';list.innerHTML='';return;}
  const c=T.find(x=>x.moods.includes(k));ans.hidden=false;
  ans.innerHTML=`<div class="kicker hand">${esc(k)}인 날엔</div><h3>${esc(c.r)} · ${esc(c.n)}</h3><p>${esc(c.why)}. 장날은 ${esc(dayLbl(c))}이에요.</p>`;
  list.innerHTML=card(c);}
 function setTab(m,focus){mode=m;tabs.forEach(t=>{const on=t.dataset.mode===m;t.setAttribute('aria-selected',on);t.tabIndex=on?0:-1;if(on&&focus)t.focus();});
  m==='day'?showDay('all'):showMood('');}
 tabs.forEach((t,i)=>{t.addEventListener('click',()=>setTab(t.dataset.mode));
  t.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();setTab(tabs[(i+1)%2].dataset.mode,true);}});});
 sub.addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(!b)return;mode==='day'?showDay(b.dataset.k):showMood(b.dataset.k);});
 setTab('day');
}

// 순례 쪽: 코스 자세히
const det=$('tourDetail');
if(det){
 const BR={'신계리마애여래좌상':'신계리|마애여래|좌상','동상·대아저수지':'동상·|대아저수지','웅포곰개나루':'웅포|곰개나루','여원치마애불':'여원치|마애불','김제전통시장':'김제|전통시장','운일암반일암':'운일암|반일암','백련사(셔틀버스 이용)':'백련사|(셔틀버스|이용)','남고사(억경대)':'남고사|(억경대)','위봉사(태조암)':'위봉사|(태조암)','구봉산(조망)':'구봉산|(조망)','화심두부마을':'화심|두부마을','천황사 전나무숲':'천황사|전나무숲'};
 const brk=x=>esc(BR[x]||x).replace(/\|/g,'<wbr>');
 const STEP=['한 걸음 · 지금머해?','두 걸음 · 내비둬','세 걸음 · 다잘될거야'];
 det.innerHTML=T.map((c,i)=>{
  const big=c.wdays&&c.wdays.length?c.wdays.map(w=>WD[w]).join(' · '):c.days.join(' · ');
  const ph=c.photos||[],p0=Math.max(0,ph.findIndex(q=>q.first));
  const art=ph.length?`<div class="tgal"><div class="tgal-main"><img src="assets/tour/${esc(ph[p0].f)}" alt="${esc(ph[p0].n)} 풍경" loading="lazy"><span>${esc(ph[p0].n)}</span></div>${ph.some(q=>q.say)?`<p class="tgal-say" aria-live="polite">${esc(ph[p0].say||'')}</p>`:''}
    <div class="tgal-row" role="group" aria-label="${esc(c.r)} 코스 사진 고르기">${ph.map((q,j)=>`<button type="button" data-ph="${j}" aria-pressed="${j===p0}"><img src="assets/tour/${esc(q.f.replace(/\.jpg$/,'-s.jpg'))}" alt="" loading="lazy">${esc(q.n)}</button>`).join('')}</div></div>`
   :c.photo?`<div class="tphoto has"><img src="assets/tour/${esc(c.photo)}" alt="${esc(c.n)} 풍경" loading="lazy"></div>`
   :`<div class="tphoto ${COLORS[i%4]}"><span class="big">${esc(big)}</span><span class="gm sub">${esc(c.n)}</span></div>`;
  const steps=c.m.map((m,j)=>m?`<li class="ts ts${j+1}"><b>${STEP[j]}</b>${esc(m)}</li>`:'').join('');
  const map='https://map.kakao.com/link/search/'+encodeURIComponent(c.n.replace(/\(.*?\)/g,'').trim());
  return `<article class="tdetail anchor" id="${c.id}">
   ${art}
   <div>
    <div class="kicker hand">${esc(c.r)}</div>
    <h3>${esc(c.why||c.n)}</h3>
    <ol class="tway" aria-label="코스. 누르면 사진이 바뀌어요">${c.route.map((x,k)=>`<li><button type="button" data-stop="${esc(x)}" aria-pressed="${x===(ph.length?ph[p0].n:c.photo?c.mk:'')}"${x===c.mk?' class="mk"':''}><i aria-hidden="true"></i><span>${brk(x)}</span></button>${c.km&&c.km[k]?`<em>${c.km[k]}km</em>`:''}</li>`).join('')}</ol>
    ${steps?`<ol class="tsteps">${steps}</ol>`:''}
    <dl class="tmeta">
     <dt>장날</dt><dd>${esc(c.dayText||dayLbl(c))}</dd>
     ${c.food?`<dt>먹거리</dt><dd>${esc(c.food)}</dd>`:''}
     ${c.more.length?`<dt>더 가 볼 곳</dt><dd>${esc(c.more.join(', '))}</dd>`:''}
     ${c.moods.length?`<dt>이런 마음에</dt><dd>${esc(c.moods.join(' · '))}</dd>`:''}
    </dl>
    <div class="btns"><a class="btn btn-primary" href="${map}" target="_blank" rel="noopener">지도에서 보기</a><button class="btn btn-ghost" type="button" data-dl="${c.id}">코스 카드 받기</button><a class="btn btn-text" href="#pickTour">다른 코스 고르기</a></div>
   </div></article>`;}).join('');
 // 사진 띠가 있는 코스 카드 (2026-12-25, 시안\코스카드_사진띠_시안.html). 사진이 없는 코스는 site.js의 글 카드로 나옴
 // FY: 사진을 띠에 맞춰 자를 때 위아래 자리(0 맨 위 ~ 1 맨 아래)
 const FY={'iksan-hamra.jpg':.3,'iksan-seongdang.jpg':.5,'gunsan-balsan.jpg':.9,'gunsan-daeya.jpg':.5,'gunsan-impi.jpg':.3,'gunsan-iyeopsa.jpg':.15,'gunsan-ungpo.jpg':.3,'gimje.jpg':.1,'inwol.jpg':.35,'jinan.jpg':.5};
 const courseCard=(c,q)=>async({loadImg,roundRect,wrapText})=>{
  await Promise.all(['700 40px GmarketSans','500 40px GmarketSans','400 40px Pretendard','700 40px Pretendard'].map(f=>document.fonts.load(f,'가').catch(()=>{})));
  // 더블클릭으로 연 파일에서는 사진을 그대로 쓰면 저장이 막혀 글자로 담은 그림을 씀
  if(location.protocol==='file:'&&!window.TOUR_IMG)await new Promise(r=>{const s=document.createElement('script');s.src='assets/tour-img.js';s.onload=s.onerror=r;document.head.appendChild(s);});
  const[img,logo]=await Promise.all([loadImg((window.TOUR_IMG||{})[q.f]||'assets/tour/'+q.f),loadImg('assets/logo.png')]);if(!img||!logo)throw new Error('photo');
  const W=1080,H=1350,NAVY='#2C3474',GRAY='#5A6070',cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d');
  const pill=(a,b,w,h,col)=>{roundRect(x,a,b,w,h,h/2);x.fillStyle=col;x.fill();};
  // 줄 수는 그대로 두고 폭을 줄여 줄 길이를 고르게
  const bal=(t,m)=>{const n=wrapText(x,t,m).length;let w=m;while(w>200&&wrapText(x,t,w-10).length===n)w-=10;return wrapText(x,t,w);};
  x.fillStyle='#F4F4DC';x.fillRect(0,0,W,H);
  x.save();roundRect(x,56,56,968,1238,48);x.fillStyle='#fff';x.fill();x.clip();
  const bh=400,vis=img.width*bh/968,fy=q.f in FY?FY[q.f]:.6;x.drawImage(img,0,(img.height-vis)*fy,img.width,vis,56,56,968,bh);x.restore();
  x.textBaseline='alphabetic';x.textAlign='left';
  x.font='700 30px Pretendard';pill(86,374,x.measureText(q.n).width+52,56,'#fff');x.fillStyle=NAVY;x.fillText(q.n,112,413);
  x.fillStyle='#667D52';x.font='500 30px GmarketSans';x.fillText('나와의 여행 · '+c.r,110,520);
  x.fillStyle=NAVY;x.font='700 66px GmarketSans';x.fillText(c.n,110,600);
  x.font='700 30px GmarketSans';const d='장날 '+(c.dayText||dayLbl(c)),dw=x.measureText(d).width+48;pill(970-dw,548,dw,60,NAVY);x.fillStyle='#fff';x.fillText(d,970-dw+24,589);
  let y=612;x.fillStyle=GRAY;x.font='400 31px Pretendard';wrapText(x,c.why,860).forEach(l=>{y+=42;x.fillText(l,110,y);});
  // 코스: 장터는 주황 둥근 바탕
  x.font='700 34px Pretendard';y+=70;let a=110;
  c.route.forEach((r,i)=>{const mk=r===c.mk,p=mk?18:0,w=x.measureText(r).width+p*2,ar=i<c.route.length-1?92:0;
   if(a>110&&a+w+ar>982){a=110;y+=58;}
   if(mk)pill(a,y-36,w,50,'#D45A24');x.fillStyle=mk?'#fff':NAVY;x.fillText(r,a+p,y);a+=w;
   if(ar){const m=a+ar/2;x.save();x.textAlign='center';x.fillStyle=GRAY;x.font='500 23px Pretendard';if(c.km&&c.km[i])x.fillText(c.km[i]+'km',m,y-17);x.strokeStyle='#9DB089';x.lineWidth=3;x.lineCap='round';x.lineJoin='round';x.beginPath();x.moveTo(a+14,y-5);x.lineTo(a+ar-14,y-5);x.moveTo(a+ar-22,y-12);x.lineTo(a+ar-14,y-5);x.lineTo(a+ar-22,y+2);x.stroke();x.restore();a+=ar;}});
  // 세 걸음 미션
  y+=34;const N=['한 걸음','두 걸음','세 걸음'],BG=['#E9F3EB','#F4F4DC','#FCECE4'],FG=[NAVY,'#667D52','#A2463A'];
  c.m.forEach((m,j)=>{if(!m)return;x.font='400 31px Pretendard';const L=bal(m,690),h=L.length*42+28;
   roundRect(x,96,y,888,h,22);x.fillStyle=BG[j];x.fill();x.fillStyle=FG[j];x.font='700 28px GmarketSans';x.fillText(N[j],122,y+h/2+10);
   x.fillStyle='#222638';x.font='400 31px Pretendard';L.forEach((l,i)=>x.fillText(l,264,y+45+i*42));y+=h+12;});
  cv.dataset.end=Math.round(y);
  x.drawImage(logo,110,1212,logo.width*50/logo.height,50);
  x.textAlign='right';x.fillStyle=GRAY;x.font='500 28px GmarketSans';x.fillText('mohae.me',970,1250);
  return cv;
 };
 // 순례 코스 카드 이미지 받기 (2026-12-20)
 det.addEventListener('click',e=>{
  const b=e.target.closest('[data-dl]');if(!b||!window.MOHAE)return;
  const c=T.find(x=>x.id===b.dataset.dl);if(!c)return;
  // 보고 있던 사진이 카드의 대표 사진
  const on=b.closest('.tdetail').querySelector('[data-ph][aria-pressed=true]'),q=on?c.photos[+on.dataset.ph]:(c.photos||[]).length?c.photos.find(z=>z.first)||c.photos[0]:c.photo?{n:c.mk||c.n,f:c.photo}:null;
  const STEPN=['한 걸음','두 걸음','세 걸음'];
  window.MOHAE.downloadCard({draw:q&&courseCard(c,q),file:'지금머해_나와의여행_'+c.r+'_'+c.n.replace(/[()\s]/g,'')+'.png',bg:'#F4F4DC',accent:'#667D52',
   kicker:'나와의 여행 · '+c.r,title:c.n,sub:c.why,titleSize:72,
   blocks:[{label:'코스',text:c.route.map((n,i)=>i<c.route.length-1?n+(c.km&&c.km[i]?' ─'+c.km[i]+'km→':' →'):n).join(' '),big:true}]
    .concat(c.m.map((m,j)=>m?{label:STEPN[j]+' 미션',text:m}:null).filter(Boolean))
    .concat([{label:'장날',text:c.dayText||dayLbl(c)}])});
 });
 // 자세히가 그려진 뒤 #주소 자리 맞춤
 // 코스의 점이나 작은 사진을 누르면 큰 사진이 바뀐다. 사진이 없는 곳은 이름판이 나온다
 const show=(art,n)=>{const c=T.find(x=>x.id===art.id),ph=c.photos||[],j=ph.findIndex(q=>q.n===n),q=ph[j];
  art.querySelectorAll('[data-stop]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.stop===n));
  if(ph.length){const m=art.querySelector('.tgal-main'),i=m.querySelector('img');m.classList.toggle('none',!q);if(q){i.src='assets/tour/'+q.f;i.alt=q.n+' 풍경';}m.querySelector('span').textContent=n;
   const p=art.querySelector('.tgal-say');if(p)p.textContent=q?q.say||'':'사진 준비 중이에요.';
   art.querySelectorAll('[data-ph]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.ph===j));return;}
  const m=art.querySelector('.tphoto');if(!m._o)m._o=[m.className,m.innerHTML];
  if(n===c.mk){m.className=m._o[0];m.innerHTML=m._o[1];}
  else{m.className='tphoto t'+(c.route.indexOf(n)%4+1);m.innerHTML='<span class="gm sub">'+esc(n)+'</span><span>사진 준비 중이에요.</span>';}};
 det.addEventListener('click',e=>{const b=e.target.closest('[data-stop],[data-ph]');if(!b)return;const art=b.closest('.tdetail');
  show(art,b.dataset.stop||T.find(x=>x.id===art.id).photos[+b.dataset.ph].n);
  // 휴대폰: 큰 사진이 메뉴 뒤로 올라가 있으면 다시 보이게
  const m=art.querySelector('.tgal-main,.tphoto');if(m.getBoundingClientRect().top<60)m.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});});
 // 한 번에 한 코스만 보인다. 처음에는 가장 가까운 장날의 코스
 const near=()=>{const n=new Date();for(let i=0;i<14;i++){const d=new Date(n.getFullYear(),n.getMonth(),n.getDate()+i),c=T.find(c=>opensOn(c,d));if(c)return c.id;}return T[0].id;};
 let cur='';
 const mark=()=>document.querySelectorAll('#tourList [data-c]').forEach(a=>a.dataset.c===cur?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'));
 const pick=(id,go)=>{cur=id;det.querySelectorAll('.tdetail').forEach(a=>a.hidden=a.id!==id);mark();if(go)$(id).scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});};
 new MutationObserver(mark).observe($('tourList'),{childList:true});
 document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(!a)return;const id=a.getAttribute('href').slice(1);if(!$(id))return;e.preventDefault();
  if(T.some(c=>c.id===id))pick(id,true);else $(id).scrollIntoView({behavior:'smooth'});});
 const h=decodeURIComponent(location.hash.slice(1)),hit=T.some(c=>c.id===h);pick(hit?h:near(),false);if(h&&$(h))setTimeout(()=>$(h).scrollIntoView(),0);
}
})();

// 영상: 누르면 재생. 파일을 더블클릭해 연 경우에는 유튜브가 재생을 막아 새 창으로 엶
{const tvb=document.querySelector('.tv-play');if(tvb)tvb.onclick=()=>{const v=document.getElementById('tv'),id=v.dataset.yt;
 if(location.protocol==='file:'){window.open('https://www.youtube.com/watch?v='+id,'_blank','noopener');return;}
 const f=document.createElement('iframe');f.src='https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1&rel=0&playsinline=1';f.title='지금머해? 순례길 영상';f.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';f.referrerPolicy='strict-origin-when-cross-origin';f.allowFullscreen=true;v.replaceChildren(f);f.focus();};}
