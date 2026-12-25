/* Track the portion of the window actually visible above the mobile keyboard. */
'use strict';
(function(root){
 function geometry(layoutHeight,visualHeight,offsetTop=0){
  const layout=Math.max(1,Number(layoutHeight)||1);
  const height=Math.max(1,Math.min(layout,Math.floor(Number(visualHeight)||layout)));
  const top=Math.max(0,Math.min(layout-height,Number(offsetTop)||0));
  const bottom=Math.max(0,Math.ceil(layout-top-height));
  return {height,bottom,compact:height<=520,tiny:height<=260,obscured:bottom>1};
 }
 function attach(win,panel,log,handoff,handoffInput){
  const viewport=win.visualViewport;
  let frame=0,last=null;
  function update(){
   frame=0;
   if(panel.hidden)return;
   // Fixed positioning follows the layout viewport; keyboard overlays often change only the visual viewport.
   const layout=win.document.documentElement.clientHeight||win.innerHeight;
   const next=geometry(layout,viewport?.height||win.innerHeight,viewport?.offsetTop||0);
   const changed=!last||next.height!==last.height||next.bottom!==last.bottom;
   if(!changed)return;
   const nearEnd=log.scrollHeight-log.scrollTop-log.clientHeight<=32;
   panel.style.setProperty('--chat-viewport-height',next.height+'px');
   panel.style.setProperty('--chat-viewport-bottom',next.bottom+'px');
   panel.classList.toggle('chat-compact',next.compact);
   panel.classList.toggle('chat-tiny',next.tiny);
   panel.classList.toggle('chat-obscured',next.obscured);
   // Apply the measured values to the fixed-position constraints directly as well.
   // Keep CSS safe-area gaps and the no-JavaScript viewport fallback intact.
   panel.style.setProperty('bottom',`calc(${next.bottom}px + var(--chat-bottom-gap))`);
   panel.style.setProperty('max-height',`min(600px, calc(${next.height}px - var(--chat-top-gap) - var(--chat-bottom-gap)))`);
   last=next;
   if(nearEnd&&!log.closest('[hidden]'))log.scrollTop=log.scrollHeight;
   // Keep the editable handoff visible using only the panel's scrolling area.
   if(!handoff.hidden&&win.document.activeElement===handoffInput){
    const field=handoffInput.getBoundingClientRect(),area=handoff.getBoundingClientRect();
    if(field.top<area.top)handoff.scrollTop+=field.top-area.top-8;
    else if(field.bottom>area.bottom)handoff.scrollTop+=Math.min(field.bottom-area.bottom+8,Math.max(0,field.top-area.top-8));
   }
  }
  function schedule(){if(!panel.hidden&&!frame)frame=win.requestAnimationFrame(update)}
  function open(){last=null;update();schedule()}
  function close(){if(frame)win.cancelAnimationFrame(frame);frame=0;last=null}
  viewport?.addEventListener('resize',schedule,{passive:true});
  viewport?.addEventListener('scroll',schedule,{passive:true});
  win.addEventListener('resize',schedule,{passive:true});
  win.addEventListener('orientationchange',schedule,{passive:true});
  panel.addEventListener('focusin',schedule);
  panel.addEventListener('focusout',schedule);
  return {open,close,schedule};
 }
 const api={geometry,attach};
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.HoltzChatViewport=api;
})(typeof globalThis!=='undefined'?globalThis:this);
