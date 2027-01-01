// Click-to-walk, driven through the real page: index.html + index.js in jsdom, clicks on real cells.
// Rooms are drawn one character per tile and padded with walls to 11x11:
//   #  wall            %  wall the hero has not seen
//   .  floor           ~  floor the hero has not seen
//   @  hero            A-F  floor, and x  unseen floor: names for click() and at()
//   r  rune            o  unlocked door     L  locked door     p  open portal
import {test} from "node:test"
import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import {JSDOM} from "jsdom"

const N=11
const file=f=>readFileSync(new URL("../"+f,import.meta.url),"utf8")
const page=file("index.html").replace(/<script src="index.js"><\/script>/,()=>`<script>${file("index.js")}</script>`)
const TOKEN={"#":"w ","%":"w ",r:"m⍳",o:"l0",L:"l1",p:"p0"}
const task={req:"",add:"",task:"task",expr:"1"}
const turn=()=>new Promise(setImmediate)

const grid=pic=>{const g=pic.trim().split`\n`.map(s=>[...s.trim().padEnd(N,"#")]);while(g.length<N)g.push([..."#".repeat(N)]);return g}
const json=g=>({name:"Test",theme:{w:"🧱"},M:g.map(row=>row.map(t=>TOKEN[t]??"  ").join``),
  "m⍳":task,l0:task,l1:{...task,req:"d+"},p0:{...task,to:["s",0,0,5,4]}})
const folder=key=>(key[0]=="s"?"spellweaver/":"")+"r"+key.replace("s","").replace(" ","c")+".json"

// world: room key ("row col", prefixed "s" in SpellWeaver) -> picture. Rooms in `unvisited` exist but have not been entered.
async function play(world,{unvisited=[]}={}){
  if(typeof world=="string")world={"0 0":world}
  const G=Object.fromEntries(Object.entries(world).map(([k,p])=>[k,grid(p)]))
  const find=ch=>{for(const[k,g]of Object.entries(G))for(let r=0;r<N;r++)for(let c=0;c<N;c++)if(g[r][c]==ch){
    const[R,C]=k.replace("s","").split` `.map(Number);return{k,R,C,r,c,pos:[R*N+r,C*N+c]}}
    throw Error(`no ${ch} in the picture`)}
  const h=find("@"),seen={},atlas={}
  for(const[k,g]of Object.entries(G))if(!unvisited.includes(k)){
    atlas[k]="🧱";seen[k]=g.flatMap((row,r)=>row.flatMap((t,c)=>"%~x".includes(t)?[]:[r+","+c]))}
  const files=Object.fromEntries(Object.entries(G).map(([k,g])=>[folder(k),json(g)]))
  return start({v:2,lv:h.k[0]=="s"?"s":"",mr:h.R,mc:h.C,r:h.r,c:h.c,belt:[],doors:{},seen,apples:[],atlas},files,find)
}

async function start(save,files,find){
  const timers=[]                                      // virtual clock: a pending pause ends when settle()/steps() reaches it
  const dom=new JSDOM(page,{url:"http://localhost/",runScripts:"dangerously",pretendToBeVisual:true,beforeParse(w){
    w.localStorage.setItem("runemaster2",JSON.stringify(save))
    w.matchMedia=()=>({matches:true})
    w.setTimeout=f=>timers.push(f)
    w.fetch=async f=>{const j=files[f];return{ok:!!j,json:async()=>structuredClone(j)}}
    w.HTMLDialogElement.prototype.showModal=function(){this.setAttribute("open","")}
    w.HTMLDialogElement.prototype.close=function(){this.removeAttribute("open")}
  }})
  const w=dom.window,d=w.document,hero=d.querySelector`#i`
  const tiles=s=>+/(-?\d+)\)?$/.exec(s)[1]             // calc(var(--size)*n) -> n
  const at=()=>[tiles(hero.style.top),tiles(hero.style.left)]
  const trail=[]                                       // every tile the hero has stood on since the start
  const look=()=>{const p=at();String(p)==String(trail.at(-1))||trail.push(p)}
  await turn();look()
  const beat=async()=>{const f=timers.shift();f?.();await turn();look();return f}
  const cell=([y,x])=>{
    for(const t of d.querySelectorAll`#world table`)if(!t.hidden){
      const c=t.rows[y-tiles(t.style.top)]?.cells[x-tiles(t.style.left)];if(c)return c}
    throw Error(`no visible tile at ${y},${x}`)}
  const fire=async(el,e)=>{el.dispatchEvent(e);await turn();look()}
  return{
    at,trail,
    where:ch=>find(ch).pos,
    click:t=>{const c=cell(typeof t=="string"?find(t).pos:t);return fire(c.firstElementChild??c,new w.MouseEvent("click",{bubbles:true}))},
    clickOutside:(x,y)=>fire(d.body,new w.MouseEvent("click",{bubbles:true,clientX:x,clientY:y})),   // jsdom has no layout: the room's box is the point 0,0
    press:key=>fire(d.body,new w.KeyboardEvent("keydown",{key,bubbles:true,cancelable:true})),
    steps:async n=>{while(trail.length<=n&&await beat());assert.ok(trail.length>n,`hero stopped after ${trail.length-1} of ${n} steps`)},
    settle:async()=>{for(let n=0;await beat();)assert.ok(++n<500,"hero never stops")},
    dialog:()=>d.querySelector`dialog[open]`?.id??null,
    dismiss:()=>d.querySelector`dialog[open]`.close(),
    walls:()=>trail.filter(p=>cell(p).firstElementChild?.className=="w"),
  }
}

