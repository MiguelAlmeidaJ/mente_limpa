import { NextRequest,NextResponse } from 'next/server';
const uuid='[0-9a-f-]{36}';
const routes:Record<string,RegExp>={GET:new RegExp('^(me|people|thoughts|people/'+uuid+'(/connections)?),POST:/^thoughts$/,PUT:new RegExp('^(me|identity|following/'+uuid+'|thoughts/'+uuid+'/like)$'),DELETE:new RegExp('^(followers/'+uuid+'|following/'+uuid+'|thoughts/'+uuid+'(/like)?)$')};
async function proxy(req:NextRequest,{params}:{params:Promise<{path:string[]}>}){
 const {path}=await params;const resource=path.join('/');
 if(path.some(p=>! /^[a-z0-9-]+$/.test(p))||!routes[req.method]?.test(resource))return NextResponse.json({message:'Rota inválida'},{status:404});
 if(req.method!=='GET'&&req.headers.get('origin')!==(process.env.WEB_ORIGIN||new URL(req.url).origin))return NextResponse.json({message:'Origem inválida'},{status:403});
 const token=req.cookies.get('mente_session')?.value;if(!token)return NextResponse.json({message:'Sessão expirada'},{status:401});
 try{const url=(process.env.API_URL||'http://localhost:3001/api/v1')+'/social/'+resource+(req.method==='GET'?req.nextUrl.search:'');
 const r=await fetch(url,{method:req.method,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:req.method==='GET'?undefined:await req.text()||undefined,cache:'no-store'});
 return NextResponse.json(await r.json(),{status:r.status});}catch{return NextResponse.json({message:'Serviço indisponível'},{status:503});}
}
export const GET=proxy;export const POST=proxy;export const PUT=proxy;export const DELETE=proxy;
),POST:/^thoughts$/,PUT:new RegExp('^(me|following/'+uuid+'|thoughts/'+uuid+'/like)$'),DELETE:new RegExp('^(following/'+uuid+'|thoughts/'+uuid+'(/like)?)$')};
async function proxy(req:NextRequest,{params}:{params:Promise<{path:string[]}>}){
 const {path}=await params;const resource=path.join('/');
 if(path.some(p=>! /^[a-z0-9-]+$/.test(p))||!routes[req.method]?.test(resource))return NextResponse.json({message:'Rota inválida'},{status:404});
 if(req.method!=='GET'&&req.headers.get('origin')!==(process.env.WEB_ORIGIN||new URL(req.url).origin))return NextResponse.json({message:'Origem inválida'},{status:403});
 const token=req.cookies.get('mente_session')?.value;if(!token)return NextResponse.json({message:'Sessão expirada'},{status:401});
 try{const url=(process.env.API_URL||'http://localhost:3001/api/v1')+'/social/'+resource+(req.method==='GET'?req.nextUrl.search:'');
 const r=await fetch(url,{method:req.method,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:req.method==='GET'?undefined:await req.text()||undefined,cache:'no-store'});
 return NextResponse.json(await r.json(),{status:r.status});}catch{return NextResponse.json({message:'Serviço indisponível'},{status:503});}
}
export const GET=proxy;export const POST=proxy;export const PUT=proxy;export const DELETE=proxy;
