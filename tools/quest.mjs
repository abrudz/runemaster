// Fill Spellweaver doors (l0..l9 = problems 1..10) with APL Quest problems.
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
const quest=async(y,n)=>{
  const t=await src(y,n)
  const title=t.match(/^title: "APL Quest \d+-\d+: (.*)"$/m)[1].replace(/\\"/g,'"')
  const body=t.split(/^# .*$/m)[1].split(/<div class="pdiv">/)[0]   // statement: after heading, before answer box
    .replaceAll("(your_function)","{answer}").replaceAll("your_function","{answer}")
  const tc=JSON.parse(t.match(/testCases=(\{.*\})\s*$/m)[1])
  Object.assign(tc,FIX[`${y}-${n}`])
  const html=marked.parse(body.trim()).replace(/<a href=/g,'<a target="_blank" rel="noopener" href=')
    +`<p class="src">APL Quest ${y}-${n}: <a target="_blank" rel="noopener" href="https://apl.quest/${y}/${n}/">${title}</a> · CC BY-NC-SA 4.0, Dyalog Ltd</p>`
  return{req:"",add:"",free:1,src:`${y}-${n}`,title,html,f:tc.f,...tc.p&&{p:pre(tc.p)},a:one([...tc.a,...tc.b??[]])}   // a+b: engine checks one case list
}
for(const f of readdirSync(D).filter(f=>/^r\d+c\d+\.json$/.test(f))){
  const p=new URL(f,D),j=JSON.parse(readFileSync(p,"utf8"))
  if(!j.year)continue
  for(let n=1;n<=10;n++){const k="l"+(n-1);j[k]={...j[k],...await quest(j.year,n)}}   // keep any hand-set fields (e.g. lore)
  writeFileSync(p,JSON.stringify(j,null,1)+"\n")
  console.log(f,j.year,"✓")
}
