// Private, offline CLI. Never contact analytics vendors or publish changes.
import {readFileSync} from 'node:fs'
const [mode,file]=process.argv.slice(2)
if(mode==='snippet'&&/^[0-9a-f]{16}$/.test(file)){
 console.log('<script defer src="https://pan-growth.pinpong411.workers.dev/sdk.js" data-site="'+file+'" referrerpolicy="no-referrer"></script>')
}else if(mode==='cmo'&&file){
 const d=JSON.parse(readFileSync(file,'utf8'))
 if(d.demo!==false||!Array.isArray(d.daily)||!Array.isArray(d.sites))throw Error('Use a real Pan Growth dashboard JSON export.')
 const analysis=d.sites.map(({id,host,profile,cohorts})=>{
   const rows=d.daily.filter(x=>x.site===id)
   const steps=['visits','engage','activated','intent','converted']
   const totals=Object.fromEntries([...steps,'signup','pay','cents'].map(k=>[k,rows.reduce((sum,r)=>{
     if(!Number.isSafeInteger(r[k])||r[k]<0)throw Error('Invalid metric')
     return sum+r[k]
   },0)]))
   if(profile&&Array.isArray(cohorts)){
     const count=key=>cohorts.reduce((total,row)=>{
       if(!Number.isSafeInteger(row[key])||row[key]<0)throw Error('Invalid cohort')
       return total+row[key]
     },0)
     const funnels=profile.funnels.map((f,i)=>{
       const counts=f.steps.map((_,j)=>count('f'+i+'s'+j))
       const gaps=f.steps.slice(1).map((to,j)=>({from:f.steps[j],to,lost:counts[j]-counts[j+1]}))
       if(gaps.some(g=>g.lost<0))throw Error('Invalid cohort')
       const gap=gaps.sort((a,b)=>b.lost-a.lost)[0]
       return {...f,counts,largestLoss:counts[0]>=100&&gap?.lost>0?gap:null}
     })
     return {host,goal:profile.goal,metric:profile.metric,goalSessions:count('goal'),funnels,totals}
   }
   const gaps=steps.slice(1).map((k,i)=>({from:steps[i],to:k,lost:totals[steps[i]]-totals[k]}))
   if(gaps.some(g=>g.lost<0))throw Error('Invalid cohort')
   const gap=gaps.sort((a,b)=>b.lost-a.lost)[0]
   return {host,totals,paidRate:totals.visits?totals.pay/totals.visits:null,
     status:totals.visits<100?'insufficient_sample':'review',
     largestLoss:totals.visits>=100&&gap.lost>0?gap:null}
 })
 console.log(JSON.stringify({days:d.days,analysis},null,2))
}else{
 console.error('pnpm growth cmo <dashboard-export.json> | pnpm growth snippet <site-id>')
 process.exitCode=1
}
