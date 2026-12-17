/* Offline cache is limited to these public shell files. Never cache GAS, data,
 * identities, tokens, URLs saved by the user, or responses from other origins.
 * Notification state includes one short-lived opaque receipt. Authorized preview text is transient.
 */
'use strict';
const ROOT=new URL('./',self.location.href);
const PREFIX='iec-board-pwa-shell:'+ROOT.pathname+':';
const CACHE=PREFIX+'v81-talk-pack';
const FILES=['./','./index.html','./styles.css','./entry-native-p086.js','./connection-diagnostics.js','./entry-session.js','./app.js','./push139.js','./settings-menu.js','./manifest.webmanifest','./version.json'];
const PUBLIC_URLS=FILES.map(path=>new URL(path,ROOT).href);
self.addEventListener('install',event=>{
  // Do not populate a new shell cache from still-fresh older HTTP responses.
  // A failed install leaves the previous worker available; never erase tickets.
  const requests=PUBLIC_URLS.map(url=>new Request(url,{cache:'reload',credentials:'same-origin'}));
  event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(requests)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith(PREFIX)&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;
  const url=new URL(event.request.url);
  if(url.origin!==ROOT.origin || !url.pathname.startsWith(ROOT.pathname))return;
  const plain=new URL(url.pathname,ROOT.origin).href;
  if(!PUBLIC_URLS.includes(plain))return;
  const request=new Request(plain,{cache:'no-cache',credentials:'same-origin'});
  // Return the cached public shell immediately; refresh it without blocking startup.
  const refresh=()=>fetch(request).then(async response=>{
    if(response.ok&&response.type!=='opaque'){
      try{const cache=await caches.open(CACHE);await cache.put(plain,response.clone());}catch(error){/* Storage failure must not block a live response. */}
    }
    return response;
  });
  const cached=caches.open(CACHE).then(cache=>cache.match(plain)).catch(()=>null);
  // Every release that changes the startup program publishes a new filename.
  if(plain===new URL('./entry-startup-d23-r6.js',ROOT).href){
    event.respondWith(cached.then(saved=>saved||refresh()).catch(()=>Response.error()));
    return;
  }
  // An explicit update or version check needs the network result from this request.
  const explicitUpdate=event.request.mode==='navigate' && url.searchParams.has('iec_update');
  if(explicitUpdate || plain===new URL('./version.json',ROOT).href){
    event.respondWith(refresh().then(async response=>response.ok ? response : (await cached)||response)
      .catch(async()=> (await cached)||Response.error()));
    return;
  }
  const update=refresh();
  event.waitUntil(update.then(()=>undefined,()=>undefined));
  event.respondWith(cached.then(saved=>{
    return saved||update.catch(()=>Response.error());
  }));
});

// Focus only this entry for its foreground or push notifications.
self.addEventListener('notificationclick',event=>{
  if(event.notification.tag!=='iec-board-badge:'+ROOT.pathname+':snapshot'&&!(event.notification.data&&event.notification.data.push139))return;
  event.notification.close();
  event.waitUntil((async()=>{
    const route=noticeRouteP015_(event.notification.data&&event.notification.data.routeP015);
    const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    for(const client of windows){
      const url=new URL(client.url);
      if(url.origin===ROOT.origin&&(url.pathname===ROOT.pathname||url.pathname===ROOT.pathname+'index.html')){
        try{client.postMessage({type:'push-open139',routeP015:route});return await client.focus();}catch(e){}
      }
    }
    const target=new URL(ROOT.href);target.hash='notice='+encodeURIComponent(JSON.stringify(route));return self.clients.openWindow(target.href);
  })());
});



/* Encrypted Web Push delivery. Store a random channel, counts and a short-lived opaque receipt,
 * separately from the public shell cache. Always show a visible notification. */
