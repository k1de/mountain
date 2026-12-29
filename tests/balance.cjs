'use strict';
// Reproducible, unassisted 30-day runs. The last seven batches are holdouts.
const fs=require('node:fs'),path=require('node:path'),A=require('node:assert/strict');
const run=require('node:util').promisify(require('node:child_process').execFile);
async function main(){
 const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'mountain-'));
 try{
  const starts=[0,100,200,300,400,500,600,700,800,900],seen=new Set();
  const batches=[];
  for(let i=0;i<starts.length;i+=5)batches.push(...await Promise.all(starts.slice(i,i+5).map(async start=>{
   const out=path.join(dir,start+'.json');
   await run(process.execPath,[path.join(__dirname,'settlement.cjs'),out,'100',String(start)]);
   const {report,samples}=JSON.parse(fs.readFileSync(out));
   A.equal(samples.length,100);
   for(const s of samples){
    A.ok(!seen.has(s.seed));seen.add(s.seed);
    if(s.alive)A.equal(s.minutes,60);
   }
   const causes={};
   for(const s of samples)if(!s.alive)causes[s.reason]=(causes[s.reason]||0)+1;
   A.equal(report.total.stalled,0);
   return {start,n:samples.length,alive:report.alive,before10:samples.filter(s=>s.minutes<10).length,causes};
  })));
  function summary(list){
   const sum=k=>list.reduce((a,b)=>a+b[k],0),n=sum('n'),alive=sum('alive');
   return {n,alive,percent:Math.round(1000*alive/n)/10,before10:sum('before10')};
  }
  const result={seconds:3600,days:30,minResidents:1,assisted:false,batches,calibration:summary(batches.slice(0,3)),holdout:summary(batches.slice(3)),all:summary(batches)};
  console.log(JSON.stringify(result));
  A.ok(result.all.percent>=50&&result.all.percent<=71,'30-day survival outside 50–71%');
  if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
}
main().catch(e=>{console.error(e);process.exitCode=1});
