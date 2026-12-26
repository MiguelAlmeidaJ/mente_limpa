import {NextRequest,NextResponse} from 'next/server';
async function proxy(req:NextRequest,{params}:{params:Promise<{path:string[]}>}){
 const {path}=await params;const route=path.join('/');
 if(!(req.method==='GET'?/^(overview|users|reports|audit|health|metrics)$/.test(route):req.method==='PATCH'&&/^(users|reports)\/[0-9a-f-]{36}$/.test(route)))return NextResponse.json({message:'Rota inválida'},{status:404});
 if(req.method==='PATCH'&&req.headers.get('origin')!==(process.env.WEB_ORIGIN||new URL(req.url).origin))return NextResponse.json({message:'Origem inválida'},{status:403});
 const token=req.cookies.get('mente_session')?.value;if(!token)return NextResponse.json({message:'Sessão expirada'},{status:401});
 try{const r=await fetch((process.env.API_URL||'http://localhost:3001/api/v1')+'/admin/'+route+req.nextUrl.search,{method:req.method,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:req.method==='PATCH'?await req.text():undefined,cache:'no-store'});return NextResponse.json(await r.json(),{status:r.status,headers:{'Cache-Control':'private, no-store'}});}catch{return NextResponse.json({message:'Serviço indisponível'},{status:503});}
}
export const GET=proxy;export const PATCH=proxy;
