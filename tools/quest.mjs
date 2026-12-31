// Fill Spellweaver doors with APL Quest problems: room "problem":n holds problem n of every year (l0..l9,lA = 2013..2023).
// Usage: cd tools && npm i && node quest.mjs [cacheDir]
// Source: github.com/Dyalog/apl.quest docs/{year}/{n}.md — CC BY-NC-SA 4.0, Dyalog Ltd.
import{readFileSync,writeFileSync,readdirSync,existsSync,mkdirSync}from"node:fs"
import{marked}from"marked"
const D=new URL("../spellweaver/",import.meta.url),cache=process.argv[2]
const src=async(y,n)=>{                               // raw page markdown (cached if a dir is given)
  const f=cache&&`${cache}/${y}-${n}.md`
  if(f&&existsSync(f))return readFileSync(f,"utf8")
  const r=await fetch(`https://raw.githubusercontent.com/Dyalog/apl.quest/main/docs/${y}/${n}.md`)
  if(!r.ok)throw Error(`${y}-${n}: HTTP ${r.status}`)
  const t=await r.text();if(f){mkdirSync(cache,{recursive:true});writeFileSync(f,t)}
  return t}
const FIX={"2019-7":{p:"⎕FMT↑⍣≡"}}                     // TryAPL rejects ⎕R with ⍠ options (Invalid input source)
const pre=p=>p&&`{0::⍵ ⋄ (${p.replaceAll("819⌶","(¯1⎕C)")}) ⍵}`   // as apl.quest's dyalog-run.js: error → identity; TryAPL bans 819⌶
const one=a=>a.every(x=>Array.isArray(x)&&x.length==1)?a.map(([x])=>x):a   // [["⍳9"],…] is monadic, not dyadic
const SPELL=[                                          // Spellweaver voice: the player weaves spells, not writes functions
  [/\b([Ww])rite a (monadic |dyadic )?function\b/g,(_,w,k="")=>`${w=="W"?"W":"w"}eave a ${k}spell`],
  [/\bimplement a function\b/g,"weave a spell"],
  [/\byour function\b/g,"your spell"],
  [/\bThe function (should|must)\b/g,"The spell $1"],
  [/\bapplying the function\b/g,"applying the spell"]]    // built-in hints ("the rotate function ⌽") stay: those are runes
const voice=h=>h.split(/(<pre>[\s\S]*?<\/pre>|<code>[\s\S]*?<\/code>|<[^>]*>)/).map((t,k)=>k%2?t:SPELL.reduce((t,[a,b])=>t.replace(a,b),t)).join``   // prose only, never code/tags
const quest=async(y,n)=>{
  const t=await src(y,n)
  const title=t.match(/^title: "APL Quest \d+-\d+: (.*)"$/m)[1].replace(/\\"/g,'"')
  const body=t.split(/^# .*$/m)[1].split(/<div class="pdiv">/)[0]   // statement: after heading, before answer box
    .replaceAll("(your_function)","{answer}").replaceAll("your_function","{answer}")
  const tc=JSON.parse(t.match(/testCases=(\{.*\})\s*$/m)[1])
  Object.assign(tc,FIX[`${y}-${n}`])
  const html=voice(marked.parse(body.trim())).replace(/<a href=/g,'<a target="_blank" rel="noopener" href=')
    +`<p class="src">APL Quest ${y}-${n}: <a target="_blank" rel="noopener" href="https://apl.quest/${y}/${n}/">${title}</a> · CC BY-NC-SA 4.0, Dyalog Ltd</p>`
  return{req:"",add:"",free:1,src:`${y}-${n}`,title,html,f:tc.f,...tc.p&&{p:pre(tc.p)},a:one([...tc.a,...tc.b??[]])}   // a+b: engine checks one case list
}
for(const f of readdirSync(D).filter(f=>/^r\d+c\d+\.json$/.test(f))){
  const p=new URL(f,D),j=JSON.parse(readFileSync(p,"utf8"))
  if(!j.problem)continue
  for(let y=2013;y<=2023;y++){const k="l"+"0123456789A"[y-2013];j[k]={...j[k],...await quest(y,j.problem)}}   // keep any hand-set fields (e.g. lore)
  writeFileSync(p,JSON.stringify(j,null,1)+"\n")
  console.log(f,j.problem,"✓")
}
