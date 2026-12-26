import { NextRequest,NextResponse } from 'next/server';
async function proxy(req:NextRequest,{params}:{params:Promise<{path?:string[]}>}){
 const {path=[]}=await params;const resource=path.join('/');
 const allowed=req.method==='GET'?resource===''||resource==='preferences':req.method==='PUT'&&(/^(preferences|read-all|[0-9a-f-]{36}\/read)$/.test(resource));
 if(!allowed)return NextResponse.json({message:'Rota inválida'},{status:404});
 if(req.method!=='GET'&&req.headers.get('origin')!==(process.env.WEB_ORIGIN||new URL(req.url).origin))return NextResponse.json({message:'Origem inválida'},{status:403});
 const token=req.cookies.get('mente_session')?.value;if(!token)return NextResponse.json({message:'Sessão expirada'},{status:401});
 try{const r=await fetch((process.env.API_URL||'http://localhost:3001/api/v1')+'/notifications'+(resource?'/'+resource:''),{method:req.method,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:req.method==='GET'?undefined:await req.text()||undefined,cache:'no-store'});return NextResponse.json(await r.json(),{status:r.status});}catch{return NextResponse.json({message:'Serviço indisponível'},{status:503});}
}
export const GET=proxy;export const PUT=proxy;
