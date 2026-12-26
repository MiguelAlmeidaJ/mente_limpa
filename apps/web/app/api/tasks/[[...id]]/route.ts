import { NextRequest, NextResponse } from 'next/server';
async function proxy(req:NextRequest,{params}:{params:Promise<{id?:string[]}>}){
 const {id=[]}=await params;const uuid=/^[0-9a-f-]{36}$/i;
 const allowed=(req.method==='GET'||req.method==='POST')?id.length===0:req.method==='PATCH'?uuid.test(id[0]||'')&&(id.length===1||id.length===2&&id[1]==='status'):req.method==='DELETE'&&id.length===1&&uuid.test(id[0]);
 if(!allowed)return new NextResponse(null,{status:404});
 if(req.method!=='GET'&&req.headers.get('origin')!==(process.env.WEB_ORIGIN||new URL(req.url).origin))return new NextResponse(null,{status:403});
 const token=req.cookies.get('mente_session')?.value;
 if(!token)return NextResponse.json({message:'Sessão expirada'},{status:401});
 try{const upstream=await fetch((process.env.API_URL||'http://localhost:3001/api/v1')+'/tasks'+(id.length?'/'+id.join('/'):''),{method:req.method,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:req.method==='GET'?undefined:await req.text()||undefined,cache:'no-store'});return NextResponse.json(await upstream.json(),{status:upstream.status});}
 catch{return NextResponse.json({message:'Serviço indisponível'},{status:503});}
}
export const GET=proxy;
export const POST=proxy;
export const PATCH=proxy;
export const DELETE=proxy;
