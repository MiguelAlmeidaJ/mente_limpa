'use client';
import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Brand from './brand';
import ThemeControl from './theme';
export default function AuthForm(){
 const [register,setRegister]=useState(false),[error,setError]=useState(''),[busy,setBusy]=useState(false),[mfa,setMfa]=useState(false);
 const router=useRouter();
 async function submit(e:FormEvent<HTMLFormElement>){
 e.preventDefault();setBusy(true);setError('');
 const data=Object.fromEntries(new FormData(e.currentTarget));
 try{const res=await fetch('/api/auth/'+(register?'register':'login'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
 if(!res.ok){const result=await res.json();if(result.mfaRequired){setMfa(true);setError('Informe o código do autenticador ou de recuperação.');}else setError(result.message||'Falha na autenticação.');return;}router.refresh();
 }catch{setError('Falha de conexão.');}finally{setBusy(false);}
 }
 return <section className="auth auth-login"><div className="auth-top"><Brand/><ThemeControl/></div><div className="auth-body"><h1>{register?'Criar conta':'Bem-vindo de volta'}</h1><form onSubmit={submit}>{register&&<label>Nome<input name="name" required minLength={2} maxLength={100}/></label>}<label>E-mail<input name="email" type="email" required autoComplete="email"/></label><label>Senha<input name="password" type="password" minLength={12} maxLength={128} required autoComplete={register?'new-password':'current-password'}/></label>{!register&&mfa&&<label>Código de segurança<input name="code" required autoComplete="one-time-code" maxLength={40}/></label>}{error&&<p role="alert" className="error">{error}</p>}<button disabled={busy}>{register?'Cadastrar':'Entrar'}</button></form>{!register&&<p><Link href="/forgot-password">Esqueci minha senha</Link></p>}<p className="auth-switch"><button className="text-button" type="button" onClick={()=>{setRegister(!register);setMfa(false);setError('');}}>{register?'Já tenho conta':'Criar uma conta'}</button></p></div></section>;
}
