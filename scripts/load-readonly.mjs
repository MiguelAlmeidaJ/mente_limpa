// Local development only. Read-only benchmark; no credentials or bodies logged.
import {performance} from 'node:perf_hooks';
const base=process.env.LOAD_URL||'http://localhost:3001/api/v1/auth/me';
const url=new URL(base);if(!['localhost','127.0.0.1','[::1]'].includes(url.hostname))throw Error('Only loopback targets are allowed');
const n=Math.min(50,Math.max(1,Number(process.env.LOAD_COUNT)||30)),concurrency=3,token=process.env.LOAD_TOKEN;
let next=0;const results=[];await Promise.all(Array.from({length:concurrency},async()=>{while(next<n){next++;const start=performance.now();try{const r=await fetch(url,{headers:token?{Authorization:'Bearer '+token}:{},signal:AbortSignal.timeout(5000),redirect:'error'});await r.arrayBuffer();results.push({status:r.status,ms:performance.now()-start});}catch{results.push({status:0,ms:performance.now()-start});}}}));const times=results.map(r=>r.ms).sort((a,b)=>a-b);const statuses={};for(const r of results)statuses[r.status]=(statuses[r.status]||0)+1;console.log(JSON.stringify({requests:results.length,statuses,averageMs:Math.round(times.reduce((a,b)=>a+b,0)/times.length),p95Ms:Math.round(times[Math.ceil(times.length*.95)-1])},null,2));
