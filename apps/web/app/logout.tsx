'use client';
import {useRef,useState} from 'react';
import {FiLogOut} from 'react-icons/fi';
export default function Logout({menu=false}:{menu?:boolean}){
 const [error,setError]=useState(''),[busy,setBusy]=useState(false);const running=useRef(false);
 async function logout(){
 if(running.current)return;running.current=true;setBusy(true);setError('');
 const task=async()=>{const res=await fetch('/api/auth/logout',{method:'POST'});if(!res.ok)throw Error();try{localStorage.setItem('mente-session-ended',String(Date.now()));}catch{}window.location.replace('/');};
 try{if(navigator.locks)await navigator.locks.request('mente-session-refresh',task);else await task();}catch{setError('Não foi possível sair. Tente novamente.');setBusy(false);running.current=false;}
 }
 return <><button className={menu?'account-menu-item logout-action':'secondary-button logout-action'} type="button" disabled={busy} onClick={()=>void logout()}><FiLogOut aria-hidden/>{busy?'Saindo…':'Sair da conta'}</button>{error&&<p role="alert" className="error">{error}</p>}</>;
}
