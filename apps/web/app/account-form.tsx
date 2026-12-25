'use client';
import { useState, useEffect, type FormEvent } from 'react';
import Link from 'next/link';
import ThemeControl from './theme';
import { useRouter } from 'next/navigation';
type Mode='forgot-password'|'reset-password'|'verify-email'|'change-password'|'resend-verification';
export default function AccountForm({mode}:{mode:Mode}){
 const [token,setToken]=useState(''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false),[done,setDone]=useState(false);
 const router=useRouter();
 const [validation,setValidation]=useState<'pending'|'valid'|'invalid'|'error'>('pending');
 useEffect(()=>{
 const value=new URLSearchParams(window.location.hash.slice(1)).get('token')||'';
 setToken(value);
 if(mode!=='reset-password')return;
 if(!/^[a-f0-9]{64}$/.test(value)){setValidation('invalid');return;}
 let active=true;
 fetch('/api/auth/validate-reset',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:value}),cache:'no-store'}).then(res=>{if(active)setValidation(res.ok?'valid':res.status===400?'invalid':'error');}).catch(()=>{if(active)setValidation('error');});
 return()=>{active=false;};
 },[mode]);
 async function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault();setBusy(true);setMessage('');
  const data=Object.fromEntries(new FormData(e.currentTarget));
  try{
   const res=await fetch('/api/auth/'+mode,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,...(['reset-password','verify-email'].includes(mode)?{token}:{})})});
   if(!res.ok){if(mode==='reset-password'&&res.status===400)setValidation('invalid');setMessage('Não foi possível concluir. Confira os dados ou solicite outro link.');return;}
   if(mode==='reset-password'||mode==='verify-email'){window.history.replaceState(null,'',window.location.pathname);setToken('');}
   setDone(true);setMessage(mode==='forgot-password'||mode==='resend-verification'?'Se a conta estiver elegível, enviaremos um e-mail.':'Operação concluída.');
   if(mode==='change-password')router.refresh();
  }catch{setMessage('Falha de conexão. Tente novamente.');}finally{setBusy(false);}
 }
 const titles={ 'forgot-password':'Recuperar senha','reset-password':'Nova senha','verify-email':'Confirmar e-mail','change-password':'Alterar senha','resend-verification':'Reenviar confirmação'};
 return <section className="card">{['forgot-password','reset-password','verify-email'].includes(mode)&&<div className="account-theme"><ThemeControl/></div>}<h2>{titles[mode]}</h2>{mode==='reset-password'&&!done&&validation!=='valid'&&<p role="status">{validation==='pending'?'Verificando link…':validation==='invalid'?'Este link já foi utilizado, é inválido ou expirou. Solicite outro.':'Não foi possível verificar o link. Atualize a página.'}</p>}{mode==='reset-password'&&validation==='invalid'&&<p><Link href="/forgot-password">Solicitar novo link</Link></p>}{!done&&(mode!=='reset-password'||validation==='valid')&&<form onSubmit={submit}>
 {mode==='forgot-password'&&<label>E-mail<input type="email" name="email" required autoComplete="email"/></label>}
 {mode==='change-password'&&<label>Senha atual<input type="password" name="currentPassword" required autoComplete="current-password" minLength={12}/></label>}
 {['reset-password','change-password'].includes(mode)&&<label>Nova senha<input type="password" name="password" required minLength={12} maxLength={128} autoComplete="new-password"/></label>}
 <button disabled={busy||(['reset-password','verify-email'].includes(mode)&&!token)}>{busy?'Processando…':'Confirmar'}</button>
 </form>}{message&&<p role="status">{message}</p>}{['forgot-password','reset-password','verify-email'].includes(mode)&&<Link href="/">Voltar ao início</Link>}</section>;
}
