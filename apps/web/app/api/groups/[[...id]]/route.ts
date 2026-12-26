import { NextRequest, NextResponse } from 'next/server';
const uuid='[0-9a-f-]{36}';
const routes:Record<string,RegExp>={
 GET:new RegExp('^(?:|'+uuid+'(?:/(?:invitations|overview|history))?)$','i'),
 POST:new RegExp('^(?:|join|'+uuid+'/(?:invitations|leave|transfer/'+uuid+'))$','i'),
 PUT:new RegExp('^'+uuid+'$','i'),
 DELETE:new RegExp('^'+uuid+'(?:/(?:invitations|members)/'+uuid+')?$','i')
};
async function proxy(req:NextRequest,{params}:{params:Promise<{id?:string[]}>}){
 const {id=[]}=await params;
 if(id.some(part=>! /^[a-z0-9-]+$/i.test(part))||!routes[req.method]?.test(id.join('/')))return new NextResponse(null,{status:404});
 if(req.method!=='GET'&&req.headers.get('origin')!==(process.env.WEB_ORIGIN||new URL(req.url).origin))return new NextResponse(null,{status:403});
 const token=req.cookies.get('mente_session')?.value;
 if(!token)return NextResponse.json({message:'Sessão expirada'},{status:401});
 try{const upstream=await fetch((process.env.API_URL||'http://localhost:3001/api/v1')+'/groups'+(id.length?'/'+id.join('/'):'')+(req.method==='GET'?req.nextUrl.search:''),{method:req.method,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:req.method==='GET'?undefined:await req.text()||undefined,cache:'no-store'});return NextResponse.json(await upstream.json(),{status:upstream.status,headers:{'Cache-Control':'private, no-store'}});}
 catch{return NextResponse.json({message:'Serviço indisponível'},{status:503});}
}
export const GET=proxy;
export const POST=proxy;
export const PUT=proxy;
export const DELETE=proxy;
