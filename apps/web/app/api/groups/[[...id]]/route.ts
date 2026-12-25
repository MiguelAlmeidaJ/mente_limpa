import { NextRequest, NextResponse } from 'next/server';
async function proxy(req:NextRequest,{params}:{params:Promise<{id?:string[]}>}){
 const {id=[]}=await params;
 if(id.length>1||(id.length===1&&!/^[0-9a-f-]{36}$/i.test(id[0])))return new NextResponse(null,{status:404});
 if((req.method==='POST'&&id.length)||(req.method==='PUT'&&!id.length))return new NextResponse(null,{status:405});
 if(req.method!=='GET'&&req.headers.get('origin')!==(process.env.WEB_ORIGIN||new URL(req.url).origin))return new NextResponse(null,{status:403});
 const token=req.cookies.get('mente_session')?.value;
 if(!token)return NextResponse.json({message:'Sessão expirada'},{status:401});
 try{const upstream=await fetch((process.env.API_URL||'http://localhost:3001/api/v1')+'/groups'+(id.length?'/'+id[0]:''),{method:req.method,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:req.method==='GET'?undefined:await req.text(),cache:'no-store'});return NextResponse.json(await upstream.json(),{status:upstream.status});}
 catch{return NextResponse.json({message:'Serviço indisponível'},{status:503});}
}
export const GET=proxy;
export const POST=proxy;
export const PUT=proxy;
