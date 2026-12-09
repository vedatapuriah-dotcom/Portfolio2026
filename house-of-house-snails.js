// The three snail colourways that come together after the Slink & Bardot screen, before the project page slides up.
// house-of-house-intro.js calls houseSnails(intro, next) and carries on with the slide-up when it is done.
// If this file is removed, the intro goes straight from screen 2 to the project page, as before.
(() => {
const SCENES=[
  {key:'pink',   bg:'#b3179e', ink:'#ffffff', aspect:1.5070219661505222, shell:[0.6145758661887694,0.4746128916096507], layers:['body','shell','text']},
  {key:'purple', bg:'#0455a8', ink:'#ffffff', aspect:1.3277504105090312, shell:[0.5876824140489736,0.4755336617405583], layers:['body','shell','text']},
  {key:'blue',   bg:'#ff1893', ink:'#ffffff', aspect:1.0689213425570074, shell:[0.42773250239693195,0.5307455803228286], layers:['shell','text']},
];
const FOLDER='house-of-house/snails/';

// Where each snail's head and eye stalks are (share of the logo): x to the right of which there is no head, and the row where the neck starts
const HEAD={pink:{x:.175,y:.5},purple:{x:.2,y:.47}};
const FPS=10, STEP=1000/FPS;                 // stop-motion: the picture changes 10 times a second
const T_IN=[0,1900], T_SHELL=[1900,2500], T_TEXT=[2400,3600], T_OUT=[5100,6800];
const MODE=['crawl','emerge','hop'];          // each snail has its own way of coming together
const STAGGER=[0,700,1400], HOLD_AT=4900;   // each snail is shown assembled; none of them leaves
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const outBack=t=>{const c=1.7;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2)};
const outCubic=t=>1-Math.pow(1-t,3), inOut=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
const outBounce=t=>{const n=7.5625,d=2.75;if(t<1/d)return n*t*t;if(t<2/d)return n*(t-=1.5/d)*t+.75;if(t<2.5/d)return n*(t-=2.25/d)*t+.9375;return n*(t-=2.625/d)*t+.984375};
const prog=(t,[a,b])=>clamp((t-a)/(b-a));
const rnd=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)};
// A snail never glides: it moves in pulses. Each pulse is a quick surge forward, then a rest.
const PULSES=5;
const crawl=p=>{const s=p*PULSES,i=Math.floor(Math.min(s,PULSES-1e-6)),f=s-i;return (i+inOut(clamp(f*1.35)))/PULSES};

