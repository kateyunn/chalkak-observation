const ANIMALS=[["rabbit","🐰","#F9C6D3"],["lion","🦁","#FCE29A"],["bear","🐻","#E3C7A8"],["cat","🐱","#FFD6B0"],["dog","🐶","#E8D5B7"],["panda","🐼","#D9E2EC"],["frog","🐸","#C5E8B7"],["penguin","🐧","#BFE3F2"],["fox","🦊","#FFC9A3"],["koala","🐨","#D4D9E0"],["tiger","🐯","#FFE08A"],["pig","🐷","#FFCAD4"],["monkey","🐵","#EAD1B0"],["chick","🐥","#FFF0A0"],["whale","🐳","#B8DDF5"],["owl","🦉","#D8C8E8"]];
const AREAS=["신체운동·건강","의사소통","사회관계","예술경험","자연탐구"];
const UID="demo-teacher";
const A=k=>ANIMALS.find(a=>a[0]===k)||ANIMALS[0];
const $=s=>document.querySelector(s), app=$("#app");
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const hhmm=t=>new Date(t).toLocaleTimeString("ko-KR",{hour:"2-digit",minute:"2-digit",hour12:false});
const ymd=t=>{const d=new Date(t);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};

/* ---------- 데이터 계층 (Firebase로 바꿀 때 이 부분만 교체) ---------- */
const idb=new Promise((res,rej)=>{const r=indexedDB.open("chalkak",1);r.onupgradeneeded=()=>["children","records","record_files"].forEach(s=>r.result.createObjectStore(s,{keyPath:"id"}));r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
const tx=async(s,m,f)=>{const d=await idb;return new Promise((res,rej)=>{const t=d.transaction(s,m);const q=f(t.objectStore(s));t.oncomplete=()=>res(q&&q.result);t.onerror=()=>rej(t.error)})};
let bc=null;try{bc=new BroadcastChannel("chalkak");bc.onmessage=()=>refresh()}catch(e){}
const DB={
  all:s=>tx(s,"readonly",o=>o.getAll()),
  get:(s,id)=>tx(s,"readonly",o=>o.get(id)),
  put:async(s,v)=>{await tx(s,"readwrite",o=>o.put(v));bc&&bc.postMessage(s)},
  del:async(s,id)=>{await tx(s,"readwrite",o=>o.delete(id));bc&&bc.postMessage(s)}
};
const auth={get on(){try{return localStorage.getItem("authed")==="1"}catch(e){return window._a}},set on(v){window._a=v;try{localStorage.setItem("authed",v?"1":"0")}catch(e){}}};

/* ---------- 공통 상태 ---------- */
const S={role:null,children:[],records:[],view:"today",sel:null,selFile:null,childId:null,from:"",to:"",area:"",edit:null,
  k:{screen:"pick",child:null,photo:null,audio:null}};
async function load(){
  S.children=(await DB.all("children")).sort((a,b)=>a.createdAt-b.createdAt);
  S.records=(await DB.all("records")).sort((a,b)=>b.createdAt-a.createdAt);
}
async function seed(){
  if((await DB.all("children")).length||localStorage_get("seeded"))return;
  for(const [n,a] of [["김하늘","rabbit"],["이도윤","lion"],["박서아","penguin"],["최민준","fox"]])
    await DB.put("children",{id:uid(),teacherId:UID,name:n,animal:a,color:A(a)[2],active:true,createdAt:Date.now()+Math.random()});
  try{localStorage.setItem("seeded","1")}catch(e){}
}
function localStorage_get(k){try{return localStorage.getItem(k)}catch(e){return null}}
async function refresh(){await load();if(S.role==="t")renderT(true);else if(S.role==="k"&&["pick"].includes(S.k.screen))renderK()}

/* ---------- 효과음 · 음성 ---------- */
let ac;function beep(f=660,d=.12){try{ac=ac||new AudioContext();const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f;g.gain.value=.15;o.connect(g);g.connect(ac.destination);o.start();o.stop(ac.currentTime+d)}catch(e){}}
function say(t){try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang="ko-KR";speechSynthesis.speak(u)}catch(e){}}

/* ---------- 앱 선택 ---------- */
function renderChoose(){
  S.role=null;$("#sw").hidden=true;
  app.innerHTML=`<div class="choose"><h1>우리 반 관찰일지</h1><p class="sub">두 앱은 같은 데이터를 함께 써요. 한 기기에서 번갈아 체험해 보세요.</p>
  <button class="pick kid" data-go="k"><div class="em">📷</div><b>찰칵 톡톡</b><span>아이용 · 교실 태블릿</span></button>
  <button class="pick" data-go="t"><div class="em">📒</div><b>관찰 노트</b><span>선생님용 · PC</span></button></div>`;
}
$("#sw").onclick=renderChoose;
document.addEventListener("click",e=>{const g=e.target.closest("[data-go]");if(g){S.role=g.dataset.go;$("#sw").hidden=false;S.role==="t"?renderT():renderK()}});

/* ---------- 구글 로그인 (데모용 모의 로그인) ---------- */
const gbtn=`<button class="gbtn" data-act="login"><svg width="18" height="18" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.7 2.4 30.2 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.8 6C12.3 13.4 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z"/><path fill="#FBBC05" d="M10.4 28.8A14.5 14.5 0 0 1 9.5 24c0-1.7.3-3.3.9-4.8l-7.8-6A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.8l7.8-6z"/><path fill="#34A853" d="M24 48c6.2 0 11.4-2 15.2-5.6l-7.5-5.8c-2.1 1.4-4.7 2.2-7.7 2.2-6.3 0-11.7-3.9-13.6-9.4l-7.8 6C6.5 42.6 14.6 48 24 48z"/></svg>Google 계정으로 로그인</button>`;

/* ================= 선생님용 앱 ================= */
function renderT(keep){
  if(!auth.on){app.innerHTML=`<div class="login"><h1>📒 관찰 노트</h1><p style="color:var(--mut)">우리 반 관찰일지 · 선생님용</p>${gbtn}<small style="color:var(--mut)">체험판: 실제 구글 로그인 대신 가상의 선생님 계정으로 들어가요.</small></div>`;return}
  const nav=[["today","📋 오늘의 기록"],["child","🧒 아이별 기록"],["manage","⚙️ 원아 관리"]];
  const body={today:tToday,child:tChild,manage:tManage}[S.view]();
  app.innerHTML=`<div class="t"><nav class="side"><h2>📒 관찰 노트</h2>${nav.map(n=>`<button class="${S.view===n[0]?"on":""}" data-act="view" data-v="${n[0]}">${n[1]}</button>`).join("")}<button class="out" data-act="logout">로그아웃 (김선생님)</button></nav><div class="main">${body}</div></div>`;
}
function badge(r){return r.memoAt?`<span class="badge ok">메모 완료</span>`:`<span class="badge">메모 전</span>`}
function recCard(r){
  const c=S.children.find(x=>x.id===r.childId),a=A(c?c.animal:"rabbit");
  return `<button class="rc ${S.sel===r.id?"sel":""}" data-act="open" data-id="${r.id}"><div class="th">${r.type==="photo"&&r.thumb?`<img src="${r.thumb}" alt="">`:"▶️"}</div>
  <div class="meta"><span><span class="dot" style="background:${a[2]}">${a[1]}</span> ${esc(r.childName)}</span><span style="color:var(--mut)">${hhmm(r.createdAt)}</span></div>
  <div class="meta">${badge(r)}<span style="color:var(--mut);font-size:12px">${r.type==="audio"?r.durationSec+"초":"사진"}</span></div>${(r.areas||[]).map(x=>`<span class="tag">${x}</span>`).join("")}</button>`;
}
function tToday(){
  const day=ymd(Date.now()),list=S.records.filter(r=>ymd(r.createdAt)===day);
  const f=S.area?list.filter(r=>(r.areas||[]).includes(S.area)):list;
  return `<div class="col"><h1>오늘의 기록 · ${new Date().toLocaleDateString("ko-KR",{month:"long",day:"numeric",weekday:"short"})}</h1>
  <div class="stats"><div class="stat"><b>${list.length}</b><small>오늘 기록</small></div><div class="stat"><b>${list.filter(r=>!r.memoAt).length}</b><small>메모 안 한 기록</small></div></div>
  <div class="row" style="margin-bottom:12px"><small>발달 영역</small><select data-act="area">${areaOpts()}</select></div>
  ${f.length?`<div class="cards">${f.map(recCard).join("")}</div>`:`<div class="empty">아직 기록이 없어요.<br>아이용 앱 「찰칵 톡톡」에서 사진이나 녹음을 남기면 여기에 바로 나타나요.</div>`}</div>${panel()}`;
}
const areaOpts=()=>`<option value="">전체</option>`+AREAS.map(a=>`<option ${S.area===a?"selected":""}>${a}</option>`).join("");
function tChild(){
  const list=S.children.filter(c=>c.active);
  if(!S.childId&&list[0])S.childId=list[0].id;
  let rs=S.records.filter(r=>r.childId===S.childId);
  if(S.from)rs=rs.filter(r=>ymd(r.createdAt)>=S.from);if(S.to)rs=rs.filter(r=>ymd(r.createdAt)<=S.to);
  if(S.area)rs=rs.filter(r=>(r.areas||[]).includes(S.area));
  const groups={};rs.forEach(r=>(groups[ymd(r.createdAt)]??=[]).push(r));
  return `<div style="width:170px;flex-shrink:0"><h1 style="font-size:16px;margin:0 0 10px">원아</h1>${list.map(c=>`<button class="rc" style="width:100%;margin-bottom:6px;${c.id===S.childId?"border-color:var(--pt)":""}" data-act="child" data-id="${c.id}"><span class="dot" style="background:${c.color}">${A(c.animal)[1]}</span> ${esc(c.name)}</button>`).join("")||"<div class=empty>원아를 먼저 등록하세요</div>"}</div>
  <div class="col"><h1>아이별 기록</h1><div class="row" style="margin-bottom:14px"><small>기간</small><input type="date" data-act="from" value="${S.from}"> ~ <input type="date" data-act="to" value="${S.to}"><select data-act="area">${areaOpts()}</select></div>
  ${Object.keys(groups).sort().reverse().map(d=>`<h3 style="margin:14px 0 8px;font-size:14px;color:var(--mut)">${d}</h3><div class="cards">${groups[d].map(recCard).join("")}</div>`).join("")||`<div class="empty">고른 조건의 기록이 없어요.</div>`}</div>${panel()}`;
}
function tManage(){
  const e=S.edit,used=S.children.filter(c=>c.id!==(e&&e.id)).map(c=>c.animal);
  return `<div class="col"><h1>원아 관리</h1>
  <div class="panel" style="position:static;width:auto;margin-bottom:18px"><b>${e&&e.id?"원아 고치기":"원아 추가"}</b>
  <div class="row" style="margin-top:8px"><input id="cname" placeholder="이름 (가상의 이름)" value="${esc(e?e.name:"")}" maxlength="10"></div>
  <div class="animals">${ANIMALS.map(a=>`<button class="an ${e&&e.animal===a[0]?"on":""}" data-act="animal" data-a="${a[0]}" ${used.includes(a[0])?"disabled":""}>${a[1]}</button>`).join("")}</div>
  <div class="row"><button class="btn" data-act="saveChild">${e&&e.id?"저장":"원아 추가"}</button>${e?`<button class="btn ghost" data-act="cancelEdit">취소</button>`:""}</div></div>
  <div class="wrapx"><table><tr><th>그림</th><th>이름</th><th>기록 수</th><th>사용 여부</th><th></th></tr>
  ${S.children.map(c=>`<tr><td><span class="dot" style="background:${c.color}">${A(c.animal)[1]}</span></td><td>${esc(c.name)}</td><td>${S.records.filter(r=>r.childId===c.id).length}</td><td><button class="chip ${c.active?"on":""}" data-act="toggle" data-id="${c.id}">${c.active?"사용 중":"사용 안 함"}</button></td><td><button class="btn ghost" data-act="editChild" data-id="${c.id}">고치기</button></td></tr>`).join("")||`<tr><td colspan=5 class="empty">등록된 원아가 없어요.</td></tr>`}</table></div></div>`;
}
function panel(){
  const r=S.records.find(x=>x.id===S.sel);
  if(!r)return `<aside class="panel"><div class="empty">카드를 누르면 상세 내용이 열려요.</div></aside>`;
  const f=S.selFile;
  return `<aside class="panel"><div class="row" style="justify-content:space-between"><b>${esc(r.childName)} · ${hhmm(r.createdAt)}</b><button class="chip" data-act="close">닫기</button></div><div style="margin:10px 0">
  ${!f?"불러오는 중…":r.type==="photo"?`<img src="${f.data}" alt="원본 사진">`:`<audio controls src="${f.data}"></audio>`}</div>
  <label><small>관찰 메모</small></label><textarea id="memo" placeholder="예) 솔방울을 세며 10까지 셈">${esc(r.memo||"")}</textarea>
  <small>발달 영역</small><div class="chips">${AREAS.map(a=>`<button class="chip ${(r.areas||[]).includes(a)?"on":""}" data-act="area-tag" data-a="${a}">${a}</button>`).join("")}</div>
  <div class="row"><button class="btn" data-act="saveMemo">메모 저장</button><button class="btn red" data-act="delRec">기록 지우기</button></div></aside>`;
}

/* 선생님 앱 이벤트 */
app.addEventListener("click",async e=>{
  const b=e.target.closest("[data-act]");if(!b)return;const a=b.dataset.act,id=b.dataset.id;
  if(a==="login"){auth.on=true;S.role==="k"?renderK():renderT();return}
  if(a==="logout"){auth.on=false;renderT();return}
  if(S.role!=="t")return;
  if(a==="view"){S.view=b.dataset.v;S.sel=null;S.edit=null;S.area="";renderT()}
  else if(a==="open"){S.sel=id;S.selFile=null;renderT();S.selFile=await DB.get("record_files",id);renderT()}
  else if(a==="close"){S.sel=null;renderT()}
  else if(a==="child"){S.childId=id;S.sel=null;renderT()}
  else if(a==="area-tag"){const r=S.records.find(x=>x.id===S.sel),m=$("#memo").value;const s=new Set(r.areas||[]);s.has(b.dataset.a)?s.delete(b.dataset.a):s.add(b.dataset.a);r.areas=[...s];r.memo=m;renderT()}
  else if(a==="saveMemo"){const r=S.records.find(x=>x.id===S.sel);r.memo=$("#memo").value.trim();r.memoAt=Date.now();await DB.put("records",r);renderT()}
  else if(a==="delRec"){if(!confirm("이 기록을 지울까요?"))return;await DB.del("records",S.sel);await DB.del("record_files",S.sel);S.sel=null;await load();renderT()}
  else if(a==="animal"){S.edit=S.edit||{name:""};S.edit.name=$("#cname").value;S.edit.animal=b.dataset.a;renderT()}
  else if(a==="editChild"){S.edit={...S.children.find(c=>c.id===id)};renderT()}
  else if(a==="cancelEdit"){S.edit=null;renderT()}
  else if(a==="toggle"){const c=S.children.find(x=>x.id===id);c.active=!c.active;await DB.put("children",c);renderT()}
  else if(a==="saveChild"){const name=$("#cname").value.trim(),an=S.edit&&S.edit.animal;
    if(!name||!an){alert("이름을 쓰고 동물 그림을 골라 주세요.");return}
    const c=S.edit.id?S.edit:{id:uid(),teacherId:UID,active:true,createdAt:Date.now()};
    Object.assign(c,{name,animal:an,color:A(an)[2]});await DB.put("children",c);S.edit=null;await load();renderT()}
});
app.addEventListener("change",e=>{
  const a=e.target.dataset.act;if(S.role!=="t"||!a)return;
  if(a==="area")S.area=e.target.value;else if(a==="from")S.from=e.target.value;else if(a==="to")S.to=e.target.value;else return;renderT();
});

/* ================= 아이용 앱 ================= */
function renderK(){
  const k=S.k;
  if(!auth.on){app.innerHTML=`<div class="k"><div style="font-size:90px">📷</div><h1 style="margin:0 0 6px">찰칵 톡톡</h1><p style="font-size:14px">선생님이 먼저 로그인해 주세요</p>${gbtn}</div>`;return}
  const c=k.child,an=c?A(c.animal):null;
  if(k.screen==="pick"){
    const list=S.children.filter(x=>x.active);
    app.innerHTML=`<div class="k"><button class="lock" id="lock">🔒</button>${list.length?`<div class="kgrid">${list.map(x=>`<button class="kc" data-kc="${x.id}" style="background:${x.color}"><span class="e">${A(x.animal)[1]}</span><small>${esc(x.name)}</small></button>`).join("")}</div>`:`<p>선생님 앱에서 원아를 먼저 등록해 주세요 🐰</p>`}</div>`;
    const l=$("#lock");let t;const st=()=>t=setTimeout(()=>{$("#app").insertAdjacentHTML("beforeend",`<div class="menu"><div><b>선생님 메뉴</b><button class="btn red" data-act="logout2">로그아웃</button><button class="btn ghost" onclick="this.closest('.menu').remove()">닫기</button></div></div>`)},3000),en=()=>clearTimeout(t);
    l.onpointerdown=st;l.onpointerup=l.onpointerleave=en;
  }else if(k.screen==="me"){
    app.innerHTML=`<div class="k"><button class="kb" data-k="home">🏠</button><div class="me" style="background:${c.color}">${an[1]}</div>
    <div class="kbtns"><button class="big photo" data-k="photo">📷</button><button class="big mic" data-k="rec">🎤</button></div>
    <input type="file" id="cam" accept="image/*" capture="environment" hidden></div>`;
  }else if(k.screen==="photo"){
    app.innerHTML=`<div class="k"><button class="kb" data-k="home">🏠</button><img class="kpre" src="${k.photo.full}" alt=""><div class="kbtns" style="margin-top:24px;gap:70px"><button class="circ" style="background:#6fcf7a" data-k="savePhoto">✅</button><button class="circ" style="background:#ff8a80" data-k="retake">❌</button></div></div>`;
  }else if(k.screen==="rec"){
    app.innerHTML=`<div class="k"><div class="me" style="background:${c.color};width:120px;height:120px;font-size:70px;margin-bottom:20px">${an[1]}</div><div class="ring"><svg viewBox="0 0 190 190"><circle cx="95" cy="95" r="88" fill="none" stroke="#0002" stroke-width="10"/><circle id="arc" cx="95" cy="95" r="88" fill="none" stroke="#ff6b6b" stroke-width="10" stroke-linecap="round" stroke-dasharray="553" stroke-dashoffset="553"/></svg><button class="big mic" data-k="stop" style="width:130px;height:130px">🎤</button></div></div>`;
  }else if(k.screen==="audio"){
    app.innerHTML=`<div class="k"><button class="kb" data-k="home">🏠</button><div class="me" style="background:${c.color}">${an[1]}</div><audio id="pl" src="${k.audio.data}"></audio><div class="kbtns" style="gap:40px"><button class="circ" style="background:#ffd166" data-k="play">▶️</button><button class="circ" style="background:#6fcf7a" data-k="saveAudio">✅</button><button class="circ" style="background:#ff8a80" data-k="delAudio">❌</button></div></div>`;
  }else if(k.screen==="done"){
    app.innerHTML=`<div class="k"><div class="star">⭐</div></div>`;beep(880,.15);setTimeout(()=>beep(660,.3),180);
  }
}
const goK=(s,extra)=>{Object.assign(S.k,extra||{},{screen:s});renderK()};
const toData=blob=>new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(blob)});
function resize(file,max,q){return new Promise((res,rej)=>{const img=new Image(),u=URL.createObjectURL(file);img.onload=()=>{const s=Math.min(1,max/Math.max(img.width,img.height)),c=document.createElement("canvas");c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);c.getContext("2d").drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);res(c.toDataURL("image/jpeg",q))};img.onerror=rej;img.src=u})}
let rec=null;
async function saveRecord(type,data,mime,dur,thumb){
  const c=S.k.child,id=uid(),now=Date.now();
  await DB.put("record_files",{id,teacherId:UID,mimeType:mime,data});
  await DB.put("records",{id,teacherId:UID,childId:c.id,childName:c.name,type,thumb:thumb||"",durationSec:dur||0,memo:"",areas:[],memoAt:null,createdAt:now});
  await load();goK("done");setTimeout(()=>goK("me"),2000);
}
app.addEventListener("click",async e=>{
  if(S.role!=="k")return;
  const kc=e.target.closest("[data-kc]");
  if(kc){beep(520);S.k.child=S.children.find(c=>c.id===kc.dataset.kc);goK("me");return}
  if(e.target.closest("[data-act=logout2]")){auth.on=false;S.k.screen="pick";renderK();return}
  const b=e.target.closest("[data-k]");if(!b)return;const a=b.dataset.k;beep(600,.08);
  if(a==="home")goK("pick");
  else if(a==="photo"){say("사진을 찍어요");$("#cam").click();
    $("#cam").onchange=async ev=>{const f=ev.target.files[0];if(!f)return;try{const full=await resize(f,1024,.7),thumb=await resize(f,240,.7);goK("photo",{photo:{full,thumb}})}catch(x){alert("사진을 읽지 못했어요.")}}}
  else if(a==="retake"){goK("me")}
  else if(a==="savePhoto"){const p=S.k.photo;await saveRecord("photo",p.full,"image/jpeg",0,p.thumb)}
  else if(a==="rec"){
    say("말해 보세요");
    try{const st=await navigator.mediaDevices.getUserMedia({audio:true});
      const mr=new MediaRecorder(st,{audioBitsPerSecond:32000}),ch=[];let t0=Date.now();
      mr.ondataavailable=ev=>ch.push(ev.data);
      mr.onstop=async()=>{st.getTracks().forEach(t=>t.stop());clearInterval(rec.iv);const blob=new Blob(ch,{type:mr.mimeType||"audio/webm"});
        goK("audio",{audio:{data:await toData(blob),mime:blob.type,dur:Math.min(30,Math.round((Date.now()-t0)/1000))}})};
      rec={mr,iv:setInterval(()=>{const s=(Date.now()-t0)/1000,arc=$("#arc");if(arc)arc.style.strokeDashoffset=553*(1-s/30);if(s>=30)mr.state==="recording"&&mr.stop()},100)};
      mr.start();goK("rec");
    }catch(x){alert("마이크를 켤 수 없어요. 브라우저에서 마이크 권한을 허용해 주세요.")}}
  else if(a==="stop"){rec&&rec.mr.state==="recording"&&rec.mr.stop()}
  else if(a==="play"){$("#pl").play()}
  else if(a==="delAudio"){goK("me")}
  else if(a==="saveAudio"){const x=S.k.audio;await saveRecord("audio",x.data,x.mime,x.dur)}
});

(async()=>{await seed();await load();renderChoose()})();
