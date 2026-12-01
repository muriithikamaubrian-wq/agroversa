// Fingerprint lock — re-locks the app after you have been AWAY from it
// (tab hidden / app backgrounded / window blurred) for LOCK_DELAY (10 s).
// Does NOT lock while you are actively using the app. Only active when the
// current user has fingerprint sign-in enabled. Password is the fallback.
let LOCKED=false,HIDDEN_SINCE=null,VIS_HOOKED=false;
const LOCK_DELAY=10000; // 10 seconds away -> lock on return

function initLock(){
  const cur=users().find(u=>u.un==U)||{};
  if(!cur.fp)return;                          // no fingerprint enrolled: no lock
  if(!VIS_HOOKED){VIS_HOOKED=true;setupVisibilityLock()}   // register visibility/blur listeners once
}

// Away-from-app detection. visibilitychange covers tab switch + PWA backgrounding
// on mobile; pagehide/pageshow and blur/focus are fallbacks for WebViews/Capacitor
// where visibilitychange can be unreliable.
function setupVisibilityLock(){
  const markHidden=()=>{HIDDEN_SINCE=HIDDEN_SINCE||Date.now()};                    // record first moment we leave (don't overwrite)
  const onReturn=()=>{
    if(HIDDEN_SINCE===null)return;                                                // we never actually left
    const away=Date.now()-HIDDEN_SINCE;HIDDEN_SINCE=null;
    if(away>=LOCK_DELAY)checkLock();                                              // away long enough -> require fingerprint/password
  };
  addEventListener('visibilitychange',()=>{document.hidden?markHidden():onReturn()});
  addEventListener('pagehide',markHidden);addEventListener('blur',markHidden);
  addEventListener('pageshow',onReturn);addEventListener('focus',onReturn);
}

function checkLock(){const cur=users().find(u=>u.un==U)||{};if(!cur.fp||LOCKED)return;LOCKED=true;showLock()}

function showLock(){
  const r=$('#root');if(!r)return;
  const cur=users().find(u=>u.un==U)||{};
  const hasFp=!!(cur.fp&&window.PublicKeyCredential&&FP_PLATFORM!==false);         // hide button if we know there's no platform authenticator
  const ov=document.createElement('div');ov.id='lockOv';
  ov.style.cssText='position:fixed;inset:0;background:var(--bg);z-index:999;display:grid;place-items:center;padding:20px';
  ov.innerHTML=`<div style="text-align:center;max-width:360px"><div style="font-size:48px;margin-bottom:12px">🔒</div><h2>AgroVersa is locked</h2><p class="mut" style="margin:4px 0 20px">Tap unlock or enter your password.</p>${hasFp?'<button class="pri" style="width:100%;margin-bottom:10px" onclick="unlockFp()">Unlock with fingerprint</button>':''}<input id="lockPw" type="password" placeholder="Password" style="width:100%;margin-bottom:10px" onkeydown="if(event.key==\'Enter\')unlockPw()"><button class="pri" style="width:100%" onclick="unlockPw()">Unlock</button><div id="lockErr" class="bad" style="margin-top:8px"></div></div>`;
  document.body.appendChild(ov)
}

// Lock screen: verify fingerprint for the CURRENT user (not av_last). On success
// just remove the overlay — the user is already signed in. fpVerify never throws.
function unlockFp(){
  const cur=users().find(u=>u.un==U);
  if(!cur||!cur.fp){const e=document.getElementById('lockErr');if(e)e.textContent='No fingerprint is set up. Use your password.';return}
  fpVerify(cur).then(ok=>{
    if(ok)unlockOk();
    else{const e=document.getElementById('lockErr');if(e)e.textContent='Fingerprint did not match. Use your password, or re-enable fingerprint in Settings on this device.'}
  })
}

async function unlockPw(){const pw=document.getElementById('lockPw').value,u=users().find(x=>x.un==U);if(!u)return;const h=await hashPw(pw,u.salt);if(h.hash==u.hash)unlockOk();else{const e=document.getElementById('lockErr');if(e)e.textContent='Incorrect password.'}}
function unlockOk(){LOCKED=false;const ov=document.getElementById('lockOv');if(ov)ov.remove()}
