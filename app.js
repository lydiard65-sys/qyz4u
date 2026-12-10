/* Branded link: https://lydiard65-sys.github.io/qyz4u/ (same quiz also at /q/ and /quiz/names/) */
const SHARE_URL = 'https://lydiard65-sys.github.io/qyz4u/';
"use strict";
/* Quiz Me ♥ (names edition)
   Pairing: both people type their own name + partner's name. The two names (trimmed, case-insensitive, sorted)
   are stretched with PBKDF2 into (1) a shared Nostr signing key and (2) an AES-GCM key.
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
const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9 ]/g,' ').replace(/\b(the|a|an)\b/g,' ').replace(/\s+/g,' ').trim();
const hash = s => { let h=0x811c9dc5; for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,0x01000193)>>>0; } return h.toString(36); };
const shuffle = a => { a=a.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };
const outOf = (s,t) => `${s} out of ${t}`;
const TAGNAME = {f:'😜 playful', r:'💕 romantic'};
const now = () => Math.floor(Date.now()/1000);
function toast(msg){ const t=document.createElement('div'); t.className='toast'; t.textContent=msg; document.body.appendChild(t); setTimeout(()=>t.remove(),2000); }
const $ = id => document.getElementById(id);

/* ---------------- local profile + per-pair cache ---------------- */
const PROF = 'qmn.profile';
let P = (()=>{ try{ return JSON.parse(localStorage.getItem(PROF))||null; }catch{ return null; } })();   // {me, other}
let K = null;          // keys for current pair
let C = null;          // cache {ev:{d:event}, draft, seen:[]}
let R = {};            // decrypted records d -> data
let SC = {};           // quiz id -> score (computed)
const saveC = () => { if(K) localStorage.setItem('qmn.pair.'+K.pk.slice(0,20), JSON.stringify(C)); };

async function deriveKeys(me, other){
  const [x,y] = [nn(me), nn(other)].sort();
  const base = await crypto.subtle.importKey('raw', enc.encode(`${APP}|${x}|${y}`), 'PBKDF2', false, ['deriveBits']);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2', salt:enc.encode('quizme.pair.salt.v1'), iterations:150000, hash:'SHA-256'}, base, 512));
  const sk = bits.slice(0,32), raw = bits.slice(32);
  const aes = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt','decrypt']);
  return { sk, raw, aes, pk: NostrLite.getPublicKey(sk), mySlot: nn(me)===x ? 'a' : 'b' };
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
        for(const [dt,ev] of Object.entries(C.ev)) if((this.have[u].get(dt)||0) < ev.created_at) w.send(JSON.stringify(['EVENT',ev])); }   // self-heal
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
  if(!dt || !dt.startsWith('qm:') || ev.pubkey!==K.pk || ev.kind!==KIND) return;
  const cur = C.ev[dt]; if(cur && cur.created_at >= ev.created_at) return;
  if(!NostrLite.verifyEvent(ev)) return;
  let data; try{ data = await decJSON(ev.content); }catch{ return; }
  C.ev[dt] = ev; R[dt] = data; saveC(); changed();
}
async function publish(dt, data){
  const created_at = Math.max(now(), ((C.ev[dt]||{}).created_at||0)+1);
  const ev = NostrLite.finalizeEvent({kind:KIND, created_at, tags:[['d',dt]], content: await encJSON(data)}, K.sk);
  C.ev[dt] = ev; R[dt] = data; saveC(); Sync.send(ev); changed(); return ev;
}
let chT = null;
function changed(){ clearTimeout(chT); chT = setTimeout(async()=>{ await computeScores(); if(VIEW.passive) route(true); else if(VIEW.onSync) VIEW.onSync(); status(); }, 120); }
function status(){ const el = $('sync'); if(!el) return; const n = Sync.count();
  el.innerHTML = `<span class="dot ${n?'on':''}"></span>${n?`Synced · ${n} of ${RELAYS.length} servers`:'Connecting… (works offline, syncs when back)'}`; }