function pushDb139_(){return new Promise((resolve,reject)=>{const request=indexedDB.open('iec-push139',1);request.onupgradeneeded=()=>request.result.createObjectStore('state');request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});}
async function pushState139_(next){
 const db=await pushDb139_();try{return await new Promise((resolve,reject)=>{
  const tx=db.transaction('state',next===undefined?'readonly':'readwrite'),store=tx.objectStore('state');let value=null;
  if(next===undefined){const request=store.get(ROOT.pathname);request.onsuccess=()=>{value=request.result||null;};}else store.put(next,ROOT.pathname);
  tx.oncomplete=()=>resolve(next===undefined?value:next);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||new Error('保存できませんでした。'));
 });}finally{db.close();}
}
function noticeRouteP015_(r){
 if(r&&r.view==='talk'&&/^(company|reports|health|(?:dm|grp)-[a-f0-9]{32})$/.test(r.room))return {view:'talk',room:r.room};
 if(r&&r.view==='approval')return {view:'approval'};
 return {view:'inbox'};
}
let pushQueueP015=Promise.resolve();
function queuePushP015_(fn){const next=pushQueueP015.then(fn,fn);pushQueueP015=next.catch(()=>{});return next;}
function validTotalsB1_(value){return value&&['unread','actions','total'].every(k=>Number.isSafeInteger(value[k])&&value[k]>=0&&value[k]<=999999)&&value.total===value.unread+value.actions;}
async function applyBadgeB1_(total){
 if(total===0&&typeof self.navigator.clearAppBadge==='function')await self.navigator.clearAppBadge();
 else if(typeof self.navigator.setAppBadge==='function')await self.navigator.setAppBadge(total);
}
async function clearReadNotificationsB1_(){
 const tags=['iec-board-badge:'+ROOT.pathname+':snapshot','iec-push139-update','iec-push139-test','iec-push139-settings'];
 const shown=await self.registration.getNotifications();
 shown.filter(notification=>tags.includes(notification.tag)).forEach(notification=>notification.close());
}
self.addEventListener('message',event=>{
 if(!event.data||!['push-channel139','badge-stateB1','push-diagnostics54'].includes(event.data.type)||!event.ports||!event.ports[0])return;
 const port=event.ports[0];
 try{const u=new URL(event.source&&event.source.url||'');if(event.data.type==='push-channel139'&&u.origin===ROOT.origin&&[ROOT.pathname,ROOT.pathname+'index.html'].includes(u.pathname))pushContextRevision54++;}catch(e){}
 event.waitUntil(queuePushP015_(async()=>{
  try{
   const url=new URL(event.source&&event.source.url||'');if(url.origin!==ROOT.origin||![ROOT.pathname,ROOT.pathname+'index.html'].includes(url.pathname))throw new Error('origin');
   if(event.data.type==='push-diagnostics54'){const state=await pushState139_();port.postMessage({ok:true,rows:state&&Array.isArray(state.previewLog54)?state.previewLog54.slice(-8).map(r=>({version:54,reason:PREVIEW_REASONS54.includes(r.reason)?r.reason:'UNAVAILABLE',at:Number.isFinite(r.at)?r.at:0})):[]});return;}
   if(event.data.type==='badge-stateB1'){
    const data=event.data;
    if(!validTotalsB1_(data)||!Number.isFinite(data.at)||data.at>Date.now()+60000||data.at<Date.now()-10*60*1000)throw new Error('counts');
    let old=null,readable=true,persisted=true;
    try{old=await pushState139_();}catch(e){readable=false;persisted=false;}
    old=old||{channel:'',sequence:0,totals:null};
    if(data.expectedSequence!=null&&(!Number.isSafeInteger(data.expectedSequence)||!readable||data.expectedSequence!==old.sequence)){port.postMessage({ok:true,ignored:true});return;}
    // Serialize foreground reads with pushes; an older tab must not overwrite
    // a more recent snapshot. Only aggregate counts are persisted.
    if(data.at<(old.totalsAt||0)){port.postMessage({ok:true,ignored:true});return;}
    old.totals={unread:data.unread,actions:data.actions,total:data.total,routeP015:{view:'inbox'}};old.totalsAt=data.at;
    // The OS notification must clear even if count-history storage fails.
    // Never overwrite the subscription channel after a failed storage read.
    if(readable){try{await pushState139_(old);}catch(e){persisted=false;}}
    if(data.total===0)await clearReadNotificationsB1_();
    await applyBadgeB1_(data.total);port.postMessage({ok:true,persisted:persisted});return;
   }
   const channel=event.data.channel;if(channel!==''&&!/^[a-f0-9]{32}$/.test(channel))throw new Error('channel');
   const old=await pushState139_();if(!old||old.channel!==channel){await clearReadNotificationsB1_();await pushState139_({channel:channel,sequence:0,totals:null});}port.postMessage({ok:true});
  }catch(e){port.postMessage({ok:false});}
 }));
});
// r218: decide at delivery time, including pushes queued across a time boundary.
// Missing settings retain legacy behavior; malformed schedules fail silent.
function soundAllowed218_(settings,now){
 if(!settings)return true;
 if(settings.mode==='off')return false;if(settings.mode==='always')return true;
 if(settings.mode!=='window'||!Array.isArray(settings.days)||!settings.days.length||settings.days.some(d=>!Number.isInteger(d)||d<0||d>6)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(settings.start)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(settings.end)||settings.start===settings.end)return false;
 const d=new Date((now==null?Date.now():Number(now))+9*3600000),day=d.getUTCDay(),minute=d.getUTCHours()*60+d.getUTCMinutes();
 const minutes=t=>Number(t.slice(0,2))*60+Number(t.slice(3)),start=minutes(settings.start),end=minutes(settings.end);
 return start<end?settings.days.includes(day)&&minute>=start&&minute<end:(minute>=start&&settings.days.includes(day))||(minute<end&&settings.days.includes((day+6)%7));
}
function previewBody53_(data,duplicate,older){
 const p=data&&data.preview53,r=noticeRouteP015_(data&&data.routeP015);
 if(data.test||duplicate||older||!p||p.version!==53||r.view!=='talk'||p.room!==r.room||!Number.isFinite(data.at)||data.at>Date.now()+60000||data.at<Date.now()-300000)return '';
 if(typeof p.title!=='string'||typeof p.body!=='string'||!p.title.trim()||!p.body.trim()||Array.from(p.title).length>30||Array.from(p.body).length>60||/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/.test(p.title+p.body))return '';
 return p.title+'：'+p.body;
}
// Revalidate only when a newer foreground count overtook an otherwise fresh push.
// Never infer message unread state from an aggregate count.
let pushContextRevision54=0;
const PREVIEW_REASONS54=['SHOWN','REVALIDATED','NO_CLIENT','TIMEOUT','UNAVAILABLE','READ_OR_UNAVAILABLE','INPUT','BINDING','CHANGED','DUPLICATE','MISSING_PREVIEW','EXPIRED','INVALID','TEST','DISPLAY_FAILED'];
function validPreview54_(p,room){return !!(p&&p.version===54&&p.room===room&&Number.isSafeInteger(p.seq)&&p.seq>0&&typeof p.title==='string'&&typeof p.body==='string'&&p.title.trim()&&p.body.trim()&&Array.from(p.title).length<=30&&Array.from(p.body).length<=60&&!/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/.test(p.title+p.body));}
async function resolvePreview54_(data,duplicate,older){
 if(data.test)return {reason:'TEST'};if(duplicate)return {reason:'DUPLICATE'};
 if(!Number.isFinite(data.at)||data.at>Date.now()+60000||data.at<Date.now()-300000)return {reason:'EXPIRED'};
 const route=noticeRouteP015_(data.routeP015),p=data.preview54;
 if(!p)return {reason:'MISSING_PREVIEW'};
 if(route.view!=='talk'||!validPreview54_(p,route.room))return {reason:'INVALID'};
 if(!older)return {reason:'SHOWN',body:p.title+'：'+p.body,route};
 try{
  const windows=await self.clients.matchAll({type:'window',includeUncontrolled:false});
  const client=windows.find(c=>{const u=new URL(c.url);return u.origin===ROOT.origin&&[ROOT.pathname,ROOT.pathname+'index.html'].includes(u.pathname)&&c.visibilityState==='visible';});
  if(!client)return {reason:'NO_CLIENT'};
  const revision=pushContextRevision54;
  const result=await new Promise(resolve=>{const ports=new MessageChannel();let finished=false;
   const finish=v=>{if(finished)return;finished=true;clearTimeout(timer);ports.port1.close();resolve(v);};
   const timer=setTimeout(()=>finish({reason:'TIMEOUT'}),12000);
   ports.port1.onmessage=e=>finish(e.data);
   try{client.postMessage({type:'push-preview-request54',input:{channel:data.channel,room:p.room,seq:p.seq,at:data.at}},[ports.port2]);}catch(e){finish({reason:'UNAVAILABLE'});}
  });
  if(revision!==pushContextRevision54)return {reason:'CHANGED'};
  if(result&&result.version===54&&result.channel===data.channel&&Number.isFinite(result.at)&&result.at>=data.at&&result.at<=Date.now()+60000&&result.at>Date.now()-15000&&validPreview54_(result.preview,p.room)&&result.preview.seq===p.seq)return {reason:'REVALIDATED',body:result.preview.title+'：'+result.preview.body,route};
  return {reason:result&&PREVIEW_REASONS54.includes(result.reason)?result.reason:'UNAVAILABLE'};
 }catch(e){return {reason:'UNAVAILABLE'};}
}
// Only the last successfully displayed, fresh, single-talk preview.
// Never persist names, preview text, room, event number or extra channel data.
const RECEIPT_TTL26=15*60000;
async function talkReceipt26_(data){
 try{
  const p=data.preview54,route=noticeRouteP015_(data.routeP015);
  if(data.test||route.view!=='talk'||!validPreview54_(p,route.room)||
     !/^[a-f0-9]{32}$/.test(data.channel)||!Number.isFinite(data.at)||
     data.at>Date.now()+60000||data.at<Date.now()-300000)return '';
  const bytes=new TextEncoder().encode(JSON.stringify(['single-talk-26',data.channel,route.room,p.seq]));
  const digest=await self.crypto.subtle.digest('SHA-256',bytes);
  return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
 }catch(ignore){return '';}
}
async function previewReport54_(reason,receipt26){
 const row={version:54,reason:PREVIEW_REASONS54.includes(reason)?reason:'UNAVAILABLE',at:Date.now()};
 try{const state=await pushState139_();if(state){
   if(receipt26&&state.channel===receipt26.channel)state.receipt26={digest:receipt26.digest,at:row.at};
   else if(state.receipt26&&!(row.at>=state.receipt26.at&&row.at-state.receipt26.at<RECEIPT_TTL26))delete state.receipt26;
   state.previewLog54=(Array.isArray(state.previewLog54)?state.previewLog54:[]).slice(-7).concat(row);await pushState139_(state);}}catch(e){}
 try{const windows=await self.clients.matchAll({type:'window',includeUncontrolled:false});windows.forEach(c=>{const u=new URL(c.url);if(u.origin===ROOT.origin&&[ROOT.pathname,ROOT.pathname+'index.html'].includes(u.pathname))c.postMessage({type:'push-preview-report54',rows:[row]});});}catch(e){}
}

