const {chromium}=require('playwright');
const P=require('node:path');
module.exports=async(fn,config={})=>{
require('node:fs').mkdirSync('checks',{recursive:true});
const b=await chromium.launch({executablePath:process.env.CHROME||undefined,headless:true,args:['--disable-background-networking','--no-default-browser-check','--disable-sync','--disable-component-update']})
try{let p=await b.newPage({viewport:{width:1280,height:720},locale:'ru-RU',...config});p.on('pageerror',e=>console.log('error',e.message));p.on('console',m=>{if(m.type()==='error')console.log(m.text())});
await p.route(/^https?:/,route=>route.abort());await fn(p,P.resolve(__dirname,'..'))}finally{await b.close()}
}
