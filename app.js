/* Branded link: https://lydiard65-sys.github.io/qyz4u/ (same quiz also at /q/ and /quiz/names/) */
const SHARE_URL = 'https://lydiard65-sys.github.io/qyz4u/';
"use strict";
/* Quiz Me ♥
   Pairing: the 8-character code is the only shared secret. PBKDF2 stretches that code into
   (1) a shared Nostr signing key and (2) an AES-GCM key. Names are display labels on each phone
   and are never mixed into the key. Slot a/b is chosen on the device (creator vs joiner) and
   stored in localStorage with a per-device id, not by comparing name strings.
   Shared state = small encrypted records published to several free public Nostr relays (no account, no API key).
   Each phone also keeps a full local copy and re-publishes anything a relay is missing. */
const NQ = 10, KIND = 30078, APP = 'quizme-names-v1';
const RELAYS = (window.QM_RELAYS) || ['wss://nos.lol','wss://relay.primal.net','wss://nostr.mom','wss://relay.snort.social','wss://offchain.pub','wss://relay.damus.io'];
const BANK = window.QUIZ_BANK;
const $app = document.getElementById('app');
const enc = new TextEncoder(), dec = new TextDecoder();
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rid = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), b => b.toString(36).padStart(2,'0')).join('').slice(0,10);
const b64 = u8 => { let s=''; u8.forEach(b=>s+=String.fromCharCode(b)); return btoa(s); };
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const nice = s => { s = String(s).trim().replace(/\s+/g,' '); return s===s.toLowerCase() ? s.replace(/(^|\s)(\S)/g,(m,a,b)=>a+b.toUpperCase()) : s; };
const nn = s => String(s||'').trim().replace(/\s+/g,' ').toLowerCase();
const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^\p{L}\p{N} ]/gu,' ').replace(/\b(the|a|an)\b/g,' ').replace(/\s+/g,' ').trim();
const hash = s => { let h=0x811c9dc5; for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,0x01000193)>>>0; } return h.toString(36); };
const shuffle = a => { a=a.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };
const outOf = (s,tot) => t('outOf',{s,t:tot});
const TAGNAME = g => t({f:'tagPlayful',r:'tagRomantic',s:'tagSpicy',j:'tagSilly'}[g]||'tagPlayful');
const now = () => Math.floor(Date.now()/1000);
function toast(msg){ const t=document.createElement('div'); t.className='toast'; t.textContent=msg; document.body.appendChild(t); setTimeout(()=>t.remove(),2000); }
const $ = id => document.getElementById(id);

/* ---------------- local profile + per-pair cache ---------------- */
const PROF = 'qmn.profile';
let P = (()=>{ try{ return JSON.parse(localStorage.getItem(PROF))||null; }catch{ return null; } })();   // {me, other, code, slot, deviceId} — other is a display label only
/* Pairing code: the sole shared secret for the room. 8 characters, no look-alikes (no 0/O, 1/I/L).
   salt.v2 also folded in the two sorted names. salt.v3 is the code alone, so spelling never decides the room. */
const CODE_ALPH = '23456789ABCDEFGHJKMNPQRSTUVWXYZ', CODE_LEN = 8;
const normCode = s => String(s||'').toUpperCase().replace(/[\s\-_.]/g, '');
const codeOk = c => c.length===CODE_LEN && [...c].every(x=>CODE_ALPH.includes(x));
function newCode(){ const out = []; const buf = new Uint8Array(32);
  while(out.length<CODE_LEN){ crypto.getRandomValues(buf); for(const b of buf){ if(b < 248 && out.length<CODE_LEN) out.push(CODE_ALPH[b % 31]); } }   // 248 = 8*31: rejection sampling keeps it uniform
  return out.join(''); }
const showCode = c => c.slice(0,4)+'-'+c.slice(4);
const isPaired = () => !!(P && P.me && codeOk(normCode(P.code)) && (P.slot==='a' || P.slot==='b'));
const legacyPair = () => !!(P && P.me && P.other && !P.code);   // paired before codes existed: must re-pair once
function deviceId(){
  const k = 'qyz4u.device';
  try{ let id = localStorage.getItem(k); if(!id){ id = rid(); localStorage.setItem(k, id); } return id; }catch{ return rid(); }
}
function savedName(){ try{ return localStorage.getItem('qyz4u.name')||''; }catch{ return ''; } }
function rememberName(n){ try{ if(n) localStorage.setItem('qyz4u.name', n); }catch{} }
let K = null;          // keys for current pair
let C = null;          // cache {ev:{d:event}, draft, seen:[]}
let R = {};            // decrypted records d -> data
let SC = {};           // quiz id -> score (computed)
const saveC = () => { if(K) localStorage.setItem('qmn.pair.'+K.pk.slice(0,20), JSON.stringify(C)); };

async function deriveKeys(code){
  const c = normCode(code);
  if(!codeOk(c)) throw new Error('pairing code missing');
  const base = await crypto.subtle.importKey('raw', enc.encode(`${APP}|code:${c}`), 'PBKDF2', false, ['deriveBits']);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2', salt:enc.encode('quizme.pair.salt.v3'), iterations:150000, hash:'SHA-256'}, base, 512));
  const sk = bits.slice(0,32), raw = bits.slice(32);
  const aes = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt','decrypt']);
  return { sk, raw, aes, pk: NostrLite.getPublicKey(sk), mySlot: P.slot };
}
async function encJSON(o, key){ const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM', iv}, key||K.aes, enc.encode(JSON.stringify(o))));
  const out = new Uint8Array(12+ct.length); out.set(iv); out.set(ct,12); return b64(out); }
