'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import AuthForm from './auth-form';
let pending:Promise<number>|null=null;
function renew(){
 if(!pending)pending=fetch('/api/auth/refresh',{method:'POST'}).then(r=>r.status).catch(()=>503).finally(()=>{pending=null;});
 return pending;
}
export default function SessionRenewal({background=false}:{background?:boolean}){
 const router=useRouter();
 const [status,setStatus]=useState(0);
 useEffect(()=>{
  let active=true;
  const ended=(e:StorageEvent)=>{if(e.key==='mente-session-ended'){active=false;window.location.replace('/');}};
  window.addEventListener('storage',ended);
  const run=async()=>{
   const task=async()=>{if(!active)return;const result=await renew();if(!active)return;if(result===200){if(!background)router.refresh();}else if(result===401&&background)router.refresh();else setStatus(result);};
   if(navigator.locks)await navigator.locks.request('mente-session-refresh',task);else await task();
  };
  if(!background)void run();
  const timer=background?window.setInterval(()=>void run(),10*60*1000):undefined;
  return()=>{active=false;window.removeEventListener('storage',ended);if(timer!==undefined)window.clearInterval(timer);};
 },[router,background]);
 if(background)return null;
 if(status===401)return <AuthForm/>;
 if(status)return <section className="card"><p>Não foi possível renovar a sessão.</p><button onClick={()=>window.location.reload()}>Tentar novamente</button></section>;
 return <p role="status">Restaurando sua sessão…</p>;
}
