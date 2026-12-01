// Pattern pad, forgot password, device unlock and fingerprint sign-in.
let PT=[],PCB=null,FU='';
// Probed once at load: is a user-verifying platform authenticator (fingerprint / screen lock)
// available on THIS device? null = still checking, true = yes, false = no. Fingerprint
// buttons hide when false so users on devices without biometrics don't get stuck.
let FP_PLATFORM=null;
if(window.PublicKeyCredential&&typeof PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable==='function'){PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().then(a=>{FP_PLATFORM=a})}
const patHtml=()=>`<div class="pgrid">${[...Array(9).keys()].map(i=>`<button type="button" class="pd ${PT.includes(i)?'on':''}" onclick="patTap(${i})" aria-label="Dot ${i+1}">${PT.includes(i)?PT.indexOf(i)+1:''}</button>`).join('')}</div>`;
function patModal(t,cb){PT=[];PCB=cb;modal(`<h3>${t}</h3><div id="pa">${patHtml()}</div><p class="mut" style="margin:6px 0;text-align:center">Tap at least 4 dots in order.</p><div class="bad" id="pm2"></div><div class="row" style="justify-content:flex-end"><button onclick="PT=[];document.getElementById('pa').innerHTML=patHtml()">Clear</button><button onclick="closeM()">Cancel</button><button class="pri" onclick="patGo()">Continue</button></div>`)}
function patTap(i){if(!PT.includes(i))PT.push(i);document.getElementById('pa').innerHTML=patHtml()}
async function patGo(){if(PT.length<4){$('#pm2').textContent='Tap at least 4 dots.';return}const s=PT.join('-');PT=[];const e=await PCB(s);if(e){$('#pm2').textContent=e;document.getElementById('pa').innerHTML=patHtml()}}
function setPat(){patModal('Draw a recovery pattern',async s1=>{patModal('Draw it again to confirm',async s2=>{if(s2!=s1)return 'The patterns do not match. Try again.';const us=users(),u=us.find(x=>x.un==U),h=await hashPw(s1);u.pat={salt:h.salt,hash:h.hash};ls.set('av_users',JSON.stringify(us));closeM();render();return ''});return ''})}
async function regDev(){const m=$('#rcm');try{if(!window.PublicKeyCredential)throw 0;const c=await navigator.credentials.create({publicKey:{challenge:crypto.getRandomValues(new Uint8Array(32)),rp:{name:'AgroVersa'},user:{id:new TextEncoder().encode(U),name:U,displayName:U},pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],authenticatorSelection:{authenticatorAttachment:'platform',userVerification:'required'},timeout:60000}});const us=users(),u=us.find(x=>x.un==U);u.cred=btoa(String.fromCharCode(...new Uint8Array(c.rawId)));ls.set('av_users',JSON.stringify(us));render()}catch(e){m.className='bad';m.textContent='This browser or device could not set up device unlock. Use a pattern instead.'}}
function fpModal(){modal(`<h3>Reset password</h3><label>Username<input id="fu" autocomplete="off" style="width:100%"></label><div class="bad" id="fm"></div><div class="row" style="justify-content:flex-end;margin-top:10px"><button onclick="closeM()">Cancel</button><button class="pri" onclick="fpNext()">Continue</button></div>`)}
function fpNext(){const un=$('#fu').value.trim(),u=users().find(x=>x.un.toLowerCase()==un.toLowerCase()),m=$('#fm');if(!un)return m.textContent='Enter your username.';if(!u||(!u.pat&&!u.cred))return m.textContent='No recovery method is set up for that username. Set one up in Settings while signed in.';FU=u.un;
modal(`<h3>Choose how to verify</h3>${u.cred?'<button style="display:block;width:100%;margin-bottom:8px" onclick="fpDev()">Phone or PC password (device unlock)</button>':''}${u.pat?'<button style="display:block;width:100%;margin-bottom:8px" onclick="fpPat()">Pattern</button>':''}<div class="bad" id="fm"></div><div class="row" style="justify-content:flex-end"><button onclick="closeM()">Cancel</button></div>`)}
async function fpDev(){try{const u=users().find(x=>x.un==FU),id=Uint8Array.from(atob(u.cred),c=>c.charCodeAt(0));await navigator.credentials.get({publicKey:{challenge:crypto.getRandomValues(new Uint8Array(32)),allowCredentials:[{type:'public-key',id}],userVerification:'required',timeout:60000}});fpNew()}catch(e){$('#fm').textContent='Device unlock did not complete. Try again or use the pattern.'}}
function fpPat(){patModal('Draw your recovery pattern',async s=>{const u=users().find(x=>x.un==FU),h=await hashPw(s,u.pat.salt);if(h.hash!=u.pat.hash)return 'That pattern is not correct.';fpNew();return ''})}
function fpNew(){modal(`<h3>New password</h3><label>New password<input id="np" type="password" autocomplete="new-password" style="width:100%"></label><label>Confirm password<input id="nc" type="password" autocomplete="new-password" style="width:100%"></label><div class="bad" id="fm"></div><div class="row" style="justify-content:flex-end;margin-top:10px"><button class="pri" onclick="fpSave()">Reset password</button></div>`)}
async function fpSave(){const n=$('#np').value,c=$('#nc').value,m=$('#fm');if(n.length<8||!/[a-zA-Z]/.test(n)||!/\d/.test(n))return m.textContent='Use 8 or more characters with a letter and a number.';if(n!=c)return m.textContent='Passwords do not match.';const us=users(),u=us.find(x=>x.un==FU),h=await hashPw(n);u.salt=h.salt;u.hash=h.hash;ls.set('av_users',JSON.stringify(us));closeM();setErr({form:'Password reset. Sign in with your new password.'})}
const fpAvail=()=>{const u=users().find(x=>x.un==ls.get('av_last'));return !!(u&&u.fp&&FP_PLATFORM!==false)};
async function fpSetup(){const m=document.getElementById('fpm');try{if(!window.PublicKeyCredential)throw 0;const c=await navigator.credentials.create({publicKey:{challenge:crypto.getRandomValues(new Uint8Array(32)),rp:{name:'AgroVersa'},user:{id:new TextEncoder().encode(U),name:U,displayName:U},pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],authenticatorSelection:{authenticatorAttachment:'platform',userVerification:'required'},timeout:60000}});const us=users(),u=us.find(x=>x.un==U);u.fp=btoa(String.fromCharCode(...new Uint8Array(c.rawId)));ls.set('av_users',JSON.stringify(us));ls.set('av_last',U);render()}catch(e){m.className='bad';m.textContent='Fingerprint could not be set up here. Check that your device has a fingerprint or screen lock set and that this page is allowed to use it.'}}
function fpOff(){const us=users(),u=us.find(x=>x.un==U);delete u.fp;ls.set('av_users',JSON.stringify(us));render()}
// Shared fingerprint verification for a user object. Returns true/false, never throws.
// Used by fpLogin (sign-in screen) AND unlockFp (lock screen) so both share one code path.
async function fpVerify(u){
  if(!u||!u.fp||!window.PublicKeyCredential)return false;
  try{
    const id=Uint8Array.from(atob(u.fp),c=>c.charCodeAt(0));
    await navigator.credentials.get({publicKey:{challenge:crypto.getRandomValues(new Uint8Array(32)),allowCredentials:[{type:'public-key',id}],userVerification:'preferred',timeout:60000}});
    return true
  }catch(e){return false}
}
// Sign-in screen: sign in as the last user via fingerprint. Returns true/false.
async function fpLogin(){
  const u=users().find(x=>x.un==ls.get('av_last'));
  const setErr=t=>{const m=document.getElementById('e_form');if(m)m.textContent=t};
  if(!u||!u.fp){setErr('No fingerprint is set up. Sign in with your password, then enable fingerprint in Settings.');return false}
  const ok=await fpVerify(u);
  if(ok){U=u.un;ls.set('av_session',U);load();location.hash='dashboard';render()}
  else setErr('Fingerprint did not match or was cancelled. Use your password instead.');
  return ok
}
