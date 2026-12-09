import {createContext,useContext,useEffect,useState} from 'react';import {onAuthStateChanged,signOut} from 'firebase/auth';
import {fb} from './firebase';import {api} from './api';
const Ctx=createContext();export const useAuth=()=>useContext(Ctx);
export const home=r=>r==='student'?'/student/dashboard':'/admin/dashboard';
export function AuthProvider({children}){
 const [st,set]=useState({loading:true,user:null,fbUser:null});
 const load=async f=>{
  if(!f)return set({loading:false,user:null,fbUser:null});
  set(s=>({...s,loading:true}));
  if(!f.emailVerified)return set({loading:false,user:null,fbUser:f});
  try{set({loading:false,user:await api('/auth/sync',{method:'POST',body:{}}),fbUser:f})}catch(e){set({loading:false,user:null,fbUser:f,error:e.message})}};
 useEffect(()=>onAuthStateChanged(fb,load),[]);
 const refresh=async()=>{await fb.currentUser?.reload();await fb.currentUser?.getIdToken(true);await load(fb.currentUser)};
 return <Ctx.Provider value={{...st,refresh,setUser:user=>set(s=>({...s,user})),logout:()=>signOut(fb)}}>{children}</Ctx.Provider>}