async function decJSON(s, key){ const u = unb64(s);
  return JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM', iv:u.slice(0,12)}, key||K.aes, u.slice(12)))); }
// separate per-quiz key for the answer key, only used at reveal / scoring time
async function ansKey(id){ const d = await crypto.subtle.digest('SHA-256', new Uint8Array([...K.raw, ...enc.encode('answers:'+id)]));
  return crypto.subtle.importKey('raw', d, 'AES-GCM', false, ['encrypt','decrypt']); }
async function answersOf(q){ return decJSON(q.k, await ansKey(q.id)); }

/* ---------------- relay sync ---------------- */
const Sync = { socks:{}, live:{}, have:{}, retry:{}, acks:{},
  start(){ RELAYS.forEach(u=>this.open(u)); },
  stop(){ Object.values(this.socks).forEach(w=>{ try{ w.onclose=null; w.close(); }catch{} }); this.socks={}; this.live={}; },
  open(u){
    if(this.socks[u] && this.socks[u].readyState<2) return;
    let w; try{ w = new WebSocket(u); }catch{ return this.later(u); }
    this.socks[u] = w; this.have[u] = new Map(); const pk = K.pk;
    w.onopen = () => { this.retry[u]=0; w.send(JSON.stringify(['REQ','qm',{kinds:[KIND], authors:[pk], limit:2000}])); };
    w.onmessage = m => { let d; try{ d=JSON.parse(m.data); }catch{ return; }
      if(!K || K.pk!==pk) return;
      if(d[0]==='EVENT' && d[2]) { const ev=d[2], dt=(ev.tags.find(t=>t[0]==='d')||[])[1]; if(dt) this.have[u].set(dt, ev.created_at); ingest(ev); }
      else if(d[0]==='EOSE'){ this.live[u]=true; status();
        for(const [dt,ev] of Object.entries(C.ev)) if((this.have[u].get(dt)||0) < ev.created_at) w.send(JSON.stringify(['EVENT',ev]));   // self-heal
        for(const ev of Object.values(C.del||{})) w.send(JSON.stringify(['EVENT',ev])); }   // resend sender deletion requests
      else if(d[0]==='OK'){ (this.acks[d[1]] = this.acks[d[1]]||new Set()); if(d[2]) this.acks[d[1]].add(u); status(); if(VIEW.onAck) VIEW.onAck(); } };
    w.onclose = () => { this.live[u]=false; status(); this.later(u); };
    w.onerror = () => {};
  },
  later(u){ const n = this.retry[u] = Math.min((this.retry[u]||0)+1, 6); setTimeout(()=>{ if(K) this.open(u); }, 1500*2**(n-1)); },
  send(ev){ Object.entries(this.socks).forEach(([u,w])=>{ if(w.readyState===1) w.send(JSON.stringify(['EVENT',ev])); }); },
  count(){ return Object.values(this.live).filter(Boolean).length; }
};
document.addEventListener('visibilitychange', ()=>{ if(!document.hidden && K) RELAYS.forEach(u=>Sync.open(u)); });

async function ingest(ev){
  const dt = (ev.tags.find(t=>t[0]==='d')||[])[1];
  if(!dt || !dt.startsWith('qm:') || ev.pubkey!==K.pk || ev.kind!==KIND || isBlocked()) return;
  const cur = C.ev[dt]; if(cur && cur.created_at >= ev.created_at) return;
  if(!NostrLite.verifyEvent(ev)) return;
  if(dt.startsWith('qm:i:') && isImgEv(ev)){      // encrypted private image: keep the ciphertext only, never decrypt until a perfect score
    if(seenImg().has(dt.slice(5))) return;           // already viewed on this device: do not take it back from a relay
    C.ev[dt] = ev; R[dt] = {img:true}; saveC(); changed(); return;
  }
  let data; try{ data = await decJSON(ev.content); }catch{ return; }
  C.ev[dt] = ev; R[dt] = data; saveC();
  if(dt.startsWith('qm:i:') && data && data.t==='imgx' && data.by==='sender') senderDeletedHere(dt.slice(5));   // sender deleted it: clear it here too, even if it is on screen right now
  changed();
}
function senderDeletedHere(id){
  const s = seenImg(); if(!s.has(id)){ s.add(id); try{ localStorage.setItem(SEEN, JSON.stringify([...s])); }catch{} }
  if(IMG && IMG.id===id) clearImage();
  if(PZ && PZ.id===id) clearPuzzle(true);
}
async function publish(dt, data){
  const created_at = Math.max(now(), ((C.ev[dt]||{}).created_at||0)+1);
  const ev = NostrLite.finalizeEvent({kind:KIND, created_at, tags:[['d',dt]], content: await encJSON(data)}, K.sk);
  C.ev[dt] = ev; R[dt] = data; saveC(); Sync.send(ev); changed(); return ev;
}
/* private image: its own event 'qm:i:<quizId>' (tag ['x','1']); content = base64(iv + AES-GCM(jpeg bytes)) under a per-quiz key derived from the pair key */
async function imgKey(id){ const d = await crypto.subtle.digest('SHA-256', new Uint8Array([...K.raw, ...enc.encode('image:'+id)]));
  return crypto.subtle.importKey('raw', d, 'AES-GCM', false, ['encrypt','decrypt']); }
async function publishImg(id, bytes){
  const dt = 'qm:i:'+id, iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM', iv}, await imgKey(id), bytes));
  const out = new Uint8Array(12+ct.length); out.set(iv); out.set(ct,12);
  const ev = NostrLite.finalizeEvent({kind:KIND, created_at: Math.max(now(), ((C.ev[dt]||{}).created_at||0)+1), tags:[['d',dt],['x','1']], content:b64(out)}, K.sk);
  C.ev[dt] = ev; R[dt] = {img:true}; saveC(); Sync.send(ev); return ev;
}
let chT = null;
function changed(){ clearTimeout(chT); chT = setTimeout(async()=>{ await computeScores(); if(VIEW.passive) route(true); else if(VIEW.onSync) VIEW.onSync(); status(); }, 120); }
function status(){ const el = $('sync'); if(!el) return; const n = Sync.count();
  el.innerHTML = `<span class="dot ${n?'on':''}"></span>${esc(n?t('synced',{n,total:RELAYS.length}):t('connecting'))}`; }

/* ---------------- derived state ---------------- */
const nameOf = slot => { const h = R['qm:h:'+slot]; if(h && h.name) return h.name; if(slot===K.mySlot) return P.me || t('yourPartner'); return (P && P.other) || t('yourPartner'); };
const ME = () => nameOf(K.mySlot), OT = () => nameOf(K.mySlot==='a'?'b':'a'), otherSlot = () => K.mySlot==='a'?'b':'a';
/* Sections: main quiz, Behind the Curtain (btc), funny round (fun). Each has its own question bank, quizzes, scoreboard and no-repeat tracking. Quiz records carry sec ('main' if absent). */
const SECS = {
  main:{pre:'b', bank:()=>BANK,               icon:'💞', name:()=>t('secMain')},
  btc: {pre:'c', bank:()=>window.BTC_BANK,    icon:'🎭', name:()=>'Behind the Curtain'},   // internal section label: never translated
  fun: {pre:'f', bank:()=>window.FUN_BANK,    icon:'😂', name:()=>t('secFun')}
};
const secOf = q => (q && q.sec) || 'main';
const quizzes = sec => Object.entries(R).filter(([d])=>d.startsWith('qm:q:')).map(([,v])=>v).filter(q=>!sec||secOf(q)===sec).sort((x,y)=>x.at-y.at);
const playOf = id => R['qm:p:'+id] || null;
const usedKeys = sec => new Set(quizzes(sec).flatMap(q=>q.qs.map(x=>x.key)));
async function computeScores(){
  for(const q of quizzes()){ const p = playOf(q.id); if(!p || !p.fin || SC[q.id]!=null) continue;
    try{ const a = await answersOf(q); SC[q.id] = p.picks.filter((x,i)=>x===a[i]).length; }catch{} }
}
const rounds = sec => quizzes(sec).filter(q=>SC[q.id]!=null).map(q=>({q, s:SC[q.id], t:q.qs.length, fin:playOf(q.id).fin})).sort((x,y)=>x.fin-y.fin);
function totals(sec){ const r = {a:{pts:0,of:0,rounds:0}, b:{pts:0,of:0,rounds:0}};
  rounds(sec).forEach(x=>{ const t=r[x.q.toSlot]; t.pts+=x.s; t.of+=x.t; t.rounds++; }); return r; }
function scoreboard(sec){
  const T = totals(sec), me=K.mySlot, ot=otherSlot(), lead = T[me].pts>T[ot].pts?me:T[ot].pts>T[me].pts?ot:null, rs = rounds(sec);
  const pl = s => `<div class="pl ${s} ${lead===s?'lead':''}"><div class="nm">${esc(nameOf(s))}</div><div class="pt" data-pts="${s===me?'me':'other'}">${T[s].pts}</div><div class="nm">${T[s].of?t('sbOutOf',{t:T[s].of}):''}${t('rounds',{n:T[s].rounds})}</div></div>`;
  const rows = rs.map((x,i)=>`<div class="hist"><span>${th('roundRow',{i:i+1,to:nameOf(x.q.toSlot),by:nameOf(x.q.bySlot)})}</span><b>${outOf(x.s,x.t)}</b> <button class="small sec" data-story="${x.q.id}" aria-label="${esc(t('shareIG'))}">📸</button></div>`).reverse().join('');
  return `<div class="card"><div class="score">${pl(me)}${pl(ot)}</div>
    <div class="center sub" style="margin:6px 0 0" id="leadline">${lead?th('winning',{who:nameOf(lead),d:Math.abs(T.a.pts-T.b.pts)}):(rs.length?esc(t('allSquare')):esc(t('noRounds')))}</div>
    ${rows?`<div style="margin-top:10px" id="hist">${rows}</div>`:''}</div>`; }
function bindStory(){ $app.querySelectorAll('[data-story]').forEach(b=>b.onclick=()=>storyFor(b.dataset.story)); }

/* ---------------- views ---------------- */
let VIEW = {}, V = {}, PD = null;
const go = h => { if(location.hash===h) route(); else location.hash = h; };
const LOGO = () => `<svg class="logo" viewBox="0 0 120 120" role="img" aria-label="${esc(t('logoAria'))}">
  <defs>
    <linearGradient id="lg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ff8fbe"/>
      <stop offset="1" stop-color="#ff4f98"/>
    </linearGradient>
  </defs>
  <circle cx="60" cy="62" r="52" fill="#ffffff14" stroke="#ffd0e4" stroke-opacity=".55" stroke-width="2"/>
  <path d="M60 96 C28 74 22 52 36 40 C46 32 56 38 60 48 C64 38 74 32 84 40 C98 52 92 74 60 96 Z" fill="url(#lg)"/>
  <path d="M22 86 L92 30" stroke="#ffe7a8" stroke-width="4" stroke-linecap="round"/>
  <path d="M92 30 L78 28 L86 40 Z" fill="#ffe7a8"/>
  <path d="M22 86 L30 78 M22 86 L32 90" stroke="#ffd6ea" stroke-width="3" stroke-linecap="round"/>
  <path d="M18 70 C14 62 20 56 26 60 C28 54 36 56 34 64 C32 70 24 74 18 70 Z" fill="#ffd0e6" opacity=".9"/>
  <path d="M96 78 C92 70 98 64 104 68 C106 62 114 64 112 72 C110 78 102 82 96 78 Z" fill="#ffd0e6" opacity=".85"/>
</svg>`;
const secLabel = sec => sec==='puz' ? `🧩 ${t('secPuz')}` : `${SECS[sec].icon} ${SECS[sec].name()}`;
function head(sec){ return `<div class="top"><div class="brand">${LOGO()}<h1>QYZ4U ♥</h1></div><span class="sync" id="sync"></span></div>${sec?`<div class="secbar"><button class="small sec" data-menu="1">← ${esc(t('menuBtn'))}</button><span class="chip secchip">${esc(secLabel(sec))}</span></div>`:''}`; }
document.addEventListener('click', e => { if(e.target.closest && e.target.closest('[data-menu]')) go('#/'); });

function pairView(){
  VIEW = {};
  const g = Object.assign({}, P||{}, PD||{}); if(!(PD && PD.code)) g.code = '';
  const joining = !!(PD && PD.code);
  $app.innerHTML = `<div id="screen-pair"><p class="backrow"><a class="backlink" href="#/">← ${esc(t('back'))}</a></p><div class="center logo-hero">${LOGO()}</div><h1 class="center">QYZ4U ♥</h1><p class="sub center">${esc(t('intro1'))}<br>${esc(t('intro2'))}</p>
  <div class="card"><label style="margin-top:0">${esc(t('yourName'))}</label><input id="me" value="${esc(g.me||savedName())}" placeholder="${esc(t('phMe'))}" maxlength="24" autocomplete="off">
  <label>${esc(t('partnerName'))}</label><input id="other" value="${esc(g.other||'')}" placeholder="${esc(t('phOther'))}" maxlength="24" autocomplete="off">
  <p class="flag">${esc(t('nameDisplayOnly'))}</p>
  <label for="code">${esc(t('codeLabel'))}</label><input id="code" value="${esc(g.code?showCode(normCode(g.code)):'')}" placeholder="${esc(t('codePh'))}" maxlength="12" autocomplete="off" autocapitalize="characters" spellcheck="false">
  <div class="flag ${joining?'ok':''}" id="codehelp">${esc(t(joining?'codeFromLinkNow':'codeHelpNow'))}</div>
  <div class="flag" id="perr"></div>
  <div style="margin-top:14px"><button id="pair">${esc(t('pairBtn'))}</button></div></div>
  <p class="sub" style="font-size:13px">${esc(t('pairHelpNow'))}</p>
  <p class="fine">${esc(t('pairWarnNow'))}</p><p class="notice" id="repair-note">${esc(t(legacyPair()?'repairNoteYou':'repairNote'))}</p></div>`;
  $('pair').onclick = async () => {
    const me = nice($('me').value), other = nice($('other').value), typed = normCode($('code').value);
    if(!me) return $('perr').textContent = t('errName');
    if(typed && !codeOk(typed)) return $('perr').textContent = t('errCode');
    const created = !typed, code = typed || newCode();
    const slot = (P && normCode(P.code)===code && (P.slot==='a'||P.slot==='b')) ? P.slot : (created ? 'a' : 'b');
    $('pair').disabled = true; $('pair').textContent = t('pairing');
    await completePair({me, other, code, slot});
    go(created ? '#/code' : '#/');
  };
}
function joinNameView(){
  VIEW = {};
  const code = normCode((PD && PD.code) || '');
  $app.innerHTML = `<div id="screen-join"><p class="backrow"><a class="backlink" href="#/">← ${esc(t('back'))}</a></p><div class="center logo-hero">${LOGO()}</div><h1 class="center" id="join-title">${esc(t('joinTitle'))}</h1>
  <p class="sub center">${esc(t('joinLead'))}</p>
  <div class="card"><label style="margin-top:0">${esc(t('yourName'))}</label><input id="me" value="${esc(savedName())}" placeholder="${esc(t('phMe'))}" maxlength="24" autocomplete="off">
  <p class="flag ok" id="joincode">${esc(t('joinCodeReady',{code:showCode(code)}))}</p>
  <div class="flag" id="perr"></div>
  <div style="margin-top:14px"><button id="pair">${esc(t('joinBtn'))}</button></div></div>
  <p class="fine">${esc(t('pairWarnNow'))}</p></div>`;
  $('pair').onclick = async () => {
    const me = nice($('me').value);
    if(!me) return $('perr').textContent = t('errName');
    $('pair').disabled = true; $('pair').textContent = t('pairing');
    const slot = (P && normCode(P.code)===code && (P.slot==='a'||P.slot==='b')) ? P.slot : 'b';
    await completePair({me, other:(P && normCode(P.code)===code && P.other) || '', code, slot});
    go('#/');
  };
}
async function completePair({me, other, code, slot}){
  me = nice(me); other = nice(other||''); code = normCode(code);
  if(!me || !codeOk(code) || (slot!=='a' && slot!=='b')) throw new Error('pair');
  if(K){ Sync.stop(); clearImage(); clearPuzzle(); K = null; C = null; R = {}; }
  P = {me, other, code, slot, deviceId: deviceId()};
  PD = null; try{ sessionStorage.removeItem('qyz4u.join'); }catch{}
  rememberName(me);
  localStorage.setItem(PROF, JSON.stringify(P));
  await enterPair();
}
async function enterPair(){
  Sync.stop(); K = await deriveKeys(P.code); R = {}; SC = {};
  C = (()=>{ try{ return JSON.parse(localStorage.getItem('qmn.pair.'+K.pk.slice(0,20)))||null; }catch{ return null; } })() || {ev:{}, draft:null};
  const seen = seenImg(); let purged = false;
  for(const [dt,ev] of Object.entries(C.ev)){
    if(isImgEv(ev)){ if(seen.has(dt.slice(5))){ delete C.ev[dt]; purged = true; } else R[dt] = {img:true}; continue; }   // encrypted image: never decrypted here
    try{ R[dt] = await decJSON(ev.content); }catch{} }
  if(purged) saveC();
  const h = R['qm:h:'+K.mySlot];
  if(!h || h.name!==P.me || h.device!==P.deviceId) await publish('qm:h:'+K.mySlot, {t:'hello', name:P.me, device:P.deviceId, at:Date.now()});
  await computeScores(); if(!isBlocked()) Sync.start();
}
function unpair(){ if(!confirm(t('switchConfirm'))) return; Sync.stop(); clearImage(); clearPuzzle(); K=null; C=null; R={}; localStorage.removeItem(PROF); P={me:P.me, other:''}; go('#/'); route(); }

/* Tap-to-join link. The code lives in the hash so a static host never receives it.
   Accepted on load: #join=ABCD-2345, #/join/ABCD2345, and ?join=ABCD-2345.
   Later, iOS Universal Links and Android App Links open the Capacitor app from the same HTTPS URL.
   Host /.well-known/apple-app-site-association and /.well-known/assetlinks.json — see NATIVE.md. They are not deployed yet. */
const linkBase = () => (/^https?:$/.test(location.protocol) && location.hostname!=='localhost' && location.hostname!=='127.0.0.1') ? location.origin+location.pathname : SHARE_URL;
const joinLinkFor = code => linkBase() + '#join=' + showCode(normCode(code));
const joinLink = () => joinLinkFor(P.code);
function readJoin(){
  try{ const q = new URLSearchParams(location.search).get('join'); if(q) return q; }catch{}
  const h = location.hash.replace(/^#/,'');
  const m = /^(?:join=|\/join\/)(.+)$/.exec(h);
  return m ? decodeURIComponent(m[1]) : '';
}
/* TODO: the small QYZ4U server (Square payments and unlock codes) is not built.
   Set INVITE_ENDPOINT to its URL and this function will POST the invite.
   Until then it returns pending and the phone hands off with mailto: or sms:. */
const INVITE_ENDPOINT = '';
async function sendPairingInvite({channel, to, code, link, senderName}){
  const payload = {channel, to, code, link, senderName};
  window.__lastInvite = payload;
  if(!INVITE_ENDPOINT) return {ok:false, pending:true, via:'device'};
  try{
    const res = await fetch(INVITE_ENDPOINT, {method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify(payload)});
    if(!res.ok) return {ok:false, pending:true, via:'device'};
    return {ok:true, via:'server'};
  }catch{ return {ok:false, pending:true, via:'device'}; }
}
function inviteBody(channel, senderName, code){
  const link = joinLinkFor(code), pretty = showCode(normCode(code)), who = senderName || t('yourPartner');
  if(channel==='sms') return t('inviteSmsBody',{who, link, code:pretty});
  return t('inviteEmailBody',{who, link, code:pretty});
}
const inviteSubject = () => t('inviteEmailSubject');
function validEmail(s){ return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(s||'').trim()); }
function validPhone(s){
  const raw = String(s||'').trim();
  if(!/^\+?[\d\s().-]{8,}$/.test(raw)) return '';
  const digits = raw.replace(/\D/g,'');
  if(digits.length<8 || digits.length>15) return '';
  return (raw.startsWith('+') ? '+' : '') + digits;
}
function inviteHref(channel, to, body){
  if(channel==='sms'){
    const n = String(to).replace(/[^\d+]/g,'');
    return 'sms:'+n+'?&body='+encodeURIComponent(body);
  }
  return 'mailto:'+encodeURIComponent(to)+'?subject='+encodeURIComponent(inviteSubject())+'&body='+encodeURIComponent(body);
}
function inviteBox(){
  return `<div id="invite"><label>${esc(t('inviteLabel'))}</label>
    <div class="seg" id="invchan"><button type="button" data-ch="email" class="on">${esc(t('inviteEmail'))}</button><button type="button" data-ch="sms">${esc(t('inviteSms'))}</button></div>
    <input id="invto" inputmode="email" autocomplete="email" placeholder="${esc(t('inviteEmailPh'))}">
    <div class="flag bad" id="inverr"></div>
    <div class="stack" style="margin-top:8px"><button id="invsend">${esc(t('inviteSend'))}</button><button class="sec" id="invcopy">${esc(t('inviteCopy'))}</button></div>
    <p class="fine" id="invnote">${esc(t('inviteNote'))}</p>
    <p class="fine" id="invserver">${esc(t('inviteServer'))}</p></div>`;
}
let inviteFallbackKeep = null;   // survives sync re-renders of the code/menu screen
function bindInvite(){
  const box = $('invite'); if(!box) return;
  let channel = 'email';
  const paint = () => {
    box.querySelectorAll('[data-ch]').forEach(b=>b.classList.toggle('on', b.dataset.ch===channel));
    const input = $('invto');
    input.inputMode = channel==='sms' ? 'tel' : 'email';
    input.autocomplete = channel==='sms' ? 'tel' : 'email';
    input.placeholder = t(channel==='sms' ? 'inviteSmsPh' : 'inviteEmailPh');
  };
  box.querySelectorAll('[data-ch]').forEach(b=>b.onclick=()=>{ channel=b.dataset.ch; $('inverr').textContent=''; paint(); });
  const draft = () => {
    const raw = $('invto').value;
    const to = channel==='sms' ? validPhone(raw) : (validEmail(raw) ? raw.trim() : '');
    if(!to){ $('inverr').textContent = t(channel==='sms' ? 'inviteBadPhone' : 'inviteBadEmail'); return null; }
    $('inverr').textContent = '';
    const code = normCode(P.code), body = inviteBody(channel, ME(), code), href = inviteHref(channel, to, body);
    return {channel, to, code:showCode(code), link:joinLinkFor(code), senderName:ME(), body, href};
  };
  let handoffSeq = 0;
  const deviceHandoff = d => {
    // Open the mail/messages app synchronously inside the tap, same tab, so iOS does not block it.
    const seq = ++handoffSeq;
    let left = false;
    const mark = () => { left = true; };
    const onVis = () => { if(document.visibilityState!=='visible') left = true; };
    window.addEventListener('blur', mark); window.addEventListener('pagehide', mark);
    document.addEventListener('visibilitychange', onVis);
    toast(t('inviteHandoff'));
    location.href = d.href;
    setTimeout(() => {
      window.removeEventListener('blur', mark); window.removeEventListener('pagehide', mark);
      document.removeEventListener('visibilitychange', onVis);
      if(seq!==handoffSeq || left || document.visibilityState!=='visible' || !$('invite')) return;
      inviteFallbackKeep = d; showInviteFallback(d);
    }, 1500);
  };
  const showInviteFallback = d => {
    let f = $('invfallback');
    if(!f){ f = document.createElement('div'); f.id = 'invfallback'; f.className = 'flag'; $('invnote').before(f); }
    f.innerHTML = `${esc(t('inviteFallback'))} <button type="button" class="sec" id="invfallcopy" style="margin-top:6px">${esc(t('inviteCopy'))}</button>`;
    // Copy the invite captured at send time, so a re-render that clears the input does not lose it.
    $('invfallcopy').onclick = () => copyText(d.channel==='email' ? inviteSubject()+'\n\n'+d.body : d.body);
  };
  const serverThenDevice = async d => {
    let r = null;
    try{ r = await sendPairingInvite({channel:d.channel, to:d.to, code:d.code, link:d.link, senderName:d.senderName}); }catch{}
    if(r && r.ok){ toast(t('inviteSent')); return; }
    deviceHandoff(d);
  };
  $('invsend').onclick = () => {
    const d = draft(); if(!d) return;
    window.__lastInviteHref = d.href;
    inviteFallbackKeep = null;
    const f = $('invfallback'); if(f) f.remove();
    if(INVITE_ENDPOINT){ serverThenDevice(d); return; }
    sendPairingInvite({channel:d.channel, to:d.to, code:d.code, link:d.link, senderName:d.senderName});
    deviceHandoff(d);
  };
  const copyText = async text => {
    try{ await navigator.clipboard.writeText(text); toast(t('copied')); }catch{ prompt(t('copyPrompt'), text); }
  };
  $('invcopy').onclick = () => {
    const d = draft(); if(!d) return;
    copyText(d.channel==='email' ? inviteSubject()+'\n\n'+d.body : d.body);
  };
  if(inviteFallbackKeep && inviteFallbackKeep.code.replace('-','')===normCode(P.code)) showInviteFallback(inviteFallbackKeep);
}
function qrCanvas(text, px){
  const q = qrcode(0, 'M'); q.addData(text); q.make();
  const n = q.getModuleCount(), quiet = 4, scale = Math.max(2, Math.floor(px/(n+quiet*2))), c = document.createElement('canvas');
  c.width = c.height = (n+quiet*2)*scale; c.id = 'qr'; c.setAttribute('role','img'); c.setAttribute('aria-label', t('qrAria'));
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0,0,c.width,c.height); x.fillStyle = '#000';
  for(let r=0;r<n;r++) for(let k=0;k<n;k++) if(q.isDark(r,k)) x.fillRect((k+quiet)*scale, (r+quiet)*scale, scale, scale);
  c.style.cssText = 'display:block;margin:10px auto;border-radius:12px;max-width:70%;height:auto';
  return c;
}
function codeView(){
  VIEW = {passive:true};
  const link = joinLink(), ot = OT(), joined = !!R['qm:h:'+otherSlot()];
  $app.innerHTML = `${head()}<div id="screen-code"><h1>${esc(t('codeTitle'))}</h1>
    <div class="card center"><p class="sub" style="margin:0 0 6px">${th('codeShareLead',{other:ot})}</p>
      <div class="big" id="pcode" style="font-size:42px;letter-spacing:3px">${esc(showCode(P.code))}</div>
      <div id="qrbox"></div>
      <p class="fine" style="overflow-wrap:anywhere"><a href="${esc(link)}" id="plink">${esc(link)}</a></p>
      <div class="stack"><button id="pshare">${esc(t('codeShareBtn'))}</button><button class="sec" id="pcopy">${esc(t('codeCopyBtn'))}</button></div></div>
    <div class="card">${inviteBox()}</div>
    <div class="card"><p class="sub" style="margin:0">${th('codeHowNow',{other:ot,me:ME()})}</p></div>
    <p class="fine">${esc(t('codeSecret'))}</p>
    ${joined?`<div class="msg ok" id="pjoined">${th('paired',{me:ME(),other:ot})}</div>`:''}
    <div class="stack"><button class="sec" id="pdone">${esc(t('codeContinue'))}</button></div></div>`;
  status();
  try{ $('qrbox').appendChild(qrCanvas(link, 300)); }catch(e){ $('qrbox').textContent = ''; }
  const text = t('codeShareText',{other:ot,code:showCode(P.code)});
  $('pshare').onclick = async () => { if(navigator.share){ try{ await navigator.share({title:'QYZ4U ♥', text, url:link}); return; }catch(e){ if(e && e.name==='AbortError') return; } } $('pcopy').click(); };
  $('pcopy').onclick = async () => { try{ await navigator.clipboard.writeText(link); toast(t('copied')); }catch{ prompt(t('copyPrompt'), link); } };
  $('pdone').onclick = () => go('#/');
  bindInvite();
}