/* ---------------- derived state ---------------- */
const nameOf = slot => { const h = R['qm:h:'+slot]; if(h && h.name) return h.name; return slot===K.mySlot ? P.me : P.other; };
const ME = () => nameOf(K.mySlot), OT = () => nameOf(K.mySlot==='a'?'b':'a'), otherSlot = () => K.mySlot==='a'?'b':'a';
const quizzes = () => Object.entries(R).filter(([d])=>d.startsWith('qm:q:')).map(([,v])=>v).sort((x,y)=>x.at-y.at);
const playOf = id => R['qm:p:'+id] || null;
const usedKeys = () => new Set(quizzes().flatMap(q=>q.qs.map(x=>x.key)));
async function computeScores(){
  for(const q of quizzes()){ const p = playOf(q.id); if(!p || !p.fin || SC[q.id]!=null) continue;
    try{ const a = await answersOf(q); SC[q.id] = p.picks.filter((x,i)=>x===a[i]).length; }catch{} }
}
const rounds = () => quizzes().filter(q=>SC[q.id]!=null).map(q=>({q, s:SC[q.id], t:q.qs.length, fin:playOf(q.id).fin})).sort((x,y)=>x.fin-y.fin);
function totals(){ const r = {a:{pts:0,of:0,rounds:0}, b:{pts:0,of:0,rounds:0}};
  rounds().forEach(x=>{ const t=r[x.q.toSlot]; t.pts+=x.s; t.of+=x.t; t.rounds++; }); return r; }
function scoreboard(){
  const T = totals(), me=K.mySlot, ot=otherSlot(), lead = T[me].pts>T[ot].pts?me:T[ot].pts>T[me].pts?ot:null, rs = rounds();
  const pl = s => `<div class="pl ${s} ${lead===s?'lead':''}"><div class="nm">${esc(nameOf(s))}</div><div class="pt" data-pts="${s===me?'me':'other'}">${T[s].pts}</div><div class="nm">${T[s].of?`out of ${T[s].of} · `:''}${T[s].rounds} round${T[s].rounds===1?'':'s'}</div></div>`;
  const rows = rs.map((x,i)=>`<div class="hist"><span>Round ${i+1}: ${esc(nameOf(x.q.toSlot))} on ${esc(nameOf(x.q.bySlot))}'s quiz</span><b>${outOf(x.s,x.t)}</b> <button class="small sec" data-story="${x.q.id}" aria-label="Share to Instagram">📸</button></div>`).reverse().join('');
  return `<div class="card"><div class="score">${pl(me)}${pl(ot)}</div>
    <div class="center sub" style="margin:6px 0 0" id="leadline">${lead?`${esc(nameOf(lead))} is winning by ${Math.abs(T.a.pts-T.b.pts)} 🏆`:(rs.length?'All square 🤝':'No rounds yet – make the first quiz!')}</div>
    ${rows?`<div style="margin-top:10px" id="hist">${rows}</div>`:''}</div>`; }
function bindStory(){ $app.querySelectorAll('[data-story]').forEach(b=>b.onclick=()=>storyFor(b.dataset.story)); }

