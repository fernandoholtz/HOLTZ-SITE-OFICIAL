const assert=require('node:assert/strict');
const {geometry,attach}=require('../assets/js/chat-viewport.js');

// Representative viewport sizes in CSS pixels, not physical device resolutions.
for(const [layout,visible,offset,expected] of [
 [900,900,0,[900,0,false,false]],     // desktop
 [920,920,0,[920,0,false,false]],     // phone, keyboard closed
 [920,510,0,[510,410,true,false]],    // Android: visual viewport shrinks
 [920,435,80,[435,405,true,false]],   // iOS: visual viewport also pans
 [480,480,0,[480,0,true,false]],      // Android: layout viewport shrinks too
 [400,188,0,[188,212,true,true]],     // landscape keyboard
 [920,920,20,[920,0,false,false]],    // stale bounce offset clamped
 [920,473.4,0.5,[473,447,true,false]],// fractional pixel sizes
 [920,0,0,[920,0,false,false]],       // transient invalid visual viewport
]){
 const g=geometry(layout,visible,offset);
 assert.deepEqual([g.height,g.bottom,g.compact,g.tiny],expected);
 assert(g.bottom>=0&&g.height>=1);
}

// Drive the same event handler used in the browser with predictable viewport transitions.
const events=()=>{const callbacks=new Map();return {addEventListener:(key,fn)=>callbacks.set(key,fn),fire:key=>callbacks.get(key)?.()}};
const viewport=Object.assign(events(),{height:920,offsetTop:0});
const classes=new Set(),style=new Map();let pending=null;
const panel=Object.assign(events(),{hidden:false,style:{setProperty:(k,v)=>style.set(k,v)},classList:{toggle:(k,on)=>on?classes.add(k):classes.delete(k)}});
const log={scrollHeight:800,scrollTop:580,clientHeight:220,closest:()=>null};
const handoff={hidden:true,scrollTop:0,getBoundingClientRect:()=>({top:50,bottom:250})};
const textarea={getBoundingClientRect:()=>({top:215,bottom:315})};
const win=Object.assign(events(),{visualViewport:viewport,innerHeight:920,document:{documentElement:{clientHeight:920},activeElement:null},requestAnimationFrame(fn){pending=fn;return 1},cancelAnimationFrame(){pending=null}});
const flush=()=>{const fn=pending;pending=null;fn?.()};
const controller=attach(win,panel,log,handoff,textarea);
controller.open();flush();assert.equal(style.get('--chat-viewport-bottom'),'0px');
viewport.height=510;viewport.fire('resize');viewport.fire('scroll');flush();
assert.equal(style.get('--chat-viewport-bottom'),'410px');assert.equal(style.get('--chat-viewport-height'),'510px');
assert(classes.has('chat-compact')&&classes.has('chat-obscured'));assert.equal(log.scrollTop,800);
log.scrollTop=100;viewport.offsetTop=80;viewport.fire('scroll');flush();assert.equal(style.get('--chat-viewport-bottom'),'330px');assert.equal(log.scrollTop,100,'Do not interrupt reading older messages');
handoff.hidden=false;win.document.activeElement=textarea;viewport.height=430;viewport.fire('resize');flush();assert(handoff.scrollTop>0,'Bring the editable contact message into view without scrolling the page');
viewport.height=920;viewport.offsetTop=0;viewport.fire('resize');flush();assert.equal(style.get('--chat-viewport-bottom'),'0px');assert(!classes.has('chat-compact')&&!classes.has('chat-obscured'));
viewport.height=188;win.document.documentElement.clientHeight=400;win.fire('orientationchange');flush();assert(classes.has('chat-tiny'));assert.equal(style.get('--chat-viewport-bottom'),'212px');
viewport.fire('resize');panel.hidden=true;controller.close();assert.equal(pending,null);viewport.fire('resize');assert.equal(pending,null);
// A browser without VisualViewport still updates on window resize.
const fallback=Object.assign({},win,events(),{visualViewport:undefined,innerHeight:400,document:{documentElement:{clientHeight:400},activeElement:null}});
panel.hidden=false;const fallbackController=attach(fallback,panel,log,handoff,textarea);fallbackController.open();flush();
assert.equal(style.get('--chat-viewport-height'),'400px');assert.equal(style.get('--chat-viewport-bottom'),'0px');
fallback.innerHeight=220;fallback.document.documentElement.clientHeight=220;fallback.fire('resize');flush();assert(classes.has('chat-tiny'));assert.equal(style.get('--chat-viewport-height'),'220px');
console.log('OK: 9 geometrias e transições de teclado, rotação, rolagem, encerramento e fallback.');