/* ---------------- menu: four separate sections ---------------- */
function menu(){
  VIEW = {passive:true};
  const ot = OT(), joined = !!R['qm:h:'+otherSlot()];
  const pend = sec => quizzes(sec).filter(q=>q.toSlot===K.mySlot && !(playOf(q.id)||{}).fin).length;
  const pz = puzzles().filter(z=>z.toSlot===K.mySlot && !R['qm:zp:'+z.id]).length;
  const tiles = [['main','💞',t('secMain'),t('menuMainDesc'),pend('main')], ['btc','🎭','Behind the Curtain',t('menuBtcDesc'),pend('btc')],
                 ['puz','🧩',t('secPuz'),t('menuPuzDesc'),pz], ['fun','😂',t('secFun'),t('menuFunDesc'),pend('fun')]];
  $app.innerHTML = `${head()}
  <div class="card" id="pairbox">${joined ? th('paired',{me:ME(),other:ot}) : `${th('waiting',{other:ot})}<div class="flag">${th('waitHelpNow',{other:ot})}</div><div class="big" id="menucode">${esc(showCode(P.code))}</div><div class="row"><button id="codecopy">${esc(t('copyCode'))}</button><a class="btn sec" href="#/code" id="showcode">${esc(t('codeQrBtn'))}</a></div>${inviteBox()}`}</div>
  <h2 id="screen-menu">${esc(t('menuTitle'))}</h2>
  ${tiles.map(([k,ic,nm,ds,n])=>`<button class="tile" data-sec="${k}" id="tile-${k}"><span class="ti">${ic}</span><span class="tx"><b>${esc(nm)}</b><small>${esc(ds)}</small></span>${n?`<span class="badge">${esc(t('pendingBadge',{n}))}</span>`:''}</button>`).join('')}
  <p class="sub center" style="margin-top:16px;font-size:13px"><a href="#/code" id="code-link">🔑 ${esc(t('codeLink'))}</a> · <a href="#/safety" id="safety-link">🚩 ${esc(t('safetyLink'))}</a> · <a href="#" id="sw">${esc(t('switchNames'))}</a></p>`;
  status();
  $app.querySelectorAll('[data-sec]').forEach(b=>b.onclick=()=>go('#/s/'+b.dataset.sec));
  $('sw').onclick = e => { e.preventDefault(); unpair(); };
  if($('codecopy')) $('codecopy').onclick = async () => {
    const code = showCode(P.code);
    try{ await navigator.clipboard.writeText(code); toast(t('copied')); }catch{ prompt(t('copyPrompt'), code); }
  };
  bindInvite();
}

function sectionHome(sec){
  VIEW = {passive:true};
  const ot = OT(), joined = !!R['qm:h:'+otherSlot()], qs = quizzes(sec), bank = SECS[sec].bank();
  const forMe = qs.filter(q=>q.toSlot===K.mySlot && !(playOf(q.id)||{}).fin);
  const mine = qs.filter(q=>q.bySlot===K.mySlot).reverse().slice(0,6);
  const left = bank.length - [...usedKeys(sec)].filter(k=>k[0]===SECS[sec].pre).length;
  const intro = sec==='btc' ? `<div class="card"><div class="flag" style="margin:0">${th('btcIntro',{other:ot,n:NQ})}</div></div>` : sec==='fun' ? `<div class="card"><div class="flag" style="margin:0">${th('funIntro',{other:ot})}</div></div>` : '';
  $app.innerHTML = `${head(sec)}
  ${joined ? '' : `<div class="card" id="pairbox">${th('waiting',{other:ot})}<div class="flag">${th('waitHelpNow',{other:ot})}</div></div>`}
  ${intro}
  ${forMe.map(q=>{ const p=playOf(q.id); return `<div class="card todo"><div class="t">${th('madeYouQuiz',{by:nameOf(q.bySlot)})}</div><div class="s sub" style="margin:2px 0 10px">“${esc(q.title)}” · ${t('nQuestions',{n:q.qs.length})}${p&&p.picks.length?t('answeredSuffix',{k:p.picks.length}):''}</div><button data-play="${q.id}">${esc(p&&p.picks.length?t('carryOn'):t('playNow'))} →</button><div style="margin-top:8px">${reportBtn('quiz',q.id)}</div></div>`; }).join('')}
  ${scoreboard(sec)}
  <div class="stack"><button id="mk">${th('makeQuiz',{other:ot})}</button></div>
  ${mine.length?`<div class="card" style="margin-top:14px"><h2>${esc(t('yourQuizzes'))}</h2>${mine.map(q=>{ const p=playOf(q.id), s=SC[q.id], done=quizDone(q);
     return `<div class="item"><div><div class="t">“${esc(q.title)}”</div><div class="s">${s!=null?th('theyGot',{who:ot,score:outOf(s,q.qs.length)}):p&&p.picks.length?th('answering',{who:ot,k:p.picks.length,n:q.qs.length}):th('waitingFor',{who:ot})}</div>${q.img?`<div class="s" data-priv="1">${esc(imgDeleted(q.id)?t('imgDeleted'):t('privAttached'))}</div>${senderDeleteBtn(q.id,q.bySlot)}`:''}</div><div style="display:flex;flex-direction:column;gap:6px;align-items:flex-end">${done?'':`<button class="small" data-made="${q.id}">${esc(t('readMine'))}</button>`}<button class="small sec" data-story="${q.id}" aria-label="${esc(t('shareIG'))}">📸</button></div></div>`; }).join('')}</div>`:''}
  <p class="sub center" style="margin-top:16px;font-size:13px">${esc(t('freshLeft',{left,total:bank.length}))}</p>`;
  status(); bindStory(); bindSenderDelete(()=>route(true)); bindReport();
  $('mk').onclick = () => { V = {}; go('#/create/'+sec); };
  $app.querySelectorAll('[data-play]').forEach(b=>b.onclick=()=>go('#/play/'+b.dataset.play));
  $app.querySelectorAll('[data-made]').forEach(b=>b.onclick=()=>go('#/made/'+b.dataset.made));
}
/* The partner has finished when their play record is closed (fin) or the score has been counted. */
const quizDone = q => !!((playOf(q.id)||{}).fin) || SC[q.id]!=null;
async function madeQuiz(id){
  const q = R['qm:q:'+id]; if(!q || q.bySlot!==K.mySlot) return go(q ? '#/s/'+secOf(q) : '#/');
  const sec = secOf(q), ot = OT();
  VIEW = {passive:true};
  if(quizDone(q)){
    const s = SC[q.id];
    $app.innerHTML = `${head(sec)}<h1 id="senderclosed">“${esc(q.title)}”</h1>
      <div class="card"><p class="sub" style="margin:0">${s!=null?th('theyGot',{who:ot,score:outOf(s,q.qs.length)}):th('senderClosed',{who:ot})}</p></div>
      <button class="sec" id="bk">${esc(t('back'))}</button>`;
    status(); $('bk').onclick = () => go('#/s/'+sec); return;
  }
  let ans = []; try{ ans = await answersOf(q); }catch{}
  if(!R['qm:q:'+id] || quizDone(q) || location.hash!=='#/made/'+id) return;
  $app.innerHTML = `${head(sec)}<h1>${esc(q.title)}</h1><p class="sub">${esc(t('yourQuizRead'))}</p>
    <div id="myqs">${q.qs.map((x,i)=>`<div class="qbox"><div class="n"><span>${esc(t('questionN',{i:i+1}))}</span></div>
      <div class="qtext" style="font-size:18px">${esc(x.t)}</div>
      ${x.o.map((o,j)=>`<div class="opt ${j===ans[i]?'ok':''}" style="padding:12px 14px;border-radius:14px">${j===ans[i]?'✓ ':''}${esc(o)}</div>`).join('')}</div>`).join('')}</div>
    <button class="sec" id="bk">${esc(t('back'))}</button>`;
  status(); $('bk').onclick = () => go('#/s/'+sec);
}

/* --- create --- */
const bkey = (i,sec) => SECS[sec||V.sec||'main'].pre+i.toString(36), mkey = q => 'm'+hash(norm(q));
const keyOf = q => q.b!=null ? bkey(q.b) : mkey(q.t);
const bankV = () => SECS[V.sec].bank();
const freshIdx = () => { const u = usedKeys(V.sec); return bankV().map((_,i)=>i).filter(i=>!u.has(bkey(i))); };
const fill = s => s.replace(/\{me\}/g, ME()).replace(/\{you\}/g, OT());
const blankQs = () => Array.from({length:NQ},()=>({t:'',n:4,o:['','','',''],c:-1,b:null,g:null}));
const getDraft = () => V.sec==='main' ? C.draft : (C.dr||{})[V.sec];
const saveDraft = () => { const d = {qs:V.qs, mix:V.mix, title:V.title}; if(V.sec==='main') C.draft = d; else (C.dr = C.dr||{})[V.sec] = d; saveC(); };   // the private image is never part of a saved draft
const clearDraft = () => { if(V.sec==='main') C.draft = null; else if(C.dr) C.dr[V.sec] = null; };
function problems(){
  const seen = new Set(), used = usedKeys(V.sec);
  return V.qs.map(q => { const p=[]; let dup=false;
    if(!q.t.trim()) p.push(t('pWrite'));
    else { const k = keyOf(q);
      if(used.has(k) || (q.b==null && used.has(mkey(q.t)))){ p.push(t('pUsed')); dup=true; }
      else if(seen.has(k)){ p.push(t('pSame')); dup=true; }
      seen.add(k); }
    const os = q.o.slice(0,q.n).map(x=>norm(x));
    if(os.some(x=>!x)) p.push(t('pFill',{n:q.n})); else if(new Set(os).size<q.n) p.push(t('pTwoSame'));
    if(q.c<0 || q.c>=q.n) p.push(t('pTick'));
    return {p,dup}; });
}
function refresh(){
  const pr = problems(); let ready = 0;
  pr.forEach((x,i)=>{ const f=$('fl'+i); if(!f) return; if(!x.p.length) ready++;
    f.className='flag '+(x.dup?'bad':(x.p.length?'':'ok')); f.textContent = x.p.length ? x.p.join(' · ') : t('ready');
    $('qb'+i).classList.toggle('dup',x.dup); });
  const g = $('go'); g.disabled = ready<NQ || V.busy; g.textContent = ready<NQ ? t('readyN',{k:ready,n:NQ}) : t('sendTo',{other:OT()});
  $('left').textContent = t('leftFresh',{left:freshIdx().length,total:bankV().length});
}
function generate(){
  const BK = bankV(), fresh = freshIdx(); V.seen = V.seen || new Set();
  if(!fresh.length){ V.notice = {k:'allUsed',v:{total:BK.length}}; return draw(); }
  const cur = new Set(V.qs.filter(q=>q.b!=null).map(q=>q.b));
  let pool = fresh.filter(i=>!V.seen.has(i) && !cur.has(i));
  if(pool.length<NQ){ pool = fresh.filter(i=>!cur.has(i)); if(pool.length<NQ) pool = fresh; }
  let pick, wf=0, want=0;
  if(V.sec==='main'){
    const fun = shuffle(pool.filter(i=>BK[i].g==='f')), rom = shuffle(pool.filter(i=>BK[i].g==='r'));
    want = {playful:7, balanced:5, romantic:3}[V.mix||'balanced']; wf = want; let wr = NQ-wf;
    if(fun.length<wf){ wf=fun.length; wr=NQ-wf; } if(rom.length<wr){ wr=rom.length; wf=Math.min(fun.length,NQ-wr); }
    pick = shuffle([...fun.slice(0,wf), ...rom.slice(0,wr)]);
  } else pick = shuffle(pool).slice(0,NQ);     // Behind the Curtain / funny round: any fresh question, never one already used in an earlier round of that section
  const qs = blankQs();
  pick.forEach((bi,k)=>{ const b=BK[bi], o=shuffle(b.o.map(fill)); qs[k]={t:fill(b.t), n:o.length, o:[...o,'','',''].slice(0,4), c:-1, b:bi, g:b.g}; V.seen.add(bi); });
  V.qs = qs; V.generated = true;
  V.notice = pick.length<NQ ? {k:'onlyFresh',v:{n:pick.length,m:NQ-pick.length}} : (V.sec==='main' && wf!==want ? {k:'mixLeans',v:{}} : null);
  saveDraft(); draw(); window.scrollTo(0,0);
}
function create(sec){
  if(V.sec!==sec) V = {sec};
  VIEW = {onSync: () => { if($('go')) refresh(); }};
  if(!V.qs){ const d = getDraft(); V.qs = d&&d.qs&&d.qs.length===NQ ? d.qs : blankQs(); V.mix = (d&&d.mix)||'balanced'; V.title = (d&&d.title)||''; }
  draw();
}

/* --- optional private image (Behind the Curtain only) ---
   The image is shrunk to a small JPEG in memory, encrypted with the pair key (AES-GCM) and sent as its own event next to the quiz.
   It is never previewed, never put in the DOM, localStorage drafts or a link in the creator flow – only a "private image attached" label. */
