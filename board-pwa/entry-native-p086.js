/* Public transport code only; private application HTML is fetched after authorization. */
(function(){
 'use strict';
// The verified Firebase screen lives in an iframe owned by the installed app.
// Its DOM can be covered before suspension. A fresh Google document replaces it.
function readNativeReturn(key) {
  try { return JSON.parse(sessionStorage.getItem(key + ':measurement')); } catch { return null; }
}
function writeNativeReturn(key, observation) {
  try { sessionStorage.setItem(key + ':measurement', JSON.stringify(observation)); } catch {}
}
function takePersonalReturn(entryKey) {
  const key = 'iec.entry.personal-return:' + entryKey;
  const value = readNativeReturn(key);
  if (!value) return null;
  try { sessionStorage.removeItem(key + ':measurement'); } catch {}
  if (!value.returnedAt) {
    value.returnedAt = Math.round(performance.timeOrigin);
    value.basis = 'reload';
  }
  return value;
}
function countHiddenCardRequest(entryKey, body) {
  const args = body.args || [];
  const card = body.op === 'startupCard' || (body.op === 'rpc' && (
    (body.method === 'getHomeBoard123' && args[3] === false && args[4] === true) ||
    (body.method === 'getHomeBoardChanges123' && args[3] === false && args[6] === true) ||
    (['getHomeResumeP010','getHomeStartupP010'].includes(body.method) && args.at(-1) === true)));
  if (!card) return;
  const key = 'iec.entry.personal-return:' + entryKey;
  const value = readNativeReturn(key);
  if (!value || value.returnedAt) return;
  value.backgroundChecks++;
  writeNativeReturn(key, value);
}
function watchStandalonePersonalReturn(frame, host, key) {
  const listeners = new AbortController();
  const options = {signal:listeners.signal};
  let away = false;
  function leave() {
    if (away || !host.matches(frame.contentWindow)) return;
    const doc = frame.contentDocument;
    const card = doc?.querySelector('#homeSelf126 .board-card');
    if (!card?.getClientRects().length || doc.querySelector('#modalRoot .modal, dialog[open]')) return;
    away = true;
    writeNativeReturn(key, {leftAt:Date.now(), returnedAt:null, basis:null, backgroundChecks:0});
    // The document stays covered even if a request finishes before replacement.
    doc.documentElement.style.setProperty('display','none','important');
    doc.documentElement.inert = true;
    doc.querySelector('#homeSelf126').replaceChildren();
    try { sessionStorage.setItem(key, '1'); } catch {}
  }
  function enter() {
    if (!away || document.hidden || !host.matches(frame.contentWindow)) return;
    away = false;
    const value = readNativeReturn(key);
    if (value) {
      value.returnedAt = Date.now();
      value.basis = 'visible';
      writeNativeReturn(key, value);
    }
    host.normalEntry();
  }
  document.addEventListener('visibilitychange', () => document.hidden ? leave() : enter(), options);
  window.addEventListener('pagehide', leave, options);
  window.addEventListener('pageshow', enter, options);
  return listeners;
}
 const API='https://asia-northeast1-ishii-board-trial-p003.cloudfunctions.net/businessAppP086';
 const LOAD_API=API+'?p086_load_check=1';
 const TRANSPORT_TIMINGS=["cloudAuthMs","cloudTokenMs","cloudGrantMs","cloudGateMs","cloudReserveMs","cloudRecheckMs","upstreamMs","cloudTotalMs","gasRequestMs","gasDispatchMs","upstreamPostMs","upstreamRedirectMs","gasParseMs","gasSecretMs","gasVerifyMs","gasConfigMs","gasLockWaitMs","gasNonceMs","gasLockReleaseMs","gasPayloadMs","gasBeforeDispatchMs","resumeMs","gateMs","rpcMs"];
 const RESOURCE_COLUMNS=["timingAvailable","protocol","durationMs","startOffsetMs","preRequestMs","dnsMs","connectMs","tlsMs","waitResponseMs","receiveMs"];
 function table(columns,rows,value){return {columns,rows:rows.map(row=>columns.map(key=>value(row,key)))};}
 function sampleTable(rows){const columns=['ok','elapsedMs','code',...CLIENT_TIMINGS.map(k=>'client.'+k),...TRANSPORT_TIMINGS.map(k=>'transport.'+k)];return table(columns,rows,(r,k)=>{if(k==='ok')return r.ok===true;if(k==='code')return r.code||null;if(k==='elapsedMs')return number(r[k]);const [group,key]=k.split('.');return number(r[group]&&r[group][key]);});}
 const CLIENT_TIMINGS=['sdkMs','storageMs','tokenMs','beforeFetchMs','headersMs','bodyMs','totalMs','handlerMs','encodeMs'];
 const GAS='https://script.google.com/macros/s/AKfycbyDl12j_i0NvCN45tSVgM0ngzAWE73hpuz69Mm9MMRQT_gZkrNJXgJNlGqAee-YG_7c/exec';
 const CHOICE='iec.entry.native.p086:/iec-board-icon/board-pwa/';
 const CARD_CAP='iec.entry.card.p086:/iec-board-icon/board-pwa/';
 const RESUME_RETRY='iec.entry.resume-retry.p086:/iec-board-icon/board-pwa/';
 const RESUME_RETRY_MS=10*60*1000;
 // Only these reviewed reads may run without invalidating the current card.
 // Unknown operations and writes still invalidate it, including after claim.
 const CARD_SAFE_READS=new Set(['getClientModule212','issueFirebaseP012','getDeviceAccessConfigV2','getWebPushStatus139','getHomeQuickData140','getHomeUnread140','getHomePeerSnapshot144','getHomeSupport147','getHomeApprovalP014','getTalkRooms218','getTalkPage219','getTalkBoot226']);
 const CARD_RESULT_AGE_MS=3000;
 // A capability hint only. Every read still requires current server authorization.
 function cardCapability(value){try{if(value===undefined)return localStorage.getItem(CARD_CAP)==='P086-CARD-1';if(value)localStorage.setItem(CARD_CAP,'P086-CARD-1');else localStorage.removeItem(CARD_CAP);}catch(ignore){}return false;}
 function resumeAvailable(){
  if(!cardCapability())return false;
  try{
   const remaining=Number(localStorage.getItem(RESUME_RETRY))-Date.now();
   return !(remaining>0&&remaining<=RESUME_RETRY_MS);
  }catch(ignore){return true;}
 }
 function wantsCard(){try{return typeof window.IecEntryStartViewP082!=='function'||window.IecEntryStartViewP082()==='personal';}catch(ignore){return false;}}
 function selected(){
  const c=window.IEC_PWA_CONFIG||{};
  try{
   const value=localStorage.getItem(CHOICE);
   if(value==='0'||value==='1')return value==='1';
  }catch(ignore){}
  return c.nativeP086===true||(c.nativeP086ResumeOnly===true&&cardCapability());
 }
 function choose(value){
  if(typeof value!=='boolean')throw Error('起動方式を確認してください。');
  localStorage.setItem(CHOICE,value?'1':'0');
  if(localStorage.getItem(CHOICE)!==(value?'1':'0'))throw Error('起動方式を保存できませんでした。');
  return value;
 }
 let sdkPromise=null,active=null,signInQueue=Promise.resolve(),loadCheckRunning=false,lastLoadCheckAt=0,loadCheckBackground=false;
 function browserResources(since,until){
  try{return performance.getEntriesByType('resource').filter(e=>e.name===LOAD_API&&e.initiatorType==='fetch'&&e.startTime>=since&&e.startTime<=until).slice(-16).map(e=>{
   const visible=e.requestStart>0&&e.responseStart>=e.requestStart&&e.responseEnd>=e.responseStart;
   const difference=(end,start)=>number(end-start);
   return {timingAvailable:visible,protocol:['h2','h3','http/1.1'].includes(e.nextHopProtocol)?e.nextHopProtocol:'unknown',
    durationMs:number(e.duration),startOffsetMs:difference(e.startTime,since),
    preRequestMs:visible?difference(e.requestStart,e.fetchStart):null,dnsMs:visible?difference(e.domainLookupEnd,e.domainLookupStart):null,
    connectMs:visible?difference(e.connectEnd,e.connectStart):null,tlsMs:visible&&e.secureConnectionStart>0?difference(e.connectEnd,e.secureConnectionStart):null,
    waitResponseMs:visible?difference(e.responseStart,e.requestStart):null,receiveMs:visible?difference(e.responseEnd,e.responseStart):null};
  });}catch(ignore){return [];}
 }
 // A manually invoked, bounded own-card read. It is not a 15-device startup test.
 async function measureConcurrentReads(){
  const s=active;
  if(loadCheckRunning)throw Error('速度確認を実行中です。完了までお待ちください。');
  if(lastLoadCheckAt&&Date.now()-lastLoadCheckAt<600000)throw Error('速度確認は10分に1回です。通常の操作は続けられます。');
  if(!s||!s.current()||!s.attached||!s.measureRead||s.metrics.latestCardMs===null||document.hidden)throw Error('最新カードが表示されてから実行してください。');
  loadCheckRunning=true;lastLoadCheckAt=Date.now();loadCheckBackground=false;
  try{
   const at=new Date().toISOString(),baselineStarted=performance.now(),baseline=await s.measureRead();
   baseline.browserResources=browserResources(baselineStarted,performance.now());
   if(!baseline.ok)return {version:'P086-CONCURRENT-READ-3',at,background:loadCheckBackground,scope:'same-session-own-card-read',requestedConcurrency:15,baseline,concurrent:null};
   const started=performance.now(),samples=await Promise.all(Array.from({length:15},()=>s.measureRead()));
   const successful=samples.filter(x=>x.ok).map(x=>x.elapsedMs).sort((a,b)=>a-b),percentile=p=>successful.length?successful[Math.ceil(successful.length*p)-1]:null;
   return {version:'P086-CONCURRENT-READ-3',at,background:loadCheckBackground,scope:'same-session-own-card-read',requestedConcurrency:15,baseline,
    concurrent:{requests:15,successful:successful.length,failed:15-successful.length,batchMs:Math.round(performance.now()-started),
     minMs:successful.length?successful[0]:null,medianMs:percentile(.5),p95Ms:percentile(.95),maxMs:successful.length?successful.at(-1):null,
     browserResources:table(RESOURCE_COLUMNS,browserResources(started,performance.now()),(r,k)=>r[k]),resourceRowsNotCorrelated:true,samples:sampleTable(samples)}};
  }finally{loadCheckRunning=false;}
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&loadCheckRunning)loadCheckBackground=true;if(document.hidden&&active&&(active.metrics.latestCardMs===null||active.metrics.talkReadyMs===null))active.background=true;});
 const number=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=86400000?Math.round(v):null;
 function numbers(source,keys){const out={};for(const k of keys)out[k]=number(source&&source[k]);return out;}
 function currentDiagnostics(){
  const s=active;if(!s||s.cancelled||!s.attached||!s.current())return null;
  let extra={},talk={};
  try{const w=s.frame.contentWindow;extra=typeof w.IecNativeReportP086==='function'?(w.IecNativeReportP086()||{}):{};talk=w.IecTalkP012?(w.IecTalkP012.diagnostics()||{}):{};}catch(ignore){}
  const report={version:'P086-ENTRY-DIAG-1',at:s.at,background:s.background,operationReadyP086:{
   version:'P086-OPERATIONS-1',path:'firebase',...numbers(s.metrics,['screenReadyMs','latestCardMs','talkReadyMs','privateHtmlMs','bootstrapMs']),gasCalls:number(s.gasCalls),
    revision:['P086-FIX-1','P086-FIX-2','P086-FIX-3','P086-FIX-4','P086-FIX-5','P086-FIX-6','P086-FIX-7'].includes(extra.revision)?extra.revision:'unconfirmed',
   rpcErrors:(Array.isArray(extra.rpcErrors)?extra.rpcErrors:[]).filter(e=>e&&typeof e==='object').slice(-8).map(e=>({
    method:typeof e.method==='string'&&/^[A-Za-z][A-Za-z0-9_]{0,89}$/.test(e.method)?e.method:'unknown',
    code:['AUTH','RECONNECT','REQUEST','NORMAL_ENTRY_REQUIRED','DUPLICATE','RPC','UNAVAILABLE','RATE_LIMIT','UNKNOWN'].includes(e.code)?e.code:'UNKNOWN'
    })),cardTransport:extra.cardTransport?{version:['P086-READ-2','P086-READ-3','P086-READ-4','P086-READ-5'].includes(extra.cardTransport.version)?extra.cardTransport.version:'unconfirmed',nonceStoreP086:['firestore-create-v2','legacy-script-lock-v1'].includes(extra.cardTransport.nonceStoreP086)?extra.cardTransport.nonceStoreP086:'unconfirmed',dailyOptionsDeferred:extra.cardTransport.dailyOptionsDeferred===true,...numbers(extra.cardTransport,['resumeMs','gateMs','rpcMs','gasDispatchMs','bulkReads','propertyReadsAvoided','bulkMs','cloudAuthMs','cloudTokenMs','cloudGrantMs','cloudGateMs','cloudReserveMs','cloudRecheckMs','upstreamMs','cloudTotalMs','upstreamPostMs','upstreamRedirectMs','upstreamBodyMs','upstreamDecodeMs','upstreamRedirects','gasParseMs','gasSecretMs','gasVerifyMs','gasConfigMs','gasLockWaitMs','gasNonceMs','gasLockReleaseMs','gasPayloadMs','gasBeforeDispatchMs','gasRequestMs']),client:numbers(extra.cardTransport.client,CLIENT_TIMINGS)}:null,
    cardRequestP086:{version:'P086-CARD-2',state:s.cardMetrics.state,discardReason:s.cardMetrics.discardReason||null,discardMethod:s.cardMetrics.discardMethod||null,...numbers(s.cardMetrics,['startedMs','requestedMs','receivedMs','leadMs','discardedMs'])}},
   talk:{connected:talk.connected===true,directActive:!!(talk.direct&&talk.direct.active),
    connection:numbers(talk.connection,['sdkMs','issueMs','signInMs','claimsMs','firstSnapshotMs','totalMs']),
    gates:Object.fromEntries(['person','device','control','feed'].map(k=>[k,!!(talk.permissionGatesP071&&talk.permissionGatesP071[k])]))}};
  return report;
 }
 const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('');
 const hash=async text=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))),v=>v.toString(16).padStart(2,'0')).join('');
 function sdk(){
  if(!sdkPromise)sdkPromise=Promise.all([import('https://www.gstatic.com/firebasejs/13.2.0/firebase-app.js'),import('https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js')]).then(async([app,lib])=>{
   const instance=app.initializeApp({apiKey:'AIzaSyA8kXcaabbAGJeme8SqhdBEcW9_2bDE95A',authDomain:'ishii-board-trial-p003.firebaseapp.com',projectId:'ishii-board-trial-p003',appId:'1:370469807597:web:f708cc81213706a80673e4'},'iec-native-p086');
   const auth=lib.initializeAuth(instance,{persistence:[lib.indexedDBLocalPersistence,lib.browserLocalPersistence,lib.browserSessionPersistence]});
   await auth.authStateReady();return {auth,lib};
  });
  return sdkPromise;
 }
 function cancel(){if(active){active.cancelled=true;active.personalReturn?.abort();clearInterval(active.check);clearTimeout(active.resumeTimer);active.resumeRequest?.abort();active=null;}window.IecNativeHost=null;}
 function scriptJson(x){return JSON.stringify(x).replace(/[<>&\u2028\u2029]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'));}
 function start(o){
  const config=window.IEC_PWA_CONFIG||{};
  const resumeOnly=config.nativeP086ResumeOnly===true;
  const permitted=resumeOnly?resumeAvailable():config.nativeP086===true||config.nativeP086OptIn===true;
  if(o.url!==GAS||!permitted||!selected())return false;
  cancel();const s={cancelled:false,attached:false,check:null,ticketHash:'',key:o.key,originTicket:'',gasCalls:0,checking:false,card:null,claimedCard:null,cardAttempted:false,
   cardMetrics:{state:'not-started',startedMs:null,requestedMs:null,receivedMs:null,leadMs:null},
   metrics:{version:'P086-OPERATIONS-1',path:'firebase',screenReadyMs:null,latestCardMs:null,talkReadyMs:null,privateHtmlMs:null,bootstrapMs:null}};
  active=s;const current=()=>active===s&&!s.cancelled&&o.current();
  s.current=current;s.frame=o.frame;s.at=new Date().toISOString();s.background=!!document.hidden;
  function failBeforeStart(error){
   if(!current()||s.attached)return;
   if(resumeOnly){
    if(['AUTH','RECONNECT'].includes(error?.code))cardCapability(false);
    else try{localStorage.setItem(RESUME_RETRY,String(Date.now()+RESUME_RETRY_MS));}catch(ignore){}
   }
   cancel();o.fallback(resumeOnly);
  }
  function checkResumeUser(){
   if(resumeOnly&&s.auth.currentUser?.uid!==s.resumeUid)throw Object.assign(Error('本人確認を更新してください。'),{code:'RECONNECT'});
  }
  async function unchanged(){
   const saved=await window.IecDeviceStorageD3.readTicket(o.key,current);
   if(!current()||saved.ticket!==s.originTicket)throw Object.assign(Error('保存した利用者が変わりました。'),{code:'RECONNECT'});
   checkResumeUser();
  }
  async function request(body,authenticated=true,diagnostic){
   const begun=performance.now(),timing=diagnostic&&diagnostic.metrics||{};
   const {auth}=await sdk();timing.sdkMs=Math.round(performance.now()-begun);if(!current())throw Error('navigation');
   let mark=performance.now();if(authenticated)await unchanged();timing.storageMs=Math.round(performance.now()-mark);
   const headers={'Content-Type':'application/json'};
   mark=performance.now();
   if(authenticated){if(!auth.currentUser)throw Object.assign(Error('本人確認が必要です。'),{code:'AUTH'});headers.Authorization='Bearer '+await auth.currentUser.getIdToken();headers['X-IEC-Ticket-Hash']=s.ticketHash;}
   timing.tokenMs=Math.round(performance.now()-mark);
   if(!current())throw Error('navigation');
   checkResumeUser();
   const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),75000);
   if(resumeOnly&&body.op==='bootstrap')s.resumeRequest=controller;
   try{
    const fetchStarted=performance.now();timing.beforeFetchMs=Math.round(fetchStarted-begun);
    countHiddenCardRequest(o.key,body);
    const response=await fetch(diagnostic&&diagnostic.probe?LOAD_API:API,{method:'POST',headers,body:JSON.stringify(body),cache:'no-store',credentials:'omit',signal:controller.signal});
    const headersAt=performance.now();timing.headersMs=Math.round(headersAt-fetchStarted);
    const data=await response.json();timing.bodyMs=Math.round(performance.now()-headersAt);timing.totalMs=Math.round(performance.now()-begun);
    try{const value=response.headers.get('Server-Timing')||'';for(const [key,name] of [['handlerMs','app'],['encodeMs','encode']]){
     const found=value.match(new RegExp('(?:^|,\\s*)'+name+';dur=([0-9.]+)(?:,|$)'));timing[key]=found?number(Number(found[1])):null;
    }}catch(ignore){}
    if(!current())throw Error('navigation');
    checkResumeUser();
    if(!response.ok||data.ok!==true)throw Object.assign(Error(data.message||'応答を確認できません。'),{code:data.code||'UNAVAILABLE',...(data.dependency56&&data.dependency56.dependency==='gas-urlfetch'&&data.dependency56.reason==='QUOTA_DAILY'?{dependency56:{dependency:'gas-urlfetch',reason:'QUOTA_DAILY',retryAfterMs:Math.min(300000,Math.max(1000,Number(data.dependency56.retryAfterMs)||300000)),blocked:data.dependency56.blocked===true}}:{})});
    if(body.op==='startupCard'&&data.result&&typeof data.result==='object'){
     if(!data.result.nativeReadP086)data.result.nativeReadP086={};
     data.result.nativeReadP086.client=numbers(timing,CLIENT_TIMINGS);
    }
    return data.result;
   }finally{timing.totalMs=Math.round(performance.now()-begun);clearTimeout(timer);if(s.resumeRequest===controller)s.resumeRequest=null;}
  }
  s.measureRead=async()=>{
   const started=performance.now(),client={};
   try{
    if(!current()||document.hidden)throw Object.assign(Error('stopped'),{code:'STOPPED'});
    const result=await request({op:'startupCard',requestId:random()},true,{probe:true,metrics:client});
    return {ok:true,elapsedMs:Math.round(performance.now()-started),client:numbers(client,CLIENT_TIMINGS),transport:numbers(result&&result.nativeReadP086,
     TRANSPORT_TIMINGS)};
   }catch(e){
    if(['AUTH','RECONNECT'].includes(e.code))invalidate();
    return {ok:false,elapsedMs:Math.round(performance.now()-started),client:numbers(client,CLIENT_TIMINGS),code:['AUTH','RECONNECT','REQUEST','RPC','UNAVAILABLE','RATE_LIMIT','STOPPED'].includes(e.code)?e.code:'UNKNOWN'};
   }
  };
  function discardCard(reason,method){
   const p=s.card||s.claimedCard;if(!p)return;
   p.invalidated=true;clearTimeout(p.expiry);s.card=null;s.claimedCard=null;
   Object.assign(s.cardMetrics,{state:'discarded',discardReason:reason,discardMethod:method||null,discardedMs:Math.round(performance.now())});
  }
  function startCard(){
   if(s.cardAttempted||!current()||document.hidden||!wantsCard())return;
   s.cardAttempted=true;const p={started:performance.now(),claimed:false,received:null,expiry:null,invalidated:false};s.card=p;s.gasCalls++;
   s.cardMetrics={state:'started',startedMs:Math.round(p.started),requestedMs:null,receivedMs:null,leadMs:null};
   // Keep the active HTTP request alive until GAS finishes. This is a new live
   // read for this launch, not a stored previous card or a server background job.
   p.promise=request({op:'startupCard',requestId:random()}).then(value=>{
    p.received=performance.now();
    if(current()&&!p.invalidated&&(s.card===p||s.claimedCard===p))s.cardMetrics.receivedMs=Math.round(p.received);
    // Waiting for a live response is not snapshot age. Expire only after arrival.
    if(current()&&s.card===p&&!p.claimed)p.expiry=setTimeout(()=>{if(current()&&s.card===p&&!p.claimed)discardCard('result-expired');},CARD_RESULT_AGE_MS);
    return {value};
   },error=>({error})); // Always observe rejection, including discarded launches.
  }
  async function takeCard(args,context,access){
   const p=s.card;if(!p||p.claimed)return null;
   const c=context||{},expected=[access.identityKey,access.deviceUser,String(access.adminToken||''),false,true];
   if(p.received!==null&&performance.now()-p.received>CARD_RESULT_AGE_MS){discardCard('result-expired');return null;}
   if(!wantsCard()){discardCard('view-changed');return null;}
   if(JSON.stringify(args)!==JSON.stringify(expected)||c.id!==expected[0]||c.user!==expected[1]||String(c.token||'')!==expected[2]||c.confirm231){discardCard('context-mismatch');return null;}
   await unchanged();if(s.card!==p)return null;
   p.claimed=true;clearTimeout(p.expiry);s.card=null;s.claimedCard=p;s.cardMetrics.state='consumed';s.cardMetrics.requestedMs=Math.round(performance.now());
   s.cardMetrics.leadMs=Math.max(0,Math.round(performance.now()-p.started));
   const answer=await p.promise;
   if(!current())throw Error('navigation');
   await unchanged();
   if(p.invalidated)return null;
   s.claimedCard=null;
   // A rollback to FIX1 rejects the unsupported operation before dispatch.
   // Only this exact read can fall back; saves are never repeated here.
   if(answer.error){
    s.card=null;s.cardMetrics.state=answer.error.code==='REQUEST'?'unsupported':'failed';
    if(answer.error.code==='REQUEST'){cardCapability(false);return null;}
    throw answer.error;
   }
   s.card=null;s.cardMetrics.state='complete';
   return {value:answer.value};
  }
  function invalidate(){
   if(!current())return;
   if(resumeOnly){
    cardCapability(false);
    if(s.metrics.latestCardMs===null&&s.metrics.talkReadyMs===null){
     cancel();o.frame.removeAttribute('srcdoc');o.fallback(true);return;
    }
   }
   s.cancelled=true;clearInterval(s.check);
   try{o.frame.contentWindow.suspendDeviceIdentity_('本人確認を更新してください。入口を開き直してください。');}catch(ignore){}
   o.frame.removeAttribute('srcdoc');o.frame.srcdoc='<p style="font:18px sans-serif;padding:24px">本人確認を更新してください。業務アプリを開き直してください。</p>';
   if(!resumeOnly)void sdk().then(x=>x.lib.signOut(x.auth));
  }
  async function launch(){
   const saved=await window.IecDeviceStorageD3.readTicket(o.key,current);
   if(!saved.ticket||!current())return failBeforeStart({code:'RECONNECT'});
   s.originTicket=saved.ticket;s.ticketHash=await hash(saved.ticket);
   const {auth,lib}=await sdk();await signInQueue;if(!current())return;let result;
   const started=performance.now(),user=auth.currentUser;
   if(resumeOnly){
    if(!user?.uid)return failBeforeStart({code:'AUTH'});
    s.auth=auth;s.resumeUid=user.uid;
   }
   if(user)try{result=await request({op:'bootstrap'});}catch(e){discardCard('bootstrap-failed');if(!['AUTH','RECONNECT'].includes(e.code))throw e;}
   if(resumeOnly&&!result)return failBeforeStart({code:'RECONNECT'});
   if(!result){
    const grant=await request({op:'enroll',ticket:saved.ticket},false);
    if(!current()||grant.version!=='P086-NATIVE-1'||grant.ticketHash!==s.ticketHash)throw Error('grant');
    await (signInQueue=signInQueue.catch(()=>{}).then(async()=>{if(!current())throw Error('navigation');await unchanged();await lib.signInWithCustomToken(auth,grant.customToken);if(!current()){await lib.signOut(auth);throw Error('navigation');}}));
    result=await request({op:'bootstrap'});
   }
   if(!current()||result.version!=='P086-NATIVE-1'||typeof result.html!=='string'||!result.html.includes('data-native-p086'))throw Error('bootstrap');
   if(resumeOnly){
    const a=result.access;
    if(!a||a.identityVersion!==3||a.identityConfirmed!==true||a.accessVerified!==true||!a.identityKey||!a.deviceUser||a.policy205?.enabled!==true||a.policy205.screen==='field'||a.approvalOnly)return failBeforeStart({code:'RECONNECT'});
    await unchanged();
    if(!current())return;
    checkResumeUser();
    clearTimeout(s.resumeTimer);
   }
   const supported=result.startupCardP086==='P086-CARD-1';cardCapability(supported);
   const access55=result.access||{},policy55=access55.policy205||{};
   const talkFirst55=result.startupView55==='talk'&&access55.accessVerified===true&&access55.identityConfirmed===true&&policy55.enabled===true&&policy55.screen!=='field'&&policy55.features&&policy55.features.talk===true;
   if(supported&&!talkFirst55)startCard();else if(talkFirst55)s.cardMetrics={state:'deferred-talk55'};else discardCard('unsupported');
   s.metrics.bootstrapMs=Math.round(performance.now()-started);
   const host={access:result.access,nonce:o.nonce,matches:w=>current()&&w===o.frame.contentWindow,
    call:async(w,method,args,context)=>{
     if(!host.matches(w))throw Error('navigation');
     try{
      if(method==='getHomeBoard123'){const early=await takeCard(args,context,result.access);if(early)return early.value;}
      else if(!CARD_SAFE_READS.has(method))discardCard('other-operation',typeof method==='string'&&/^[A-Za-z][A-Za-z0-9_]{0,89}$/.test(method)?method:'unknown');
      if(!['getClientModule212','issueFirebaseP012','getDeviceAccessConfigV2'].includes(method))s.gasCalls++;
      return await request({op:'rpc',method,args,context,requestId:random()});
     }catch(e){if(['AUTH','RECONNECT'].includes(e.code))invalidate();throw e;}
    },
    mark:key=>{if(current()&&Object.hasOwn(s.metrics,key)&&s.metrics[key]===null){s.metrics[key]=Math.round(performance.now());if(key==='screenReadyMs')window.dispatchEvent(new CustomEvent('iec-entry-navigationP082',{detail:{phase:'ready'}}));}},
    report:()=>({...s.metrics,gasCalls:s.gasCalls}),invalidate,
    normalEntry:()=>{if(!current())return;cancel();o.frame.removeAttribute('srcdoc');o.fallback();}};
   window.IecNativeHost=Object.freeze(host);s.attached=true;
   if (navigator.standalone === true || (/iPhone|iPad|iPod/i.test(navigator.userAgent || '') && window.matchMedia?.('(display-mode: standalone)')?.matches === true)) {
     s.personalReturn = watchStandalonePersonalReturn(o.frame,host,'iec.entry.personal-return:'+o.key);
   }
   const bootstrap={nonce:o.nonce,boardUrl:GAS,serverReleaseP017:'2026.11.12-r253-P014-P84',talkP012:true,initialP010:true,initialCardP074:false,confirmationSendVersion:134,nativeP086:true};
   o.frame.srcdoc=result.html.replace('<script type="application/json" id="deviceResumeBootstrap">{}</script>',()=>'<script type="application/json" id="deviceResumeBootstrap">'+scriptJson(bootstrap)+'</script>');
   s.metrics.privateHtmlMs=Math.round(performance.now());
   // Stop reads/display after revocation, and also recheck before each operation.
   s.check=setInterval(async()=>{if(!current()||document.hidden||s.checking)return;s.checking=true;try{await request({op:'check'});}catch(e){if(['AUTH','RECONNECT'].includes(e.code))invalidate();}finally{s.checking=false;}},60000);
  }
  // Bound the wait for a read-only returning session, including SDK and disk startup.
  if(resumeOnly)s.resumeTimer=setTimeout(failBeforeStart,4000);
  void launch().catch(failBeforeStart);return true;
 }
 window.IecNativeP086=Object.freeze({start,cancel,selected,choose,takePersonalReturn,diagnostics:currentDiagnostics,measureConcurrentReads,active:()=>!!(active&&active.attached&&!active.cancelled)});
})();

