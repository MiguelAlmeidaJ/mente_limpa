import { NextRequest, NextResponse } from 'next/server';
const base=()=>process.env.API_URL||'http://localhost:3001/api/v1';
export async function POST(req:NextRequest,{params}:{params:Promise<{action:string}>}){
 const {action}=await params;
 if(!['login','register','logout'].includes(action))return new NextResponse(null,{status:404});
 if(req.headers.get('origin')!==new URL(req.url).origin)return new NextResponse(null,{status:403});
 const token=req.cookies.get('mente_session')?.value;
 try{
 if(action==='logout'){
 if(token){const upstream=await fetch(base()+'/auth/logout',{method:'POST',headers:{Authorization:'Bearer '+token}});if(!upstream.ok&&upstream.status!==401)return NextResponse.json({message:'Não foi possível sair.'},{status:503});}
 const res=NextResponse.json({ok:true});res.cookies.delete('mente_session');return res;
 }
 const upstream=await fetch(base()+'/auth/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:await req.text(),cache:'no-store'});
 if(!upstream.ok)return NextResponse.json({message:'Não foi possível autenticar. Confira os dados.'},{status:upstream.status});
 const {accessToken}=await upstream.json();
 const res=NextResponse.json({ok:true});
 res.cookies.set('mente_session',accessToken,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',maxAge:3600});
 return res;
 }catch{return NextResponse.json({message:'Serviço indisponível.'},{status:503});}
}