const IMG_MAX_FILE = 20*1024*1024, IMG_MAX_BYTES = 40*1024;
async function prepImage(file){
  if(file.size>IMG_MAX_FILE) return {err:{k:'imgFileTooBig',v:{mb:20}}};
  let bmp; try{ bmp = await createImageBitmap(file); }catch{ return {err:{k:'imgBad',v:{}}}; }
  const c = document.createElement('canvas'), x = c.getContext('2d');
  try{
    for(const side of [800,640,520,420,340,260]){
      const sc = Math.min(1, side/Math.max(bmp.width,bmp.height)); c.width = Math.max(1,Math.round(bmp.width*sc)); c.height = Math.max(1,Math.round(bmp.height*sc));
      x.fillStyle='#fff'; x.fillRect(0,0,c.width,c.height); x.drawImage(bmp,0,0,c.width,c.height);
      for(const q of [.82,.7,.58,.46,.35]){
        const blob = await new Promise(r=>c.toBlob(r,'image/jpeg',q));
        if(blob && blob.size<=IMG_MAX_BYTES) return {bytes:new Uint8Array(await blob.arrayBuffer())}; }
    }
  } finally { bmp.close(); c.width=c.height=0; }
  return {err:{k:'imgTooBig',v:{}}};
}
function draw(){
  const sec = V.sec, y = window.scrollY, starter = V.starter, n = quizzes(sec).filter(q=>q.bySlot===K.mySlot).length+1, BK = bankV();
  const defTitle = sec==='main' ? t('titleDefault',{me:ME(),n}) : t(sec==='btc'?'titleBtc':'titleFun',{n});
  const noticeHtml = V.notice ? `<div class="notice" id="notice">${th(V.notice.k,V.notice.v)}</div>` : '';
  const imgCard = sec!=='btc' ? '' : `<div class="card" id="imgcard"><label style="margin-top:0">${esc(t('imgTitle'))}</label>
    ${V.img ? `<div class="flag ok" id="imgok">${esc(t('imgAttached'))} · ${Math.max(1,Math.round(V.img.bytes.length/1024))} KB</div><div style="margin-top:8px"><button class="sec small" id="imgrm">${esc(t('imgRemove'))}</button></div>`
      : `<div class="flag">${th('imgHelp',{other:OT(),n:NQ})}</div><div style="margin-top:8px"><button class="sec" id="imgbtn">${esc(t('imgChoose'))}</button><input type="file" id="imgfile" accept="image/*" hidden></div>`}
    <div class="flag bad" id="imgerr">${V.imgErr?esc(t(V.imgErr.k,V.imgErr.v)):''}</div>
    <div class="fine" id="imgdisc">${esc(t('infoDisclaimer'))}</div></div>`;
  $app.innerHTML = `${head(sec)}<div class="top"><h1>${esc(t('newQuiz'))}</h1><button class="small sec" id="bk">✕</button></div>
  <p class="sub">${th('createSub',{me:ME(),other:OT(),nq:t('nQuestions',{n:NQ})})}</p>
  <div class="card"><label style="margin-top:0">${esc(t('quizTitle'))}</label><input id="title" value="${esc(V.title||'')}" placeholder="${esc(defTitle)}" maxlength="60">
    ${sec==='main'?`<label>${esc(t('autoGen'))}</label>
    <div class="seg" id="mix">${['playful','balanced','romantic'].map(m=>`<button data-mix="${m}" class="${V.mix===m?'on':''}">${esc(t({playful:'mixPlayful',balanced:'mixBalanced',romantic:'mixRomantic'}[m]))}</button>`).join('')}</div>`:''}
    <div style="margin-top:10px"><button id="gen">🎲 ${esc(V.generated?t('regenBtn'):t('genBtn'))}</button></div>
    <div class="flag" id="left"></div>
    <div class="flag">${t('aboutYou')}</div>
    ${noticeHtml}</div>
  ${V.qs.map((x,i)=>`<div class="qbox" id="qb${i}"><div class="n"><span>${esc(t('questionN',{i:i+1}))} ${x.g?`<span class="chip">${esc(TAGNAME(x.g))}</span>`:''}</span>
      <button class="small sec" data-st="${i}">${esc(t('ideas'))}</button></div>
    ${starter===i?`<div class="starter">${(V.starterList||[]).map(bi=>`<button class="sec" data-pick="${bi}">${esc(fill(BK[bi].t))}</button>`).join('')||`<div class="flag">${esc(t('noIdeas'))}</div>`}</div>`:''}
    <label>${esc(t('lblQuestion'))}</label><input data-t="${i}" value="${esc(x.t)}" placeholder="${esc(t('phQuestion'))}" maxlength="140">
    <label>${esc(t('lblOptions'))} <span class="seg mini" style="display:inline-flex;margin-left:6px">${[3,4].map(k=>`<button data-n="${i}:${k}" class="${x.n===k?'on':''}">${k}</button>`).join('')}</span></label>
    ${[0,1,2,3].slice(0,x.n).map(j=>`<div class="opt-in"><button class="rad ${x.c===j?'on':''}" data-c="${i}:${j}" aria-label="${esc(t('ariaTrue',{j:j+1}))}">✓</button><input data-o="${i}:${j}" value="${esc(x.o[j])}" placeholder="${esc(t('phOption',{j:j+1}))}" maxlength="60"></div>`).join('')}
    <div class="flag" id="fl${i}"></div></div>`).join('')}
  ${imgCard}
  <div class="stack"><button id="go"></button></div>`;
  $('bk').onclick = () => { saveDraft(); go('#/s/'+sec); };
  $('title').oninput = e => { V.title = e.target.value; saveDraft(); };
  $app.querySelectorAll('[data-mix]').forEach(b=>b.onclick=()=>{ V.mix=b.dataset.mix; saveDraft(); draw(); });
  $('gen').onclick = generate;
  $app.querySelectorAll('[data-t]').forEach(el=>el.oninput=()=>{ const q=V.qs[+el.dataset.t]; q.t=el.value; q.b=null; q.g=null; saveDraft(); refresh(); });
  $app.querySelectorAll('[data-o]').forEach(el=>el.oninput=()=>{ const [i,j]=el.dataset.o.split(':').map(Number); V.qs[i].o[j]=el.value; saveDraft(); refresh(); });
  $app.querySelectorAll('[data-c]').forEach(el=>el.onclick=()=>{ const [i,j]=el.dataset.c.split(':').map(Number); V.qs[i].c=j; saveDraft(); draw(); window.scrollTo(0,y); });
  $app.querySelectorAll('[data-n]').forEach(el=>el.onclick=()=>{ const [i,k]=el.dataset.n.split(':').map(Number); const q=V.qs[i]; q.n=k; if(q.c>=k) q.c=-1; saveDraft(); draw(); window.scrollTo(0,y); });
  $app.querySelectorAll('[data-st]').forEach(el=>el.onclick=()=>{ const i=+el.dataset.st;
    if(V.starter===i) V.starter=null; else { const cur=new Set(V.qs.map(q=>q.b)); V.starter=i; V.starterList=shuffle(freshIdx().filter(b=>!cur.has(b))).slice(0,4); }
    draw(); window.scrollTo(0,y); });
  $app.querySelectorAll('[data-pick]').forEach(el=>el.onclick=()=>{ const bi=+el.dataset.pick, b=BK[bi], o=b.o.map(fill), i=V.starter;
    V.qs[i]={t:fill(b.t), n:o.length, o:[...o,'','',''].slice(0,4), c:-1, b:bi, g:b.g}; V.starter=null; saveDraft(); draw(); window.scrollTo(0,y); });
  if($('imgbtn')) $('imgbtn').onclick = () => { if(needAdult()) return; $('imgfile').click(); };
  if($('imgfile')) $('imgfile').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if(!f || needAdult()) return;
    $('imgerr').textContent = t('imgWorking'); const r = await prepImage(f);
    if(r.err){ V.imgErr = r.err; } else { V.imgErr = null; V.img = {bytes:r.bytes}; }
    draw(); };
  if($('imgrm')) $('imgrm').onclick = () => { if(V.img) V.img.bytes.fill(0); V.img = null; V.imgErr = null; draw(); };
  $('go').onclick = async () => {
    if(problems().some(x=>x.p.length) || V.busy || needAdult()) return;
    V.busy = true; $('go').disabled = true; $('go').textContent = t('sending');
    const id = rid(), title = (V.title||'').trim() || defTitle;
    const qs = V.qs.map(x=>({t:x.t.trim(), o:x.o.slice(0,x.n).map(s=>s.trim()), g:x.g||null, key:keyOf(x)}));
    const k = await encJSON(V.qs.map(x=>x.c), await ansKey(id));   // answer key: separately encrypted, never rendered before a guess
    let img = false;
    if(sec==='btc' && V.img){ await publishImg(id, V.img.bytes); img = true; V.img.bytes.fill(0); V.img = null; }
    await publish('qm:q:'+id, {t:'quiz', id, title, by:ME(), bySlot:K.mySlot, toSlot:otherSlot(), at:Date.now(), qs, k, img, sec});
    clearDraft(); saveC(); V = {}; go('#/sent/'+id);
  };
  refresh();
}

/* ---------------- Virtual puzzle: one partner's picture cut into 24 interlocking jigsaw pieces ----------------
   Same privacy model as the Behind the Curtain image: encrypted with the pair key, view-once, never previewed to the sender.
   Piece canvases, the source buffer and any drag ghost exist only while the puzzle screen is open, and are wiped on finish-leave,
   hiding the tab, unload, or sender delete. A piece snaps only into its own spot. */