/* ---------------- views ---------------- */
let VIEW = {}, V = {};
const go = h => { if(location.hash===h) route(); else location.hash = h; };
const LOGO = `<svg class="logo" viewBox="0 0 120 120" role="img" aria-label="QYZ4U logo, a heart pierced by a cupid arrow">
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
function head(){ return `<div class="top"><div class="brand">${LOGO}<h1>QYZ4U ♥</h1></div><span class="sync" id="sync"></span></div>`; }

function pairView(){
  VIEW = {};
  const g = (P||{});
  $app.innerHTML = `<div class="center logo-hero">${LOGO}</div><h1 class="center">QYZ4U ♥</h1><p class="sub center">The couples quiz. Take turns making 10-question quizzes about yourselves and see who knows who best.<br>No links, no logins – just your two names.</p>
  <div class="card"><label style="margin-top:0">Your name</label><input id="me" value="${esc(g.me||'')}" placeholder="e.g. Jacob" maxlength="24" autocomplete="off">
  <label>Your partner's name</label><input id="other" value="${esc(g.other||'')}" placeholder="e.g. Pami" maxlength="24" autocomplete="off">
  <div class="flag" id="perr"></div>
  <div style="margin-top:14px"><button id="pair">💞 Pair us up</button></div></div>
  <p class="sub" style="font-size:13px">Your partner opens this same page on their phone and types the same two names the other way round. The app matches you as a couple automatically (capitals and spaces don't matter).</p>
  <p class="fine">Heads-up: anyone who types exactly the same two names lands in the same game, so don't post both full names publicly.</p>`;
  $('pair').onclick = async () => {
    const me = nice($('me').value), other = nice($('other').value);
    if(!me || !other) return $('perr').textContent = 'Type both names.';
    if(nn(me)===nn(other)) return $('perr').textContent = 'The two names need to be different.';
    $('pair').disabled = true; $('pair').textContent = 'Pairing…';
    P = {me, other}; localStorage.setItem(PROF, JSON.stringify(P)); await enterPair(); go('#/');
  };
}
async function enterPair(){
  Sync.stop(); K = await deriveKeys(P.me, P.other); R = {}; SC = {};
  C = (()=>{ try{ return JSON.parse(localStorage.getItem('qmn.pair.'+K.pk.slice(0,20)))||null; }catch{ return null; } })() || {ev:{}, draft:null};
  for(const [dt,ev] of Object.entries(C.ev)){ try{ R[dt] = await decJSON(ev.content); }catch{} }
  const h = R['qm:h:'+K.mySlot];
  if(!h || h.name!==P.me) await publish('qm:h:'+K.mySlot, {t:'hello', name:P.me, at:Date.now()});
  await computeScores(); Sync.start();
}
function unpair(){ if(!confirm('Switch names? Your scores stay saved under the old names.')) return; Sync.stop(); K=null; C=null; R={}; localStorage.removeItem(PROF); P={me:P.me, other:''}; go('#/'); route(); }

