import { NextRequest, NextResponse } from 'next/server';
async function proxy(req:NextRequest,{params}:{params:Promise<{id?:string[]}>}){
 const {id=[]}=await params;const uuid=/^[0-9a-f-]{36}$/i;
 const parent=uuid.test(id[0]||'');const sub=parent&&id.length===3&&id[1]==='subtasks'&&uuid.test(id[2]);
 const allowed=req.method==='GET'?id.length===0:req.method==='POST'?id.length===0||parent&&id.length===2&&id[1]==='subtasks':req.method==='PATCH'?parent&&(id.length===1||id.length===2&&id[1]==='status'||sub):req.method==='DELETE'&&(parent&&id.length===1||sub);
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
