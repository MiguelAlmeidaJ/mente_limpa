'use client';
import {useRef,useState,useCallback,useId,useEffect} from 'react';
import {FiChevronDown,FiSettings,FiUser,FiShield,FiCheckCircle} from 'react-icons/fi';
import {Avatar} from './identity-panel';
import ThemeControl from './theme';
import Logout from './logout';
import {useDismiss} from './use-dismiss';
export default function ProfileMenu({name,email,verified,onSettings,onSocial}:{name:string;email:string;verified:boolean;onSettings:()=>void;onSocial:()=>void}){
 const [open,setOpen]=useState(false);const root=useRef<HTMLDivElement>(null);const id=useId();const close=useCallback(()=>setOpen(false),[]);useDismiss(open,root,close);
 const [identity,setIdentity]=useState<{name:string;avatar:string|null}|null>(null);
 useEffect(()=>{let active=true;const refresh=()=>{fetch('/api/social/me',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(v=>{if(active&&v)setIdentity(v);}).catch(()=>{});};refresh();window.addEventListener('mente-profile-changed',refresh);return()=>{active=false;window.removeEventListener('mente-profile-changed',refresh);};},[]);
 const displayName=identity?.name||name;
 return <div className="profile-anchor" ref={root}><button className="profile-trigger" type="button" aria-label="Menu da conta" aria-expanded={open} aria-controls={id} onClick={()=>setOpen(v=>!v)}><Avatar name={displayName} avatar={identity?.avatar}/><span className="profile-trigger-name">{displayName.split(' ')[0]}</span><FiChevronDown className="profile-chevron" aria-hidden/></button>{open&&<section id={id} className="account-menu" aria-label="Menu da conta"><div className="account-identity"><strong>{displayName}</strong><span>{email}</span><span className="account-verification">{verified?<FiCheckCircle aria-hidden/>:<FiShield aria-hidden/>}{verified?'E-mail verificado':'Verificação pendente'}</span></div><div className="account-menu-group"><button className="account-menu-item" onClick={()=>{close();onSocial();}}><FiUser aria-hidden/> Perfil social</button><button className="account-menu-item" onClick={()=>{close();onSettings();}}><FiSettings aria-hidden/> Configurações</button></div><div className="account-menu-group appearance-row"><span>Aparência</span><ThemeControl/></div><div className="account-menu-group"><Logout menu/></div></section>}</div>;
}