function home(){
  VIEW = {passive:true};
  const ot = OT(), joined = !!R['qm:h:'+otherSlot()], qs = quizzes();
  const forMe = qs.filter(q=>q.toSlot===K.mySlot && !(playOf(q.id)||{}).fin);
  const mine = qs.filter(q=>q.bySlot===K.mySlot).reverse().slice(0,6);
  const left = BANK.length - [...usedKeys()].filter(k=>k[0]==='b').length;
  $app.innerHTML = `${head()}
  <div class="card" id="pairbox">${joined ? `💞 <b>${esc(ME())}</b> &amp; <b>${esc(ot)}</b> are paired` :
     `⏳ <b>Waiting for ${esc(ot)}</b> to join.<div class="flag">Ask ${esc(ot)} to open this page and type <b>${esc(ot)}</b> as their name and <b>${esc(ME())}</b> as partner. You can make a quiz now – it'll be waiting.</div>`}</div>
  ${forMe.map(q=>{ const p=playOf(q.id); return `<div class="card todo"><div class="t">🎯 ${esc(nameOf(q.bySlot))} made you a quiz!</div><div class="s sub" style="margin:2px 0 10px">“${esc(q.title)}” · ${q.qs.length} questions${p&&p.picks.length?` · ${p.picks.length} answered`:''}</div><button data-play="${q.id}">${p&&p.picks.length?'Carry on':'Play now'} →</button></div>`; }).join('')}
  ${scoreboard()}
  <div class="stack"><button id="mk">✏️ Make a quiz for ${esc(ot)}</button></div>
  ${mine.length?`<div class="card" style="margin-top:14px"><h2>Your quizzes</h2>${mine.map(q=>{ const p=playOf(q.id), s=SC[q.id];
     return `<div class="item"><div><div class="t">“${esc(q.title)}”</div><div class="s">${s!=null?`${esc(ot)} got ${outOf(s,q.qs.length)}`:p&&p.picks.length?`${esc(ot)} is answering (${p.picks.length}/${q.qs.length})`:`Waiting for ${esc(ot)}`}</div></div><button class="small sec" data-story="${q.id}" aria-label="Share to Instagram">📸</button></div>`; }).join('')}</div>`:''}
  <p class="sub center" style="margin-top:16px;font-size:13px">${left} of ${BANK.length} bank questions still fresh · <a href="#" id="sw">switch names</a></p>`;
  status(); bindStory();
  $('mk').onclick = () => { V = {}; go('#/create'); };
  $('sw').onclick = e => { e.preventDefault(); unpair(); };
  $app.querySelectorAll('[data-play]').forEach(b=>b.onclick=()=>go('#/play/'+b.dataset.play));
}

/* --- create --- */
const bkey = i => 'b'+i.toString(36), mkey = t => 'm'+hash(norm(t));
const keyOf = q => q.b!=null ? bkey(q.b) : mkey(q.t);
const freshIdx = () => { const u = usedKeys(); return BANK.map((_,i)=>i).filter(i=>!u.has(bkey(i))); };
const fill = s => s.replace(/\{me\}/g, ME()).replace(/\{you\}/g, OT());
const blankQs = () => Array.from({length:NQ},()=>({t:'',n:4,o:['','','',''],c:-1,b:null,g:null}));
const saveDraft = () => { C.draft = {qs:V.qs, mix:V.mix, title:V.title}; saveC(); };
function problems(){
  const seen = new Set(), used = usedKeys();
  return V.qs.map(q => { const p=[]; let dup=false;
    if(!q.t.trim()) p.push('Write the question');
    else { const k = keyOf(q);
      if(used.has(k) || (q.b==null && used.has(mkey(q.t)))){ p.push('Already used in an earlier quiz – change it'); dup=true; }
      else if(seen.has(k)){ p.push('Same as another question in this quiz'); dup=true; }
      seen.add(k); }
    const os = q.o.slice(0,q.n).map(x=>norm(x));
    if(os.some(x=>!x)) p.push('Fill in all '+q.n+' options'); else if(new Set(os).size<q.n) p.push('Two options are the same');
    if(q.c<0 || q.c>=q.n) p.push('Tap ✓ next to your true answer');
    return {p,dup}; });
}
function refresh(){
  const pr = problems(); let ready = 0;
  pr.forEach((x,i)=>{ const f=$('fl'+i); if(!f) return; if(!x.p.length) ready++;
    f.className='flag '+(x.dup?'bad':(x.p.length?'':'ok')); f.textContent = x.p.length ? x.p.join(' · ') : '✓ Ready';
    $('qb'+i).classList.toggle('dup',x.dup); });
  const g = $('go'); g.disabled = ready<NQ; g.textContent = ready<NQ ? `${ready} of ${NQ} ready` : `💌 Send to ${OT()} →`;
  $('left').textContent = `${freshIdx().length} of ${BANK.length} bank questions still fresh (never used by either of you)`;
}
function generate(){
  const fresh = freshIdx(); V.seen = V.seen || new Set();
  if(!fresh.length){ V.notice = `All ${BANK.length} bank questions have been used in earlier quizzes, and I won't repeat any. Write your own below.`; return draw(); }
  const cur = new Set(V.qs.filter(q=>q.b!=null).map(q=>q.b));
  let pool = fresh.filter(i=>!V.seen.has(i) && !cur.has(i));
  if(pool.length<NQ){ pool = fresh.filter(i=>!cur.has(i)); if(pool.length<NQ) pool = fresh; }
  const fun = shuffle(pool.filter(i=>BANK[i].g==='f')), rom = shuffle(pool.filter(i=>BANK[i].g==='r'));
  const want = {playful:7, balanced:5, romantic:3}[V.mix||'balanced']; let wf = want, wr = NQ-wf;
  if(fun.length<wf){ wf=fun.length; wr=NQ-wf; } if(rom.length<wr){ wr=rom.length; wf=Math.min(fun.length,NQ-wr); }
  const pick = shuffle([...fun.slice(0,wf), ...rom.slice(0,wr)]), qs = blankQs();
  pick.forEach((bi,k)=>{ const b=BANK[bi], o=shuffle(b.o.map(fill)); qs[k]={t:fill(b.t), n:o.length, o:[...o,'','',''].slice(0,4), c:-1, b:bi, g:b.g}; V.seen.add(bi); });
  V.qs = qs; V.generated = true;
  V.notice = pick.length<NQ ? `Only ${pick.length} fresh bank question${pick.length===1?'':'s'} left – write the other ${NQ-pick.length} yourself (no repeats).` : (wf!==want ? 'Not enough fresh questions of one type left, so the mix leans the other way.' : null);
  saveDraft(); draw(); window.scrollTo(0,0);
}
function create(){
  VIEW = {onSync: () => { if($('go')) refresh(); }};
  if(!V.qs){ const d = C.draft; V.qs = d&&d.qs&&d.qs.length===NQ ? d.qs : blankQs(); V.mix = (d&&d.mix)||'balanced'; V.title = (d&&d.title)||''; }
  draw();
}
function draw(){
  const y = window.scrollY, starter = V.starter, n = quizzes().filter(q=>q.bySlot===K.mySlot).length+1;
  $app.innerHTML = `<div class="top"><h1>New quiz</h1><button class="small sec" id="bk">✕</button></div>
  <p class="sub">From ${esc(ME())} to ${esc(OT())} · ${NQ} questions · 3 or 4 options each</p>
  <div class="card"><label style="margin-top:0">Quiz title</label><input id="title" value="${esc(V.title||'')}" placeholder="How well do you know ${esc(ME())}? #${n}" maxlength="60">
    <label>Auto-generate</label>
    <div class="seg" id="mix">${['playful','balanced','romantic'].map(m=>`<button data-mix="${m}" class="${V.mix===m?'on':''}">${{playful:'😜 Playful',balanced:'⚖️ Half & half',romantic:'💕 Romantic'}[m]}</button>`).join('')}</div>
    <div style="margin-top:10px"><button id="gen">🎲 ${V.generated?'Regenerate – fresh 10':'Generate 10 questions'}</button></div>
    <div class="flag" id="left"></div>
    <div class="flag">Questions are about <b>you</b>. Tap ✓ on <b>your own true answer</b> for each. Edit anything you like.</div>
    ${V.notice?`<div class="notice" id="notice">${esc(V.notice)}</div>`:''}</div>
  ${V.qs.map((x,i)=>`<div class="qbox" id="qb${i}"><div class="n"><span>Question ${i+1} ${x.g?`<span class="chip">${TAGNAME[x.g]}</span>`:''}</span>
      <button class="small sec" data-st="${i}">💡 Ideas</button></div>
    ${starter===i?`<div class="starter">${(V.starterList||[]).map(bi=>`<button class="sec" data-pick="${bi}">${esc(fill(BANK[bi].t))}</button>`).join('')||'<div class="flag">No fresh ideas left.</div>'}</div>`:''}
    <label>Question</label><input data-t="${i}" value="${esc(x.t)}" placeholder="Write a question about you / us" maxlength="140">
    <label>Options <span class="seg mini" style="display:inline-flex;margin-left:6px">${[3,4].map(k=>`<button data-n="${i}:${k}" class="${x.n===k?'on':''}">${k}</button>`).join('')}</span></label>
    ${[0,1,2,3].slice(0,x.n).map(j=>`<div class="opt-in"><button class="rad ${x.c===j?'on':''}" data-c="${i}:${j}" aria-label="true answer ${j+1}">✓</button><input data-o="${i}:${j}" value="${esc(x.o[j])}" placeholder="Option ${j+1}" maxlength="60"></div>`).join('')}
    <div class="flag" id="fl${i}"></div></div>`).join('')}
  <div class="stack"><button id="go"></button></div>`;
  $('bk').onclick = () => { saveDraft(); go('#/'); };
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
  $app.querySelectorAll('[data-pick]').forEach(el=>el.onclick=()=>{ const bi=+el.dataset.pick, b=BANK[bi], o=b.o.map(fill), i=V.starter;
    V.qs[i]={t:fill(b.t), n:o.length, o:[...o,'','',''].slice(0,4), c:-1, b:bi, g:b.g}; V.starter=null; saveDraft(); draw(); window.scrollTo(0,y); });
  $('go').onclick = async () => {
    if(problems().some(x=>x.p.length)) return;
    $('go').disabled = true; $('go').textContent = 'Sending…';
    const id = rid(), title = (V.title||'').trim() || `How well do you know ${ME()}? #${n}`;
    const qs = V.qs.map(x=>({t:x.t.trim(), o:x.o.slice(0,x.n).map(s=>s.trim()), g:x.g||null, key:keyOf(x)}));
    const k = await encJSON(V.qs.map(x=>x.c), await ansKey(id));   // answer key: separately encrypted, never rendered before a guess
    await publish('qm:q:'+id, {t:'quiz', id, title, by:ME(), bySlot:K.mySlot, toSlot:otherSlot(), at:Date.now(), qs, k});
    C.draft = null; saveC(); V = {}; go('#/sent/'+id);
  };
  refresh();
}
function sent(id){
  const q = R['qm:q:'+id]; if(!q) return go('#/');
  VIEW = {passive:true};
  const ev = C.ev['qm:q:'+id], acks = (Sync.acks[ev.id]||new Set()).size;
  $app.innerHTML = `${head()}<h1 class="center" style="margin-top:20px">Sent! 💌</h1>
  <p class="sub center">“${esc(q.title)}” is waiting for ${esc(OT())}. They'll see it as soon as they open QYZ4U – nothing to copy or send.</p>
  <p class="flag center" id="saved">${acks?`✓ Saved on ${acks} server${acks===1?'':'s'}`:'Saving…'}</p>
  <div class="stack"><button class="ig" id="ig">📸 Share to Instagram story</button><button class="sec" id="hm">Back to scoreboard</button></div>`;
  VIEW.onAck = () => { const n=(Sync.acks[ev.id]||new Set()).size, el=$('saved'); if(el && n) el.textContent=`✓ Saved on ${n} server${n===1?'':'s'}`; };
  status(); $('ig').onclick = () => storyFor(id); $('hm').onclick = () => go('#/');
}

