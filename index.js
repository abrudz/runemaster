'use strict'
let i,M,root,view,world,over,aski,askb,askp,ask,msg,msgp
let j,g,c,rMax,cMax,mr=0,mc=0,lv="",cur,mem={},doors={},seen={},apples=[],atlas={},busy,cheating,moving,wk=0   // wk: walk ticket, bumped to end the current walk
const KEY="runemaster2"                            // saved-progress key (bumped: 4×4 reshape renamed/added rooms)
const LV={"":{r:[-2,1],c:[-1,2],f:""},s:{r:[0,2],c:[0,3],f:"spellweaver/"}}   // levels: mini-map bounds + room-file folder
const N=11                                          // rooms are N×N tiles, laid edge to edge
const S=[[0,1,2,3],[7,6,5,4],[8,9,10]]              // Spellweaver room numbers by grid position (0: the Hall)
const YR="0123456789A"                              // door id lX: year 2013+YR.indexOf(X)
const NA=16,ND=110                                 // all apples win RuneMaster + open the portal; all doors win Spellweaver
const GL="←+-×÷*⍟⌹○!?|⌈⌊⊥⊤⊣⊢=≠≤<>≥≡≢∨∧⍲⍱↑↓⊂⊃⊆⌷⍋⍒⍳⍸∊⍷∪∩~/\\⌿⍀,⍪⍴⌽⊖⍉¨⍨⍣.∘⍤⍥@⌸⌺⍠⎕⍞⍬⋄⍝⍺⍵∇¯{}()[]'"   // free-answer glyph bar
const BQ=Object.fromEntries("`⋄1¨2¯3<4≤5=6≥7>8≠9∨0∧-×=÷q?w⍵e∊r⍴t~y↑u↓i⍳o○p*[←]→a⍺s⌈d⌊f_g∇h∆j∘k'l⎕;⍎'⍕\\⊢z⊂x⊃c∩v∪b⊥n⊤m|,⍝.⍀/⌿~⌺!⌶@⍫#⍒$⍋%⌽^⍉&⊖*⍟(⍱)⍲_!+⌹E⍷T⍨I⍸O⍥P⍣{⍞}⍬J⍤K⌸L⌷:≡\"≢|⊣Z⊆<⍪>⍙?⍠".match(/../g).map(p=>[...p]))   // Dyalog `-prefix keymap: key,glyph pairs
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)]
const td=(r,c)=>M.rows[r]?.cells[c]                // cell of the current room
const ins={"(":"()","[":"[]","{":"{}","∘":"∘."}    // glyph -> typed form
const mid={"()":1,"[]":1,"{}":1}                   // pairs: cursor between
const b=r=>`<b tabindex=0 class='${r[0]}'>${ins[r[1]]??r[1]}</b>`
const mkb=id=>{const e=document.createElement`b`;e.tabIndex=0;e.id=id;e.className=id[0];e.innerHTML=ins[id[1]]??id[1];return e}  // rebuild collected rune (keep id for chk)
const reqs=(t,q=j)=>(q[t.id].req??"").match(/../g)??[]
const dfnkeys=q=>q.f?(Array.isArray(q.a[0])?"⍺ ⍵ ":"⍵ "):""   // dfn arg keys ({} from diamond)
const keys=q=>q.free?"":q.req+q.add+dfnkeys(q)+[...q.task.matchAll(/`\w`/g)].join``.replace(/`(\w)`/g,"$1 ")   // a challenge's allowed runes
const md=s=>s.replace(/\{(\w\W)\}/g,(_,m)=>b(m)).replace(/(?<!\\)`(.*?[^\\])`/g,"<code>$1</code>").replace(/(?<!\\)_(.*?[^\\])_/g,"<em>$1</em>").replace(/\\([`_])/g,"$1").replace(/\d+(?![^<]*>)/g,"<span class=num>$&</span>")   // digits (outside tags) in the APL font — never enter allowed-runes (keys())
const exec=s=>{
  busy=1;$`#askr`.textContent="";$`#asks`.textContent="Checking…";$$`#ask form button`.forEach(b=>b.disabled=1)   // hold the challenge open + inert until the check resolves
  return fetch("https://tryapl.org/Exec",{
    method:"POST",
    headers:{"Content-Type":"application/json;charset=utf-8"},
    body:JSON.stringify([0,0,0,s]),
    signal:AbortSignal.timeout(35e3)
  }).then(d=>d.json()).then(d=>{busy=0;react(+d[3][0])})
    .catch(_=>{busy=0;$$`#ask form button`.forEach(b=>b.disabled=0);$`#asks`.textContent="Submit";$`#askr`.textContent="TryAPL didn't respond — try again";aski.focus()})   // keep the dialog + input; let them retry
}
const tiles=n=>`calc(var(--size)*${n})`
const getR=e=>e.parentNode.rowIndex
const getC=e=>e.cellIndex
const rooms=()=>Object.values(mem).filter(e=>e.lv==lv)   // visited rooms of this level
const look=()=>{                                     // camera: centre the player; overview: fit all visited rooms
  if(i.rVal==null)return
  let x=mc*N+i.c+.5,y=mr*N+i.r+.5,k=1
  if(over){
    const v=rooms(),cs=v.map(e=>e.c),rs=v.map(e=>e.r),x0=Math.min(...cs),x1=Math.max(...cs)+1,y0=Math.min(...rs),y1=Math.max(...rs)+1
    const s=parseFloat(root.style.getPropertyValue`--size`)
    x=(x0+x1)*N/2;y=(y0+y1)*N/2;k=Math.min(1,view.clientWidth/(((x1-x0)*N+1)*s),view.clientHeight/(((y1-y0)*N+1)*s))
  }
  world.style.transform=`scale(${k}) translate(${tiles(-x)},${tiles(-y)})`
}
const place=(e,y,x)=>{e.style.top=tiles(mr*N+y);e.style.left=tiles(mc*N+x);look()}   // world coords: scrolls with the map
const jump=(r,c)=>{i.style.transition=world.style.transition="none";i.r=r;i.c=c;void i.offsetWidth;i.style.transition=world.style.transition=""}   // no glide (load, portal, resize)
const overview=()=>{over=!over;look()}
const ins1=e=>e.onclick=()=>{                         // rune/glyph button inserts at the cursor
  const txt=e.innerText,off=mid[txt]??txt.length    // pairs: cursor between; else after
  const at=aski.selectionStart
  aski.value=aski.value.slice(0,at)+txt+aski.value.slice(aski.selectionEnd)
  aski.selectionStart=aski.selectionEnd=at+off
  aski.focus()
}
const lb=(ch,sol,free)=>{
  $`#ask legend`.textContent=free?" APL glyphs — click to insert ":" Allowed runes — click to insert "
  askb.classList.toggle("free",!!free)
  if(free){aski.pattern="";askb.innerHTML=[...GL].map(x=>`<button>${{"<":"&lt;",">":"&gt;"}[x]??x}</button>`).join``;return $$`#askb>*`.forEach(ins1)}   // free answer: whole APL bar, no restriction
  const a=[...new Set(ch.match(/../g)??[])]          // allowed runes, deduped
  const gl=t=>t[1]==" "?t[0]:(ins[t[1]]??t[1])       // token -> shown glyph
  aski.pattern="["+a.map(gl).join``.replace(/[-^$\\.*+?()[\]{}|\/&!#%,:;<=>@~`]/g,"\\$&")+" ]*"
  const ans=[...(sol??"")].filter(x=>a.some(t=>gl(t)==x)).join``   // what the buttons spell if left in solution order
  let sh=[...a]
  do sh.sort(_=>Math.random()-0.5);while(a.length>1&&sh.map(gl).join``==ans)   // never hand over the answer
  askb.innerHTML=sh.map(s=>s[1]==" "?`<button>${s[0]}</button>`:b(s)).join``
  $$`#askb>*`.forEach(ins1)
}
window.addEventListener('resize',()=>{fit();jump(i.r,i.c)})
const show=()=>{                                     // reveal 3×3 round player, remember it
  let s=seen[cur]??=[]
  for(let r=i.r-1;r<=i.r+1;r++)for(let c=i.c-1;c<=i.c+1;c++){
    let t=td(r,c);if(!t)continue
    if(t.children[0])t.children[0].style.opacity=1
    let k=r+","+c;if(!s.includes(k))s.push(k)
  }
}
const chk=()=>{
  let bi=$$`#belt b`.map(e=>e.id)
  Object.values(mem).forEach(({el,j:q})=>{           // every visited room, each by its own JSON
    const all=s=>el.querySelectorAll(s),met=e=>reqs(e,q).every(r=>~bi.indexOf(r))
    all(".l").forEach(e=>met(e)?(e.className="o",e.innerText="🚪"):0)
    all(".a").forEach(e=>met(e)?e.innerHTML="🍎":0)   // met-prereq apples shed their lock (non-blocking, so class stays "a")
    all(".p").forEach(e=>pok(e,bi,q)?e.innerHTML="🌀":0)   // portal opens once every apple is gathered
  })
}
const pok=(e,bi,q=j)=>(!q[e.id].all||cheating||apples.length>=NA)&&reqs(e,q).every(r=>~bi.indexOf(r))   // portal open? (all: needs every apple)
const solved=()=>Object.entries(doors).filter(([k])=>k[0]=="s").reduce((n,[,d])=>n+d.length,0)   // Spellweaver doors solved
const count=()=>{let n=lv?$$`#M b.o`.filter(e=>e.style.visibility!="hidden").length:$$`#M b.m,#M b.d,#M b.M,#M b.D,#M b.j`.length   // uncollected stones (doors in Spellweaver) here, for the tab title
  $`#left`.textContent=j.name;$`#left`.title=j.name                 // room name (rune count now lives on the mini-map tile)
  document.title=`${j.name} (${n}) - RuneMaster`}
const favico=w=>{                                    // dynamic svg favicon of the wall emoji
  let l=$`link[rel=icon]`??document.head.appendChild(Object.assign(document.createElement`link`,{rel:"icon"}))
  l.href="data:image/svg+xml,"+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text x="50" y="82" font-size="88" text-anchor="middle">${w}</text></svg>`)}
const mini=()=>{                                     // 4×4 discovered-rooms table: row=mr+2, col=mc+1
  let m=$`#mini`;m.innerHTML=""
  let belt=$$`#belt b`.map(e=>e.id)                 // collected rune ids (globally unique)
  const mk=(d,cls,txt)=>{let s=document.createElement`span`;s.className=cls;s.textContent=txt;d.appendChild(s)}
  const{r:[r0,r1],c:[c0,c1]}=LV[lv]
  for(let r=r0;r<=r1;r++){let tr=m.insertRow()
    for(let cc=c0;cc<=c1;cc++){let k=lv+r+" "+cc,d=tr.insertCell()
      if(k==cur)d.className="now"                     // current room: bg cleared → reads as a highlight
      let a=atlas[k];if(a==null)continue
      if(typeof a=="string")a={w:a,stones:[],apple:0} // migrate legacy save entries (bare wall emoji)
      mk(d,"wm",a.w)                                  // wall emoji, revealed on first entry
      if(a.apple&&!apples.includes(a.apple))mk(d,"ap","🍎")   // uncollected apple → lower-left badge
      let n=a.stones.filter(s=>!belt.includes(s)).length     // runes left in this room
      if(lv&&a.doors?.length)n=a.doors.filter(x=>!doors[k]?.includes(x)).length,n||mk(d,"ap","✨")   // Spellweaver: unsolved doors; ✨ once cleared
      if(n)mk(d,"rc",n)                               // remaining-rune count → bottom-right badge
    }
  }
}
const win=()=>{msgp.innerHTML="🍎 Sixteen apples gathered — you are the RuneMaster! 🍎<br>The portal in The Grove begins to turn… 🌀";msg.showModal()}
const win2=()=>{msgp.innerHTML="🌀 All "+ND+" doors unwoven — you are the Spellweaver! 🌀";msg.showModal()}
const fit=()=>{                                      // fit board+margin+utilities to viewport (no scroll)
  const land=matchMedia`(orientation: landscape)`.matches, util=$`#util`
  let s=parseFloat(getComputedStyle(root).getPropertyValue`--size`)||24   // seed from current
  for(let p=0;p<4;p++){                              // fixed point: utilities' extent depends on --size
    root.style.setProperty("--size",Math.max(14,s)+"px")   // (reading offset* below forces a reflow)
    if(land){                                        // landscape: utilities to the right (incl. their margin)
      let cs=getComputedStyle(util),uw=util.offsetWidth+(parseFloat(cs.marginLeft)||0)+(parseFloat(cs.marginRight)||0)
      s=Math.min((innerWidth-8-uw)/(cMax+3),(innerHeight-12)/(rMax+3))
    }else s=Math.min((innerWidth-8)/(cMax+3),(innerHeight-util.offsetHeight-12)/(rMax+3))   // +3: cols/rows + 1-tile margin each side
  }
  root.style.setProperty("--size",Math.max(14,2*Math.floor(s/2))+"px")   // even px: crisp tiles at half-tile offsets
  look()
}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({v:2,lv,mr,mc,r:i.r,c:i.c,belt:$$`#belt b`.map(e=>e.id),doors,seen,apples,atlas}))}catch(_){}}
const regroup=s=>{                                   // v1 save: Spellweaver had a room per year, door n = problem n
  const Y={"0 1":2013,"0 2":2014,"0 3":2015,"1 3":2016,"1 2":2017,"1 1":2018,"1 0":2019,"2 0":2020,"2 1":2021,"2 2":2022,"2 3":2023}
  const at=Object.fromEntries(S.flatMap((row,r)=>row.map((n,c)=>[n,r+" "+c]))),d={}
  for(const[k,v]of Object.entries(s.doors??{})){
    if(k[0]!="s"){d[k]=v;continue}
    const y=Y[k.slice(1)];if(y)v.forEach(id=>(d["s"+at[+id[1]+1]]??=[]).push("l"+YR[y-2013]))
  }
  s.doors=d
  for(const o of[s.seen,s.atlas])for(const k in o??{})k[0]=="s"?delete o[k]:0   // old halls: forget fog + map
  if(s.lv=="s")Object.assign(s,{mr:0,mc:0,r:5,c:4})   // back to the Weavers' Hall
}
const restore=()=>{
  let s;try{s=JSON.parse(localStorage.getItem(KEY))}catch(_){s=null}
  if(!s)return null
  if(s.v!=2)regroup(s)
  doors=s.doors??{};seen=s.seen??{};apples=s.apples??[];atlas=s.atlas??{}
  ;(s.belt??[]).forEach(id=>{let g="mdMDj".indexOf(id[0]);if(~g)$$`#belt td`[g].appendChild(mkb(id))})
  return s
}
window.reset=()=>{localStorage.removeItem(KEY);location.reload()}   // wipe saved progress
window.cheat=(on=1)=>(cheating=on,chk(),`QA cheat ${on?"ON — walk into any met-prerequisite rune, unlocked door or apple to auto-take it (sealed ones still need their runes)":"off"}`)   // console QA aid
const atTop=d=>{d.scrollTop=0;requestAnimationFrame(()=>d.scrollTop=0)}   // open long dialogs at their start (autofocus scrolls to the input/OK at the bottom)
const openask=(el,k)=>{const q=j[el.id];askp.innerHTML=q.html??md(q.task);aski.inputMode=q.free?"text":"none";lb(k,q.expr??q.f,q.free);ask.b=el;aski.value="";$`#askr`.textContent="";$`#asks`.textContent="Submit";$$`#ask form button`.forEach(b=>b.disabled=0);ask.showModal();atTop(ask)}   // open a challenge dialog
async function step(newR,newC){                      // move to / interact with cell; keyboard + tap
  if(moving)return                                   // a level crossing is still loading — drop this press (else fast keys race the await and shove r/c out of bounds)
  if($$`dialog`.some(e=>e.hasAttribute`open`))return
  moving=1
  try{
  if(newR<0   &&newC==i.c)await cross(mr-1,mc,rMax,newC);else
  if(newR>rMax&&newC==i.c)await cross(mr+1,mc,0   ,newC);else
  if(newC<0   &&newR==i.r)await cross(mr,mc-1,newR,cMax);else
  if(newC>cMax&&newR==i.r)await cross(mr,mc+1,newR,0   );else                           // ignore diag move off edge (wall!)
  if(0<=newR&&newR<=rMax&&0<=newC&&newC<=cMax){
    let t=td(newR,newC).children[0]
    if(t&&t.style.visibility!="hidden"){
      if(t.className=="l"){
        let bi=$$`#belt b`.map(e=>e.id)   // collected
        msgp.innerHTML="This door still needs:<br>"+reqs(t).filter(r=>!~bi.indexOf(r)).map(b).join` `   // only the runes you lack
        msg.showModal()
      }else if(t.className=="o"){ask.r=newR;ask.c=newC;cheating?(ask.b=t,react(1)):openask(t,keys(j[t.id]))}   // cheat: walk through an unlocked door
      else if(~(g="mdMDj".indexOf(t.className))){show(i.r=newR,i.c=newC)   // rune stone: req-gated (prerequisite runes)
        let bi=$$`#belt b`.map(e=>e.id)
        reqs(t).every(r=>~bi.indexOf(r))?(c=t,cheating?(ask.b=t,react(1)):openask(c,c.id+keys(j[c.id]))):(msgp.innerHTML="This rune stays sealed; you still need:<br>"+reqs(t).filter(r=>!~bi.indexOf(r)).map(b).join` `,msg.showModal())}   // cheat: auto-collect an available rune
      else if(t.className=="p"){show(i.r=newR,i.c=newC)   // 🌀 portal: non-blocking; opens onto its target level
        pok(t,$$`#belt b`.map(e=>e.id))?await travel(j[t.id]):(msgp.innerHTML=md(j[t.id].task),msg.showModal())}
      else if(t.className=="a"){show(i.r=newR,i.c=newC)   // free-standing 🍎: req-gated but non-blocking
        let bi=$$`#belt b`.map(e=>e.id)
        reqs(t).every(r=>~bi.indexOf(r))?(cheating?(ask.b=t,react(1)):openask(t,keys(j[t.id]))):(msgp.innerHTML="This apple is still guarded; you still need:<br>"+reqs(t).filter(r=>!~bi.indexOf(r)).map(b).join` `,msg.showModal())}   // cheat: auto-take an available apple
    }else show(i.r=newR,i.c=newC)
  }
  save()
  }finally{moving=0}
}
const sealed=(r,c)=>{                                // Spellweaver room n: doors still unsolved in rooms 1..n-1
  const n=lv&&S[r]?.[c]
  return n?S.flatMap((row,r)=>row.map((m,c)=>m&&m<n?ND/10-(doors["s"+r+" "+c]?.length??0):0)).reduce((a,b)=>a+b):0
}
async function cross(R,C,r,c){                        // over the edge into world room R,C, landing on r,c
  const left=sealed(R,C),n=S[R]?.[C]
  if(left){msgp.innerHTML=md(`🔒 Room ${n} is sealed. ${left} door${left>1?"s":""} still to unweave in ${n>2?"rooms 1–"+(n-1):"room 1"}.`);msg.showModal();return}
  if(await loadM(R,C)){mr=R;mc=C;i.r=r;i.c=c;show()}  // commit only once the room loads (missing file -> stay put)
}
async function travel({to:[L,r,c,y,x],intro}){       // portal hop: other level's room r,c, land at y,x; then its intro, if any
  const o=lv;lv=L
  if(await loadM(r,c)){mr=r;mc=c;jump(y,x);show();intro?(msgp.innerHTML=md(intro),msg.showModal(),atTop(msg)):0}else lv=o
}
const PACE=150                                      // ms between walked tiles
const D8=[[0,1],[1,0],[0,-1],[-1,0],[1,1],[1,-1],[-1,-1],[-1,1]]   // orthogonal first: ties give straight lines
const pos=()=>[mr*N+i.r,mc*N+i.c]                   // hero in world coords, as all of rank/path/walk/go
const rank=(y,x,edge)=>{                             // 0 clear, 1 unexplored, 2 opens a dialog, 3 wall or no visited room
  const R=Math.floor(y/N),C=Math.floor(x/N),r=y-R*N,c=x-C*N,k=lv+R+" "+C
  if(!mem[k])return 3
  if(!seen[k]?.includes(r+","+c))return 1            // never look at what fog hides: routes would give it away
  const t=mem[k].el.rows[r].cells[c].children[0]
  return!t||t.style.visibility=="hidden"?0:t.className=="w"?3:edge?0:2   // edge: cross() lands on doors without asking
}
const path=(y,x)=>{                                  // next tile on the way to y,x; undefined if there already or no way
  const s=pos(),id=(y,x)=>y+","+x
  if(id(...s)==id(y,x)||rank(y,x)>2)return
  for(const k of[0,1,2]){                            // explored route, else through fog, else up to whatever blocks the way
    const from={[id(...s)]:s},q=[s],late=[]          // late: blockers, tried only once all else is exhausted
    for(const p of q){                               // q grows as we go: breadth first
      const[r,c]=p
      for(const[dr,dc]of D8){
        const Y=r+dr,X=c+dc,n=[Y,X],edge=Math.floor(r/N)!=Math.floor(Y/N)||Math.floor(c/N)!=Math.floor(X/N)
        if(from[id(...n)]||edge&&dr&&dc)continue      // no diag move across an edge, as in step()
        const w=rank(Y,X,edge),end=Y==y&&X==x
        if(w>(end?2:k))continue
        from[id(...n)]=p
        if(end){let t=n;while(from[id(...t)]!=s)t=from[id(...t)];return t}
        ;(w>1?late:q).push(n)
      }
      if(p==q.at(-1))q.push(...late.splice(0))
    }
  }
}
async function walk(y,x){                            // step by step, re-planned each time: fog lifts on the way
  const k=++wk,l=lv
  for(let p;k==wk&&l==lv&&(p=path(y,x));await new Promise(f=>setTimeout(f,PACE))){
    const s=pos()+"";await step(p[0]-mr*N,p[1]-mc*N)
    if(s==pos())return                               // door, dialog or sealed room
  }
}
const nudge=(dr,dc)=>{wk++;dr||dc?step(i.r+dr,i.c+dc):0}   // single step, ends any walk
const go=(y,x)=>{const[r,c]=pos();path(y,x)?walk(y,x):nudge(Math.sign(y-r),Math.sign(x-c))}   // tile click: walk there, or step that way if there is no route
addEventListener('keydown',e=>{
  const up   =()=>newR=i.r-1
  const down =()=>newR=i.r+1
  const left =()=>newC=i.c-1
  const right=()=>newC=i.c+1
  let newR=i.r,newC=i.c,moved=0
  e.key=="Home"      ||e.key=="7"||e.key=="q"||e.key=="u"    ?up(left(moved=1)):0
  e.key=="ArrowUp"   ||e.key=="8"||e.key=="w"||e.key=="i"    ?up(moved=1):0
  e.key=="PageUp"    ||e.key=="9"||e.key=="e"||e.key=="o"    ?up(right(moved=1)):0
  e.key=="ArrowLeft" ||e.key=="4"||e.key=="a"||e.key=="j"    ?left(moved=1):0
  e.key=="Clear"     ||e.key=="5"||e.key==" "||e.key=="Enter"?moved=1:0
  e.key=="ArrowRight"||e.key=="6"||e.key=="d"||e.key=="l"    ?right(moved=1):0
  e.key=="End"       ||e.key=="1"||e.key=="z"||e.key=="m"    ?down(left(moved=1)):0
  e.key=="ArrowDown" ||e.key=="2"||e.key=="s"||e.key=="k"    ?down(moved=1):0
  e.key=="PageDown"  ||e.key=="3"||e.key=="c"||e.key=="."    ?down(right(moved=1)):0
  e.key.toLowerCase()=="v"&&$`#obtn`&&!$$`dialog`.some(x=>x.hasAttribute`open`)?overview():0   // 2D only: in 3D, v is three-view's
  if(moved&&!$$`dialog`.some(x=>x.hasAttribute`open`)){e.preventDefault();wk++;step(newR,newC)}
})
async function room(L,r,c){                            // fetch + draw a world room (once); undefined if there is none
  const key=L+r+" "+c
  if(!mem[key]){
    let jj
    try{jj=await fetch(LV[L].f+"r"+r+"c"+c+".json").then(d=>{if(!d.ok)throw 0;return d.json()})}
    catch(_){return}                                   // no such level (or unreachable) — abort; caller keeps the player put
    const el=document.createElement`table`
    el.innerHTML="<tbody>\n"+jj.M.map(
      t=>
        "<tr>\n"+t.match(/.{1,2}/g).map(
          t=>"  <td>"+(t[0]!=" "?"<b"+
            (t[0]!="w"?' id="'+t+'"':"")+   // double-quoted: a token may contain ' (the quote rune j')
            " class='"+t[0]+"'"+
            ">"+
            (t[0]=="w"?jj.theme.w:t[0]=="p"?'🌀<b class="lk">🔒</b>':t[0]=="l"?'🚪<b class="lk">🔒</b>':t[0]=="o"?"🚪":t[0]=="a"?'🍎<b class="lk">🔒</b>':ins[t[1]]??t[1])+   // apples wear the lock too, until their runes are gathered
            "</b>":"")+"</td>"
        ).join`\n`+"\n</tr>"
    ).join`\n`+"</tbody>"
    el.style.left=tiles(c*N);el.style.top=tiles(r*N)
    for(const v of["wall","back"])if(jj.theme[v])el.style.setProperty("--"+v,jj.theme[v])
    const got=new Set($$`#belt b`.map(e=>e.id))        // already collected
    el.querySelectorAll`b`.forEach(e=>got.has(e.id)||apples.includes(e.id)?e.remove():doors[key]?.includes(e.id)?e.style.visibility="hidden":0)   // collected runes/apples gone; passed doors open
    ;(seen[key]??[]).forEach(k=>{let[r,c]=k.split`,`;let e=el.rows[r]?.cells[c]?.children[0];if(e)e.style.opacity=1})   // restore revealed fog
    mem[key]??={lv:L,r,c,j:jj,el};world.append(mem[key].el)
  }
  return mem[key]
}
async function loadM(mr,mc){                          // make a room current
  const key=lv+mr+" "+mc,m=await room(lv,mr,mc)
  if(!m)return
  await Promise.all(Object.keys(atlas).filter(k=>(k[0]=="s")==!!lv).map(k=>room(lv,...k.replace("s","").split` `.map(Number))))   // redraw rooms visited before
  for(const e of Object.values(mem))e.el.hidden=e.lv!=lv
  M?.removeAttribute("id");M=m.el;M.id="M"
  cur=key
  j=m.j
  atlas[key]={w:j.theme.w,stones:[],apple:0,doors:[]}  // remember this room's wall + inventory (idempotent; migrates legacy entries)
  j.M.forEach(row=>(row.match(/.{1,2}/g)||[]).forEach(t=>{
    if("mdMDj".includes(t[0]))atlas[key].stones.push(t)   // rune stones (ids globally unique)
    else if(t[0]=="a")atlas[key].apple=t                  // the room's apple, if any
    else if(t[0]=="l")atlas[key].doors.push(t)             // doors (Spellweaver progress badge)
  }))
  if(j.theme.wall)root.style.setProperty("--wall",j.theme.wall)
  if(j.theme.back)root.style.setProperty("--back",j.theme.back)
  if(j.theme.spot)root.style.setProperty("--spot",j.theme.spot)
  favico(j.theme.w)
  rMax=j.M.length-1;cMax=j.M[0].length/2-1
  chk();count();mini();fit()
  return 1                                             // signal a successful load (see step()'s edge crossings)
}
document.addEventListener('DOMContentLoaded',async function main(){
  i=$`#i`;root=$`#root`;view=$`#view`;world=$`#world`
  $`#obtn`?.addEventListener('click',e=>{overview();e.target.blur()})   // blur: Enter/Space go back to the game
  aski=$`#aski`;askb=$`#askb`;askp=$`#askp`
  ask=$`#ask`;msg=$`#msg`;msgp=$`#msgp`
  aski.addEventListener('keydown',e=>{               // free answers: `-prefix types APL glyphs (Dyalog layout)
    if(!j[ask.b?.id]?.free||e.ctrlKey||e.metaKey||e.altKey)return
    if(aski.bq&&BQ[e.key]){e.preventDefault();aski.bq=0;aski.setRangeText(BQ[e.key],aski.selectionStart,aski.selectionEnd,"end")}
    else if(e.key=="`"){e.preventDefault();aski.bq=1}else if(e.key.length==1)aski.bq=0
  })
  if(/[?&]reset\b/.test(location.search))localStorage.removeItem(KEY)
  const s=restore()
  if(s){lv=s.lv??"";mr=s.mr;mc=s.mc}
  await loadM(mr,mc)
  i.rVal=s?s.r:Math.floor(rMax/2);i.cVal=s?s.c:Math.floor(cMax/2)
  Object.defineProperty(i,"r",{get:()=>i.rVal,set:v=>place(i,i.rVal=v,i.cVal)})
  Object.defineProperty(i,"c",{get:()=>i.cVal,set:v=>place(i,i.rVal,i.cVal=v)})
  jump(i.rVal,i.cVal)
  show()
  document.onclick=e=>{                    // tile click walks there; click outside map steps that way (even across edge)
    if(e.target.closest`dialog,button,#belt`)return   // leave UI controls alone
    const t=e.target.closest`#world td`
    if(t){const m=rooms().find(m=>m.el.contains(t));return go(m.r*N+getR(t),m.c*N+getC(t))}   // any visited room
    const b=M.getBoundingClientRect()                  // outside map: general dir (diag in corners)
    nudge(e.clientY<b.top?-1:e.clientY>b.bottom?1:0,e.clientX<b.left?-1:e.clientX>b.right?1:0)
  }
})
window.ans=t=>{
  if(busy)return                                     // a check is already in flight — ignore repeat submits
  const q=j[ask.b.id]
  if(!q.f&&!RegExp("^"+aski.pattern+"$").test(aski.value))return
  let expr
  if(q.f){                              // fn challenge: player G vs reference F over cases
    const dyad=Array.isArray(q.a[0]),pf=q.p??"⊢"
    const cmp=dyad
      ?`{((${pf})((⊃⍵)F(⊃⌽⍵)))≡((${pf})((⊃⍵)G(⊃⌽⍵)))}`
      :`{((${pf})(F ⍵))≡((${pf})(G ⍵))}`
    const terms=q.a.map(x=>dyad?`(C((${x[0]})(${x[1]})))`:`(C(${x}))`).join``
    expr=`{0::0 ⋄ F←(${q.f}) ⋄ G←(${t}) ⋄ C←${cmp} ⋄ ∧/${terms}}0`
  }else expr="{0::0 ⋄ ("+t+")≡⍵}"+q.expr
  exec(expr)
}
const react=b=>{
  $$`#ask form button`.forEach(x=>x.disabled=0);$`#asks`.textContent="Submit"   // check resolved — controls live again
  if(!b){$`#askr`.textContent="Not quite — try again";aski.focus();return}          // wrong answer: keep the dialog + input so they can retry or Cancel
  $`#askr`.textContent=""
  const o=ask.getBoundingClientRect()   // rune-fly origin: challenge dialog (grab before close blanks it)
  ask.close()
  if(ask.b.id[0]=="l"){
    show(i.r=ask.r,i.c=ask.c)
    ask.b.style.visibility="hidden"
    ;(doors[cur]??=[]).push(ask.b.id)   // remember door passed
    count();mini();save()
    if(lv&&solved()>=ND)win2()
  }else if(ask.b.id[0]=="a"){            // 🍎 collected
    if(!apples.includes(ask.b.id))apples.push(ask.b.id)
    ask.b.remove();chk();mini();save()     // chk: the 16th apple may unseal a portal in this very room
    if(apples.length>=NA)win()
  }else{
    $$`#belt td`[g].appendChild(c)    // gem into its belt slot, then fly it in from the dialog (FLIP)
    const f=c.getBoundingClientRect()
    c.animate?.([{transform:`translate(${o.left+o.width/2-f.left-f.width/2}px,${o.top+o.height/2-f.top-f.height/2}px) scale(2)`,opacity:.4},{transform:"none",opacity:1}],{duration:500,easing:"ease-in-out"})
    chk();count();mini();save()
  }
}
