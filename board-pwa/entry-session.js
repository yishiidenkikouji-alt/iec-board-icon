/* D4: read-only startup checks; D3 device storage stays authoritative.
 * localStorage remains a compatibility copy. Neither store leaves this origin.
 * Explicit removals are tombstones, so an older copy cannot resurrect a login.
 * A read error is never converted to an empty identity. GAS verifies every ticket.
 */
(function(){
  'use strict';
  const ROOT=new URL('./',location.href);
  if(window.top!==window||ROOT.origin!=='https://yishiidenkikouji-alt.github.io'||ROOT.pathname!=='/iec-board-icon/board-pwa/')return;
  const URL_KEY='iec.board.pwa.gasUrl.v1',PREFIX='iec.entry.resume.v1:'+ROOT.pathname+':';
  const CONNECTION='connection:'+ROOT.pathname,DB='iec-entry-store-d3';
  let protectionStarted=false;
  function diagnostic(kind,code){try{if(window.IecConnectionDiagnosticsD1)window.IecConnectionDiagnosticsD1.storage(kind,code);}catch(ignore){}}
  function error(code){const e=new Error(code==='conflict'?'別の画面で保存情報が変わりました。開き直して確認してください。':'端末の保存情報を確認できません。情報は消していません。アプリを開き直してください。');e.code=code;return e;}
  function normalise(value){try{const u=new URL(String(value||'').trim());if(u.protocol!=='https:'||u.hostname!=='script.google.com'||u.port||u.username||u.password||!/^\/(?:a\/[^/]+\/)?macros\/s\/[A-Za-z0-9_-]{20,256}\/exec\/?$/.test(u.pathname))return '';return u.origin+u.pathname.replace(/\/$/,'');}catch(e){return '';}}
  function validTicket(t){return typeof t==='string'&&t.length<=2000&&/^iec-resume-v1\.[A-Za-z0-9_-]{50,1600}\.[A-Za-z0-9_-]{43}$/.test(t);}
  function validate(row){
    if(!row||row.v!==1||!/^[a-f0-9]{64}$/.test(row.revision)||!(validTicket(row.ticket)&&!row.removed||row.ticket===''&&row.removed===true))throw error('format');
    return {v:1,revision:row.revision,ticket:row.ticket,...(row.removed?{removed:true}:{})};
  }
  function ticketKey(key){if(typeof key!=='string'||!key.startsWith(PREFIX)||key.length===PREFIX.length||normalise(key.slice(PREFIX.length))!==key.slice(PREFIX.length))throw error('key');}
  function localTicket(key){const text=localStorage.getItem(key);if(!text)return null;try{return validate(JSON.parse(text));}catch(e){throw error('format');}}
  function random(){return Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');}
  function mirror(key,row){
    try{const text=JSON.stringify(row);if(localStorage.getItem(key)===text)return true;localStorage.setItem(key,text);if(localStorage.getItem(key)!==text)throw error('storage');return true;}catch(e){return false;}
  }
  function open(){return new Promise((resolve,reject)=>{
    let ended=false,request;
    const timer=setTimeout(()=>finish(error('timeout')),1800);
    function finish(failure,db){if(ended){if(db)db.close();return;}ended=true;clearTimeout(timer);failure?reject(failure):resolve(db);}
    try{
      request=indexedDB.open(DB,1);
      request.onupgradeneeded=()=>{if(!ended)request.result.createObjectStore('records');else request.transaction.abort();};
      request.onsuccess=()=>{const db=request.result;db.onversionchange=()=>db.close();finish(null,db);};
      request.onerror=()=>finish(error('storage'));
      request.onblocked=()=>finish(error('blocked'));
    }catch(e){finish(error('storage'));}
  });}
  let firstDb1215=null,leaving1215=false;
  window.addEventListener('pagehide',()=>{leaving1215=true;},{once:true});
  function closeFirstDb1215(){
    const db=firstDb1215;if(!db)return;firstDb1215=null;
    window.removeEventListener('pagehide',closeFirstDb1215);
    document.removeEventListener('visibilitychange',closeFirstDb1215);
    clearTimeout(db.timer);db.handle.close();
  }
  function retainFirstDb1215(opened){
    if(firstDb1215||leaving1215||!opened||opened.closed||document.hidden)return;
    firstDb1215=opened;
    opened.handle.onversionchange=opened.handle.onclose=()=>{opened.closed=true;closeFirstDb1215()};
    window.addEventListener('pagehide',closeFirstDb1215,{once:true});
    document.addEventListener('visibilitychange',closeFirstDb1215,{once:true});
    opened.timer=setTimeout(closeFirstDb1215,6000);
  }
  async function transaction(key,work,current,mode='readwrite'){
    const started=key===CONNECTION&&mode==="readonly"&&typeof window.iecTakeOpen1215==="function"?window.iecTakeOpen1215():null;
    const opened=started&&await started;
    if(opened?.failure)throw opened.failure;
    const state=opened||firstDb1215;
    const db=state&&!state.closed?state.handle:await open();
    let success=false;
    try{return await new Promise((resolve,reject)=>{
      let tx,result,failure,ended=false;
      const timer=setTimeout(()=>abort(error('timeout')),2500);
      function finish(e){if(ended)return;ended=true;clearTimeout(timer);e?reject(e):resolve(result);}
      function abort(e){failure=e;try{if(tx)tx.abort();}catch(ignore){}finish(e);}
      try{
        if(!current())throw error('navigation');
        if(mode==='readonly')tx=db.transaction('records','readonly');
        else try{tx=db.transaction('records','readwrite',{durability:'strict'});}catch(e){if(e.name!=='TypeError')throw e;tx=db.transaction('records','readwrite');}
        tx.onabort=()=>finish(failure||error('storage'));tx.onerror=()=>{failure=failure||error('storage');};
        tx.oncomplete=()=>{success=!ended&&current();finish(success?null:error('navigation'));};
        const store=tx.objectStore('records'),request=store.get(key);
        request.onsuccess=()=>{
          try{
            if(!current())throw error('navigation');
            function put(row){
              store.put(row,key);
              const verify=store.get(key);
              verify.onsuccess=()=>{if(!current())abort(error('navigation'));else if(JSON.stringify(verify.result)!==JSON.stringify(row))abort(error('storage'));};
            }
            result=work(request.result,put);
          }catch(e){abort(e.code?e:error('storage'));}
        };
      }catch(e){abort(e.code?e:error('storage'));}
    });}finally{
      if(success&&opened&&opened.handle===db)retainFirstDb1215(opened);
      if(firstDb1215?.handle!==db)db.close();
      else if(!success||key!==CONNECTION&&mode==='readwrite')closeFirstDb1215();
    }
  }
  function hasDb(){return typeof indexedDB!=='undefined';}
  async function protect(){
    if(protectionStarted)return;protectionStarted=true;
    try{
      if(!navigator.storage||!navigator.storage.persisted){diagnostic('protection','unsupported');return;}
      diagnostic('protection','checking');
      if(await navigator.storage.persisted()){diagnostic('protection','granted');return;}
      diagnostic('protection','checking');
      const ok=navigator.storage.persist?await navigator.storage.persist():false;
      diagnostic('protection',ok?'granted':'denied');
    }catch(e){diagnostic('protection','error');}
  }
  async function readTicket(key,current=()=>true){
    ticketKey(key);let recovered=false,migrated=false,legacyCandidate=null,backupFailed=false;
    try{
      let row;
      if(!hasDb()){row=localTicket(key);diagnostic('backup','unsupported');}
      else try{
        function existing(stored){const value=validate(stored);let local=null;try{local=localTicket(key);}catch(ignore){}recovered=!!value.ticket&&(!local||local.revision!==value.revision);return value;}
        const stored=await transaction(key,value=>value,current,'readonly');
        if(stored!==undefined)row=existing(stored);
        else if(!localTicket(key))row=null;
        else row=await transaction(key,(stored,put)=>{
          // Re-read inside the write transaction: a concurrent removal or newer
          // record must win over the compatibility copy used for migration.
          if(stored!==undefined)return existing(stored);
          const local=localTicket(key);if(local){legacyCandidate=local;put(local);migrated=true;}return local;
        },current);
      }catch(e){
        // A confirmed legacy ticket still works if only its initial backup write
        // fails. A failed read or an existing canonical record never uses this path.
        if(!legacyCandidate||e.code!=='storage'||!current())throw e;row=legacyCandidate;backupFailed=true;
      }
      if(!current())throw error('navigation');
      if(row){const copied=mirror(key,row);if(hasDb())diagnostic('backup',backupFailed?'migrationError':copied?(recovered?'recovered':migrated?'migrated':row.removed?'removed':'ready'):'mirrorError');if(row.ticket)void protect();}
      else if(hasDb())diagnostic('backup','empty');
      return row||{revision:'',ticket:''};
    }catch(e){if(e.code!=='navigation')diagnostic('backup','error');throw e;}finally{closeFirstDb1215();}
  }
  async function writeTicket(key,expected,ticket,current=()=>true){
    ticketKey(key);if(typeof expected!=='string'||!(ticket===''||validTicket(ticket)))throw error('format');
    const next={v:1,revision:random(),ticket,...(ticket===''?{removed:true}:{})};
    function change(old,put){const prior=old===undefined?localTicket(key):validate(old);if((prior?prior.revision:'')!==expected)throw error('conflict');put(next);return next;}
    try{
      if(hasDb())await transaction(key,change,current);
      else {if(!current())throw error('navigation');change(undefined,row=>{if(!mirror(key,row))throw error('storage');});}
      if(!current())throw error('navigation');
      const copied=mirror(key,next);diagnostic('backup',hasDb()?(copied?(ticket?'saved':'removed'):'mirrorError'):'unsupported');
      if(ticket)void protect();return next;
    }catch(e){if(e.code!=='navigation'&&e.code!=='conflict')diagnostic('backup','error');throw e;}
  }
  async function connection(){
    let local='';try{local=normalise(localStorage.getItem(URL_KEY));}catch(ignore){}
    const configured=normalise((window.IEC_PWA_CONFIG||{}).gasUrl);
    try{
      if(hasDb()){
        const row=await transaction(CONNECTION,value=>value,()=>true,'readonly');
        let url=row&&normalise(row.url);
        if(!url&&local)url=await transaction(CONNECTION,(latest,put)=>{const stored=latest&&normalise(latest.url);if(stored)return stored;put({v:1,url:local});return local;},()=>true);
        if(url){if(local!==url)try{localStorage.setItem(URL_KEY,url);}catch(ignore){}diagnostic('connection',local===url?'saved':'backup');return url;}
      }
    }catch(e){diagnostic('connection','error');}
    diagnostic('connection',local?'saved':configured?'common':'empty');return local||configured;
  }
  async function saveConnection(value){
    closeFirstDb1215();
    const url=normalise(value);if(!url)throw error('format');
    if(hasDb())await transaction(CONNECTION,(old,put)=>{put({v:1,url});return url;},()=>true);
    let copied=false;try{localStorage.setItem(URL_KEY,url);copied=localStorage.getItem(URL_KEY)===url;}catch(ignore){}
    if(!hasDb()&&!copied)throw error('storage');diagnostic('connection',copied?'saved':'backup');return url;
  }
  window.IecDeviceStorageD3=Object.freeze({readTicket,writeTicket,connection,saveConnection,protect});
})();

/* D3: first-party restart-ticket store. Public code only; private ticket values
 * are generated by GAS and stored on this device, never uploaded to GitHub.
 * Only the configured GAS iframe with a per-navigation nonce can use this store.
 */
(function(){
  'use strict';
  const APP='iec-device-resume-v1', VERSION='2026.11.13-D15';
  const ROOT=new URL('./',location.href), frame=initialBoard1215();
  if(!frame||window.top!==window||location.origin!=='https://yishiidenkikouji-alt.github.io'||ROOT.pathname!=='/iec-board-icon/board-pwa/')return;
  const state={nonce:'',page:'',source:null,origin:'',key:'',lastSeq:0,generation:0};
  function diagnostic(code){try{if(window.IecConnectionDiagnosticsD1)window.IecConnectionDiagnosticsD1.session(code);}catch(ignore){}}
  function launch(code){try{if(window.IecConnectionDiagnosticsD1&&window.IecConnectionDiagnosticsD1.launch)window.IecConnectionDiagnosticsD1.launch(code);}catch(ignore){}}
  function random(){return Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');}
  function setStatus(text){const el=document.getElementById('entrySessionStatus');if(el)el.textContent=text;}
  function validTicket(value){return typeof value==='string'&&value.length<=2000&&/^iec-resume-v1\.[A-Za-z0-9_-]{50,1600}\.[A-Za-z0-9_-]{43}$/.test(value);}
  let queue=Promise.resolve(),entryCardRequestP085=null;
  function storage(){if(!window.IecDeviceStorageD3)throw new Error('端末保持の更新を読み込めませんでした。アプリを開き直してください。');return window.IecDeviceStorageD3;}
  function context(){const captured={...state};captured.current=()=>state.generation===captured.generation&&state.nonce===captured.nonce&&state.page===captured.page&&state.source===captured.source&&state.origin===captured.origin;return captured;}
  function enqueue(fn){queue=queue.then(fn,fn).catch(()=>{});}
  function allowedOrigin(origin){return origin==='https://script.google.com'||/^https:\/\/(?:[a-z0-9-]+-)?script\.googleusercontent\.com$/.test(origin);}
  function belongs(source){
    try{for(let depth=0,cur=source;cur&&depth<10;depth++,cur=cur.parent){if(cur===frame.contentWindow)return true;if(cur===window||cur===cur.parent)return false;}}catch(e){}
    return false;
  }
  function reply(c,type,body){if(c.current()&&c.source)c.source.postMessage(Object.assign({app:APP,type:type,nonce:c.nonce,page:c.page},body||{}),c.origin);}
  function prepare(value){
    if(window.IecNativeP086)window.IecNativeP086.cancel();
    frame.removeAttribute('srcdoc');
    diagnostic('waiting');
    if(window.IecEntryCardP085)window.IecEntryCardP085.cancel('navigation');
    state.generation++;state.nonce='';state.page='';state.source=null;state.origin='';state.lastSeq=0;state.key='';
    let url;try{url=new URL(String(value));}catch(e){return value;}
    if(url.protocol!=='https:'||url.hostname!=='script.google.com'||url.username||url.password||url.port||!/^\/(?:a\/[^/]+\/)?macros\/s\/[A-Za-z0-9_-]{20,256}\/exec\/?$/.test(url.pathname))return value;
    state.nonce=random();diagnostic('prepared');
    state.key='iec.entry.resume.v1:'+ROOT.pathname+':'+url.origin+url.pathname.replace(/\/$/,'');
    launch('frame-start');
    // A short-lived channel nonce, NOT an identity or a login credential.
    url.searchParams.set('iec_resume_nonce',state.nonce);
    setStatus('端末保持 D15：GASとの連携を確認中…');return url.href;
  }
  // P082 capability is learned only from the configured iframe's nonce-bound hello.
  // It is a transport hint, never an identity or authorization decision.
  let postTimerP082=null,postP082=null,postFormP082=null,postModeP082='normal',postUrlP082='',postMarksP082={};
  const capPrefixP082='iec.entry.post.p082:';
  const deliveryAssetsP083=[{"url":"https://ishii-board-p003-startup-p076.web.app/business-assets/p083/part-24.75f3ac250861f53b5c2a.js","integrity":"sha384-yfNBkE5w1k0SeGI5tbWnNgPDWqPmu41/JiFrUF2sUtsoUV05veZtJY1aHWqTWkYt"},{"url":"https://ishii-board-p003-startup-p076.web.app/business-assets/p083/part-31.01522e3c126f1fb2342b.js","integrity":"sha384-MMqc21aTi/L/k1S5Sfc2oZYjtqvtlXw+IbzUbxMrAAuYIiEKb+/E/cLulNYUg4oy"},{"url":"https://ishii-board-p003-startup-p076.web.app/business-assets/p083/part-101.948959c5656bcd534e48.js","integrity":"sha384-NjqEzZyHoJ2IUzocF5+zQRQe/QvTDerzUVJCaRJa28hvdYvLtln/7ntuNUnbPQWB"},{"url":"https://ishii-board-p003-startup-p076.web.app/business-assets/p083/part-108.79c9fd076236bfab5029.js","integrity":"sha384-7992/TOHPdNmTXXL2K3FF7hqyLwxztYT7v+Pj3oJ8Yt6+n+5o1tUfjGULibSJgaz"}];
  let deliveryFallbackP083=false,deliveryPreloadedP083=false,deliveryAttemptP083=false;
  let deliveryAdvertisedP083=null,deliveryRequestP083='not-started',deliveryReasonP083='';
  // Public transport state only. No endpoint, ticket or identity is exported.
  window.IecEntryDeliveryP083={report:function(){return {version:VERSION,advertised:deliveryAdvertisedP083,request:deliveryRequestP083,fallback:deliveryReasonP083};}};
  function deliveryCapP083(value){try{const key='iec.entry.delivery.p083:'+state.key;if(value===undefined)return localStorage.getItem(key)==='P083-DELIVERY-1';if(value)localStorage.setItem(key,'P083-DELIVERY-1');else localStorage.removeItem(key);}catch(ignore){}return false;}
  function preloadDeliveryP083(){if(deliveryPreloadedP083)return;deliveryPreloadedP083=true;for(const a of deliveryAssetsP083){try{const link=document.createElement('link');link.rel='preload';link.as='script';link.href=a.url;link.integrity=a.integrity;link.crossOrigin='anonymous';link.referrerPolicy='no-referrer';document.head.appendChild(link);}catch(ignore){}}}

  function capabilityP082(value){try{const key=capPrefixP082+state.key;if(value===undefined)return localStorage.getItem(key)==='P082-POST-1';if(value)localStorage.setItem(key,'P082-POST-1');else localStorage.removeItem(key);}catch(ignore){}return false;}
  function eventP082(phase){try{window.dispatchEvent(new CustomEvent('iec-entry-navigationP082',{detail:{phase:phase}}));}catch(ignore){}}
  function stopPostP082(){clearTimeout(postTimerP082);postTimerP082=null;if(postFormP082){postFormP082.remove();postFormP082=null;}}
  function proofP082(){return postP082?{version:'P082-POST-1',submitted:true,waitMs:Math.round(performance.now()-postP082.started),background:postP082.background}:null;}
  let resumeFallbackP082=false;
  window.IecEntryPostP082={report:function(){return {version:'P082-POST-1',path:postModeP082,resumeFallback:resumeFallbackP082,homeMs:postMarksP082.home??null,cardMs:postMarksP082.card??null};}};
  document.addEventListener('visibilitychange',function(){if(document.hidden&&postP082)postP082.background=true;});
  function deviceLabelP082(){const ua=String(navigator.userAgent||'');return (/iPhone/i.test(ua)?'iPhone':/iPad/i.test(ua)?'iPad':/Android/i.test(ua)?'Android':/Windows/i.test(ua)?'Windows':'端末')+' / 業務アプリ';}
  function navigateP082(value,forceLegacy,descriptor,skipNative=false){
    if(!forceLegacy&&!skipNative)resumeFallbackP082=false;
    stopPostP082();postP082=null;postUrlP082='';postMarksP082={};postModeP082=forceLegacy?'fallback':'normal';
    let target=prepare(value);const generation=state.generation;let parsed;
    try{parsed=new URL(target);}catch(ignore){descriptor.set.call(frame,target);return;}
    const ordinary=state.nonce&&Array.from(parsed.searchParams.keys()).every(k=>k==='iec_resume_nonce');
    const personalHome = ordinary && (navigator.standalone === true || (/iPhone|iPad|iPod/i.test(navigator.userAgent || '') && window.matchMedia?.('(display-mode: standalone)')?.matches === true)) && window.IecEntryStartViewP082?.() === 'personal';
    if (personalHome) {
      try {
        const key = 'iec.entry.personal-return:' + state.key;
        if (sessionStorage.getItem(key) === '1' || performance.getEntriesByType?.('navigation')?.[0]?.type === 'reload') forceLegacy = true;
        sessionStorage.removeItem(key);
      } catch {}
    }
    if(ordinary&&!forceLegacy&&!skipNative&&window.IecNativeP086&&window.IecNativeP086.start({
      frame:frame,key:state.key,url:parsed.origin+parsed.pathname,nonce:state.nonce,
      current:()=>state.generation===generation,
      fallback:resumeOnly=>{resumeFallbackP082=resumeOnly===true;navigateP082(value,!resumeOnly,descriptor,true);}
    })){eventP082('loading');return;}
    // The ordinary signed GET can be reloaded by iOS without resubmitting a form.
    if (personalHome) forceLegacy = true;
    const initialTicketP085=ordinary&&!forceLegacy&&window.IecEntryCardP085?Promise.resolve().then(()=>storage().readTicket(state.key,()=>state.generation===generation)):null;
    if(initialTicketP085)initialTicketP085.catch(()=>{});
    if(window.IecEntryCardP085){
      if(ordinary&&!forceLegacy)window.IecEntryCardP085.start(state.key,parsed.origin+parsed.pathname,()=>state.generation===generation,typeof window.IecEntryStartViewP082==='function'?window.IecEntryStartViewP082():'personal',initialTicketP085);
      else window.IecEntryCardP085.cancel('navigation');
    }
    const deliveryP083=ordinary&&!forceLegacy&&!deliveryFallbackP083&&deliveryCapP083();
    deliveryAttemptP083=deliveryP083;deliveryAdvertisedP083=null;
    deliveryRequestP083=deliveryP083?'assets':'inline';
    if(deliveryP083){parsed.searchParams.set('iec_delivery','P083');target=parsed.href;preloadDeliveryP083();}
    if(forceLegacy||deliveryFallbackP083){parsed.searchParams.set('iec_delivery','inline');target=parsed.href;}
    if(forceLegacy||!ordinary||!capabilityP082()){
 if(ordinary && !deliveryP083 && !deliveryFallbackP083 && !skipNative && personalHome && !window.IecPendingNoticeP015){
  const storeKey="iec.static.ok.1:"+state.key;
  let tag="";try{tag=localStorage.getItem(storeKey)||"";}catch{}
  if(tag==="off"){descriptor.set.call(frame,target);return;}
  const compact=/^[0-9a-f]{64}$/.test(tag);
  parsed.searchParams.set("iec_talk_shell",compact?tag:"seed");target=parsed.href;
  const listen=event=>{
   if(generation!==state.generation){window.removeEventListener("message",listen);return;}
   const d=event.data;if(!d||d.app!=="iec-static-talk-1"||!state.nonce||d.nonce!==state.nonce||!allowedOrigin(event.origin)||!belongs(event.source)||(state.source&&state.source!==event.source))return;
   if(!["have","off","miss"].includes(d.type)||!/^[0-9a-f]{64}$/.test(d.sha))return;
   window.removeEventListener("message",listen);
   try{localStorage.setItem(storeKey,d.type==="have"?d.sha:"off");}catch{}
   if(d.type==="miss"&&compact){const clean=new URL(parsed);clean.searchParams.delete("iec_talk_shell");clean.searchParams.set("iec_delivery","inline");frame.src=clean.href;}
  };window.addEventListener("message",listen);
 }descriptor.set.call(frame,target);return;
}
    const current=()=>state.generation===generation;
    // Keep the GET path as the bounded fallback for storage failures, old deployments and blocked POSTs.
    async function start(){
      try{
        const saved=await (initialTicketP085||storage().readTicket(state.key,current));
        if(!current())return;
        if(!validTicket(saved.ticket)||!/^[a-f0-9]{64}$/.test(saved.revision||'')||document.hidden){descriptor.set.call(frame,target);return;}
        // D7: submit inside the existing blank iframe to _self. A named target
        // from the parent can be treated as a new window by iOS standalone.
        // Only the initial same-origin document may hold the transient form.
        const frameDocument=frame.contentDocument;
        if(!frameDocument||!frameDocument.body||frameDocument.defaultView!==frame.contentWindow||frameDocument.URL!=='about:blank'){postModeP082='fallback';descriptor.set.call(frame,target);return;}
        const action=new URL(target);action.search='';action.hash='';
        const form=frameDocument.createElement('form');form.method='POST';form.action=action.href;form.hidden=true;form.acceptCharset='UTF-8';form.enctype='application/x-www-form-urlencoded';
        form.target='_self';
        const desired=typeof window.IecEntryStartViewP082==='function'?window.IecEntryStartViewP082():'personal';
        const fields={p082:'startup-v1',nonce:state.nonce,revision:saved.revision,ticket:saved.ticket,label:deviceLabelP082(),view:['talk','inbox'].includes(desired)?desired:'personal'};
        if(deliveryP083)fields.delivery='P083';
        for(const [name,value] of Object.entries(fields)){const input=frameDocument.createElement('input');input.type='hidden';input.name=name;input.value=value;form.appendChild(input);}
        frameDocument.body.appendChild(form);postFormP082=form;postP082={started:performance.now(),background:false};postUrlP082=target;postModeP082='combined';eventP082('loading');
        postTimerP082=setTimeout(function(){if(current()&&!state.source){if(deliveryAttemptP083)deliveryReasonP083='timeout';capabilityP082(false);navigateP082(value,true,descriptor);}},25000);
        form.submit();
        // Values live only long enough for the browser to serialize this POST.
        form.remove();postFormP082=null;
      }catch(ignore){if(!current())return;stopPostP082();postP082=null;postModeP082='fallback';descriptor.set.call(frame,target);}
    }
    void start();
  }

  // Only this application's iframe is wrapped. The existing badge code and
  // saved /exec URL remain unchanged; native src getter/setter do navigation.
  try{
    const descriptor=Object.getOwnPropertyDescriptor(HTMLIFrameElement.prototype,'src');
    if(!descriptor||!descriptor.get||!descriptor.set)throw new Error('src');
    Object.defineProperty(frame,'src',{configurable:true,get:function(){return postP082?postUrlP082:descriptor.get.call(this);},set:function(value){navigateP082(value,false,descriptor);}});
  }catch(e){diagnostic('unavailable');setStatus('端末保持を準備できませんでした。ブラウザーを確認してください。');return;}
  window.addEventListener('message',function(event){
    const d=event.data;
    if(d&&d.app==='iec-entry-card-p085'){
      if(!window.IecEntryCardP085||!state.source||event.source!==state.source||event.origin!==state.origin||!belongs(event.source)||d.nonce!==state.nonce||!/^[a-f0-9]{32}$/.test(d.page||''))return;
      const c=context(),prefix='iec.entry.resume.v1:'+ROOT.pathname+':';
      if(!c.key.startsWith(prefix)||document.hidden)return;
      if(d.type==='report'){c.source.postMessage({app:d.app,type:'report',nonce:c.nonce,page:d.page,report:window.IecEntryCardP085.report()},c.origin);return;}
      if(d.type==='hello'){
        if(entryCardRequestP085&&entryCardRequestP085.generation===c.generation)return;
        entryCardRequestP085={generation:c.generation,page:d.page,sent:false};
        enqueue(async()=>{try{const saved=await storage().readTicket(c.key,c.current);if(!c.current()||document.hidden||!validTicket(saved.ticket))return;
          entryCardRequestP085.sent=true;c.source.postMessage({app:d.app,type:'prepare',nonce:c.nonce,page:d.page,ticket:saved.ticket},c.origin);
        }catch(ignore){}});return;
      }
      if(d.type==='grant'&&entryCardRequestP085&&entryCardRequestP085.sent&&entryCardRequestP085.generation===c.generation&&entryCardRequestP085.page===d.page){
        entryCardRequestP085.sent=false;
        enqueue(async()=>{try{const saved=await storage().readTicket(c.key,c.current);if(!c.current()||document.hidden)return;
          await window.IecEntryCardP085.accept(d.result,saved.ticket,c.key.slice(prefix.length),c.current);
          if(c.current())c.source.postMessage({app:d.app,type:'report',nonce:c.nonce,page:d.page,report:window.IecEntryCardP085.report()},c.origin);
        }catch(ignore){}});
      }
      return;
    }
    if(d&&d.app==='iec-delivery-p083'){
      if(d.version!=='P083-DELIVERY-1'||d.type!=='fallback'||deliveryFallbackP083||!state.nonce||d.nonce!==state.nonce||!allowedOrigin(event.origin)||!belongs(event.source)||(state.source&&state.source!==event.source)||!deliveryAttemptP083)return;
      const prefix='iec.entry.resume.v1:'+ROOT.pathname+':';if(!state.key.startsWith(prefix))return;
      deliveryFallbackP083=true;deliveryReasonP083='resource';const url=new URL(state.key.slice(prefix.length));url.searchParams.set('iec_delivery','inline');frame.src=url.href;return;
    }
    if(!d||d.app!==APP||!state.nonce||d.nonce!==state.nonce||!/^[a-f0-9]{32}$/.test(String(d.page||''))||!allowedOrigin(event.origin)||!belongs(event.source))return;
    if(d.type==='hello'){
      if(state.source&&(state.source!==event.source||state.origin!==event.origin))return;
      if(state.page!==d.page)state.lastSeq=0;
      state.source=event.source;state.origin=event.origin;state.page=d.page;
      deliveryAdvertisedP083=d.deliveryP083==='P083-DELIVERY-1';
      stopPostP082();capabilityP082(d.startupP082==='P082-POST-1');deliveryCapP083(deliveryAdvertisedP083);eventP082('ready');
      launch('gas-hello');
      const c=context();
      enqueue(async function(){
        if(!c.current())return;
        try{const saved=await storage().readTicket(c.key,c.current);if(!c.current())return;diagnostic(saved.ticket?'sent':'empty');launch('ticket-ready');let startupTimingD5=null;try{const diag=window.IecConnectionDiagnosticsD1;if(diag&&diag.timingForApp)startupTimingD5=diag.timingForApp();}catch(ignore){}reply(c,'ready',{revision:saved.revision,ticket:saved.ticket,version:VERSION,startupTimingD5:startupTimingD5,postP082:proofP082(),nativeCardReturn:window.IecNativeP086?.takePersonalReturn?.(c.key) || null});setStatus(saved.ticket?'端末保持 D15：保存した利用者をGASで検証中…':'端末保持 D15：未保存（GASで本人を登録後に保存します）');}
        catch(e){if(!c.current())return;diagnostic('readError');reply(c,'ready',{revision:'',ticket:'',version:VERSION,error:'端末内の保存情報を読み取れません。情報は消していません。アプリを開き直してください。'});setStatus('端末保持 D15：保存情報を読み取れません（未登録には戻していません）');}
      });
      return;
    }
    if(event.source!==state.source||event.origin!==state.origin||d.page!==state.page||!Number.isSafeInteger(d.seq)||d.seq<=state.lastSeq)return;
    state.lastSeq=d.seq;
    if(d.type==='performanceP082'){if(!['home','card'].includes(d.phase))return;if(window.IecEntryCardP085)window.IecEntryCardP085.normal(d.phase);if(postMarksP082[d.phase]===undefined)postMarksP082[d.phase]=Math.round(performance.now());reply(context(),'performanceP082',{phase:d.phase,entryMs:postMarksP082[d.phase]});return;}
    if(d.type!=='save'&&d.type!=='remove')return;
    if(d.type==='remove'&&window.IecEntryCardP085)void window.IecEntryCardP085.forget();
    const c=context(),request={type:d.type,requestId:String(d.requestId||''),expectedRevision:d.expectedRevision,ticket:d.ticket};
    enqueue(async function(){
      if(!c.current())return;
      const ack={requestId:request.requestId,ok:false};
      try{
        if(request.type==='save'&&!validTicket(request.ticket))throw new Error('復元情報の形式が不正です。');
        const saved=await storage().writeTicket(c.key,request.expectedRevision,request.type==='save'?request.ticket:'',c.current);
        if(!c.current())return;
        ack.revision=saved.revision;ack.ok=true;
        setStatus(request.type==='save'?'端末保持 D15：この端末に保存確認済み':'端末保持 D15：登録解除済み');
      }catch(e){ack.reason=e.code==='conflict'?'conflict':'storage';ack.error=String(e&&e.message||'端末への保存に失敗しました。');}
      if(!c.current())return;
      diagnostic(ack.ok?(request.type==='save'?'saved':'removed'):(ack.reason==='conflict'?'conflict':'writeError'));
      reply(c,'ack',ack);
    });
  });
  // Tickets are sent only to the configured GAS origin in POST bodies or the nonce-bound bridge; never URLs, logs or analytics.
  const el=document.getElementById('entrySessionVersion');if(el)el.textContent=VERSION;
  setStatus('端末保持 D15：接続先の設定を待っています');
})();




