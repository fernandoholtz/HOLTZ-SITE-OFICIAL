/* Planetas: projeção esférica dos mapas CC BY 4.0, com rotação real de textura.
   Um único renderizador e canvases passivos. O tempo, as distâncias e as
   inclinações aparentes são expressivos, não uma simulação em escala. */
(()=>{
'use strict';
const TAU=Math.PI*2, D=Math.PI/180;
const maps=Object.freeze({
 "mercury": "assets/planets/mercury.jpg",
 "venus": "assets/planets/venus.jpg",
 "earth": "assets/planets/earth.jpg",
 "mars": "assets/planets/mars.jpg",
 "jupiter": "assets/planets/jupiter.jpg",
 "saturn": "assets/planets/saturn.jpg",
 "uranus": "assets/planets/uranus.png",
 "neptune": "assets/planets/neptune.jpg",
 "rings": "assets/planets/rings.png",
 "clouds": "assets/planets/clouds.jpg"
});
const cfg={
 mercury:{type:0,yaw:-.25,pitch:.1,tilt:0.03*D,speed:.036,air:[0,0,0],drift:7},
 venus:{type:1,yaw:.2,pitch:.04,tilt:3*D,speed:-.025,air:[.91,.73,.36],drift:8},
 earth:{type:2,yaw:-1.05,pitch:.16,tilt:23.4*D,speed:.047,air:[.18,.49,1],drift:9},
 mars:{type:3,yaw:-.60,pitch:.08,tilt:25.2*D,speed:.043,air:[.8,.31,.15],drift:10},
 jupiter:{type:4,yaw:1.24,pitch:.25,tilt:3.1*D,speed:.145,air:[.49,.31,.20],flat:.935,drift:17,wobble:1.6*D,pitchDrift:.045},
 saturn:{type:5,yaw:.4,pitch:.05,tilt:-26.7*D,speed:.115,air:[.64,.5,.27],ring:1,scale:2.44,flat:.902,opening:.49,drift:19,wobble:2.5*D,pitchDrift:.05},
 uranus:{type:6,yaw:.3,pitch:.04,tilt:97.8*D,speed:-.105,air:[.28,.78,.84],ring:2,scale:1.98,flat:.977,opening:.37,drift:19,wobble:3.2*D,pitchDrift:.065},
 neptune:{type:7,yaw:.95,pitch:.20,tilt:28.3*D,speed:.13,air:[.23,.55,.76],flat:.983,drift:19,wobble:2.5*D,pitchDrift:.06}
};
const figures=[...document.querySelectorAll('.world-globe')];
const states=figures.map(fig=>{
 const key=fig.dataset.planet,conf=cfg[key];
 const canvas=fig.querySelector('canvas');
 return {fig,canvas,ctx:canvas.getContext('2d',{alpha:true}),key,conf,
  yaw:conf.yaw,pitch:conf.pitch,visible:false,dirty:true,drag:null,ready:false,phase:0};
});
const assets={};
const vertex=`
attribute vec2 aPos;
varying vec2 vP;
void main(){vP=aPos;gl_Position=vec4(aPos,0.,1.);}
`;
const fragment=`
precision highp float;
varying vec2 vP;
uniform sampler2D uMap;
uniform sampler2D uCloud;
uniform sampler2D uRings;
uniform float uYaw,uPitch,uTilt,uType,uRingMode,uOpening,uScale,uFlat,uCloudPhase;
uniform vec3 uAir;
const float PI=3.14159265359;
const vec3 sun=vec3(-.63,.43,.65);
vec2 turn(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(c*p.x-s*p.y,s*p.x+c*p.y);}
float bell(float x){return exp(-x*x);}
float wrapD(float x,float center){return fract(x-center+.5)-.5;}
float thinRing(float r,float c,float w){float x=(r-c)/w;return exp(-x*x);}
vec4 ringAt(float r){
 if(uRingMode<.5)return vec4(0.);
 if(uRingMode<1.5){
   if(r<1.18||r>2.29)return vec4(0.);
   vec4 c=texture2D(uRings,vec2(clamp((r-1.18)/1.11,0.,1.),.5));
   return vec4(c.rgb*1.24,c.a*.94);
 }
 // Uranus: narrow dark dust rings at a representative viewing geometry.
 float dust=0.20*thinRing(r,1.49,.014)+0.16*thinRing(r,1.56,.010)
       +0.23*thinRing(r,1.65,.012)+0.42*thinRing(r,1.77,.018)+0.075*thinRing(r,1.88,.037);
 return vec4(.62,.70,.74,clamp(dust,0.,.57));
}
vec3 colorFor(vec2 uv){
 vec2 tex=uv;
 if(abs(uType-4.)<.4)tex.y=.056+uv.y*.888; // remove black padding in Hubble's global map
 vec3 color=texture2D(uMap,tex).rgb;
 if(abs(uType-2.)<.4){
   vec2 cuv=vec2(fract(uv.x+.024+uCloudPhase),uv.y);
   float cloud=texture2D(uCloud,cuv).r;
   color=mix(color,vec3(.94,.95,.97),smoothstep(.14,.91,cloud)*.75);
 }
 if(abs(uType-6.)<.4){
   // Hubble-inspired faint zonal bands and pale polar cap; not a live weather map.
   float latitude=(.5-uv.y)*2.;
   float band=sin(uv.y*83.)*.010+sin(uv.y*32.+sin(uv.x*2.*PI)*.3)*.014;
   float cap=smoothstep(.64,.99,latitude)*.16;
   color=mix(color+band,vec3(.79,.92,.92),cap);
 }
 if(abs(uType-7.)<.4){
   // Calibrated blue-green approximation; Voyager/Hubble-inspired cloud structure.
   float luminance=dot(color,vec3(.24,.52,.24));
   color=mix(color,vec3(.37,.61,.74)*(.90+luminance*.42),.72);
   float v=uv.y,u=uv.x;
   float band=.014*sin(v*45.+sin(u*2.*PI)*.35)+.012*sin(v*75.);
   float spot=bell(wrapD(u,.62)/.043)*bell((v-.64)/.037);
   color=(color+band)*(1.-.28*spot);
   float curl=sin(u*62.+v*30.)*.005+sin(u*113.)*.0025;
   float cloud1=bell(wrapD(u,.645)/.045)*bell((v-.594-curl)/.009);
   float cloud2=.65*bell(wrapD(u,.38)/.058)*bell((v-.42+curl)/.007);
   float cloud3=.62*bell(wrapD(u,.86)/.033)*bell((v-.72-curl)/.013);
   float clouds=clamp((cloud1+cloud2+cloud3)*(.63+.25*sin(u*130.+v*75.)+.12*sin(u*201.)),0.,1.);
   color=mix(color,vec3(.86,.94,.96),clouds*.79);
 }
 return clamp(color,0.,1.);
}
void main(){
 vec2 p=vP*uScale;
 vec2 eq=turn(p,-uTilt),sp=vec2(eq.x,eq.y/uFlat);
 float d=length(sp);
 float z=sqrt(max(0.,1.-dot(sp,sp)));
 vec3 L=normalize(sun);
 vec2 lightEQ=turn(L.xy,-uTilt);
 vec3 leq=vec3(lightEQ,L.z);
 vec3 rn=vec3(0.,sqrt(max(.0,1.-uOpening*uOpening)),uOpening);
 vec4 ring=vec4(0.);
 if(uRingMode>.5){
   float rz=-eq.y/max(.12,uOpening)*rn.y;
   vec3 rp=vec3(eq,rz);
   float rr=length(rp);
   if(d>=1.||rz>z){
      ring=ringAt(rr);
      float along=dot(rp,leq);
      if(along<0. && length(rp-along*leq)<1.)ring.rgb*=.36;
   }
 }
 vec4 col=ring;
 if(d<1.){
   vec3 t=vec3(sp,z);
   t.yz=turn(t.yz,uPitch);
   vec2 uv=vec2(fract(.5+(atan(t.x,t.z)+uYaw)/(2.*PI)),.5-asin(clamp(t.y,-1.,1.))/PI);
   vec3 color=colorFor(uv);
   vec2 normalEQ=vec2(sp.x,sp.y/uFlat);
   vec3 n=normalize(vec3(turn(normalEQ,uTilt),z));
   float incidence=max(0.,dot(n,L));
   float shade=.12+.88*pow(incidence,.68);
   if(uRingMode>.5 && uRingMode<1.5){
      vec3 surface=vec3(eq,z);
      float den=dot(rn,leq);
      if(abs(den)>.001){
       float travel=-dot(rn,surface)/den;
       if(travel>0.)shade*=1.-ringAt(length(surface+leq*travel)).a*.52;
      }
   }
   vec3 rendered=color*shade;
   float limb=pow(max(0.,1.-z),2.6);
   rendered+=uAir*limb*(.14+.39*incidence);
   float edge=1.-smoothstep(.991,1.,d);
   rendered=mix(rendered,ring.rgb,ring.a);
   col=vec4(rendered,edge);
 }else if(d<1.035 && uRingMode<.5){
   float intensity=(1.-smoothstep(1.,1.035,d))*max(.04,dot(normalize(vec3(p,.22)),L));
   col=vec4(uAir,.52*intensity*length(uAir));
 }
 gl_FragColor=col;
}
`;
const touchDevice=matchMedia('(pointer: coarse)');
const gpuCanvas=document.createElement('canvas');
let gl=null, program=null, uniforms={},gpuFailed=false;
function makeGPU(){
 try{
  gl=gpuCanvas.getContext('webgl',{alpha:true,premultipliedAlpha:false,preserveDrawingBuffer:true,antialias:false,powerPreference:'low-power'});
  if(!gl)throw Error('WebGL indisponível');
  const compile=(type,source)=>{const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh};
  program=gl.createProgram();
  gl.attachShader(program,compile(gl.VERTEX_SHADER,vertex));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  const loc=gl.getAttribLocation(program,'aPos');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
  ['uMap','uCloud','uRings','uYaw','uPitch','uTilt','uType','uRingMode','uOpening','uScale','uFlat','uCloudPhase','uAir'].forEach(n=>uniforms[n]=gl.getUniformLocation(program,n));
  gl.uniform1i(uniforms.uMap,0);gl.uniform1i(uniforms.uCloud,1);gl.uniform1i(uniforms.uRings,2);
  gl.disable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);
  gpuCanvas.addEventListener('webglcontextlost',e=>{e.preventDefault();gpuFailed=true;gl=null;for(const s of states)s.dirty=true;wake()});
 }catch(e){gl=null;gpuFailed=true}
}
makeGPU();
function textureFor(img){
 if(!gl)return null;
 const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 return t;
}
function pixelsFor(asset){
 if(asset.pixels)return asset.pixels;
 const c=document.createElement('canvas');c.width=asset.img.naturalWidth;c.height=asset.img.naturalHeight;
 const q=c.getContext('2d',{willReadFrequently:true});q.drawImage(asset.img,0,0);
 return asset.pixels={data:q.getImageData(0,0,c.width,c.height).data,w:c.width,h:c.height};
}
function load(name){
 if(assets[name])return assets[name].promise;
 const asset={img:new Image(),texture:null,pixels:null};
 assets[name]=asset;
 asset.promise=new Promise(resolve=>{
  asset.img.onload=()=>{try{asset.texture=textureFor(asset.img)}catch{gpuFailed=true;gl=null}asset.loaded=true;resolve(asset);states.forEach(s=>{if(s.key===name||name==='clouds'||name==='rings')s.dirty=true});wake()};
  asset.img.onerror=()=>resolve(null);
  asset.img.src=maps[name];
 });
 return asset.promise;
}
function ready(s){return assets[s.key]?.loaded&&(s.conf.ring!==1||assets.rings?.loaded)&&(s.key!=='earth'||assets.clouds?.loaded)}
function dimensions(s){
 const rect=s.canvas.getBoundingClientRect();
 const target=gl&&!gpuFailed?Math.min(touchDevice.matches?520:780,Math.max(200,Math.round(Math.min(rect.width,rect.height)*Math.min(touchDevice.matches?1.25:1.5,devicePixelRatio||1)))):Math.min(touchDevice.matches?210:280,Math.max(140,Math.round(Math.min(rect.width,rect.height))));
 if(s.canvas.width!==target||s.canvas.height!==target){s.canvas.width=target;s.canvas.height=target;s.dirty=true}
 return target;
}
function drawGPU(s,size){
 if(gpuCanvas.width!==size||gpuCanvas.height!==size){gpuCanvas.width=size;gpuCanvas.height=size}
 gl.viewport(0,0,size,size);gl.useProgram(program);gl.clear(gl.COLOR_BUFFER_BIT);
 const bind=(name,slot)=>{gl.activeTexture(gl.TEXTURE0+slot);gl.bindTexture(gl.TEXTURE_2D,assets[name]?.texture||assets[s.key].texture)};
 bind(s.key,0);bind('clouds',1);bind('rings',2);
 const v=currentView(s);
 gl.uniform1f(uniforms.uYaw,s.yaw);gl.uniform1f(uniforms.uPitch,v.pitch);gl.uniform1f(uniforms.uTilt,v.tilt);
 gl.uniform1f(uniforms.uType,s.conf.type);gl.uniform1f(uniforms.uRingMode,s.conf.ring||0);gl.uniform1f(uniforms.uOpening,v.opening);
 gl.uniform1f(uniforms.uScale,v.scale);gl.uniform1f(uniforms.uFlat,v.flat);gl.uniform1f(uniforms.uCloudPhase,v.cloud);gl.uniform3fv(uniforms.uAir,s.conf.air);
 gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.flush();
 s.ctx.clearRect(0,0,size,size);s.ctx.drawImage(gpuCanvas,0,0,size,size);
}
function smoothstep(a,b,v){let t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t)}
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),bell=x=>Math.exp(-x*x),wrapD=(x,c)=>x-c-Math.floor(x-c+.5);
function currentView(s){
 const o=s.conf;
 return {tilt:o.tilt+Math.sin(s.phase*.38)*(o.wobble||0),pitch:s.pitch+Math.sin(s.phase*.29)*(o.pitchDrift||0),
  opening:o.opening?clamp(o.opening+Math.sin(s.phase*.29)*.075,.18,.83):.48,scale:o.scale||1.16,flat:o.flat||1,cloud:s.phase*.0019};
}
function drawCPU(s,size){
 const src=pixelsFor(assets[s.key]);
 const clouds=s.key==='earth'?pixelsFor(assets.clouds):null;
 const rings=s.conf.ring===1?pixelsFor(assets.rings):null;
 const frame=s.frame?.width===size?s.frame:(s.frame=s.ctx.createImageData(size,size)),out=frame.data;
 out.fill(0);
 const view=currentView(s),ct=Math.cos(view.tilt),st=Math.sin(view.tilt),cp=Math.cos(view.pitch),sp=Math.sin(view.pitch),scale=view.scale,flat=view.flat;
 const open=view.opening,rny=Math.sqrt(1-open*open),lightLen=Math.hypot(.63,.43,.65),lx=-.63/lightLen,ly=.43/lightLen,lz=.65/lightLen,
  lex=ct*lx+st*ly,ley=-st*lx+ct*ly,den=ley*rny+lz*open;
 const ringAt=(rad)=>{
  if(rings&&rad>1.18&&rad<2.29){
   const k=(Math.floor(rings.h/2)*rings.w+Math.min(rings.w-1,Math.floor((rad-1.18)/1.11*rings.w)))*4;
   return [rings.data[k]*1.24,rings.data[k+1]*1.24,rings.data[k+2]*1.24,rings.data[k+3]/255*.94];
  }
  if(s.conf.ring===2){
   const ring=.20*bell((rad-1.49)/.014)+.16*bell((rad-1.56)/.010)+.23*bell((rad-1.65)/.012)+.42*bell((rad-1.77)/.018)+.075*bell((rad-1.88)/.037);
   return [158,179,189,Math.min(.57,ring)];
  }
  return [0,0,0,0];
 };
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  const q=(j*size+i)*4,x=((i+.5)/size*2-1)*scale,y=(1-(j+.5)/size*2)*scale;
  const tx=ct*x+st*y,ty=-st*x+ct*y,sy=ty/flat,dist=tx*tx+sy*sy,inside=dist<1,z=Math.sqrt(Math.max(0,1-dist));let rr=0,rg=0,rb=0,ra=0;
  if(s.conf.ring){
   const rz=-ty/open*rny,rad=Math.hypot(tx,ty,rz);
   if(!inside||rz>z){
    [rr,rg,rb,ra]=ringAt(rad);
    const along=tx*lex+ty*ley+rz*lz;
    if(along<0&&Math.hypot(tx-along*lex,ty-along*ley,rz-along*lz)<1){rr*=.36;rg*=.36;rb*=.36;}
   }
  }
  if(inside){
   const ny=cp*sy-sp*z,nz=sp*sy+cp*z;
   const raw=.5+(Math.atan2(tx,nz)+s.yaw)/TAU,u=raw-Math.floor(raw),v=.5-Math.asin(clamp(ny,-1,1))/Math.PI;
   const tv=s.key==='jupiter'?.056+.888*v:v;
   const k=(clamp(Math.floor(tv*src.h),0,src.h-1)*src.w+Math.min(src.w-1,Math.floor(u*src.w)))*4;
   let r=src.data[k],g=src.data[k+1],b=src.data[k+2];
   if(clouds){
    const cu=(u+.024+view.cloud)%1,ck=(Math.min(clouds.h-1,Math.floor(v*clouds.h))*clouds.w+Math.floor(cu*clouds.w))*4,c=smoothstep(.14,.91,clouds.data[ck]/255)*.75;
    r=r*(1-c)+240*c;g=g*(1-c)+242*c;b=b*(1-c)+247*c;
   }
   if(s.key==='uranus'){
    const latitude=(.5-v)*2,band=(Math.sin(v*83)*.010+Math.sin(v*32+Math.sin(u*TAU)*.3)*.014)*255,cap=smoothstep(.64,.99,latitude)*.16;
    r=(r+band)*(1-cap)+201.45*cap;g=(g+band)*(1-cap)+234.6*cap;b=(b+band)*(1-cap)+234.6*cap;
   }
   if(s.key==='neptune'){
    const lum=(r*.24+g*.52+b*.24)/255,level=.90+lum*.42;
    r=.28*r+.72*255*.37*level;g=.28*g+.72*255*.61*level;b=.28*b+.72*255*.74*level;
    const band=(.014*Math.sin(v*45+Math.sin(u*TAU)*.35)+.012*Math.sin(v*75))*255;
    const spot=bell(wrapD(u,.62)/.043)*bell((v-.64)/.037);
    const shadow=1-.28*spot;r=(r+band)*shadow;g=(g+band)*shadow;b=(b+band)*shadow;
    const curl=Math.sin(u*62+v*30)*.005+Math.sin(u*113)*.0025;
    const cloud1=bell(wrapD(u,.645)/.045)*bell((v-.594-curl)/.009);
    const cloud2=.65*bell(wrapD(u,.38)/.058)*bell((v-.42+curl)/.007);
    const cloud3=.62*bell(wrapD(u,.86)/.033)*bell((v-.72-curl)/.013);
    const c=clamp((cloud1+cloud2+cloud3)*(.63+.25*Math.sin(u*130+v*75)+.12*Math.sin(u*201)),0,1)*.79;
    r=r*(1-c)+219.3*c;g=g*(1-c)+239.7*c;b=b*(1-c)+244.8*c;
   }
   const neY=sy/flat,normalX=ct*tx-st*neY,normalY=st*tx+ct*neY,normalLen=Math.hypot(normalX,normalY,z);
   const lit=Math.max(0,(normalX*lx+normalY*ly+z*lz)/normalLen);
   let shade=.12+.88*Math.pow(lit,.68);
   if(rings&&Math.abs(den)>.001){const travel=-(ty*rny+z*open)/den;if(travel>0){shade*=1-ringAt(Math.hypot(tx+lex*travel,ty+ley*travel,z+lz*travel))[3]*.52}}
   const limb=Math.pow(Math.max(0,1-z),2.6)*(.14+.39*lit)*255;
   out[q]=(clamp(r,0,255)*shade+s.conf.air[0]*limb)*(1-ra)+rr*ra;
   out[q+1]=(clamp(g,0,255)*shade+s.conf.air[1]*limb)*(1-ra)+rg*ra;
   out[q+2]=(clamp(b,0,255)*shade+s.conf.air[2]*limb)*(1-ra)+rb*ra;
   out[q+3]=255*(1-smoothstep(.982,1,Math.sqrt(dist)));
  }else if(ra){out[q]=rr;out[q+1]=rg;out[q+2]=rb;out[q+3]=ra*255}
  else if(!s.conf.ring&&dist<1.0712){const d=Math.sqrt(dist),lum=Math.max(.04,(x*lx+y*ly+.22*lz)/Math.hypot(x,y,.22)),a=(1-smoothstep(1,1.035,d))*lum*.52*Math.hypot(...s.conf.air);out[q]=s.conf.air[0]*255;out[q+1]=s.conf.air[1]*255;out[q+2]=s.conf.air[2]*255;out[q+3]=a*255}
 }
 s.ctx.putImageData(frame,0,0);
}
function paint(s){
 if(!s.ctx||!ready(s))return false;
 const size=dimensions(s);
 try{if(gl&&!gpuFailed)drawGPU(s,size);else drawCPU(s,size)}
 catch{gpuFailed=true;gl=null;try{drawCPU(s,dimensions(s))}catch{return false}}
 s.ready=true;s.canvas.classList.add('is-ready');
 s.canvas.dataset.renderer=gl&&!gpuFailed?'webgl':'canvas';
 return true;
}
let raf=0,last=0,pageSuspended=false,visibilityFrame=0;
const dialogOpen=()=>['dialogOpen','chatOpen','menuOpen'].some(key=>document.documentElement.dataset[key]==='true');
const isOrbit=()=>document.documentElement.dataset.motion==='orbit'&&!document.hidden&&!pageSuspended&&!dialogOpen();
function tick(t){
 raf=0;
 if(document.hidden||pageSuspended||dialogOpen()){last=0;return}
 const auto=isOrbit();
 const dragging=states.some(s=>s.visible&&s.drag);
 const interval=gl&&!gpuFailed?(touchDevice.matches?42:33):(dragging?85:touchDevice.matches?200:160);
 const dt=last?Math.min((t-last)/1000,.25):.033;
 if(t-last>=interval||!last){
  last=t;
  for(const s of states){
   if(!s.visible)continue;
   if(auto&&!s.drag){s.yaw=(s.yaw+s.conf.speed*dt)%TAU;s.phase+=dt;s.dirty=true}
   if(s.dirty){
    if(paint(s))s.dirty=false;
    const amp=Math.min(s.conf.drift||7,Math.max(6,s.canvas.getBoundingClientRect().width*.052));
    const fy=auto&&!s.drag?Math.sin(s.phase*.54)*amp*.64:0,fx=auto&&!s.drag?Math.cos(s.phase*.54)*amp:0;
    const depth=auto&&!s.drag?1+Math.sin(s.phase*.54+.6)*.012:1;
    s.canvas.style.transform='translate3d('+fx.toFixed(2)+'px,'+fy.toFixed(2)+'px,0) scale('+depth.toFixed(4)+')';
   }
  }
 }
 if(states.some(s=>s.visible&&ready(s)&&(auto||s.dirty)))wake();
}
function wake(){if(!raf&&!document.hidden&&!pageSuspended&&!dialogOpen())raf=requestAnimationFrame(tick)}
function ensure(s){load(s.key);if(s.key==='earth')load('clouds');if(s.conf.ring===1)load('rings');s.dirty=true;wake()}
// Recheck actual geometry when an embedded browser resumes or changes viewport.
function syncVisiblePlanets(){
 if(document.hidden||pageSuspended)return;
 const viewport=innerHeight;
 for(const s of states){
  const r=s.fig.getBoundingClientRect(),visible=r.height>0&&r.bottom>=-60&&r.top<=viewport+60;
  if(visible===s.visible)continue;
  s.visible=visible;if(visible)ensure(s);
 }
 wake();
}
function scheduleVisibility(){
 if(!visibilityFrame&&!document.hidden&&!pageSuspended)visibilityFrame=requestAnimationFrame(()=>{visibilityFrame=0;syncVisiblePlanets()});
}
const observer='IntersectionObserver'in window?new IntersectionObserver(scheduleVisibility,{rootMargin:'60px 0px',threshold:0}):null;
const reset=s=>{s.yaw=s.conf.yaw;s.pitch=s.conf.pitch;s.phase=0;s.dirty=true;wake()};
for(const s of states){
 const {canvas,fig}=s;
 if(observer)observer.observe(fig);
 canvas.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||(e.button!==0&&e.pointerType==='mouse'))return;
  s.drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.classList.add('dragging');
  try{canvas.setPointerCapture(e.pointerId)}catch{}
 });
 canvas.addEventListener('pointermove',e=>{
  if(!s.drag||e.pointerId!==s.drag.id)return;
  const dx=e.clientX-s.drag.x,dy=e.clientY-s.drag.y;
  s.yaw=(s.yaw-dx*.009)%TAU;s.pitch=Math.max(-1.25,Math.min(1.25,s.pitch+dy*.006));
  s.drag.x=e.clientX;s.drag.y=e.clientY;s.dirty=true;wake();
 });
 const stop=e=>{if(s.drag&&e.pointerId===s.drag.id){s.drag=null;canvas.classList.remove('dragging');s.dirty=true;wake()}};
 ['pointerup','pointercancel','lostpointercapture'].forEach(ev=>canvas.addEventListener(ev,stop));
 canvas.addEventListener('dblclick',()=>reset(s));
 canvas.addEventListener('keydown',e=>{
  const step=e.shiftKey?.27:.11;
  if(e.key==='ArrowLeft')s.yaw+=step;
  else if(e.key==='ArrowRight')s.yaw-=step;
  else if(e.key==='ArrowUp')s.pitch=Math.min(1.25,s.pitch+step);
  else if(e.key==='ArrowDown')s.pitch=Math.max(-1.25,s.pitch-step);
  else if(e.key==='Home')reset(s);
  else return;
  e.preventDefault();s.dirty=true;wake();
 });
 fig.querySelector('.globe-reset').addEventListener('click',()=>reset(s));
}
if('ResizeObserver'in window){const ro=new ResizeObserver(()=>{for(const s of states)if(s.visible)s.dirty=true;wake()});states.forEach(s=>ro.observe(s.fig))}
else window.addEventListener('resize',()=>{for(const s of states)s.dirty=true;wake()});
new MutationObserver(()=>{for(const s of states)if(s.visible)s.dirty=true;wake()}).observe(document.documentElement,{attributes:true,attributeFilter:['data-motion','data-dialog-open','data-chat-open','data-menu-open']});
const suspend=()=>{
 if(raf)cancelAnimationFrame(raf);raf=0;last=0;
 if(visibilityFrame)cancelAnimationFrame(visibilityFrame);visibilityFrame=0;
 for(const s of states){s.drag=null;s.canvas.classList.remove('dragging')}
};
const resume=()=>{if(document.hidden||pageSuspended)return;syncVisiblePlanets();states.forEach(s=>{if(s.visible)s.dirty=true});wake()};
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();else resume()});
window.addEventListener('pagehide',()=>{pageSuspended=true;suspend()});
window.addEventListener('pageshow',()=>{pageSuspended=false;resume()});
window.addEventListener('focus',resume);
window.addEventListener('scroll',scheduleVisibility,{passive:true});
window.addEventListener('resize',scheduleVisibility,{passive:true});
syncVisiblePlanets();
})();
