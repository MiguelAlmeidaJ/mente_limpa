import { NextRequest,NextResponse } from 'next/server';
async function proxy(req:NextRequest,{params}:{params:Promise<{id?:string[]}>}){
 const {id=[]}=await params;
 const allowed=req.method==='GET'||req.method==='POST'?id.length===0:id.length===1&&/^[0-9a-f-]{36}$/i.test(id[0]);
 if(!allowed)return new NextResponse(null,{status:404});
 if(req.method!=='GET'&&req.headers.get('origin')!==(process.env.WEB_ORIGIN||new URL(req.url).origin))return new NextResponse(null,{status:403});
 const token=req.cookies.get('mente_session')?.value;if(!token)return NextResponse.json({message:'Sessão expirada'},{status:401});
 try{const url=(process.env.API_URL||'http://localhost:3001/api/v1')+'/events'+(id.length?'/'+id[0]:'')+(req.method==='GET'?req.nextUrl.search:'');
 const r=await fetch(url,{method:req.method,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:req.method==='GET'?undefined:await req.text()||undefined,cache:'no-store'});
 return NextResponse.json(await r.json(),{status:r.status});}catch{return NextResponse.json({message:'Serviço indisponível'},{status:503});}
}
export const GET=proxy;export const POST=proxy;export const PUT=proxy;export const DELETE=proxy;