const JIG_PAD = 0.42, JIG_TRAY = 0.62, JIG_INSET = 3;
let JIG = null;
function jigRnd(){ return {s:Math.random()<0.5?1:-1, a:(Math.random()-0.5)*0.16, D:0.85+Math.random()*0.25, W:0.9+Math.random()*0.25}; }
function jigEdges(cols, rows){
  const h = []; for(let r=0;r<=rows;r++){ const row=[]; for(let c=0;c<cols;c++) row.push(jigRnd()); h.push(row); }
  const v = []; for(let r=0;r<rows;r++){ const row=[]; for(let c=0;c<=cols;c++) row.push(jigRnd()); v.push(row); }
  return {h, v};
}
function jigFlip(e){ return {s:-e.s, a:-e.a, D:e.D, W:e.W}; }
const jigN = x => (Math.round(x*10)/10).toString();
function jigEdge(x0, y0, dx, dy, L, e){
  const nx = dy, ny = -dx, k = 0.5+e.a;
  const P = (t,h) => { const tt = k+(t-0.5)*e.W, hh = h*e.D*e.s; return jigN(x0+dx*tt*L+nx*hh*L)+' '+jigN(y0+dy*tt*L+ny*hh*L); };
  const raw = [[0.25,0,0.4,0.03,0.43,0.1],[0.45,0.16,0.33,0.18,0.36,0.26],[0.39,0.34,0.61,0.34,0.64,0.26],[0.67,0.18,0.55,0.16,0.57,0.1],[0.6,0.03,0.75,0,0.75,0]];
  let out = '';
  for(let i=0;i<raw.length;i++){ const q = raw[i], last = i===raw.length-1;
    const end = last ? jigN(x0+dx*L)+' '+jigN(y0+dy*L) : P(q[4], q[5]);
    out += ' C '+P(q[0],q[1])+', '+P(q[2],q[3])+', '+end; }
  return out;
}
function jigPath(id, cols, rows, size, pad, ed){
  const c = id%cols, r = Math.floor(id/cols), L = size, p = pad;
  let d = 'M '+jigN(p)+' '+jigN(p);
  d += r>0 ? jigEdge(p, p, 1, 0, L, ed.h[r][c]) : ' L '+jigN(p+L)+' '+jigN(p);
  d += c<cols-1 ? jigEdge(p+L, p, 0, 1, L, ed.v[r][c+1]) : ' L '+jigN(p+L)+' '+jigN(p+L);
  d += r<rows-1 ? jigEdge(p+L, p+L, -1, 0, L, jigFlip(ed.h[r+1][c])) : ' L '+jigN(p)+' '+jigN(p+L);
  d += c>0 ? jigEdge(p, p+L, 0, -1, L, jigFlip(ed.v[r][c])) : ' L '+jigN(p)+' '+jigN(p);
  return d+' Z';
}
function puzFit(z){
  const avail = Math.min($app.clientWidth||360, 480);
  const maxCell = Math.max(36, Math.floor((avail - JIG_INSET*2) / z.cols));
  const budget = Math.max(320, (window.innerHeight||700) - 170);
  const gap = 3;
  const fits = c => {
    const pad = Math.round(c*JIG_PAD), tray = Math.round((c+pad*2)*JIG_TRAY);
    const per = Math.max(1, Math.floor((avail - 16 + gap) / (tray + gap)));
    const trows = Math.ceil(24 / per);
    return z.rows*c + JIG_INSET*2 + 36 + trows*tray + Math.max(0, trows-1)*gap + 16;
  };
  let cell = maxCell, floor = Math.max(36, Math.round(maxCell*0.82));
  while(cell>floor && fits(cell)>budget) cell--;
  const pad = Math.round(cell*JIG_PAD);
  return {cell, pad, bw:cell*z.cols, bh:cell*z.rows, inset:JIG_INSET};
}
function wipeCanvas(c){
  if(!c) return;
  try{ const x = c.getContext('2d'); if(x && c.width && c.height) x.clearRect(0, 0, c.width, c.height); }catch{}
  c.width = 0; c.height = 0; if(c.parentNode) c.remove();
}
function endJigDrag(){
  const g = JIG; JIG = null; if(!g) return;
  window.removeEventListener('pointermove', g.move);
  window.removeEventListener('pointerup', g.up);
  window.removeEventListener('pointercancel', g.up);
  wipeCanvas(g.ghost);
  if(g.wrap) g.wrap.style.opacity = '';
}
function paintJigPiece(canvas, src, id, cols, rows, cell, pad, d){
  const box = cell + pad*2, dpr = Math.min(2, window.devicePixelRatio||1);
  canvas.width = Math.max(1, Math.round(box*dpr)); canvas.height = Math.max(1, Math.round(box*dpr));
  const ctx = canvas.getContext('2d'); ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  const path = new Path2D(d);
  ctx.save(); ctx.clip(path);
  const c = id%cols, r = Math.floor(id/cols);
  ctx.drawImage(src, -c*cell+pad, -r*cell+pad, cols*cell, rows*cell);
  ctx.restore();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 1.6; ctx.stroke(path);
  ctx.strokeStyle = 'rgba(255,255,255,0.72)'; ctx.lineWidth = 0.8; ctx.stroke(path);
}
function jigGuards(el){ ['contextmenu','dragstart','selectstart'].forEach(e=>el.addEventListener(e, ev=>ev.preventDefault())); el.draggable = false; }
const puzzles = () => Object.entries(R).filter(([d])=>d.startsWith('qm:z:')).map(([,v])=>v).sort((x,y)=>x.at-y.at);
const fmtTime = ms => { const s = Math.round(ms/1000); return Math.floor(s/60)+':'+String(s%60).padStart(2,'0'); };
let PZ = null, PZBUSY = null;
async function prepPuzzleImage(file){
  if(file.size>IMG_MAX_FILE) return {err:{k:'imgFileTooBig',v:{mb:20}}};
  let bmp; try{ bmp = await createImageBitmap(file); }catch{ return {err:{k:'imgBad',v:{}}}; }
  const land = bmp.width>=bmp.height, cols = land?6:4, rows = land?4:6, ar = cols/rows;
  let sw = bmp.width, sh = bmp.height; if(sw/sh>ar) sw = Math.round(sh*ar); else sh = Math.round(sw/ar);
  const sx = Math.round((bmp.width-sw)/2), sy = Math.round((bmp.height-sh)/2);
  const c = document.createElement('canvas'), x = c.getContext('2d');
  try{
    for(const cell of [100,84,72,60,48,40]){
      c.width = cols*cell; c.height = rows*cell; x.fillStyle='#fff'; x.fillRect(0,0,c.width,c.height); x.drawImage(bmp,sx,sy,sw,sh,0,0,c.width,c.height);
      for(const q of [.82,.7,.58,.46,.35]){
        const blob = await new Promise(r=>c.toBlob(r,'image/jpeg',q));
        if(blob && blob.size<=IMG_MAX_BYTES) return {bytes:new Uint8Array(await blob.arrayBuffer())}; }
    }
  } finally { bmp.close(); c.width=c.height=0; }
  return {err:{k:'imgTooBig',v:{}}};
}
function puzHome(){
  VIEW = {passive:true};
  const ot = OT(), zs = puzzles(), me = K.mySlot;
  const incoming = zs.filter(z=>z.toSlot===me && !R['qm:zp:'+z.id]).reverse();
  const mine = zs.filter(z=>z.bySlot===me).reverse().slice(0,8);
  const stat = z => { const p = R['qm:zp:'+z.id]; return p ? (p.st==='solved' ? th('puzStatusSolved',{who:ot,moves:p.moves,time:fmtTime(p.ms)}) : th('puzStatusLeft',{who:ot})) : th('puzStatusWait',{who:ot}); };
  $app.innerHTML = `${head('puz')}
  <div class="card"><div class="flag" style="margin:0">${th('puzIntro',{other:ot})}</div></div>
  ${incoming.map(z=>`<div class="card todo"><div class="t">${th('puzIncoming',{by:nameOf(z.bySlot)})}</div><div style="margin-top:10px"><button data-pz="${z.id}">${esc(t('puzSolve'))}</button></div><div style="margin-top:8px">${reportBtn('puzzle',z.id)}</div></div>`).join('')}
  <div class="stack"><button id="pznew">${th('puzMake',{other:ot})}</button></div>
  ${mine.length?`<div class="card" style="margin-top:14px"><h2>${esc(t('puzYours'))}</h2>${mine.map(z=>`<div class="item"><div><div class="s" data-priv="1">${esc(imgDeleted(z.id)?t('imgDeleted'):t('privAttached'))}</div><div class="s">${stat(z)}</div>${senderDeleteBtn(z.id,z.bySlot)}</div>${puzDone(z)||imgDeleted(z.id)?'':`<button class="small" data-mypz="${z.id}">${esc(t('viewPic'))}</button>`}</div>`).join('')}</div>`:''}
  <p class="fine">${esc(t('infoDisclaimer'))}</p>`;
  status(); bindSenderDelete(()=>route(true)); bindReport();
  $('pznew').onclick = () => { V = {}; go('#/puz/new'); };
  $app.querySelectorAll('[data-pz]').forEach(b=>b.onclick=()=>go('#/puz/play/'+b.dataset.pz));
  $app.querySelectorAll('[data-mypz]').forEach(b=>b.onclick=()=>go('#/puz/mine/'+b.dataset.mypz));
}
/* Partner finished the puzzle when their result says solved. Leaving early is not finished. */
const puzDone = z => (R['qm:zp:'+z.id]||{}).st==='solved';
let MINEBUSY = null;
async function puzMine(id){
  const z = R['qm:z:'+id]; if(!z || z.bySlot!==K.mySlot) return go('#/s/puz');
  VIEW = {passive:true};
  const back = () => { const b=$('bk'); if(b) b.onclick = () => go('#/s/puz'); };
  if(puzDone(z)){
    clearImage();
    const p = R['qm:zp:'+z.id];
    $app.innerHTML = `${head('puz')}<h1 id="senderclosed">${esc(t('puzYours'))}</h1>
      <div class="card"><p class="sub" style="margin:0">${th('puzStatusSolved',{who:OT(),moves:p.moves,time:fmtTime(p.ms)})}</p><p class="sub" style="margin:8px 0 0">${th('senderClosed',{who:OT()})}</p></div>
      <button class="sec" id="bk">${esc(t('back'))}</button>`;
    status(); back(); return;
  }
  if(imgDeleted(id)){
    clearImage();
    $app.innerHTML = `${head('puz')}<div class="flag center" id="pzgone">${esc(t('imgDeleted'))}</div><button class="sec" id="bk">${esc(t('back'))}</button>`;
    status(); back(); return;
  }
  $app.innerHTML = `${head('puz')}<h1>${esc(t('viewPic'))}</h1><div id="privbox"></div>
    <p class="center">${senderDeleteBtn(id, z.bySlot)}</p><button class="sec" id="bk">${esc(t('back'))}</button>`;
  status(); bindSenderDelete(()=>route(true)); back();
  const box = $('privbox'); if(!box) return;
  const ev = C.ev['qm:i:'+id];
  if(!ev || !isImgEv(ev)){ box.innerHTML = `<div class="flag center" id="privgone">${esc(t('puzCleared'))}</div>`; return; }
  if(IMG && IMG.id===id) return drawMinePic();
  if(MINEBUSY===id) return;
  MINEBUSY = id;
  try{
    const u = unb64(ev.content), key = await imgKey(id);
    const bytes = new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM', iv:u.slice(0,12)}, key, u.slice(12)));
    let bmp; try{ bmp = await createImageBitmap(new Blob([bytes],{type:'image/jpeg'})); } finally { bytes.fill(0); u.fill(0); }
    if(location.hash!=='#/puz/mine/'+id || document.hidden || puzDone(R['qm:z:'+id]||{}) || imgDeleted(id)){ bmp.close(); return; }
    IMG = {id, bmp};          // sender preview only: do not consume the picture, so the partner can still solve it
    drawMinePic();
  }catch(e){ if($('privbox')) $('privbox').innerHTML = ''; }
  finally{ if(MINEBUSY===id) MINEBUSY = null; }
}
function drawMinePic(){
  const box = $('privbox'); if(!box || !IMG) return;
  box.innerHTML = '';
  const c = document.createElement('canvas'); c.className = 'priv'; c.id = 'minepic';
  c.width = IMG.bmp.width; c.height = IMG.bmp.height;
  c.getContext('2d').drawImage(IMG.bmp, 0, 0);
  jigGuards(c);
  box.appendChild(c);
  const note = document.createElement('p'); note.className = 'fine'; note.dataset.disclaimer = '1'; note.textContent = t('infoDisclaimer');
  box.appendChild(note);
}
function puzNew(){
  VIEW = {};
  if(!V.pzNew) V = {pzNew:true};
  const ot = OT();
  $app.innerHTML = `${head('puz')}<h1>${esc(t('puzNewTitle'))}</h1>
  <div class="card" id="pzcard">
   ${V.img ? `<div class="flag ok" id="imgok">${esc(t('puzAttached',{kb:Math.max(1,Math.round(V.img.bytes.length/1024))}))}</div><div class="row" style="margin-top:10px"><button class="sec small" id="imgrm">${esc(t('imgRemove'))}</button><button id="pzsend">${th('puzSend',{other:ot})}</button></div>`
     : `<div class="flag">${th('puzNewHelp',{other:ot})}</div><div style="margin-top:8px"><button class="sec" id="imgbtn">${esc(t('puzChoose'))}</button><input type="file" id="imgfile" accept="image/*" hidden></div>`}
   <div class="flag bad" id="imgerr">${V.imgErr?esc(t(V.imgErr.k,V.imgErr.v)):''}</div>
   <div class="fine">${esc(t('infoDisclaimer'))}</div></div>`;
  status();
  if($('imgbtn')) $('imgbtn').onclick = () => { if(needAdult()) return; $('imgfile').click(); };
  if($('imgfile')) $('imgfile').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if(!f || needAdult()) return;
    $('imgerr').textContent = t('imgWorking'); const r = await prepPuzzleImage(f);
    if(r.err) V.imgErr = r.err; else { V.imgErr = null; V.img = {bytes:r.bytes}; }
    puzNew(); };
  if($('imgrm')) $('imgrm').onclick = () => { if(V.img) V.img.bytes.fill(0); V.img = null; puzNew(); };
  if($('pzsend')) $('pzsend').onclick = async () => {
    if(!V.img || V.busy || needAdult()) return; V.busy = true; $('pzsend').disabled = true; $('pzsend').textContent = t('sending');
    const id = rid(); await publishImg(id, V.img.bytes); V.img.bytes.fill(0);
    await publish('qm:z:'+id, {t:'puz', id, by:ME(), bySlot:K.mySlot, toSlot:otherSlot(), at:Date.now()});
    V = {}; go('#/s/puz');
  };
}
function clearPuzzle(byDelete){
  if(!PZ) return; const z = PZ; PZ = null; if(byDelete) z.done = true;   // removed by the sender: do not report "left before finishing"
  endJigDrag();
  (z.pieces||[]).forEach(c=>{ const w = c.parentElement; wipeCanvas(c); if(w && w.classList.contains('pzpiece')) w.remove(); });
  z.pieces = [];
  wipeCanvas(z.source); z.source = null;
  wipeCanvas(z.solvedCanvas); z.solvedCanvas = null;
  document.querySelectorAll('canvas.pzp,canvas.pzsrc,canvas.pzdrag').forEach(wipeCanvas);
  if(!z.done && K && C){ publish('qm:zp:'+z.id, {t:'zp', id:z.id, st:'left', at:Date.now()}).catch(()=>{}); }
  const w = $('pzwrap'); if(w) w.innerHTML = `<div class="flag center" id="pzgone">${esc(t(byDelete?'imgDeletedBySender':'puzCleared'))}</div>`;
}
async function puzPlay(id){
  const z = R['qm:z:'+id];
  if(!z){ $app.innerHTML = `${head('puz')}<p class="sub">${esc(t('loadingQuiz'))}</p>`; VIEW = {onSync:()=>route(true)}; status(); return; }
  if(z.toSlot!==K.mySlot) return go('#/s/puz');
  if(PZ && PZ.id===id){ VIEW = {}; return renderPuz(); }
  const ev = C.ev['qm:i:'+id]; let body;
  VIEW = {onSync:()=>{ if(!PZ && !PZBUSY) route(true); }};
  if(imgDeleted(id)) body = `<div class="flag center" id="pzgone">${esc(t('imgDeletedBySender'))}</div>`;
  else if(seenImg().has(id) || (ev && !isImgEv(ev))) body = `<div class="flag center" id="pzgone">${esc(t('puzCleared'))}</div>`;
  else if(!ev) body = `<div class="flag center" id="pzwait">${esc(t('puzWait'))}</div>`;
  else body = `<p class="sub">${esc(t('puzStartHelp'))}</p><button id="pzgo">${esc(t('puzStart'))}</button>`;
  $app.innerHTML = `${head('puz')}<h1>${th('puzIncoming',{by:nameOf(z.bySlot)})}</h1><div id="pzwrap">${body}</div><p class="center">${reportBtn('puzzle',id)}</p><p class="fine">${esc(t('infoDisclaimer'))}</p>`;
  status(); bindReport();
  if($('pzgo')) $('pzgo').onclick = () => { if(needAdult()) return; startPuzzle(id); };
}
async function startPuzzle(id){
  if(PZBUSY||PZ) return; PZBUSY = id; VIEW = {};
  let src = null, pieces = [];
  try{
    const ev = C.ev['qm:i:'+id], u = unb64(ev.content), key = await imgKey(id);
    const bytes = new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM', iv:u.slice(0,12)}, key, u.slice(12)));
    let bmp; try{ bmp = await createImageBitmap(new Blob([bytes],{type:'image/jpeg'})); } finally { bytes.fill(0); u.fill(0); }
    const cols = bmp.width>=bmp.height ? 6 : 4, rows = 24/cols;
    const srcCell = Math.floor(Math.min(bmp.width/cols, bmp.height/rows));
    src = document.createElement('canvas'); src.className = 'pzsrc'; src.width = cols*srcCell; src.height = rows*srcCell;
    src.getContext('2d').drawImage(bmp, 0, 0, src.width, src.height, 0, 0, src.width, src.height);
    bmp.close();
    if(location.hash!=='#/puz/play/'+id || document.hidden){ wipeCanvas(src); return; }
    const edges = jigEdges(cols, rows);
    for(let p=0;p<24;p++){
      const c = document.createElement('canvas'); c.className = 'pzp'; c.dataset.p = String(p); jigGuards(c);
      const wrap = document.createElement('div'); wrap.className = 'pzpiece'; wrap.dataset.p = String(p); wrap.appendChild(c);
      wrap.addEventListener('pointerdown', onJigDown); pieces.push(c);
    }
    let order = shuffle([...Array(24).keys()]); while(order.every((v,i)=>v===i)) order = shuffle(order);
    PZ = {id, cols, rows, edges, pieces, source:src, placed:Array(24).fill(false), order, moves:0, t0:Date.now(), done:false, ms:0, wrong:null, flash:null};
    src = null; pieces = [];
    await consumeImage(id);        // view-once: the encrypted copy is forgotten here and overwritten on the relays
    if(!PZ || PZ.id!==id) return;
    renderPuz();
  }catch(e){
    if(PZ && PZ.id===id){ const z = PZ; PZ = null; endJigDrag(); (z.pieces||[]).forEach(wipeCanvas); wipeCanvas(z.source); }
    pieces.forEach(wipeCanvas); wipeCanvas(src);
    const w = $('pzwrap'); if(w && !(PZ && PZ.id===id)) w.innerHTML = '';
  }
  finally{ PZBUSY = null; }
}
function renderPuz(){
  const z = PZ; if(!z) return;
  const m = puzFit(z); z.cell = m.cell; z.pad = m.pad; z.bw = m.bw; z.bh = m.bh; z.inset = m.inset;
  if(z.source && z.pieces && z.pieces.length && !z.done){
    z.paths = z.pieces.map((_, id)=>jigPath(id, z.cols, z.rows, z.cell, z.pad, z.edges));
    z.pieces.forEach((c, id)=>{ if(c) paintJigPiece(c, z.source, id, z.cols, z.rows, z.cell, z.pad, z.paths[id]); });
  }
  const boardW = z.done ? z.bw : z.bw + z.inset*2, boardH = z.done ? z.bh : z.bh + z.inset*2;
  $app.innerHTML = `${head('puz')}<div id="pzwrap"><div class="flag center" id="pzstat"></div>
    <div id="pzboard" class="pzboard${z.done?' solved':''}" style="width:${boardW}px;height:${boardH}px"><svg id="pzout" class="pzout" width="${boardW}" height="${boardH}" aria-hidden="true"></svg><div id="pzplaced" class="pzplaced"></div></div>
    <p class="pzhint center" id="pzhint"></p>
    <div id="pztray" class="pztray"></div><div id="pzmsg" class="msg ok" style="display:none"></div></div>
    <p class="center">${reportBtn('puzzle',z.id)}</p><p class="fine">${esc(t('infoDisclaimer'))}</p>`;
  status(); bindReport(); layoutPuz();
}
function showSolved(z){
  const board = $('pzboard'); if(!board) return;
  board.classList.add('solved'); board.style.width = z.bw+'px'; board.style.height = z.bh+'px';
  if(!z.solvedCanvas && z.source){
    const c = document.createElement('canvas'); c.className = 'pzp pzsolved'; c.width = z.source.width; c.height = z.source.height;
    c.getContext('2d').drawImage(z.source, 0, 0); jigGuards(c); z.solvedCanvas = c;
    (z.pieces||[]).forEach(pc=>{ const w = pc.parentElement; wipeCanvas(pc); if(w && w.classList.contains('pzpiece')) w.remove(); });
    z.pieces = []; wipeCanvas(z.source); z.source = null;
  }
  board.replaceChildren();
  const c = z.solvedCanvas; if(!c) return;
  c.style.cssText = `width:${z.bw}px;height:${z.bh}px;display:block`;
  board.appendChild(c);
}
function layoutPuz(){
  const z = PZ; if(!z) return;
  const board = $('pzboard'), tray = $('pztray'); if(!board || !tray) return;
  const hint = $('pzhint'), stat = $('pzstat'), msg = $('pzmsg');
  if(z.done){
    tray.style.display = 'none'; if(hint) hint.style.display = 'none'; if(stat) stat.textContent = '';
    if(msg){ msg.style.display = ''; msg.textContent = t('puzSolved',{moves:z.moves, time:fmtTime(z.ms)}); }
    showSolved(z); return;
  }
  const box = z.cell + z.pad*2, trayBox = Math.round(box * JIG_TRAY);
  const svg = $('pzout');
  if(svg){ svg.replaceChildren();
    const add = (i, bad) => {
      const c = i%z.cols, r = Math.floor(i/z.cols), path = document.createElementNS('http://www.w3.org/2000/svg','path');
      path.setAttribute('d', z.paths[i]);
      path.setAttribute('transform', `translate(${z.inset + c*z.cell - z.pad} ${z.inset + r*z.cell - z.pad})`);
      path.setAttribute('fill', bad ? 'rgba(255,80,80,0.32)' : 'rgba(255,255,255,0.05)');
      path.setAttribute('stroke', bad ? '#ff5050' : 'rgba(255,255,255,0.42)');
      path.setAttribute('stroke-width', bad ? '2.5' : '1.15');
      path.setAttribute('stroke-linejoin', 'round'); path.setAttribute('stroke-linecap', 'round');
      if(!bad) path.setAttribute('stroke-dasharray', '4 3');
      svg.appendChild(path);
    };
    for(let i=0;i<24;i++) if(!z.placed[i]) add(i, z.wrong===i);
    if(z.wrong!=null && z.placed[z.wrong]) add(z.wrong, true);
  }
  const placed = $('pzplaced');
  for(let id=0;id<24;id++){
    if(!z.placed[id] || !z.pieces[id]) continue;
    const wrap = z.pieces[id].parentElement; if(!wrap) continue;
    const c = id%z.cols, r = Math.floor(id/z.cols);
    wrap.className = 'pzpiece placed'+(z.flash===id?' snap':'');
    wrap.style.cssText = `left:${z.inset + c*z.cell - z.pad}px;top:${z.inset + r*z.cell - z.pad}px;width:${box}px;height:${box}px;z-index:${z.flash===id?3:1}`;
    z.pieces[id].style.cssText = `width:${box}px;height:${box}px`;
    if(placed) placed.appendChild(wrap);
  }
  z.order.forEach(id=>{
    if(z.placed[id] || !z.pieces[id]) return;
    const wrap = z.pieces[id].parentElement; if(!wrap) return;
    wrap.className = 'pzpiece';
    wrap.style.cssText = `width:${trayBox}px;height:${trayBox}px;opacity:${JIG&&JIG.id===id?0.25:1}`;
    z.pieces[id].style.cssText = `width:${trayBox}px;height:${trayBox}px`;
    tray.appendChild(wrap);
  });
  const k = z.placed.filter(Boolean).length;
  if(stat) stat.textContent = t('puzCount',{k, n:24});
  if(hint){ hint.style.display = ''; hint.className = z.wrong!=null ? 'pzhint center bad' : 'pzhint center'; hint.textContent = z.wrong!=null ? t('puzWrong') : t('puzDragHint'); }
  if(msg) msg.style.display = 'none';
  tray.style.display = '';
}
function onJigDown(e){
  const z = PZ; if(!z || z.done || JIG) return;
  if(e.button!=null && e.button!==0) return;
  const wrap = e.currentTarget, id = +wrap.dataset.p;
  if(!z.pieces[id] || z.placed[id]) return;
  if(e.cancelable) e.preventDefault();
  const box = z.cell + z.pad*2, lift = e.pointerType==='touch' ? z.cell*0.7 : 0;
  const ghost = document.createElement('canvas'); ghost.className = 'pzp pzdrag';
  ghost.width = z.pieces[id].width; ghost.height = z.pieces[id].height;
  ghost.getContext('2d').drawImage(z.pieces[id], 0, 0); jigGuards(ghost);
  ghost.style.width = box+'px'; ghost.style.height = box+'px';
  document.body.appendChild(ghost);
  const place = (x, y) => { ghost.style.left = (x - box/2)+'px'; ghost.style.top = (y - lift - box/2)+'px'; };
  place(e.clientX, e.clientY); wrap.style.opacity = '0.25';
  const move = ev => { if(ev.cancelable) ev.preventDefault(); place(ev.clientX, ev.clientY); };
  const up = ev => {
    const g = JIG; if(!g) return;
    let hit = -1;
    if(ev.type!=='pointercancel' && PZ && $('pzboard')){
      const rect = $('pzboard').getBoundingClientRect();
      const px = ev.clientX - rect.left - PZ.inset, py = ev.clientY - g.lift - rect.top - PZ.inset;
      const col = Math.floor(px / PZ.cell), row = Math.floor(py / PZ.cell);
      if(col>=0 && col<PZ.cols && row>=0 && row<PZ.rows) hit = row*PZ.cols + col;
    }
    const pid = g.id;
    endJigDrag();
    const pz = PZ; if(!pz || pz.done) return;
    if(hit<0){ layoutPuz(); return; }
    pz.moves++;
    if(hit===pid && !pz.placed[pid]){
      pz.placed[pid] = true; pz.wrong = null;
      try{ if(navigator.vibrate) navigator.vibrate(30); }catch{}
      if(pz.placed.every(Boolean)){
        pz.done = true; pz.ms = Date.now()-pz.t0; pz.flash = null;
        publish('qm:zp:'+pz.id, {t:'zp', id:pz.id, st:'solved', moves:pz.moves, ms:pz.ms, at:Date.now()}).catch(()=>{});
      } else pz.flash = pid;
      layoutPuz();
      if(pz.flash===pid) setTimeout(()=>{ if(PZ===pz && pz.flash===pid){ pz.flash = null; const el = document.querySelector('.pzpiece.snap'); if(el) el.classList.remove('snap'); } }, 600);
    } else {
      pz.wrong = hit; layoutPuz();
      setTimeout(()=>{ if(PZ===pz && pz.wrong===hit){ pz.wrong = null; layoutPuz(); } }, 900);
    }
  };
  JIG = {id, ghost, wrap, lift, move, up};
  window.addEventListener('pointermove', move, {passive:false});
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
}