function Panel(index, host){
  let qc=0;
  const sc=SCENES[index], seed=index*1.7;
  const panel=document.createElement('section'); panel.className='hs-panel'; if(index===2) panel.classList.add('hs-wide'); panel.setAttribute('aria-label','House of House snail, '+sc.name);
  panel.style.setProperty('--pbg',sc.bg); panel.style.setProperty('--pink',sc.ink);
  const logo=document.createElement('div'); logo.className='hs-logo'; logo.style.setProperty('--a',sc.aspect); panel.appendChild(logo);
  host.appendChild(panel);
  const E={}, hasBody=sc.layers.includes("body"); let bodyImg=null, lastT=0;
  E.grp=document.createElement('div'); E.grp.className='grp'; logo.appendChild(E.grp);
  if(hasBody){
    bodyImg=new Image(); bodyImg.src=FOLDER+sc.key+'-body.png';
    E.body=document.createElement('canvas'); E.grp.appendChild(E.body);
    bodyImg.onload=()=>{E.body.width=Math.round(bodyImg.naturalWidth*1.25);E.body.height=bodyImg.naturalHeight;draw(lastT)};
  }
  ['shell','text'].forEach(k=>{const im=new Image();im.src=FOLDER+sc.key+'-'+k+'.png';im.alt='';im.draggable=false;E.grp.appendChild(im);E[k]=im});
  const [sx,sy]=sc.shell;
  E.shell.style.transformOrigin=(sx*100)+'% '+(sy*100+4)+'%';   // squashes from its underside
  E.text.style.transformOrigin=(sx*100)+'% '+(sy*100)+'%';      // the lettering unfurls out of the shell

  // The body is redrawn in thin vertical slices. A wave of stretch and squeeze runs along the foot from tail to head, like a real snail's.
  // Slices are placed edge to edge (each one starts where the last ends), so nothing can tear. The head and eye stalks are one
  // block that follows the same wave, and only the stalks lean.
  function drawBody(q,amp,show,grow){
    if(!E.body) return;
    const c=E.body, img=bodyImg;
    if(show===0){ if(c.width) c.getContext('2d').clearRect(0,0,c.width,c.height); return }
    if(!img||!img.complete||!c.width) return;
    grow=grow===undefined?1:grow;
    const W=img.naturalWidth,H=c.height,x=c.getContext('2d'); x.setTransform(1,0,0,1,0,0); x.clearRect(0,0,c.width,H); x.setTransform(1,0,0,1,W*.125,0);   // the canvas has spare room on both sides so the body is never cut off
    const hd=HEAD[sc.key], yb=hd.y*H, hx=hd.x*W, wt=qc/1000*5, shx=sc.shell[0]*W;
    const N=90, sw=W/N, wid=[], pos=[0];
    for(let i=0;i<N;i++){ wid.push(1+.10*amp*Math.sin((i+.5)/N*8-wt)); }
    const tot=wid.reduce((m,v)=>m+v,0); let acc=0;
    for(let i=0;i<N;i++){ acc+=wid[i]; pos.push(acc/tot*W); }          // tail end stays put; stretching is spread along the body
    const place=(v)=>shx+(v-shx)*grow;                                  // used when the body grows out of the shell
    const lift=(xn)=>Math.cos(xn*8-wt)*amp*H*.010*(.3+.7*(1-xn));
    const ib=Math.max(1,Math.round(hx/sw));                             // first slice that is not part of the head block
    for(let i=ib;i<N;i++){
      const x0=place(pos[i]), x1=place(pos[i+1]);
      x.drawImage(img,i*sw,0,sw+1.5,H,x0,lift((i+.5)/N),Math.max(x1-x0,.5)+1.5*grow,H);
    }
    // head block: drawn in rows, so the eye stalks can lean. Rows under the neck do not lean at all.
    const headW=pos[ib], dyH=lift(ib/N), sway=Math.sin(qc/1000*(amp>.5?8:4)+index)*(amp>.5?1:.55);
    const rows=64, rh=H/rows;
    for(let r=0;r<rows;r++){
      const y=r*rh, k=y<yb?Math.pow(1-y/yb,1.6):0, lean=sway*W*.02*k;
      const x0=place(lean), x1=place(lean+headW);
      x.drawImage(img,0,y,ib*sw+1.5,rh+2,x0,y+dyH,Math.max(x1-x0,.5)+1.5*grow,rh+2);
    }
  }
  const squash=(el,sx,sy)=>sx+','+sy;
  function jitterOf(f,sd,amt){return {x:(rnd(f*3+sd+index*9)-.5)*amt*1.2,y:(rnd(f*3+sd+1+index*9)-.5)*amt,a:(rnd(f*3+sd+2+index*9)-.5)*amt*1.6}}
  function setShell(vis,x,y,a,sx,sy){E.shell.style.opacity=vis?1:0;E.shell.style.transform='translate('+x+'%,'+y+'%) rotate('+a+'deg) scale('+sx+','+sy+')'}
  function setText(vis,x,y,a,s){E.text.style.opacity=vis?1:0;E.text.style.transform='translate('+x+'%,'+y+'%) rotate('+a+'deg) scale('+s+')'}

  // 1. CRAWL: the snail inches in along the ground, the shell drops on its back, the lettering unfurls out of the shell
  function crawlMode(q,f){
    const entering=q<T_IN[1], leaving=q>=T_OUT[0];
    const pIn=prog(q,T_IN), pOut=prog(q,T_OUT);
    let gx=-1.0*(1-crawl(pIn)); if(leaving) gx=1.1*crawl(pOut);
    const moving=(entering&&pIn<1)||(leaving&&pOut<1), amp=moving?1:.28;
    E.grp.style.transform='translate('+(gx*100)+'%,0)';
    drawBody(q,amp,1);
    const pS=prog(q,T_SHELL), sq=Math.sin(pS*Math.PI)*(1-pS);
    const j=jitterOf(f,7,(q>T_TEXT[1]&&!moving)?.5:0);
    setShell(q>=T_SHELL[0],j.x,-16*(1-outBounce(pS))+j.y,j.a,1+.1*sq,1-.14*sq);
    const pT=prog(q,T_TEXT), jt=jitterOf(f,11,(q>T_TEXT[1]&&!moving)?.6:0);
    setText(q>=T_TEXT[0],jt.x,jt.y,-330*(1-outCubic(pT))+jt.a,.04+.96*outBack(pT));
  }

  // 2. EMERGE: the shell and lettering spin in first, then the snail slides out from inside its shell and its eye stalks pop up.
  // At the end the whole snail crawls off to the right.
  function emergeMode(q,f){
    const pS=prog(q,[0,600]), pT=prog(q,[350,1500]), pB=prog(q,[1500,2900]), pO=prog(q,[5200,6900]);
    const leaving=q>=5200, still=q>2900&&q<5200;
    const j=jitterOf(f,7,still?.5:0), jt=jitterOf(f,11,still?.6:0);
    E.grp.style.transform='translate('+(leaving?1.15*crawl(pO)*100:0)+'%,0)';
    setShell(true,j.x,j.y,(q<600?720*(1-outCubic(pS)):0)+j.a,Math.max(outBack(pS),.0001),Math.max(outBack(pS),.0001));
    setText(q>=350,jt.x,jt.y,-540*(1-outCubic(pT))+jt.a,.04+.96*outBack(pT));
    const moving=(q>=1500&&q<2900)||(leaving&&pO<1);
    drawBody(q,moving?1:.3,q>=1500?1:0,q<1500?0:clamp(outBack(pB),0,1.12));
  }

  // 3. HOP: the shell bounces in like a ball and squashes on every landing, then the lettering spins out of it like a wheel.
  // At the end the shell rolls off to the right.
  function hopMode(q,f){
    const pH=prog(q,[0,1500]), pT=prog(q,[1500,2900]), pI=prog(q,[5000,5800]), pR=prog(q,[5800,7000]);
    const hit=[.364,.727,.909], imp=pH<1?hit.reduce((m,c)=>Math.max(m,Math.exp(-Math.pow((pH-c)/.035,2))),0):0;
    const settle=(q>2900&&q<5000)?.5:0, j=jitterOf(f,7,settle), jt=jitterOf(f,11,settle*1.2);
    let gx=0, hopY=-120*(1-outBounce(pH)), rot=0;
    if(q>=5800){ gx=2.6*inOut(pR); hopY=-Math.abs(Math.sin(pR*Math.PI*3))*16; rot=720*pR }
    E.grp.style.transform='translate('+(gx*100)+'%,'+hopY+'%)';
    setShell(true,j.x,j.y,rot+j.a,1+.2*imp,1-.2*imp);
    const ts=(.04+.96*outBack(pT))*(1-inCubicF(pI));
    setText(q>=1500&&pI<1,jt.x,jt.y,-720*(1-outCubic(pT))+jt.a+90*inCubicF(pI),Math.max(ts,0.0001));
  }
  const inCubicF=t=>t*t*t;

  function draw(t,clock){
    lastT=t; const q=Math.floor(t/STEP)*STEP, f=Math.floor((clock===undefined?t:clock)/STEP); qc=f*STEP;
    if(MODE[index]==='crawl') crawlMode(q,f); else if(MODE[index]==='emerge') emergeMode(q,f); else hopMode(q,f);
  }
  return {draw, index, offset:STAGGER[index], el:panel, logo, aspect:sc.aspect};
}


