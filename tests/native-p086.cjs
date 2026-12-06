const {test}=require('node:test'),assert=require('node:assert/strict');
const {fixture,settle}=require('./helpers/native-fixture.cjs');
const entryConfig=require('node:fs').readFileSync(require('node:path').join(__dirname,'../board-pwa/config.js'),'utf8');
const verified={identityVersion:3,identityConfirmed:true,accessVerified:true,identityKey:'id',deviceUser:'user',policy205:{enabled:true,screen:'standard',features:{talk:true}}};
function returning(options={}){
 const h=fixture({capability:true,supported:true,access:verified,...options});
 h.w.eval(entryConfig);
 return h;
}

test('returning employee consumes one freshly authorized card without another RPC',async()=>{
 const h=returning();
 try{
  assert(h.start());await settle();
  const result=await h.w.IecNativeHost.call(h.frame.contentWindow,'getHomeBoard123',['id','user','',false,true],{id:'id',user:'user'});
  assert.equal(result.data[0].place,'current-place');
  assert.deepEqual(h.calls.map(x=>x.body.op),['bootstrap','startupCard']);
  assert.equal(h.counts().signins,0);
 }finally{h.close();}
});
test('talk-first users can request the room list without waiting for a personal card',async()=>{
 for(const user of ['石井 良勝','梅田 朗子']){
  const h=returning({access:{...verified,deviceUser:user},startupView55:'talk'});
  try{
   assert(h.start());await settle();
   assert(h.frame.srcdoc.includes('REAL_APP'));
   await h.w.IecNativeHost.call(h.frame.contentWindow,'getTalkRooms235',[{deferContacts:true},'id',user,''],{id:'id',user});
   assert.deepEqual(h.calls.map(x=>x.body.method||x.body.op),['bootstrap','getTalkRooms235']);
   assert.equal(h.counts().signins,0);
  }finally{h.close();}
 }
});
test('devices without a capability or with an explicit opt-out go directly to normal startup',async()=>{
 for(const [capability,choice] of [[false,true],[false,null],[true,false]]){
  const h=returning({capability});
  try{
   if(choice!==null)h.w.IecNativeP086.choose(choice);
   assert.equal(h.start(),false);
   assert.equal(h.calls.length,0);assert.equal(h.counts().signins,0);
  }finally{h.close();}
 }
});
test('missing, revoked, restricted or incomplete sessions fall back once and do not enroll or retry',async()=>{
 for(const mode of ['no user','no ticket','AUTH','RECONNECT','unverified','field','disabled','approval']){
  const access={...verified,accessVerified:mode!=='unverified',approvalOnly:mode==='approval',
   policy205:{...verified.policy205,enabled:mode!=='disabled',screen:mode==='field'?'field':'standard'}};
  const h=returning({access});
  try{
   if(mode==='no user')h.auth.currentUser=null;
   if(mode==='no ticket')h.setTicket('');
   if(['AUTH','RECONNECT'].includes(mode))h.setFailure(mode);
   assert(h.start());await settle();
   assert.deepEqual(h.calls.map(x=>x.body.op),['no user','no ticket'].includes(mode)?[]:['bootstrap']);
   assert.equal(h.frame.srcdoc,'');
   assert.deepEqual(h.counts(),{fallback:1,signins:0,signouts:0});
   assert.equal(h.start(),false);
  }finally{h.close();}
 }
});
test('a changed login or ticket during bootstrap never attaches the old screen',async()=>{
 for(const mode of ['user','ticket']){
  let release;
  const h=returning({bootstrapDelay:new Promise(r=>release=r)});
  try{
   h.start();await settle();assert.equal(h.calls.length,1);
   if(mode==='user')h.auth.currentUser={...h.auth.currentUser,uid:'other-session'};else h.setTicket('other-ticket');
   release();await settle();
   assert.equal(h.frame.srcdoc,'');assert.equal(h.counts().fallback,1);
   assert.equal(h.w.IecNativeHost,null);
  }finally{release();h.close();}
 }
});
test('a slow bootstrap is aborted at the deadline and cannot replace the normal screen later',async()=>{
 let release,deadline;
 const h=returning({bootstrapDelay:new Promise(r=>release=r)});
 try{
  const timer=h.w.setTimeout.bind(h.w);
  h.w.setTimeout=(fn,ms,...rest)=>ms===4000?(deadline=fn,0):timer(fn,ms,...rest);
  assert(h.start());await settle();
  assert.equal(typeof deadline,'function');assert.equal(h.calls.length,1);
  deadline();assert.equal(h.calls[0].options.signal.aborted,true);
  release();await settle();
  assert.equal(h.frame.srcdoc,'');assert.equal(h.w.IecNativeHost,null);assert.equal(h.counts().fallback,1);
  assert.equal(h.calls.length,1);
  assert.equal(h.start(),false);
  const now=h.w.Date.now();
  h.w.Date.now=()=>now+10*60*1000+1;
  assert.equal(h.start(),true);
 }finally{release();h.close();}
});
test('a revoked first card returns to normal startup without replaying the request',async()=>{
 const h=returning({cardError:'RECONNECT'});
 try{
  h.start();await settle();
  await assert.rejects(h.w.IecNativeHost.call(h.frame.contentWindow,'getHomeBoard123',['id','user','',false,true],{id:'id',user:'user'}));
  assert.deepEqual(h.calls.map(x=>x.body.op),['bootstrap','startupCard']);
  assert.equal(h.counts().fallback,1);assert.equal(h.frame.srcdoc,'');assert.equal(h.start(),false);
 }finally{h.close();}
});
test('disabled native path does no SDK/network work',async()=>{const h=fixture();try{h.w.IEC_PWA_CONFIG.nativeP086=false;assert.equal(h.start(),false);await settle();assert.equal(h.calls.length,0);}finally{h.close();}});
test('invitation mode performs no native work until this device opts in',async()=>{const h=fixture();try{h.w.IEC_PWA_CONFIG={nativeP086:false,nativeP086OptIn:true};assert.equal(h.start(),false);assert.equal(h.w.IecNativeP086.selected(),false);await settle();assert.equal(h.calls.length,0);assert.equal(h.counts().signins,0);}finally{h.close();}});
test('device choice takes effect on next launch and does not clear tickets or start a request itself',async()=>{const h=fixture();try{h.w.IEC_PWA_CONFIG={nativeP086:false,nativeP086OptIn:true};h.w.localStorage.setItem('saved-existing-ticket','keep');h.w.IecNativeP086.choose(true);await settle();assert.equal(h.calls.length,0);assert.equal(h.w.localStorage.getItem('saved-existing-ticket'),'keep');assert.equal(h.start(),true);await settle();assert.deepEqual(h.calls.map(x=>x.body.op),['bootstrap']);h.w.IecNativeP086.cancel();h.w.IecNativeP086.choose(false);assert.equal(h.start(),false);assert.equal(h.w.localStorage.getItem('saved-existing-ticket'),'keep');}finally{h.close();}});
test('remote rollback overrides a saved device choice',async()=>{const h=fixture();try{h.w.IecNativeP086.choose(true);h.w.IEC_PWA_CONFIG={nativeP086:false,nativeP086OptIn:false};assert.equal(h.start(),false);await settle();assert.equal(h.calls.length,0);}finally{h.close();}});
test('restored native login fetches authorized private UI once; no preview or enrollment request',async()=>{const h=fixture();try{assert(h.start());await settle();assert.deepEqual(h.calls.map(x=>x.body.op),['bootstrap']);assert(h.frame.srcdoc.includes('REAL_APP'));assert.equal(h.calls[0].options.headers.Authorization,'Bearer ID_TOKEN');assert.equal(h.calls[0].options.cache,'no-store');assert.equal(h.counts().fallback,0);}finally{h.close();}});
test('first connection enrolls through signed ticket then uses a separate native login',async()=>{const h=fixture();try{h.auth.currentUser=null;h.start();await settle();assert.deepEqual(h.calls.map(x=>x.body.op),['enroll','bootstrap']);assert.equal(h.counts().signins,1);}finally{h.close();}});
test('failed initial bootstrap returns to the ordinary app once',async()=>{const h=fixture();try{h.setFailure('UNAVAILABLE');h.start();await settle();assert.equal(h.counts().fallback,1);assert.equal(h.frame.srcdoc,'');}finally{h.close();}});
test('an operation timeout does not fall back and resend through GAS',async()=>{const h=fixture();try{h.start();await settle();h.setFailure('UNAVAILABLE');await assert.rejects(h.w.IecNativeHost.call(h.frame.contentWindow,'submitDailyReport',[],{}));assert.equal(h.counts().fallback,0);assert.equal(h.calls.filter(x=>x.body.op==='rpc').length,1);}finally{h.close();}});
test('changed saved user invalidates the old app before another RPC can be sent',async()=>{const h=fixture();try{h.start();await settle();h.setTicket('other-ticket');await assert.rejects(h.w.IecNativeHost.call(h.frame.contentWindow,'submitDailyReport',[],{}));await settle();assert.equal(h.calls.filter(x=>x.body.op==='rpc').length,0);assert.equal(h.counts().signouts,1);assert(!h.frame.srcdoc.includes('REAL_APP'));}finally{h.close();}});
test('foreign frame and late bootstrap after navigation cannot call or restore private app',async()=>{const h=fixture();try{h.start();await settle();await assert.rejects(h.w.IecNativeHost.call({},'submitDailyReport',[],{}));h.w.IecNativeP086.cancel();assert.equal(h.w.IecNativeHost,null);}finally{h.close();}});
test('current-launch diagnostic is short, excludes secrets/history, and performs no requests',async()=>{
 const h=fixture();try{
  assert.equal(h.w.IecNativeP086.diagnostics(),null);h.start();await settle();
  h.w.localStorage.setItem('IEC_DIAGNOSTICS232','SECRET_OLD_HISTORY');
  h.frame.contentWindow.IecNativeReportP086=()=>({revision:'P086-FIX-1',ticket:'SECRET_TICKET',
   rpcErrors:[{method:'issueFirebaseP012',code:'REQUEST',message:'SECRET_ERROR',context:'SECRET_USER'}],
   cardTransport:{version:'P086-READ-2',resumeMs:100,gateMs:150,rpcMs:800,gasDispatchMs:1050,secret:'SECRET_KEY'}});
  h.frame.contentWindow.IecTalkP012={diagnostics:()=>({connected:true,direct:{active:true,rooms:8},
   connection:{issueMs:707,totalMs:1800,customToken:'SECRET_TOKEN'},permissionGatesP071:{person:true,device:true,control:true,feed:true},identity:'SECRET_ID'})};
  const n=h.calls.length,r=h.w.IecNativeP086.diagnostics(),text=JSON.stringify(r);
  assert.equal(r.operationReadyP086.revision,'P086-FIX-1');assert.equal(r.operationReadyP086.cardTransport.resumeMs,100);
  assert.equal(r.talk.connection.issueMs,707);assert.equal(r.talk.connected,true);assert(text.length<3000);
  assert(!text.includes('SECRET'));assert(!text.includes('ID_TOKEN'));assert(!text.includes('https://'));
  assert.equal(h.calls.length,n);h.w.IecNativeP086.cancel();assert.equal(h.w.IecNativeP086.diagnostics(),null);
 }finally{h.close();}
});
