import {fb} from './firebase';
export async function api(path,{method='GET',body,form}={}){
 const t=await fb.currentUser?.getIdToken();
 const r=await fetch('/api'+path,{method,headers:{...(t&&{Authorization:'Bearer '+t}),...(body&&{'Content-Type':'application/json'})},body:form||(body&&JSON.stringify(body))});
 if(!r.ok){const e=await r.json().catch(()=>({}));throw Object.assign(new Error(e.error||r.statusText),{status:r.status})}
 return (r.headers.get('content-type')||'').includes('json')?r.json():r.blob();
}
export const dl=(blob,name)=>{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name||'';a.click()};
