/* ここには公開してよいWebアプリの入口URLだけを設定します。
 * 管理者コード・トークン・氏名・台帳ID・APIキーは絶対に書かないでください。
 * 現在使っているGASの「ウェブアプリURL」（/execで終わるURL）を入れます。
 * 端末の接続先保存が消えた場合も、この共通設定から業務画面を開きます。
 * 画面の「接続先設定」で保存した接続先がある場合は、そちらを優先します。
 */
window.IEC_PWA_CONFIG = Object.freeze({
  gasUrl: 'https://script.google.com/macros/s/AKfycbyDl12j_i0NvCN45tSVgM0ngzAWE73hpuz69Mm9MMRQT_gZkrNJXgJNlGqAee-YG_7c/exec',
  nativeP086: false, // Default for existing authorized users; server checks remain authoritative.
  nativeP086OptIn: false, // Keep a per-device fallback choice in connection diagnostics.
  nativeP086Migration: '2026.12.04-speed1', // One-time speed-first migration for legacy per-device choice.
  version: '2026.12.04-D22'
});


/* D21: detect an older cached entry shell without touching board or attendance data. */
(function(){
  'use strict';
  const CURRENT='2026.12.04-D22',ID='entryUpdateNoticeD22';
  let tries=0,timer=null;
  function showIfOld(){
    const version=(document.getElementById('entryVersion')||{}).textContent||'';
    if(!version||version===CURRENT||document.getElementById(ID))return;
    if(!/^20[0-9]{2}\\.[0-9]{2}\\.[0-9]{2}-/.test(version))return;
    const wrap=document.createElement('div');
    wrap.id=ID;wrap.setAttribute('role','status');wrap.setAttribute('aria-live','polite');
    wrap.style.cssText='box-sizing:border-box;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;background:#fff3cd;color:#5c4200;border-bottom:1px solid #e0bd52;font:14px/1.45 system-ui,sans-serif;';
    const text=document.createElement('span');text.textContent='新しい画面があります。更新して開き直してください。';
    const button=document.createElement('button');button.type='button';button.textContent='更新して開き直す';
    button.style.cssText='flex:0 0 auto;min-height:44px;padding:8px 12px;border:1px solid #8a6d1d;border-radius:8px;background:#fff;color:#5c4200;font:inherit;';
    button.onclick=async function(){
      button.disabled=true;button.textContent='更新中…';
      try{if(navigator.serviceWorker){const registration=await navigator.serviceWorker.getRegistration();if(registration)await registration.update();}}catch(ignore){}
      location.reload();
    };
    wrap.appendChild(text);wrap.appendChild(button);
    const area=document.getElementById('boardArea');if(area&&area.parentNode)area.parentNode.insertBefore(wrap,area);else document.body.appendChild(wrap);
  }
  function check(){showIfOld();if(++tries>=45&&timer)clearInterval(timer);}
  timer=setInterval(check,1000);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',check,{once:true});else check();
})();
