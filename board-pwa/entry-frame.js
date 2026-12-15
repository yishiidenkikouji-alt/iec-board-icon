const slot=document.getElementById("iec-frame-slot");
const board=slot?document.importNode(slot.content.firstElementChild,true):document.getElementById("boardFrame");
function initialBoard1215(){return board;}
function mountBoard1215(){
 if(slot&&slot.isConnected)slot.replaceWith(board);
 if(document.documentElement.hasAttribute("data-connecting"))window.dispatchEvent(new Event("iec-frame-mounted-1215"));
}
if(window.top!==window||navigator.standalone!==true||document.hidden||location.hash)mountBoard1215();
/* r90: visual loading state only. No identity, storage, URL or message changes. */
(function(){
  const frame=initialBoard1215(),loading=document.getElementById('entryLoading90');let timeout=null,generation=0;
  function show(force){
    if(!force&&!frame.getAttribute('src'))return;
    generation++;clearTimeout(timeout);loading.hidden=false;
    // Never hide a login, error or registration screen behind the loading cover.
    timeout=setTimeout(function(){loading.hidden=true;},10000);
  }
  window.addEventListener('iec-entry-navigationP082',function(e){if(e.detail&&e.detail.phase==='loading')show(true);else if(e.detail&&e.detail.phase==='ready'){clearTimeout(timeout);loading.hidden=true;}});
  new MutationObserver(function(){show(false);}).observe(frame,{attributes:true,attributeFilter:['src']});
  frame.addEventListener('load',function(){
    if(!frame.getAttribute('src'))return;
    const current=generation;requestAnimationFrame(function(){requestAnimationFrame(function(){if(current===generation){clearTimeout(timeout);loading.hidden=true;}});});
  });
  document.addEventListener('DOMContentLoaded',function(){if(!frame.getAttribute('src'))loading.hidden=true;});
})();