/* --- play --- */
async function play(id){
  const q = R['qm:q:'+id]; if(!q) { $app.innerHTML = `${head()}<p class="sub">Loading quiz…</p>`; VIEW={passive:true}; status(); return; }
  if(q.toSlot!==K.mySlot) return go('#/round/'+id);
  VIEW = {};
  const p = playOf(id) || {t:'play', id, picks:[], fin:null}, n = q.qs.length;
  if(p.fin && !(V.play && V.play.id===id && V.play.reveal)) return go('#/round/'+id);
  if(!V.play || V.play.id!==id) V = {play:{id, started: p.picks.length>0, reveal:null, score:null}};
  const S = V.play;
  if(!S.started){
    $app.innerHTML = `${head()}<h1>${esc(nameOf(q.bySlot))} quizzed you! 💘</h1><p class="sub">“${esc(q.title)}” · ${n} questions. Pick the answer ${esc(nameOf(q.bySlot))} chose. Each answer locks in when you tap it.</p>${scoreboard()}<button id="st">Start</button>`;
    status(); bindStory(); $('st').onclick = () => { S.started = true; play(id); }; return;
  }
  const i = S.reveal!=null ? S.reveal.i : p.picks.length, x = q.qs[i];
  const running = S.score!=null ? S.score : null;
  let html = `<div class="prog"><i style="width:${Math.round((p.picks.length)/n*100)}%"></i></div>
    <div class="top"><span class="sub" style="margin:0">Question ${i+1} of ${n} ${x.g?`<span class="chip">${TAGNAME[x.g]||''}</span>`:''}</span><span class="sub" style="margin:0" id="runsc">${running!=null?`Score ${running}`:''}</span></div>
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
    html += `<div class="msg ${ok?'ok':'bad'}" id="rv">${ok?'Correct!':`Not quite – ${esc(nameOf(q.bySlot))} chose “${esc(x.o[correct])}”`}</div>
      <button id="nx">${i+1<n?'Next question →':'See my score →'}</button>`;
    $app.innerHTML = html;
    $('nx').onclick = () => { S.reveal = null; if(i+1>=n){ V = {}; go('#/round/'+id); } else play(id); };
  }
}
function round(id){
  const q = R['qm:q:'+id]; if(!q) return go('#/');
  VIEW = {passive:true};
  const s = SC[id], n = q.qs.length, mineToPlay = q.toSlot===K.mySlot, who = nameOf(q.toSlot), p = playOf(id);
  if(s==null){ $app.innerHTML = `${head()}<h1>“${esc(q.title)}”</h1><p class="sub">${p&&p.picks.length?`${esc(who)} is answering (${p.picks.length}/${n})…`:`Waiting for ${esc(who)} to play.`}</p><button class="ig" id="ig">📸 Share to Instagram story</button><div style="margin-top:10px"><button class="sec" id="hm">Back</button></div>`;
    status(); $('ig').onclick=()=>storyFor(id); $('hm').onclick=()=>go('#/'); return; }
  const emoji = s===n?'🏆':s>=n/2?'🎉':'😅';
  $app.innerHTML = `${head()}<h1 class="center">${emoji} ${mineToPlay?'You got':esc(who)+' got'}</h1><div class="big" id="final">${outOf(s,n)}</div>
  <p class="sub center">on ${mineToPlay?esc(nameOf(q.bySlot))+"'s":'your'} quiz “${esc(q.title)}”</p>${scoreboard()}
  <div class="stack"><button class="ig" id="ig">📸 Share score to Instagram story</button>
  <button class="sec" id="mk">✏️ ${mineToPlay?`My turn – make a quiz for ${esc(OT())}`:`Make another quiz for ${esc(OT())}`}</button><button class="sec" id="hm">Scoreboard</button></div>`;
  status(); bindStory(); $('ig').onclick=()=>storyFor(id); $('mk').onclick=()=>{ V={}; go('#/create'); }; $('hm').onclick=()=>go('#/');
}

/* ---------------- Instagram story image (1080×1920, drawn in the browser) ---------------- */
function wrap(x, text, maxW){ const words = text.split(' '), lines=[]; let cur='';
  for(const w of words){ const t = cur?cur+' '+w:w; if(x.measureText(t).width>maxW && cur){ lines.push(cur); cur=w; } else cur=t; }
  if(cur) lines.push(cur); return lines; }
function heart(x, cx, cy, s, col){ x.save(); x.translate(cx,cy); x.scale(s/32,s/32); x.fillStyle=col; x.beginPath();
  x.moveTo(0,10); x.bezierCurveTo(-30,-12,-14,-34,0,-18); x.bezierCurveTo(14,-34,30,-12,0,10); x.fill(); x.restore(); }
async function storyImage(o){
  const c = document.createElement('canvas'); c.width=1080; c.height=1920; const x = c.getContext('2d');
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
  x.fillStyle='#d9cdf7'; x.font=`600 44px ${F}`; x.fillText(o.kind==='score' ? `${o.to} took ${o.by}'s quiz` : `${o.by} made a quiz for ${o.to}`, 540, 500);
  x.fillStyle='#fff'; x.font=`800 76px ${F}`; let y = 640;
  wrap(x, `“${o.title}”`, 800).slice(0,4).forEach(l=>{ x.fillText(l, 540, y); y+=92; });
  if(o.kind==='score'){
    x.font=`900 300px ${F}`; const sg = x.createLinearGradient(300,0,780,0); sg.addColorStop(0,'#ff8cc0'); sg.addColorStop(1,'#8fd0ff'); x.fillStyle=sg;
    x.fillText(`${o.score}/${o.total}`, 540, y+290);
    x.fillStyle='#fff'; x.font=`700 60px ${F}`; x.fillText(`${o.score} out of ${o.total}`, 540, y+400);
    x.fillStyle='#d9cdf7'; x.font=`500 44px ${F}`; x.fillText(o.score===o.total?'Perfect score!':o.score>=o.total/2?'Not bad at all!':'Room to improve…', 540, y+480);
  } else {
    x.font=`900 220px ${F}`; x.fillStyle='#ff8cc0'; x.fillText(`${o.total}`, 540, y+250);
    x.fillStyle='#fff'; x.font=`700 60px ${F}`; x.fillText('questions', 540, y+340);
    x.fillStyle='#d9cdf7'; x.font=`500 46px ${F}`; x.fillText(o.done!=null ? `${o.to} scored ${o.done} out of ${o.total}` : `Can ${o.to} get 10 out of 10?`, 540, y+440);
  }
  if(o.totals){ x.strokeStyle='#ffffff40'; x.lineWidth=3; x.beginPath(); x.moveTo(190,1400); x.lineTo(890,1400); x.stroke();
    x.fillStyle='#d9cdf7'; x.font=`600 40px ${F}`; x.fillText('RUNNING SCORE', 540, 1462);
    x.font=`800 58px ${F}`; x.fillStyle='#ffe0ef'; x.fillText(`${o.totals[0][0]} ${o.totals[0][1]}  ·  ${o.totals[1][0]} ${o.totals[1][1]}`, 540, 1530); }
  x.fillStyle='#ffffffcc'; x.font=`600 40px ${F}`; x.fillText('Can you beat that? 💘', 540, 1720);
  return {canvas:c, blob: await new Promise(r=>c.toBlob(r,'image/png'))};
}
async function storyFor(id){
  const q = R['qm:q:'+id]; if(!q) return; const s = SC[id], T = totals();
  const o = {kind: s!=null?'score':'quiz', title:q.title, by:nameOf(q.bySlot), to:nameOf(q.toSlot), score:s, total:q.qs.length,
    totals:[[nameOf('a'),T.a.pts],[nameOf('b'),T.b.pts]]};
  const {canvas, blob} = await storyImage(o);
  window.__lastStory = canvas;                        // for testing
  const file = new File([blob], `quizme-${o.kind}-${id}.png`, {type:'image/png'});
  const text = o.kind==='score' ? `${o.to} scored ${o.score} out of ${o.total} on ${o.by}'s quiz “${o.title}” 💘` : `${o.by} made ${o.to} a 10-question quiz: “${o.title}” 💘`;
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
  m.innerHTML = `<div class="sheet"><h2 class="center">Share to Instagram</h2><img id="storyimg" src="${u}" alt="Story image">
    <div class="stack"><a class="btn" id="dl" href="${u}" download="${esc(name)}">⬇️ Save image</a>
    <button class="sec" id="lt">🔗 Share the text instead</button><button class="sec" id="cl">Close</button></div>
    <p class="fine">Websites can't post straight into Instagram Stories. Save the image (or long-press it → Save to Photos), then open Instagram → Your story → pick it from your camera roll.</p></div>`;
  document.body.appendChild(m);
  m.querySelector('#cl').onclick = () => { m.remove(); URL.revokeObjectURL(u); };
  m.querySelector('#lt').onclick = async () => {
    if(navigator.share){ try{ await navigator.share({title:'QYZ4U ♥', text, url}); return; }catch(e){ if(e.name==='AbortError') return; } }
    try{ await navigator.clipboard.writeText(`${text} ${url}`); toast('Copied – paste it anywhere'); }catch{ prompt('Copy this:', `${text} ${url}`); }
  };
}

/* ---------------- router ---------------- */
async function route(soft){
  const h = location.hash.replace(/^#/,'') || '/';
  if(!soft) window.scrollTo(0,0);
  if(!P || !P.me || !P.other) return pairView();
  if(!K){ $app.innerHTML = `<p class="sub">Pairing…</p>`; await enterPair(); }
  if(h.startsWith('/play/')) return play(h.slice(6));
  if(h.startsWith('/round/')) return round(h.slice(7));
  if(h.startsWith('/sent/')) return sent(h.slice(6));
  if(h==='/create') return create();
  home();
}
window.addEventListener('hashchange', ()=>route());
route();
