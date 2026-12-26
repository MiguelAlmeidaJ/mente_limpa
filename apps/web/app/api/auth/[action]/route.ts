import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
const base=()=>process.env.API_URL||'http://localhost:3001/api/v1';
const options={httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax' as const,path:'/'};
function clear(res:NextResponse){res.cookies.delete('mente_session');res.cookies.delete('mente_refresh');return res;}
export async function POST(req:NextRequest,{params}:{params:Promise<{action:string}>}){
 const {action}=await params;
 if(!['login','register','logout','refresh','forgot-password','validate-reset','reset-password','verify-email','resend-verification','change-password','mfa-setup','mfa-enable','mfa-disable'].includes(action))return new NextResponse(null,{status:404});
 const origin=req.headers.get('origin');
 const expected=process.env.WEB_ORIGIN;
 if(!origin||origin!==(expected||new URL(req.url).origin))return new NextResponse(null,{status:403});
 const token=req.cookies.get('mente_session')?.value;
 const refreshToken=req.cookies.get('mente_refresh')?.value;
 try{
 if(['forgot-password','validate-reset','reset-password','verify-email','resend-verification','change-password'].includes(action)){
 const upstream=await fetch(base()+'/auth/'+action,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:await req.text(),cache:'no-store'});
 const res=NextResponse.json(upstream.ok?{ok:true}:{message:'Não foi possível concluir a solicitação.'},{status:upstream.status});
 return upstream.ok&&['change-password','reset-password'].includes(action)?clear(res):res;
 }
 if(['mfa-setup','mfa-enable','mfa-disable'].includes(action)){
 if(!token)return NextResponse.json({message:'Sessão expirada'},{status:401});
 const upstream=await fetch(base()+'/auth/'+action,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:await req.text(),cache:'no-store'});
 const res=NextResponse.json(upstream.ok?await upstream.json():{message:'Não foi possível concluir. Confira a senha e o código.'},{status:upstream.status,headers:{'Cache-Control':'private, no-store'}});
 return upstream.ok&&action!=='mfa-setup'?clear(res):res;
 }
 if(action==='logout'){
 if(refreshToken){const upstream=await fetch(base()+'/auth/revoke',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({refreshToken})});if(!upstream.ok)return NextResponse.json({message:'Não foi possível sair.'},{status:503});}
 else if(token){const upstream=await fetch(base()+'/auth/logout',{method:'POST',headers:{Authorization:'Bearer '+token}});if(!upstream.ok&&upstream.status!==401)return NextResponse.json({message:'Não foi possível sair.'},{status:503});}
 return clear(NextResponse.json({ok:true}));
 }
 if(action==='refresh'&&!refreshToken)return clear(NextResponse.json({message:'Sessão expirada.'},{status:401}));
 const upstream=await fetch(base()+'/auth/'+action,{method:'POST',headers:{'Content-Type':'application/json','User-Agent':(req.headers.get('user-agent')||'').slice(0,300)},body:action==='refresh'?JSON.stringify({refreshToken}):await req.text(),cache:'no-store'});
 if(!upstream.ok){const error=await upstream.json().catch(()=>null);return NextResponse.json({message:'Não foi possível autenticar. Confira os dados.',mfaRequired:action==='login'&&error?.message==='MFA_REQUIRED'},{status:upstream.status});}
 const data=z.object({accessToken:z.string(),refreshToken:z.string()}).parse(await upstream.json());
 const res=NextResponse.json({ok:true});
 res.cookies.set('mente_session',data.accessToken,{...options,maxAge:900});
 res.cookies.set('mente_refresh',data.refreshToken,{...options,maxAge:604800});
 return res;
 }catch{return NextResponse.json({message:'Serviço indisponível.'},{status:503});}
}