function sent(id){
  const q = R['qm:q:'+id]; if(!q) return go('#/'); const sec = secOf(q);
  VIEW = {passive:true};
  const ev = C.ev['qm:q:'+id], acks = (Sync.acks[ev.id]||new Set()).size;
  const savedTxt = n => t('saved',{n});
  $app.innerHTML = `${head(sec)}<h1 class="center" style="margin-top:20px">${esc(t('sentTitle'))}</h1>
  <p class="sub center">${th('sentBody',{title:q.title,other:OT()})}</p>
  ${q.img?`<p class="flag center" data-priv="1">${esc(imgDeleted(q.id)?t('imgDeleted'):t('privAttached'))}</p>${q.bySlot===K.mySlot?`<p class="center">${senderDeleteBtn(q.id,q.bySlot)}</p>`:''}`:''}
  <p class="flag center" id="saved">${acks?esc(savedTxt(acks)):esc(t('saving'))}</p>
  <div class="stack"><button class="ig" id="ig">${esc(t('shareStory'))}</button><button class="sec" id="hm">${esc(t('backScore'))}</button></div>`;
  VIEW.onAck = () => { const n=(Sync.acks[ev.id]||new Set()).size, el=$('saved'); if(el && n) el.textContent=savedTxt(n); };
  status(); bindSenderDelete(()=>sent(id)); $('ig').onclick = () => storyFor(id); $('hm').onclick = () => go('#/s/'+sec);
}

/* --- play --- */
async function play(id){
  const q = R['qm:q:'+id]; if(!q) { $app.innerHTML = `${head()}<p class="sub">${esc(t('loadingQuiz'))}</p>`; VIEW={passive:true}; status(); return; }
  const sec = secOf(q);
  if(q.toSlot!==K.mySlot) return go('#/round/'+id);
  VIEW = {};
  const p = playOf(id) || {t:'play', id, picks:[], fin:null}, n = q.qs.length;
  if(p.fin && !(V.play && V.play.id===id && V.play.reveal)) return go('#/round/'+id);
  if(!V.play || V.play.id!==id) V = {play:{id, started: p.picks.length>0, reveal:null, score:null}};
  const S = V.play;
  if(!S.started){
    $app.innerHTML = `${head(sec)}<h1>${th('quizzedYou',{by:nameOf(q.bySlot)})}</h1><p class="sub">${th('playIntro',{title:q.title,nq:t('nQuestions',{n}),by:nameOf(q.bySlot)})}</p>${scoreboard(sec)}<button id="st">${esc(t('start'))}</button><p class="center" style="margin-top:10px">${reportBtn('quiz',id)}</p>`;
    status(); bindStory(); bindReport(); $('st').onclick = () => { if(needAdult()) return; S.started = true; play(id); }; return;
  }
  const i = S.reveal!=null ? S.reveal.i : p.picks.length, x = q.qs[i];
  const running = S.score!=null ? S.score : null;
  let html = `<div class="prog"><i style="width:${Math.round((p.picks.length)/n*100)}%"></i></div>
    <div class="top"><span class="sub" style="margin:0">${esc(t('qOfN',{i:i+1,n}))} ${x.g?`<span class="chip">${esc(TAGNAME(x.g))}</span>`:''}</span><span class="sub" style="margin:0" id="runsc">${running!=null?esc(t('score',{s:running})):''}</span></div>
    <div class="qtext" id="qt">${esc(x.t)}</div>`;
  if(!S.reveal){
    html += x.o.map((o,j)=>`<button class="opt" data-j="${j}">${esc(o)}</button>`).join('');
    $app.innerHTML = html;
    $app.querySelectorAll('[data-j]').forEach(b=>b.onclick=async()=>{
      $app.querySelectorAll('[data-j]').forEach(z=>z.disabled=true);
      const j = +b.dataset.j, picks = [...p.picks, j], fin = picks.length>=n ? Date.now() : null;
      await publish('qm:p:'+id, {t:'play', id, picks, fin});            // guess is locked in & synced BEFORE the answer is decrypted
      const a = await answersOf(q); S.score = picks.filter((v,k)=>v===a[k]).length;
      S.reveal = {i, pick:j, correct:a[i]}; play(id); });
  } else {
    const {pick, correct} = S.reveal, ok = pick===correct;
    html += x.o.map((o,j)=>`<div class="opt ${j===correct?'ok':(j===pick?'bad':'dim')}" style="padding:14px 16px;border-radius:14px">${j===correct?'✅ ':(j===pick?'❌ ':'')}${esc(o)}</div>`).join('');
    html += `<div class="msg ${ok?'ok':'bad'}" id="rv">${ok?esc(t('correct')):th('notQuite',{by:nameOf(q.bySlot),ans:x.o[correct]})}</div>
      <button id="nx">${esc(i+1<n?t('next'):t('seeScore'))}</button>`;
    $app.innerHTML = html;
    $('nx').onclick = () => { S.reveal = null; if(i+1>=n){ V = {}; go('#/round/'+id); } else play(id); };
  }
}

/* --- results screen (+ the private image, shown ONLY here and ONLY for a perfect score) --- */
const SEEN = 'qmn.imgseen';
const seenImg = () => { try{ return new Set(JSON.parse(localStorage.getItem(SEEN))||[]); }catch{ return new Set(); } };
const isImgEv = ev => !!(ev && ev.tags && ev.tags.some(g=>g[0]==='x'));
let IMG = null, PRIVBUSY = null;   // IMG = {id, bmp}: decoded picture held in memory only while the results screen is open
function clearImage(){
  if(IMG){ try{ IMG.bmp.close(); }catch{} IMG = null; }
  document.querySelectorAll('canvas.priv').forEach(c=>{ c.width = c.height = 0; c.remove(); });
  const b = $('privbox'); if(b) b.innerHTML = '';
}
function drawPriv(){
  const box = $('privbox'); if(!box || !IMG) return;
  box.innerHTML = `<div class="card center"><h2>${esc(t('privHead'))}</h2></div>`;
  const c = document.createElement('canvas'); c.className = 'priv'; c.width = IMG.bmp.width; c.height = IMG.bmp.height;
  c.getContext('2d').drawImage(IMG.bmp, 0, 0);
  ['contextmenu','dragstart','selectstart'].forEach(ev=>c.addEventListener(ev, e=>e.preventDefault()));
  box.firstChild.appendChild(c);
  const note = document.createElement('p'); note.className = 'fine'; note.dataset.disclaimer = '1'; note.textContent = t('infoDisclaimer');
  box.firstChild.appendChild(note);
  const rp = document.createElement('p'); rp.className = 'center'; rp.innerHTML = reportBtn('picture', IMG.id); box.firstChild.appendChild(rp); bindReport();
}
async function privImage(id){
  const box = $('privbox'); if(!box) return;
  if(IMG && IMG.id===id && !imgDeleted(id)) return drawPriv();
  if(PRIVBUSY===id) return;
  const ev = C.ev['qm:i:'+id];
  if(imgDeleted(id)){ if(IMG && IMG.id===id) clearImage(); box.innerHTML = `<div class="flag center" id="privgone">${esc(t('imgDeletedBySender'))}</div>`; return; }
  if(seenImg().has(id) || (ev && !isImgEv(ev))){ box.innerHTML = `<div class="flag center" id="privgone">${esc(t('privCleared'))}</div>`; return; }
  if(!ev){ box.innerHTML = `<div class="flag center" id="privwait">${esc(t('privLoading'))}</div>`; return; }
  PRIVBUSY = id;
  try{
    const u = unb64(ev.content), key = await imgKey(id);
    const bytes = new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM', iv:u.slice(0,12)}, key, u.slice(12)));
    let bmp; try{ bmp = await createImageBitmap(new Blob([bytes],{type:'image/jpeg'})); } finally { bytes.fill(0); u.fill(0); }
    if(location.hash!=='#/round/'+id || document.hidden || IMG){ bmp.close(); return; }
    IMG = {id, bmp};
    await consumeImage(id);       // view-once: forget it on this device and overwrite it on the relays BEFORE/while it is on screen
    drawPriv();
  }catch(e){ box.innerHTML = ''; }
  finally{ PRIVBUSY = null; }
}
async function consumeImage(id){
  const s = seenImg(); s.add(id); try{ localStorage.setItem(SEEN, JSON.stringify([...s])); }catch{}
  delete R['qm:i:'+id];
  await publish('qm:i:'+id, {t:'imgx', id, at:Date.now()});   // tiny tombstone replaces the encrypted image in the local cache and on the relays
}

/* sender delete: the person who sent a private picture can remove it from the relays at any time, before or after the partner has viewed it.
   1) the same tombstone replacement consumeImage uses, 2) a kind-5 deletion request naming the picture record, sent to every relay. */