self.addEventListener('push',event=>{
 event.waitUntil(queuePushP015_(async()=>{
  let data=null,stored=null;try{data=event.data&&event.data.json();stored=await pushState139_();}catch(e){}
  const valid=data&&data.v===139&&stored&&stored.channel&&data.channel===stored.channel&&Number.isSafeInteger(data.sequence)&&data.sequence>0&&validTotalsB1_(data);
  if(!valid){await self.registration.showNotification('業務アプリ',{body:'通知の内容を確認できませんでした。アプリを開いて最新情報をご確認ください。',tag:'iec-push139-settings',silent:true,data:{push139:true}});return;}
  const duplicate=data.sequence<=stored.sequence;
  const older=!data.test&&stored.totals&&Number.isFinite(data.at)&&data.at<=(stored.totalsAt||0);
  if(!duplicate){stored.sequence=data.sequence;if(!data.test&&!older){stored.totals={unread:data.unread,actions:data.actions,total:data.total,routeP015:noticeRouteP015_(data.routeP015)};stored.totalsAt=Number.isFinite(data.at)&&data.at<=Date.now()+60000?data.at:0;}try{await pushState139_(stored);}catch(e){}}
  const totals=(duplicate||older)&&stored.totals?stored.totals:data;
  const revision26=pushContextRevision54;
  const digest26=duplicate?'':await talkReceipt26_(data),last26=stored.receipt26;
  const repeat26=!!(digest26&&last26&&last26.digest===digest26&&Number.isFinite(last26.at)&&
    Date.now()>=last26.at&&Date.now()-last26.at<RECEIPT_TTL26);
  // Update counts as usual. A retry carries a new encryption sequence,
  // but must not replay text or sound after a successful display.
  const quiet26=repeat26||revision26!==pushContextRevision54;
  const preview54=await resolvePreview54_(data,duplicate||quiet26,older);
  try{await self.registration.showNotification(data.test?'業務アプリ：通知テスト':'業務アプリ',{
   body:data.test?'通知テストです。音はiPhoneの消音・集中モード・通知設定に従います。':(preview54.body||'未読'+totals.unread+'件・要確認'+totals.actions+'件'),
   tag:data.test?'iec-push139-test':'iec-push139-update',lang:'ja',icon:new URL('../business-app-icon.png',ROOT).href,
   silent:quiet26||!!duplicate||!!older||(data.sound218?!soundAllowed218_(data.sound218):data.silent218===true),renotify:!quiet26&&!duplicate&&!older,data:{push139:true,routeP015:quiet26?{view:'inbox'}:preview54.body?preview54.route:noticeRouteP015_(totals.routeP015)}
  });}catch(error){await previewReport54_('DISPLAY_FAILED');throw error;}
  await previewReport54_(preview54.reason,digest26&&preview54.body&&!quiet26&&revision26===pushContextRevision54?
    {digest:digest26,channel:data.channel}:null);
  if(!data.test){try{await applyBadgeB1_(totals.total);}catch(e){}}
  // A delayed push still has to display a notification. If the app is open,
  // let its verified zero reconcile it; guard against a newer intervening push.
  if(!data.test&&(duplicate||older)&&totals.total===0){try{
   const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
   windows.forEach(client=>{const url=new URL(client.url);if(client.visibilityState==='visible'&&url.origin===ROOT.origin&&[ROOT.pathname,ROOT.pathname+'index.html'].includes(url.pathname))client.postMessage({type:'badge-recheckB2',sequence:stored.sequence});});
  }catch(e){}}
 }));
});