test("walks to a distant tile in one click, in a straight line",async()=>{
  const g=await play(`
    #######
    #.....#
    #@...A#
    #.....#
    #######`)
  await g.click("A");await g.settle()
  assert.deepEqual(g.trail,[[2,1],[2,2],[2,3],[2,4],[2,5]])
})

test("walks round walls by the shortest way",async()=>{
  const g=await play(`
    #######
    #@.#.A#
    #..#..#
    #.....#
    #######`)
  await g.click("A");await g.settle()
  assert.deepEqual(g.at(),g.where("A"))
  assert.deepEqual(g.walls(),[])
  assert.equal(g.trail.length-1,4)
})

test("prefers an explored route to a shorter unexplored one",async()=>{
  const g=await play(`
    #########
    #@.~~~.A#
    #.#####.#
    #.......#
    #########`)
  await g.click("A");await g.settle()
  assert.deepEqual(g.at(),g.where("A"))
  assert.ok(g.trail.some(([y])=>y==3),"took the explored way round")
})

test("reaches an unexplored tile, re-routing as walls appear",async()=>{
  const g=await play(`
    #########
    #@~~~%~x#
    #~%%~%~~#
    #~%~~%~~#
    #~~~~~~~#
    #########`)
  await g.click("x");await g.settle()
  assert.deepEqual(g.at(),g.where("x"))
  assert.deepEqual(g.walls(),[])
})

test("does not react to an unseen wall before it comes into view",async()=>{
  const[open,walled]=await Promise.all(["~","%"].map(t=>play(`
    #########
    #@~~~${t}~x#
    #~~~~${t}~~#
    #~~~~~~~#
    #########`)))
  for(const g of[open,walled]){await g.click("x");await g.steps(3)}
  assert.deepEqual(walled.trail.slice(0,4),open.trail.slice(0,4))
})

test("stops beside an unexplored tile that turns out to be a wall",async()=>{
  const g=await play(`
    #########
    #@~~~~%##
    #########`)
  await g.click([1,6]);await g.settle()
  assert.deepEqual(g.at(),[1,5])
})

test("walks into a neighbouring visited room",async()=>{
  const g=await play({"0 0":`
    ###########
    #@.........
    ###########`,"0 1":`
    ###########
    ..........#
    #.#######.#
    #........A#
    ###########`})
  await g.click("A");await g.settle()
  assert.deepEqual(g.at(),g.where("A"))
  assert.deepEqual(g.walls(),[])
})

test("walks in over an unsolved door on the far side of a room edge",async()=>{
  const g=await play({"0 0":`
    ###########
    #.A.......o
    ###########`,"0 1":`
    ###########
    ...@......#
    ###########`})
  await g.click("A");await g.settle()
  assert.deepEqual(g.at(),g.where("A"))
  assert.equal(g.dialog(),null)
})

test("walks round a rune lying on the direct line",async()=>{
  const g=await play(`
    #######
    #@.r.A#
    #.....#
    #######`)
  await g.click("A");await g.settle()
  assert.deepEqual(g.at(),g.where("A"))
  assert.equal(g.dialog(),null)
})

test("walks onto a clicked rune and opens its challenge",async()=>{
  const g=await play(`
    #######
    #@...r#
    #######`)
  await g.click("r");await g.settle()
  assert.deepEqual(g.at(),g.where("r"))
  assert.equal(g.dialog(),"ask")
})