const DELK = 'qmn.imgdel';
const deletedImg = () => { try{ return new Set(JSON.parse(localStorage.getItem(DELK))||[]); }catch{ return new Set(); } };
function imgDeleted(id){ if(deletedImg().has(id)) return true; const r = R['qm:i:'+id]; return !!(r && r.t==='imgx' && r.by==='sender'); }
async function senderDeleteImage(id){
  const dt = 'qm:i:'+id, prev = C.ev[dt];
  const s = deletedImg(); s.add(id); try{ localStorage.setItem(DELK, JSON.stringify([...s])); }catch{}
  const seen = seenImg(); seen.add(id); try{ localStorage.setItem(SEEN, JSON.stringify([...seen])); }catch{}
  delete R[dt];
  const created_at = Math.max(now(), ((prev||{}).created_at||0)+1);
  const stub = NostrLite.finalizeEvent({kind:KIND, created_at: created_at + 1, tags:[['d',dt]], content: await encJSON({t:'imgx', id, at:Date.now(), by:'sender'})}, K.sk);
  C.ev[dt] = stub; R[dt] = {t:'imgx', id, by:'sender'};
  const tags = [['a', `${KIND}:${K.pk}:${dt}`], ['k', String(KIND)]];
  if(prev && prev.id && isImgEv(prev)) tags.unshift(['e', prev.id]);
  const del = NostrLite.finalizeEvent({kind:5, created_at, tags, content:'deleted by sender'}, K.sk);
  C.del = C.del || {}; C.del[dt] = del;   // kept so relays that were offline get the request when they reconnect
  saveC(); Sync.send(stub); Sync.send(del);
  clearImage(); clearPuzzle();
}
function senderDeleteBtn(id, bySlot){
  if(bySlot!==K.mySlot) return '';
  if(imgDeleted(id)) return '';
  return `<div style="margin-top:6px"><button class="small sec" data-delimg="${id}">${esc(t('imgDelete'))}</button></div>`;
}
function bindSenderDelete(redraw){
  $app.querySelectorAll('[data-delimg]').forEach(b=>b.onclick=async()=>{
    if(!confirm(t('imgDeleteConfirm'))) return;
    b.disabled = true; await senderDeleteImage(b.dataset.delimg); toast(t('imgDeleted')); redraw();
  });
}
['pagehide','beforeunload'].forEach(e=>window.addEventListener(e, ()=>{ clearImage(); clearPuzzle(); }));
document.addEventListener('visibilitychange', ()=>{ if(document.hidden){ clearImage(); clearPuzzle(); } else if(K && /^#?\/(round|puz\/play|puz\/mine)\//.test(location.hash.replace(/^#/,'')||'')) route(true); });

function round(id){
  const q = R['qm:q:'+id]; if(!q) return go('#/'); const sec = secOf(q);
  VIEW = {passive:true};
  const s = SC[id], n = q.qs.length, mineToPlay = q.toSlot===K.mySlot, who = nameOf(q.toSlot), p = playOf(id);
  if(s==null){ $app.innerHTML = `${head(sec)}<h1>“${esc(q.title)}”</h1><p class="sub">${p&&p.picks.length?th('answering',{who,k:p.picks.length,n}):th('waitingPlay',{who})}</p><button class="ig" id="ig">${esc(t('shareStory'))}</button><div style="margin-top:10px"><button class="sec" id="hm">${esc(t('back'))}</button></div>`;
    status(); $('ig').onclick=()=>storyFor(id); $('hm').onclick=()=>go('#/s/'+sec); return; }
  const emoji = s===n?'🏆':s>=n/2?'🎉':'😅';
  $app.innerHTML = `${head(sec)}<h1 class="center">${emoji} ${mineToPlay?esc(t('youGot')):th('whoGot',{who})}</h1><div class="big" id="final">${outOf(s,n)}</div>
  <p class="sub center">${mineToPlay?th('onTheirQuiz',{by:nameOf(q.bySlot),title:q.title}):th('onYourQuiz',{title:q.title})}</p>${mineToPlay && s===n && n===NQ && q.img && sec==='btc' ? '<div id="privbox"></div>' : ''}${scoreboard(sec)}
  <div class="stack"><button class="ig" id="ig">${esc(t('shareScoreStory'))}</button>
  <button class="sec" id="mk">✏️ ${mineToPlay?th('myTurn',{other:OT()}):th('makeAnother',{other:OT()})}</button><button class="sec" id="hm">${esc(t('scoreboardBtn'))}</button></div>`;
  if(q.bySlot!==K.mySlot){ const r = document.createElement('p'); r.className = 'center'; r.style.marginTop = '10px'; r.innerHTML = reportBtn('quiz',id); $app.appendChild(r); }
  status(); bindStory(); bindReport(); $('ig').onclick=()=>storyFor(id); $('mk').onclick=()=>{ V={}; go('#/create/'+sec); }; $('hm').onclick=()=>go('#/s/'+sec);
  if(mineToPlay && s===n && n===NQ && q.img && sec==='btc') privImage(id);   // perfect score only; below that nothing about an image is rendered anywhere
}

/* ---------------- Report and block (stored on this device only: QYZ4U has no accounts and no server) ---------------- */
const REPK = 'qyz4u.reports', BLKK = 'qyz4u.blocked', SUPPORT = '[support email]';
const reportsAll = () => { try{ return JSON.parse(localStorage.getItem(REPK))||[]; }catch{ return []; } };
const blockedAll = () => { try{ return JSON.parse(localStorage.getItem(BLKK))||{}; }catch{ return {}; } };
const pairId = () => K ? K.pk.slice(0,20) : '';
const isBlocked = () => !!(K && blockedAll()[pairId()]);
function saveReport(r){ const a = reportsAll(); a.push(r); try{ localStorage.setItem(REPK, JSON.stringify(a)); }catch{} }
function blockPartner(){
  const b = blockedAll(); b[pairId()] = {name:OT(), at:new Date().toISOString()}; try{ localStorage.setItem(BLKK, JSON.stringify(b)); }catch{}
  clearImage(); clearPuzzle(true); Sync.stop();
  // forget the partner's encrypted pictures cached on this phone so nothing from them can be opened here
  const theirs = new Set([...quizzes().filter(q=>q.bySlot!==K.mySlot).map(q=>q.id), ...puzzles().filter(z=>z.bySlot!==K.mySlot).map(z=>z.id)]);
  for(const dt of Object.keys(C.ev)) if(dt.startsWith('qm:i:') && theirs.has(dt.slice(5)) && isImgEv(C.ev[dt])){ delete C.ev[dt]; delete R[dt]; }
  saveC();
}
function unblockPartner(){ const b = blockedAll(); delete b[pairId()]; try{ localStorage.setItem(BLKK, JSON.stringify(b)); }catch{} Sync.start(); }
const reportBtn = (kind, id) => `<button class="small sec report" data-report="${esc(kind)}:${esc(id||'')}">🚩 ${esc(t('reportBtn'))}</button>`;
function bindReport(){ document.querySelectorAll('[data-report]').forEach(b=>b.onclick=()=>{ const [k,...r] = b.dataset.report.split(':'); reportSheet(k, r.join(':')); }); }
const REASONS = ['repHarass','repUnwanted','repMinor','repConsent','repOther'];
function reportSheet(kind, id){
  const old = $('reportsheet'); if(old) old.remove();
  const m = document.createElement('div'); m.className = 'modal'; m.id = 'reportsheet';
  m.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><h2>🚩 ${esc(t('reportTitle',{other:OT()}))}</h2>
    <p class="sub">${esc(t('reportLead'))}</p>
    ${REASONS.map((k,i)=>`<label class="check"><input type="radio" name="rr" value="${k}" ${i===0?'checked':''}> <span>${esc(t(k))}</span></label>`).join('')}
    <label>${esc(t('reportNote'))}</label><textarea id="rnote" maxlength="500" rows="3" style="width:100%;font:inherit;color:var(--txt);background:#00000040;border:1px solid var(--line);border-radius:12px;padding:10px"></textarea>
    <label class="check"><input type="checkbox" id="rblock"> <span>${esc(t('reportAlsoBlock',{other:OT()}))}</span></label>
    <div class="stack" style="margin-top:12px"><button id="rsave">${esc(t('reportSave'))}</button><button class="sec" id="rcancel">${esc(t('cancel'))}</button></div>
    <p class="fine">${esc(t('reportFine',{email:SUPPORT}))}</p></div>`;
  document.body.appendChild(m);
  m.querySelector('#rcancel').onclick = () => m.remove();
  m.onclick = e => { if(e.target===m) m.remove(); };
  m.querySelector('#rsave').onclick = () => {
    const reason = (m.querySelector('input[name=rr]:checked')||{}).value || 'repOther', block = m.querySelector('#rblock').checked;
    saveReport({id:rid(), at:new Date().toISOString(), partner:OT(), pair:pairId().slice(0,12), item:kind+(id?':'+id:''), reason, note:m.querySelector('#rnote').value.trim().slice(0,500), blocked:block});
    if(block) blockPartner();
    m.querySelector('.sheet').innerHTML = `<h2>✅ ${esc(t('reportSaved'))}</h2><p class="sub" id="report-done">${esc(t('reportSavedBody',{email:SUPPORT}))}</p>
      <div class="stack"><a class="btn sec" href="#/safety" id="rsafety">${esc(t('safetyOpen'))}</a><button class="sec" id="rclose">${esc(t('close'))}</button></div>`;
    m.querySelector('#rclose').onclick = () => { m.remove(); route(true); };
    m.querySelector('#rsafety').onclick = () => m.remove();
  };
}
function safetyView(){
  VIEW = {};
  const ot = OT(), mine = reportsAll().filter(r=>r.pair===pairId().slice(0,12)).reverse(), bl = isBlocked();
  $app.innerHTML = `${head()}<div id="screen-safety"><div class="secbar"><button class="small sec" data-menu="1">← ${esc(t('menuBtn'))}</button></div>
    <h1>${esc(t('safetyTitle'))}</h1>
    <div class="card"><h2>🚩 ${esc(t('reportTitle',{other:ot}))}</h2><p class="sub">${esc(t('reportLead'))}</p>${reportBtn('partner','')}</div>
    <div class="card"><h2>⛔ ${esc(bl?t('blockedTitle',{other:ot}):t('blockTitle',{other:ot}))}</h2><p class="sub">${esc(t('blockHelp',{other:ot}))}</p>
      ${bl?`<button class="sec" id="unblock">${esc(t('unblockBtn',{other:ot}))}</button>`:`<button class="sec" id="block">${esc(t('blockBtn',{other:ot}))}</button>`}</div>
    <div class="card"><h2>${esc(t('reportsSaved'))}</h2>${mine.length?mine.map(r=>`<div class="item" data-rep="${esc(r.id)}"><div><div class="t">${esc(t(r.reason))}</div><div class="s">${esc(new Date(r.at).toLocaleString())} · ${esc(r.item)}${r.blocked?' · '+esc(t('blockedWord')):''}</div>${r.note?`<div class="s">“${esc(r.note)}”</div>`:''}</div></div>`).join(''):`<p class="sub" style="margin:0">${esc(t('reportsNone'))}</p>`}
      <p class="fine">${esc(t('reportsLocal'))}</p></div>
    <div class="card"><h2>${esc(t('takedownTitle'))}</h2><p class="sub" id="takedown">${esc(t('takedownBody',{email:SUPPORT}))}</p></div></div>`;
  bindReport();
  if($('block')) $('block').onclick = () => { if(!confirm(t('blockConfirm',{other:ot}))) return; blockPartner(); toast(t('blockedToast',{other:ot})); go('#/'); };
  if($('unblock')) $('unblock').onclick = () => { unblockPartner(); toast(t('unblockedToast',{other:ot})); safetyView(); };
}
function blockedView(){
  VIEW = {}; const ot = OT();
  $app.innerHTML = `${head()}<div class="card" id="blocked-card"><h2>⛔ ${esc(t('blockedTitle',{other:ot}))}</h2><p class="sub">${esc(t('blockHelp',{other:ot}))}</p>
    <div class="stack"><a class="btn sec" href="#/safety">${esc(t('safetyOpen'))}</a><button class="sec" id="sw2">${esc(t('switchNames'))}</button></div></div>`;
  $('sw2').onclick = () => unpair();
}

/* ---------------- Information (disclaimer) ---------------- */
function showInfo(){
  const old = document.getElementById('infosheet'); if(old) old.remove();
  const m = document.createElement('div'); m.className = 'modal'; m.id = 'infosheet';
  m.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><h2>${esc(t('infoTitle'))}</h2><p class="sub">${esc(t('infoAbout'))}</p>
    <h2 style="font-size:16px">🔒 ${esc(t('infoPrivTitle'))}</h2><p class="sub" id="disclaimer">${esc(t('infoDisclaimer'))}</p>
    <p class="fine"><a href="#/plans">${esc(t('navPlans'))}</a> · <a href="#/unlock">${esc(t('unlockHave'))}</a> · <a href="#/privacy">${esc(t('navPrivacy'))}</a> · <a href="#/terms">${esc(t('navTerms'))}</a></p>
    <button class="sec" id="infoclose">${esc(t('close'))}</button></div>`;
  document.body.appendChild(m);
  m.querySelector('#infoclose').onclick = () => m.remove();
  m.querySelectorAll('a').forEach(a => a.addEventListener('click', () => m.remove()));
  m.onclick = e => { if(e.target===m) m.remove(); };
}
window.addEventListener('qyz-lang', () => {
  const m = $('pair') && $('me') ? {me:$('me').value, other:$('other').value, code:$('code')?$('code').value:''} : null; if(m) PD = m;
  if(document.getElementById('infosheet')) showInfo();
  route(true);
});
{ const b = document.getElementById('infobtn'); if(b) b.onclick = showInfo; }

/* ---------------- Instagram story image (1080×1920, drawn in the browser) ---------------- */
function wrap(x, text, maxW){ const sp = text.includes(' '), words = sp ? text.split(' ') : Array.from(text), lines=[]; let cur='';
  for(const w of words){ const tt = cur?(sp?cur+' '+w:cur+w):w; if(x.measureText(tt).width>maxW && cur){ lines.push(cur); cur=w; } else cur=tt; }
  if(cur) lines.push(cur); return lines; }
function heart(x, cx, cy, s, col){ x.save(); x.translate(cx,cy); x.scale(s/32,s/32); x.fillStyle=col; x.beginPath();
  x.moveTo(0,10); x.bezierCurveTo(-30,-12,-14,-34,0,-18); x.bezierCurveTo(14,-34,30,-12,0,10); x.fill(); x.restore(); }
async function storyImage(o){
  const c = document.createElement('canvas'); c.width=1080; c.height=1920; const x = c.getContext('2d'); x.direction = document.documentElement.dir==='rtl' ? 'rtl' : 'ltr';
  const F = 'system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif';
  const g = x.createLinearGradient(0,0,1080,1920); g.addColorStop(0,'#1b1033'); g.addColorStop(.55,'#4a1d6e'); g.addColorStop(1,'#ff5fa2'); x.fillStyle=g; x.fillRect(0,0,1080,1920);
  [[140,260,70,'#ff5fa255'],[930,380,110,'#5fb4ff44'],[880,1640,90,'#ffffff33'],[170,1560,120,'#ff5fa244'],[560,1800,60,'#ffffff22']].forEach(h=>heart(x,...h));
  x.textAlign='center'; x.fillStyle='#fff';
  x.font=`800 64px ${F}`; x.fillText('QYZ4U', 500, 250); heart(x, 690, 228, 44, '#ff5fa2');
  x.save(); x.strokeStyle='#ffe7a8'; x.fillStyle='#ffe7a8'; x.lineWidth=6; x.lineCap='round';
  x.beginPath(); x.moveTo(646,268); x.lineTo(742,188); x.stroke();
  x.beginPath(); x.moveTo(742,188); x.lineTo(716,192); x.lineTo(736,214); x.closePath(); x.fill();
  x.restore();
  x.fillStyle='#ffffff24'; x.beginPath(); if(x.roundRect) x.roundRect(90,380,900,1180,60); else x.rect(90,380,900,1180); x.fill(); x.strokeStyle='#ffffff40'; x.lineWidth=3; x.stroke();
  x.fillStyle='#d9cdf7'; x.font=`600 44px ${F}`; x.fillText(o.kind==='score' ? t('storyTook',{to:o.to,by:o.by}) : t('storyMade',{to:o.to,by:o.by}), 540, 500);
  x.fillStyle='#fff'; x.font=`800 76px ${F}`; let y = 640;
  wrap(x, `“${o.title}”`, 800).slice(0,4).forEach(l=>{ x.fillText(l, 540, y); y+=92; });
  if(o.kind==='score'){
    x.font=`900 300px ${F}`; const sg = x.createLinearGradient(300,0,780,0); sg.addColorStop(0,'#ff8cc0'); sg.addColorStop(1,'#8fd0ff'); x.fillStyle=sg;
    x.fillText(`${o.score}/${o.total}`, 540, y+290);
    x.fillStyle='#fff'; x.font=`700 60px ${F}`; x.fillText(outOf(o.score,o.total), 540, y+400);
    x.fillStyle='#d9cdf7'; x.font=`500 44px ${F}`; x.fillText(o.score===o.total?t('perfect'):o.score>=o.total/2?t('notBad'):t('improve'), 540, y+480);
  } else {
    x.font=`900 220px ${F}`; x.fillStyle='#ff8cc0'; x.fillText(`${o.total}`, 540, y+250);
    x.fillStyle='#fff'; x.font=`700 60px ${F}`; x.fillText(t('questionsWord'), 540, y+340);
    x.fillStyle='#d9cdf7'; x.font=`500 46px ${F}`; x.fillText(o.done!=null ? t('storyScored',{to:o.to,s:o.done,n:o.total}) : t('canGet',{to:o.to,n:o.total}), 540, y+440);
  }
  if(o.totals){ x.strokeStyle='#ffffff40'; x.lineWidth=3; x.beginPath(); x.moveTo(190,1400); x.lineTo(890,1400); x.stroke();
    x.fillStyle='#d9cdf7'; x.font=`600 40px ${F}`; x.fillText(t('runningScore'), 540, 1462);
    x.font=`800 58px ${F}`; x.fillStyle='#ffe0ef'; x.fillText(`${o.totals[0][0]} ${o.totals[0][1]}  ·  ${o.totals[1][0]} ${o.totals[1][1]}`, 540, 1530); }
  x.fillStyle='#ffffffcc'; x.font=`600 40px ${F}`; x.fillText(t('canBeat'), 540, 1720);
  return {canvas:c, blob: await new Promise(r=>c.toBlob(r,'image/png'))};
}
async function storyFor(id){
  const q = R['qm:q:'+id]; if(!q) return; const s = SC[id], T = totals(secOf(q));
  const o = {kind: s!=null?'score':'quiz', title:q.title, by:nameOf(q.bySlot), to:nameOf(q.toSlot), score:s, total:q.qs.length,
    totals:[[nameOf('a'),T.a.pts],[nameOf('b'),T.b.pts]]};
  const {canvas, blob} = await storyImage(o);
  window.__lastStory = canvas;                        // for testing
  const file = new File([blob], `quizme-${o.kind}-${id}.png`, {type:'image/png'});
  const text = o.kind==='score' ? t('shareTextScore',{to:o.to,s:o.score,n:o.total,by:o.by,title:o.title}) : t('shareTextQuiz',{by:o.by,to:o.to,n:o.total,title:o.title});
  const url = SHARE_URL;   // short link, same wherever the quiz is opened
  let can=false; try{ can = !!(navigator.canShare && navigator.canShare({files:[file]})); }catch{}
  if(can){
    try{ await navigator.share({files:[file], title:'QYZ4U ♥', text}); return; }
    catch(e){ if(e && e.name==='AbortError') return; }
  }
  fallbackSheet(blob, file.name, text, url);
}
function fallbackSheet(blob, name, text, url){
  const u = URL.createObjectURL(blob), m = document.createElement('div'); m.className='modal'; m.id='storysheet';
  m.innerHTML = `<div class="sheet"><h2 class="center">${esc(t('igSheetTitle'))}</h2><img id="storyimg" src="${u}" alt="${esc(t('storyAlt'))}">
    <div class="stack"><a class="btn" id="dl" href="${u}" download="${esc(name)}">${esc(t('saveImg'))}</a>
    <button class="sec" id="lt">${esc(t('shareTextInstead'))}</button><button class="sec" id="cl">${esc(t('close'))}</button></div>
    <p class="fine">${esc(t('igFine'))}</p></div>`;
  document.body.appendChild(m);
  m.querySelector('#cl').onclick = () => { m.remove(); URL.revokeObjectURL(u); };
  m.querySelector('#lt').onclick = async () => {
    if(navigator.share){ try{ await navigator.share({title:'QYZ4U ♥', text, url}); return; }catch(e){ if(e.name==='AbortError') return; } }
    try{ await navigator.clipboard.writeText(`${text} ${url}`); toast(t('copied')); }catch{ prompt(t('copyPrompt'), `${text} ${url}`); }
  };
}

/* ---------------- public product pages (start, plans, privacy, terms) ---------------- */
let ageMem = false;
/* 18+ gate: the answer is remembered on this device. '1' = confirmed 18 or older, 'no' = said under 18 (uploads and quizzes stay blocked). */
function adultOk(){ if(ageMem) return true; try{ return localStorage.getItem('qyz4u.adult')==='1'; }catch{ return false; } }
function adultDeclined(){ if(ageMem) return false; try{ return localStorage.getItem('qyz4u.adult')==='no'; }catch{ return false; } }
function setAdult(on){ ageMem = on===true; try{ localStorage.setItem('qyz4u.adult', on===true?'1':on==='no'?'no':'0'); }catch{} }
let AGE_NEXT = '#/';
function ageView(next){
  VIEW = {}; if(next) AGE_NEXT = next;
  const no = adultDeclined();
  $app.innerHTML = `<div id="screen-age">${publicBar()}<h1>${esc(t('ageTitle'))}</h1>
    ${no ? `<div class="card" id="age-blocked"><p class="msg bad" style="margin-top:0">${esc(t('ageBlocked'))}</p><p class="fine">${esc(t('ageBlockedHelp'))}</p></div>
      <div class="stack"><button class="sec" id="age-change">${esc(t('ageChange'))}</button></div>`
    : `<div class="card"><p style="margin-top:0">${esc(t('ageBody'))}</p></div>
      <div class="stack"><button id="age-yes">${esc(t('ageYes'))}</button><button class="sec" id="age-no">${esc(t('ageNo'))}</button></div>
      <p class="fine"><a href="#/terms">${esc(t('navTerms'))}</a> · <a href="#/privacy">${esc(t('navPrivacy'))}</a></p>`}</div>`;
  if($('age-yes')) $('age-yes').onclick = () => { setAdult(true); const n = AGE_NEXT; AGE_NEXT = '#/'; go(n==='#/age'?'#/':n); };
  if($('age-no')) $('age-no').onclick = () => { setAdult('no'); ageView(); };
  if($('age-change')) $('age-change').onclick = () => { setAdult(false); ageView(); };
}
const needAdult = () => { if(adultOk()) return false; ageView(location.hash||'#/'); return true; };
function publicBar(){
  return `<p class="backrow"><a class="backlink" href="#/">← ${esc(t('back'))}</a></p><div class="top"><div class="brand">${LOGO()}<h1>QYZ4U ♥</h1></div></div>`;
}
function startView(){
  VIEW = {};
  const paired = isPaired(), ok = adultOk();
  const steps = [['step1t','step1dNow'],['step2t','step2d'],['step3t','step3d']];
  const features = [['main','💞',t('secMain'),t('menuMainDesc')],['btc','🎭','Behind the Curtain',t('menuBtcDesc')],['puz','🧩',t('secPuz'),t('menuPuzDesc')],['fun','😂',t('secFun'),t('menuFunDesc')]];
  $app.innerHTML = `<div id="screen-start">
    <div class="center logo-hero">${LOGO()}</div>
    <p class="kicker center">${esc(t('startKicker'))}</p>
    <h1 class="center" id="start-title">QYZ4U ♥</h1>
    <p class="sub center hero-lead">${esc(t('startLead'))}</p>
    ${paired ? '' : adultDeclined() ? `<div class="msg bad" id="age-blocked">${esc(t('ageBlocked'))}</div><p class="fine"><a href="#/age" id="age-review">${esc(t('ageChange'))}</a></p>` : `<label class="check"><input type="checkbox" id="ageok" ${ok?'checked':''}> <span>${esc(t('startAgree'))}</span></label>
      <p class="fine"><a href="#/age" id="age-under">${esc(t('ageNoLink'))}</a></p>
      <p class="fine"><a href="#/terms">${esc(t('navTerms'))}</a> · <a href="#/privacy">${esc(t('navPrivacy'))}</a></p>`}
    <div class="stack">
      <button id="startgo" ${!paired && (!ok || adultDeclined()) ? 'disabled' : ''}>${esc(paired ? t('continueGames') : t('startCta'))}</button>
      <a class="btn sec" href="#/plans">${esc(t('startPlans'))}</a>
    </div>
    <p class="fine center">${esc(t('startFreeNote'))}</p>
    <h2>${esc(t('startHow'))}</h2>
    <div class="card">${steps.map((s,i)=>`<div class="step"><span class="num">${i+1}</span><span><b>${esc(t(s[0]))}</b><span class="ds">${esc(t(s[1]))}</span></span></div>`).join('')}</div>
    <p class="fine">${esc(t('pairWarnNow'))}</p>
    <h2>${esc(t('startInside'))}</h2>
    <div class="card">${features.map(([k,ic,nm,ds])=>`<div class="feature" data-feature="${k}"><span class="ti" aria-hidden="true">${ic}</span><span><b>${esc(nm)}</b><span class="ds">${esc(ds)}</span></span></div>`).join('')}</div>
    <div class="card">
      <h2>${esc(t('startPrivTitle'))}</h2>
      <p class="sub" style="margin:0">${esc(t('startPriv'))}</p>
      <blockquote class="quote" data-disclaimer="1">${esc(t('infoDisclaimer'))}</blockquote>
    </div>
    <p class="fine">${esc(t('startAge'))}</p>
    <p class="fine">${esc(t('startInstall'))}</p>
  </div>`;
  $('startgo').onclick = () => {
    if(!paired && (adultDeclined() || !($('ageok') && $('ageok').checked))) return;
    if(!paired) setAdult(true);
    go(paired ? '#/' : '#/pair');
  };
  if($('ageok')) $('ageok').onchange = () => { setAdult($('ageok').checked); $('startgo').disabled = !$('ageok').checked; };
}
function renderBlocks(blocks){
  return blocks.map(b => b[0]==='h' ? `<h2>${esc(t(b[1]))}</h2>` : b[0]==='q' ? `<blockquote class="quote" data-disclaimer="1">${esc(t(b[1]))}</blockquote>` : `<p>${esc(t(b[1]))}</p>`).join('');
}
function legalPage(id, titleKey, blocks){
  VIEW = {};
  $app.innerHTML = `<div id="screen-${id}">${publicBar()}<h1>${esc(t(titleKey))}</h1><p class="fine" id="legal-date">${esc(t('legalUpdated'))}</p><div class="legal">${renderBlocks(blocks)}</div></div>`;
}
const PRIVACY = [
  ['p','privacyIntro'],
  ['h','privacyNamesH'],
  ['p','privacyNames'],
  ['h','privacySyncH'],
  ['p','privacySync'],
  ['h','privacyPicH'],
  ['p','privacyPic'],
  ['q','infoDisclaimer'],
  ['p','privacyPicLeave'],
  ['p','privacyPic2'],
  ['p','privacyShot'],
  ['h','privacyReportH'],
  ['p','privacyReport'],
  ['h','privacyShareH'],
  ['p','privacyShare'],
  ['h','privacyPayH'],
  ['p','privacyPay'],
  ['h','privacyNotH'],
  ['p','privacyNot'],
  ['h','privacyKidsH'],
  ['p','privacyKids'],
  ['h','privacyChangeH'],
  ['p','privacyChange'],
  ['h','privacyContactH'],
  ['p','privacyContact']
];
const TERMS = [
  ['p','termsIntro'],
  ['h','termsWhoH'],
  ['p','termsWho'],
  ['p','termsWho2'],
  ['h','termsPlayH'],
  ['p','termsPlay'],
  ['h','termsContentH'],
  ['p','termsContent'],
  ['h','termsPicH'],
  ['p','termsPic'],
  ['q','infoDisclaimer'],
  ['p','termsPic2'],
  ['p','termsPicLeave'],
  ['h','termsReportH'],
  ['p','termsReport'],
  ['h','termsBreakH'],
  ['p','termsBreak'],
  ['h','termsAdviceH'],
  ['p','termsAdvice'],
  ['h','termsPriceH'],
  ['p','termsPrice'],
  ['h','termsAsIsH'],
  ['p','termsAsIs'],
  ['h','termsStopH'],
  ['p','termsStop'],
  ['h','termsChangeH'],
  ['p','termsChange']
];
/* ---------------- unlock code (couple pass) ---------------- */
function unlockView(prefill){
  VIEW = {};
  const U = window.QYZ_UNLOCK, e = U && U.get();
  const st = e ? `<div class="card" id="unlock-status"><span class="pill">${esc(t('unlockedBadge'))}</span>
      <h2 style="margin-top:8px">${esc(t('unlockedTitle'))}</h2><p class="sub" style="margin:0">${esc(t('unlockedBody',{date:new Date(e.at).toLocaleDateString()}))}</p>
      ${e.test?`<p class="notice" id="unlock-test">${esc(t('unlockedTest'))}</p>`:''}</div>` : '';
  $app.innerHTML = `<div id="screen-unlock">${publicBar()}<h1>${esc(t('unlockTitle'))}</h1>${st}
    <div class="card"><p class="sub" style="margin-top:0">${esc(t('unlockLead'))}</p>
      <label for="ucode">${esc(t('unlockLabel'))}</label><input id="ucode" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="QYZ-XXXX-XXXX-XXXX-XXXX" maxlength="40" value="${esc(prefill||'')}">
      <div class="flag" id="uerr"></div><div style="margin-top:12px"><button id="ugo">${esc(t('unlockBtn'))}</button></div></div>
    <p class="fine">${esc(t('unlockFine'))}</p></div>`;
  $('ugo').onclick = async () => {
    if(!U){ $('uerr').textContent = t('unlockErrUnknown'); return; }
    $('ugo').disabled = true; $('uerr').className = 'flag'; $('uerr').textContent = t('unlockChecking');
    const r = await U.redeem($('ucode').value);
    $('ugo').disabled = false;
    if(!r.ok){ $('uerr').className = 'flag bad'; $('uerr').textContent = t(r.why==='format'?'unlockErrFormat':'unlockErrUnknown'); return; }
    toast(t('unlockedToast')); unlockView();
  };
  $('ucode').onkeydown = ev => { if(ev.key==='Enter') $('ugo').click(); };
}

function plansPage(){
  VIEW = {};
  const paired = isPaired();
  const lis = keys => keys.map(k=>`<li>${esc(t(k))}</li>`).join('');
  $app.innerHTML = `<div id="screen-plans">${publicBar()}
    <h1 id="plans-title">${esc(t('plansTitle'))}</h1>
    <p class="sub">${esc(t('plansLead'))}</p>
    <div class="notice banner" id="plans-banner">${esc(t('plansBanner'))}</div>
    <section class="plan" id="plan-free">
      <span class="pill">${esc(t('planNowBadge'))}</span>
      <h2>${esc(t('planNowName'))}</h2>
      <div class="price" id="plan-free-price">${esc(t('planNowPrice'))}</div>
      <p class="sub">${esc(t('planNowUnit'))}</p>
      <ul>${lis(['planNow1','planNow2','planNow3','planNow4','planNow5','planNow6'])}</ul>
      <button id="planstart">${esc(paired ? t('planNowCtaMenu') : t('planNowCta'))}</button>
    </section>
    <section class="plan proposed" id="plan-pass">
      <span class="pill wait">${esc(t('planProBadge'))}</span>
      <h2>${esc(t('planProName'))}</h2>
      <div class="price" id="plan-pass-price">${esc(t('planProPrice'))}</div>
      <p class="sub">${esc(t('planProUnit'))}</p>
      ${window.QYZ_UNLOCK && QYZ_UNLOCK.unlocked() ? `<p><span class="pill" id="plan-unlocked">${esc(t('unlockedBadge'))}</span></p>` : ''}
      <ul>${lis(['planPro1','planPro2','planPro3'])}</ul>
      <button class="sec" id="planpay" disabled aria-describedby="plan-note">${esc(t('planProCta'))}</button>
      <p class="fine" id="plan-note">${esc(t('planProWhy'))}</p>
      <p class="center"><a href="#/unlock" id="plan-unlock-link">${esc(t('unlockHave'))}</a></p>
    </section>
    <p class="fine" id="plan-foot">${esc(t('planFoot'))}</p></div>`;
  $('planstart').onclick = () => { if(paired) return go('#/'); go(adultOk() ? '#/pair' : '#/'); };
}

/* ---------------- router ---------------- */
async function route(soft){
  const h = location.hash.replace(/^#/,'') || '/';
  if(!soft){ window.scrollTo(0,0); ['infosheet','reportsheet'].forEach(x=>{ const el=document.getElementById(x); if(el) el.remove(); }); }
  if(IMG && h!=='/round/'+IMG.id && h!=='/puz/mine/'+IMG.id) clearImage();
  if(PZ && h!=='/puz/play/'+PZ.id) clearPuzzle();       // leaving the results screen removes the private image from memory and DOM
  if(h==='/privacy') return legalPage('privacy','privacyTitle',PRIVACY);
  if(h==='/terms') return legalPage('terms','termsTitle',TERMS);
  if(h==='/plans') return plansPage();
  if(h==='/age') return ageView();
  if(h==='/unlock' || h.startsWith('/unlock/')) return unlockView(decodeURIComponent(h.slice(8)));
  const rawJoin = readJoin();
  if(rawJoin && codeOk(normCode(rawJoin))){
    const c = normCode(rawJoin);
    if(isPaired() && normCode(P.code)===c){ location.replace(location.pathname+'#/'); return; }
    try{ sessionStorage.setItem('qyz4u.join', c); }catch{}
    PD = Object.assign({}, PD||{}, {code:c, join:true});
    if(!adultOk()) return ageView('#/join-name');
    const me = savedName();
    if(me){
      const slot = (P && normCode(P.code)===c && (P.slot==='a'||P.slot==='b')) ? P.slot : 'b';
      await completePair({me, other:(P && normCode(P.code)===c && P.other)||'', code:c, slot});
      location.replace(location.pathname+'#/'); return;
    }
    if(h!=='/join-name'){ location.replace(location.pathname+'#/join-name'); return; }
  }
  if(!(PD && PD.code)){ try{ const j = sessionStorage.getItem('qyz4u.join'); if(j) PD = Object.assign({}, PD||{}, {code:j, join:true}); }catch{} }
  if(h==='/join-name') return joinNameView();
  const paired = isPaired();
  if(!paired){
    if(h==='/pair'){ if(!adultOk()){ location.hash = '#/'; return; } return pairView(); }
    if(legacyPair() && adultOk()) return pairView();      // paired before pairing codes: re-pair once (names are pre-filled)
    return startView();
  }
  if(h==='/pair' && PD && PD.code && normCode(PD.code)!==normCode(P.code) && adultOk()) return pairView();   // joining a different code from a link
  if(!adultOk()) return ageView('#'+h);          // 18+ gate before any game screen, upload or quiz start (also for couples paired before the gate existed)
  if(!K){ $app.innerHTML = `<p class="sub">${esc(t('pairing'))}</p>`; await enterPair(); }
  if(h==='/start') return startView();
  if(h==='/safety') return safetyView();
  if(h==='/code') return codeView();
  if(isBlocked()) return blockedView();          // blocked on this phone: none of the partner's quizzes, puzzles or pictures are shown
  if(h==='/pair') return menu();
  if(h.startsWith('/play/')) return play(h.slice(6));
  if(h.startsWith('/round/')) return round(h.slice(7));
  if(h.startsWith('/sent/')) return sent(h.slice(6));
  if(h.startsWith('/s/')){ const x = h.slice(3); if(x==='puz') return puzHome(); if(SECS[x]) return sectionHome(x); }
  if(h.startsWith('/create/') && SECS[h.slice(8)]) return create(h.slice(8));
  if(h==='/create') return create('main');
  if(h==='/puz/new') return puzNew();
  if(h.startsWith('/puz/mine/')) return puzMine(h.slice(10));
  if(h.startsWith('/puz/play/')) return puzPlay(h.slice(10));
  if(h.startsWith('/made/')) return madeQuiz(h.slice(6));
  menu();
}
window.addEventListener('hashchange', ()=>route());
route();
