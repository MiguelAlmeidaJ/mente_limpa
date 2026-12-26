'use client';
import {createContext,useContext,useState,useRef,useEffect,useCallback,useId,type ReactNode} from 'react';
import {FiCheckCircle,FiAlertCircle,FiX} from 'react-icons/fi';
type Toast={id:number;message:string;kind:'success'|'error'};
type ConfirmOptions={title:string;description:string;action?:string;danger?:boolean};
type Feedback={toast:(message:string,kind?:Toast['kind'])=>void;confirm:(options:ConfirmOptions)=>Promise<boolean>};
const Context=createContext<Feedback|null>(null);
export function useFeedback(){const value=useContext(Context);if(!value)throw Error('FeedbackProvider ausente');return value;}
export function FeedbackProvider({children}:{children:ReactNode}){
 const [toasts,setToasts]=useState<Toast[]>([]),[confirmation,setConfirmation]=useState<ConfirmOptions|null>(null);
 const sequence=useRef(0),timers=useRef(new Map<number,ReturnType<typeof setTimeout>>()),resolver=useRef<((v:boolean)=>void)|null>(null);
 const dismiss=useCallback((id:number)=>{clearTimeout(timers.current.get(id));timers.current.delete(id);setToasts(old=>old.filter(t=>t.id!==id));},[]);
 const toast=useCallback((message:string,kind:Toast['kind']='success')=>{const id=++sequence.current;setToasts(old=>[...old,{id,message,kind}].slice(-4));timers.current.set(id,setTimeout(()=>dismiss(id),kind==='error'?9000:4500));},[dismiss]);
 const finish=useCallback((result:boolean)=>{const resolve=resolver.current;resolver.current=null;setConfirmation(null);resolve?.(result);},[]);
 const confirm=useCallback((options:ConfirmOptions)=>new Promise<boolean>(resolve=>{if(resolver.current){resolve(false);return;}resolver.current=resolve;setConfirmation(options);}),[]);
 useEffect(()=>{const current=timers.current;return()=>{current.forEach(clearTimeout);current.clear();resolver.current?.(false);resolver.current=null;};},[]);
 return <Context.Provider value={{toast,confirm}}>{children}<div className="toast-stack" aria-label="Mensagens do sistema">{toasts.map(t=><div key={t.id} className={'toast toast-'+t.kind}><span className="toast-icon">{t.kind==='success'?<FiCheckCircle aria-hidden/>:<FiAlertCircle aria-hidden/>}</span><span role={t.kind==='error'?'alert':'status'}>{t.message}</span><button type="button" className="icon-button" aria-label="Dispensar mensagem" onClick={()=>dismiss(t.id)}><FiX aria-hidden/></button></div>)}</div>{confirmation&&<Modal title={confirmation.title} onClose={()=>finish(false)} compact><p className="muted">{confirmation.description}</p><div className="modal-actions"><button type="button" className="secondary-button" autoFocus onClick={()=>finish(false)}>Cancelar</button><button type="button" className={confirmation.danger?'destructive-button':''} onClick={()=>finish(true)}>{confirmation.action||'Confirmar'}</button></div></Modal>}</Context.Provider>;
}
export function Modal({title,children,onClose,busy=false,compact=false}:{title:string;children:ReactNode;onClose:()=>void;busy?:boolean;compact?:boolean}){
 const ref=useRef<HTMLDialogElement>(null);const id=useId();const closeRef=useRef(onClose);closeRef.current=onClose;
 useEffect(()=>{const d=ref.current;if(!d)return;const previous=document.activeElement instanceof HTMLElement?document.activeElement:null;d.showModal();return()=>{d.close();if(previous?.isConnected)previous.focus();};},[]);
 return <dialog ref={ref} className={'ui-modal'+(compact?' compact':'')} aria-labelledby={id} onCancel={e=>{e.preventDefault();if(!busy)closeRef.current();}}><div className="modal-header"><h2 id={id}>{title}</h2><button type="button" className="icon-button" aria-label="Fechar" disabled={busy} onClick={onClose}><FiX aria-hidden/></button></div><div className="modal-body">{children}</div></dialog>;
}
export function Skeleton({rows=3}:{rows?:number}){return <div className="skeleton-list" role="status" aria-label="Carregando conteúdo"><span className="sr-only">Carregando…</span>{Array.from({length:rows},(_,i)=><div className="skeleton-row" key={i} aria-hidden><span className="skeleton-block skeleton-avatar"/><div><span className="skeleton-block skeleton-line"/><span className="skeleton-block skeleton-short"/></div></div>)}</div>;}