test("walks up to a clicked unlocked door and opens its challenge",async()=>{
  const g=await play(`
    #######
    #@...o#
    #######`)
  await g.click("o");await g.settle()
  assert.deepEqual(g.at(),[1,4])
  assert.equal(g.dialog(),"ask")
})

test("walks up to a clicked locked door and shows what it needs",async()=>{
  const g=await play(`
    #######
    #@...L#
    #######`)
  await g.click("L");await g.settle()
  assert.deepEqual(g.at(),[1,4])
  assert.equal(g.dialog(),"msg")
})

test("travels through a clicked portal and stays where it leads",async()=>{
  const g=await play({"0 0":`
    #######
    #@...p#
    #######`,"s0 0":`
    ###########
    #.........#
    #.........#
    #.........#
    #.........#
    #.........#
    ###########`},{unvisited:["s0 0"]})
  await g.click("p");await g.settle()
  assert.deepEqual(g.at(),[5,4])
})

test("stops at a rune that blocks the only route, and stays there once its dialog closes",async()=>{
  const g=await play(`
    ########
    #@..r.A#
    ########`)
  await g.click("A");await g.settle()
  assert.equal(g.dialog(),"ask")
  g.dismiss();await g.settle()
  assert.deepEqual(g.at(),g.where("r"))
})

test("stops at a door that blocks the only route rather than at a rune beside the way",async()=>{
  const g=await play(`
    #########
    #@.r.o.A#
    #...#####
    #########`)
  await g.click("A");await g.settle()
  assert.deepEqual(g.at(),[1,4])
  assert.equal(g.dialog(),"ask")
  assert.ok(!g.trail.some(p=>String(p)==String(g.where("r"))),"kept off the rune")
})

test("a second click sends the hero to the new tile",async()=>{
  const g=await play(`
    #########
    #...@..A#
    #.......#
    #B......#
    #########`)
  await g.click("A");await g.steps(2)
  await g.click("B");await g.settle()
  assert.deepEqual(g.at(),g.where("B"))
})

test("a movement key takes over from a walk",async()=>{
  const g=await play(`
    #########
    #@.....A#
    #.......#
    #########`)
  await g.click("A");await g.steps(2)
  await g.press("ArrowDown");await g.settle()
  assert.deepEqual(g.at(),[2,3])
})

test("space halts a walk",async()=>{
  const g=await play(`
    #########
    #@.....A#
    #########`)
  await g.click("A");await g.steps(2)
  await g.press(" ");await g.settle()
  assert.deepEqual(g.at(),[1,3])
})

test("takes one step towards a clicked wall",async()=>{
  const g=await play(`
    #######
    #@....#
    #######`)
  await g.click([1,6]);await g.settle()
  assert.deepEqual(g.at(),[1,2])
})

test("takes one step towards a click outside the map, ending any walk",async()=>{
  const g=await play(`
    #########
    #@.....A#
    #.......#
    #########`)
  await g.click("A");await g.steps(2)
  await g.clickOutside(0,5);await g.settle()
  assert.deepEqual(g.at(),[2,3])
})

test("crosses into an undiscovered room when the area beyond the edge is clicked",async()=>{
  const g=await play({"0 0":`
    ###########
    #........@.
    ###########`,"0 1":`
    ###########
    ..........#
    ###########`},{unvisited:["0 1"]})
  await g.clickOutside(5,0);await g.settle()
  await g.clickOutside(5,0);await g.settle()
  assert.deepEqual(g.at(),[1,11])
})

test("stops at the edge of a sealed SpellWeaver room",async()=>{
  const g=await play({"s0 1":`
    ###########
    #......@...
    ###########`,"s0 2":`
    ###########
    ...A......#
    ###########`})
  await g.click("A");await g.settle()
  assert.deepEqual(g.at(),[1,21])
  assert.equal(g.dialog(),"msg")
})

test("crosses The Grove as shipped",async()=>{
  const all=Array.from({length:N*N},(_,k)=>Math.floor(k/N)+","+k%N)
  const g=await start({v:2,lv:"",mr:0,mc:0,r:5,c:5,belt:[],doors:{},seen:{"0 0":all},apples:[],atlas:{}},{"r0c0.json":JSON.parse(file("r0c0.json"))})
  await g.click([1,6]);await g.settle()
  assert.deepEqual(g.at(),[1,6])
  assert.deepEqual(g.walls(),[])
  assert.equal(g.dialog(),null)
})
