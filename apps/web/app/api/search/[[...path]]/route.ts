import {NextRequest,NextResponse} from 'next/server';
export async function GET(req:NextRequest,{params}:{params:Promise<{path?:string[]}>}){
 const {path=[]}=await params;const resource=path.join('/');
 if(path.length&&!(path.length===2&&/^(tasks|events|groups|thoughts|people)\/[0-9a-f-]{36}$/i.test(resource)))return NextResponse.json({message:'Rota inválida'},{status:404});
 const token=req.cookies.get('mente_session')?.value;if(!token)return NextResponse.json({message:'Sessão expirada'},{status:401});
 try{const r=await fetch((process.env.API_URL||'http://localhost:3001/api/v1')+'/search'+(resource?'/'+resource:'')+req.nextUrl.search,{headers:{Authorization:'Bearer '+token},cache:'no-store'});return NextResponse.json(await r.json(),{status:r.status,headers:{'Cache-Control':'private, no-store'}});}catch{return NextResponse.json({message:'Serviço indisponível'},{status:503});}
}