const style=document.createElement('style'); style.textContent=`
.hs{position:absolute;top:0;left:0;width:100%;height:100%;z-index:5;transform:translateY(100%);transition:transform .95s cubic-bezier(.45,0,.25,1);overflow:hidden}
.hs.on{transform:translateY(0)}
.hs-grid{position:absolute;top:0;left:0;width:100%;height:100%;display:grid;grid-template-columns:50% 50%;grid-template-rows:50% 50%;gap:0}
.hs-panel{position:relative;overflow:hidden;width:100%;height:100%;background:var(--pbg)}
.hs-panel.hs-wide{grid-column:1 / 3}
.hs-logo{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:60%;height:60%}
.hs .grp{position:absolute;inset:0;will-change:transform}
.hs .grp canvas{position:absolute;top:0;left:-12.5%;width:125%;height:100%;display:block}
.hs .grp img{position:absolute;inset:0;width:100%;height:100%;display:block}
`; document.head.appendChild(style);

const fit=(panels)=>{panels.forEach(p=>{const w=p.el.clientWidth,h=p.el.clientHeight; if(!w||!h) return; const a=p.aspect, lw=Math.min(w*.84,h*.84*a); p.logo.style.width=lw+'px'; p.logo.style.height=(lw/a)+'px'})};
const FILES=[];SCENES.forEach(sc=>sc.layers.forEach(k=>FILES.push(FOLDER+sc.key+'-'+k+'.png')));
const loaded=Promise.all(FILES.map(f=>new Promise(r=>{const i=new Image();i.onload=i.onerror=r;i.src=f}))); // warm the cache while screen 2 is showing
window.houseSnails=(intro,next)=>{
  const timeout=new Promise(r=>setTimeout(r,4000));
  Promise.race([loaded,timeout]).then(()=>run(intro,next));
};
const run=(intro,next)=>{
  const root=document.createElement('div'); root.className='hs';
  const grid=document.createElement('div'); grid.className='hs-grid'; root.appendChild(grid);
  intro.appendChild(root);
  const panels=SCENES.map((_,i)=>Panel(i,grid));
  fit(panels); addEventListener('resize',()=>fit(panels));
  const reduce=false;   // always play: the whole intro is an animation, and skipping this part made it look like a still picture
  const DONE=STAGGER[2]+HOLD_AT+1300;           // the last snail has settled, then a short beat before the page slides up
  const t0=performance.now()+950;               // lets the screen fade in first
  let finished=false;
  const frame=(now)=>{
    const el=reduce?DONE:now-t0;
    panels.forEach(p=>{const t=Math.max(0,el-p.offset); p.draw(Math.min(t,HOLD_AT),t)});
    if(!finished && el>=DONE){finished=true; next(); return}
    if(!finished) requestAnimationFrame(frame);
  };
  panels.forEach(p=>p.draw(0));
  requestAnimationFrame(()=>{root.classList.add('on'); requestAnimationFrame(frame)});
};
})();
