/* QYZ4U couple-pass unlock codes: one check, used the same way by the web app and the Capacitor-wrapped app.
   No payment server exists yet, so validation is list-based: the app ships only SHA-256 hashes of valid codes
   (salted with 'qyz4u-pass-v1:'), never the codes themselves. Make new batches with tools/make-unlock-codes.py.
   A successful unlock is recorded on this device only (localStorage). It cannot stop a code being shared or
   reused on another phone, and a refunded code cannot be switched off without shipping a new list.
   When a payment server exists, swap check() for a call to it and keep the same entitlement record. */
window.QYZ_UNLOCK = (function(){
  const ALPH = '23456789ABCDEFGHJKMNPQRSTUVWXYZ', SALT = 'qyz4u-pass-v1:', KEY = 'qyz4u.pass';
  const HASHES = {
    /* TEST codes for development only — NOT sold codes. Remove this batch before the pass goes on sale. */
  'TEST-2026-12': ['40f08c12398edaeecdb2530d715d679de34e3f2c58456f7d07eef6368ad4adb6', '40bdeb9d3d7b6407eee077d007e6b93a5eb242f611599164a47e59e2ef65718e', '34fa41ca3bcd64a6fae83dc9187bec2fb3d13e59e2bc3f7e99fa5d5e22a8021f', '237e8f68af7b29ba29da7229ccfeff61d97ceea075d0bdbaf58b810c5f0be615', '0cf815412d4de1f5a8c3076799d2d8ab34deb9d747fefc0e16b5f06b332fa8b7'],
  };
  const TEST = b => b.startsWith('TEST');
  function normalize(code){
    let s = String(code||'').toUpperCase().replace(/[\s\-_.]/g, '');
    if(s.length===19 && s.startsWith('QYZ')) s = s.slice(3);
    return s;
  }
  const wellFormed = s => s.length===16 && [...s].every(c=>ALPH.includes(c));
  async function sha(s){ const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(SALT+s)); return Array.from(new Uint8Array(d), b=>b.toString(16).padStart(2,'0')).join(''); }
  async function check(code){
    const s = normalize(code);
    if(!wellFormed(s)) return {ok:false, why:'format'};
    const h = await sha(s);
    for(const [batch, list] of Object.entries(HASHES)) if(list.includes(h)) return {ok:true, batch, test:TEST(batch), h};
    return {ok:false, why:'unknown'};
  }
  function get(){ try{ return JSON.parse(localStorage.getItem(KEY))||null; }catch{ return null; } }
  async function redeem(code){
    const r = await check(code); if(!r.ok) return r;
    const e = {pass:'couple', at:new Date().toISOString(), batch:r.batch, test:r.test, h:r.h.slice(0,16)};
    try{ localStorage.setItem(KEY, JSON.stringify(e)); }catch{}
    return Object.assign({}, r, {entitlement:e});
  }
  return {normalize, check, redeem, get, unlocked:()=>!!get()};
})();
