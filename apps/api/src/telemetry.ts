import {performance} from 'node:perf_hooks';
import type {Request,Response,NextFunction} from 'express';
const started=Date.now(),bounds=[5,10,25,50,100,250,500,1000,2500,5000];
const counts=Array(bounds.length+1).fill(0) as number[];
let total=0,errors=0,clientErrors=0,sum=0,inFlight=0,aborted=0;
export function telemetry(_req:Request,res:Response,next:NextFunction){
 const start=performance.now();inFlight++;let done=false;
 const record=(finished:boolean)=>{if(done)return;done=true;inFlight--;if(!finished){aborted++;return;}const ms=performance.now()-start;total++;sum+=ms;if(res.statusCode>=500)errors++;else if(res.statusCode>=400)clientErrors++;const i=bounds.findIndex(b=>ms<=b);counts[i<0?bounds.length:i]++;};
 res.once('finish',()=>record(true));res.once('close',()=>record(res.writableFinished));next();
}
export function snapshot(){const percentile=(p:number)=>{if(!total)return null;let n=0;for(let i=0;i<counts.length;i++){n+=counts[i];if(n>=Math.ceil(total*p))return bounds[i]??null;}return null;};return {uptimeSeconds:Math.floor((Date.now()-started)/1000),requests:total,serverErrors:errors,clientErrors,aborted,inFlight,averageMs:total?Math.round(sum/total*100)/100:null,p95UpperMs:percentile(.95),p95AboveMax:total>0&&percentile(.95)===null,memoryRssBytes:process.memoryUsage().rss};}
