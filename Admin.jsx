import {useEffect,useState} from 'react';import {NavLink,Routes,Route,Navigate,useParams} from 'react-router-dom';
import {LineChart,Line,XAxis,YAxis,Tooltip,ResponsiveContainer,CartesianGrid} from 'recharts';
import {api,dl} from '../api';import {useAuth} from '../AuthContext';
const NAV=[['dashboard','Dashboard'],['students','Students','students'],['courses','Courses','courses'],['subjects','Subjects','subjects'],['chapters','Chapters','chapters'],['topics','Topics','topics'],
 ['materials','Study Materials','materials'],['questions','MCQs','questions'],['pyqs','PYQs','questions'],['tests','Mock Tests','tests'],['results','Results','results'],
 ['affairs','Current Affairs','affairs'],['announcements','Announcements','announcements'],['roles','Roles & Permissions','roles']];
const EXAMS=['Prelims','CSAT','Mains'],PAPERS=['GS1','GS2','GS3','GS4','CSAT','Optional'];
// Every page below is driven by this config and talks to /api/admin/<resource>.
const CFG={
 courses:{label:'Courses',fields:[['title'],['description','textarea'],['price','number'],['published','bool']]},
 subjects:{label:'Subjects',fields:[['name'],['paper','select',PAPERS],['course','ref','courses']]},
 chapters:{label:'Chapters',fields:[['name'],['subject','ref','subjects']]},
 topics:{label:'Topics',fields:[['name'],['chapter','ref','chapters']]},
 materials:{label:'Study Materials',upload:true,fields:[['title'],['category','select',['notes','mains','answer-writing','csat','current-affairs']],['subject'],['published','bool']]},
 questions:{label:'MCQs',type:'mcq',import:true,defaults:{type:'mcq',options:['','','',''],answer:0,exam:'Prelims'},fields:[['text','textarea'],['options','options'],['answer','answer'],['explanation','textarea'],['subject'],['topic'],['exam','select',EXAMS],['published','bool']]},
 pyqs:{label:'PYQs',path:'questions',type:'pyq',import:true,defaults:{type:'pyq',options:['','','',''],answer:0,exam:'Prelims',year:new Date().getFullYear()-1},fields:[['text','textarea'],['options','options'],['answer','answer'],['explanation','textarea'],['year','number'],['exam','select',EXAMS],['paper','select',PAPERS],['subject'],['topic'],['published','bool']]},
 tests:{label:'Mock Tests',defaults:{kind:'prelims',scope:'full',duration:120,marks:2,negative:0.66,questions:[]},fields:[['title'],['kind','select',['prelims','csat']],['scope','select',['sectional','full']],['subject'],['duration','number'],['marks','number'],['negative','number'],['questions','multiref','questions'],['published','bool']]},
 affairs:{label:'Current Affairs',fields:[['title'],['date','date'],['category'],['summary','textarea'],['published','bool']]},
 announcements:{label:'Announcements',fields:[['title'],['message','textarea'],['published','bool']]}};
const lbl=r=>r?(r.name||r.title||(r.text||'').slice(0,70)):'';
const fmt=s=>`${Math.floor(s/60)}m ${s%60}s`;

export default function Admin(){const {user,logout}=useAuth();const [min,setMin]=useState(false);
 const ok=p=>!p||user.role==='superadmin'||user.permissions.includes(p);
 return <div className={'shell'+(min?' min':'')}><aside className="side"><div className="brand"><b>NT</b><span>Admin</span></div>
  {NAV.filter(n=>ok(n[2])).map(([k,l])=><NavLink key={k} to={'/admin/'+k}><i>{l[0]}</i><span>{l}</span></NavLink>)}</aside>
  <div className="main"><header className="top"><button className="icon" onClick={()=>setMin(!min)} aria-label="Toggle sidebar">☰</button><div className="sp"/>
   <span className="muted">{user.name} · {user.role}</span><button className="btn ghost sm" onClick={logout}>Logout</button></header>
   <main><Routes><Route path="dashboard" element={<Dash/>}/><Route path="students" element={ok('students')?<Students/>:<Navigate to="/admin/dashboard"/>}/>
    <Route path="results" element={ok('results')?<Results/>:<Navigate to="/admin/dashboard"/>}/><Route path="roles" element={ok('roles')?<Roles/>:<Navigate to="/admin/dashboard"/>}/>
    <Route path=":res" element={<Res ok={ok}/>}/><Route path="*" element={<Navigate to="dashboard"/>}/></Routes></main></div></div>}

function Dash(){const [d,setD]=useState();useEffect(()=>{api('/admin/stats').then(setD)},[]);if(!d)return <p>Loading…</p>;
 return <><h1>Dashboard</h1><div className="cards">{[['Students',d.students],['Questions',d.questions],['Tests',d.tests],['Attempts',d.attempts]].map(([a,b])=><div className="card stat" key={a}><span className="muted">{a}</span><b>{b}</b></div>)}</div>
  <div className="card"><h3>Test attempts – last 14 days</h3><ResponsiveContainer width="100%" height={240}><LineChart data={d.daily}><CartesianGrid strokeDasharray="3 3"/><XAxis dataKey="day"/><YAxis allowDecimals={false}/><Tooltip/><Line dataKey="count" stroke="#16a34a" strokeWidth={2}/></LineChart></ResponsiveContainer></div>
  <div className="card"><h3>Newest students</h3><table><tbody>{d.recent.map(u=><tr key={u._id}><td>{u.name}</td><td>{u.email}</td><td>{u.targetYear}</td></tr>)}</tbody></table></div></>}

function Res({ok}){const {res}=useParams();const cfg=CFG[res];if(!cfg)return <Navigate to="/admin/dashboard"/>;
 const perm=res==='pyqs'?'questions':res;if(!ok(perm))return <Navigate to="/admin/dashboard"/>;return <Page key={res} k={res} cfg={cfg}/>}

function Page({k,cfg}){const path=cfg.path||k;const [rows,setRows]=useState([]);const [refs,setRefs]=useState({});const [edit,setEdit]=useState(null);const [file,setFile]=useState(null);const [q,setQ]=useState('');const [msg,setMsg]=useState('');
 const load=async()=>{const all=await api('/admin/'+path);setRows(cfg.type?all.filter(r=>r.type===cfg.type):all);
  const o={};for(const n of new Set(cfg.fields.filter(f=>f[1]==='ref'||f[1]==='multiref').map(f=>f[2])))o[n]=await api('/admin/'+n);setRefs(o)};
 useEffect(()=>{load().catch(e=>setMsg(e.message))},[]);
 const strip=({_id,createdAt,updatedAt,__v,...b})=>b;
 const save=async e=>{e.preventDefault();setMsg('');try{
  if(!edit._id&&cfg.upload){const f=new FormData();if(!file)return setMsg('Choose a file');f.append('file',file);for(const n of ['title','category','subject','published'])f.append(n,edit[n]??'');await api('/admin/materials/upload',{method:'POST',form:f})}
  else edit._id?await api(`/admin/${path}/${edit._id}`,{method:'PUT',body:strip(edit)}):await api('/admin/'+path,{method:'POST',body:edit});
  setEdit(null);setFile(null);load()}catch(x){setMsg(x.message)}};
 const del=async r=>{if(confirm('Delete permanently?')){await api(`/admin/${path}/${r._id}`,{method:'DELETE'});load()}};
 const toggle=async r=>{await api(`/admin/${path}/${r._id}`,{method:'PUT',body:strip({...r,published:!r.published})});load()};
 const imp=async e=>{const f=new FormData();f.append('file',e.target.files[0]);try{const r=await api('/admin/questions/import',{method:'POST',form:f});setMsg(`Imported ${r.imported} as drafts.`+(r.badRows.length?` Skipped rows: ${r.badRows.join(', ')}`:''));load()}catch(x){setMsg(x.message)}e.target.value=''};
 const cols=cfg.fields.filter(f=>!['options','answer','multiref','bool','textarea'].includes(f[1])||f[0]==='text').slice(0,4);
 const show=(r,[n,t,src])=>t==='ref'?lbl(refs[src]?.find(x=>x._id===r[n])):t==='date'?(r[n]||'').slice(0,10):String(r[n]??'').slice(0,80);
 const shown=rows.filter(r=>JSON.stringify(r).toLowerCase().includes(q.toLowerCase()));
 return <><div className="bar"><h1>{cfg.label}</h1><input placeholder="Search…" value={q} onChange={e=>setQ(e.target.value)}/><div className="sp"/>
  {cfg.import&&<label className="btn ghost sm">Import Excel/CSV<input hidden type="file" accept=".xlsx,.xls,.csv" onChange={imp}/></label>}
  <button className="btn" onClick={()=>setEdit({...(cfg.defaults||{}),published:false})}>+ Add</button></div>
  {msg&&<div className="err">{msg}</div>}{cfg.import&&<p className="muted">Import columns: text, optionA–D, answer (A–D), explanation, subject, topic, exam, paper, year. Imports arrive unpublished.</p>}
  <div className="card scroll"><table><thead><tr>{cols.map(c=><th key={c[0]}>{c[0]}</th>)}{cfg.fields.some(f=>f[0]==='published')&&<th>Status</th>}<th/></tr></thead>
   <tbody>{shown.map(r=><tr key={r._id}>{cols.map(c=><td key={c[0]}>{show(r,c)}</td>)}
    {'published' in r&&<td><button className={'pill '+(r.published?'on':'')} onClick={()=>toggle(r)}>{r.published?'Published':'Draft'}</button></td>}
    <td className="act">{!(cfg.upload)&&<button className="link" onClick={()=>setEdit(r)}>Edit</button>}<button className="link red" onClick={()=>del(r)}>Delete</button></td></tr>)}
    {!shown.length&&<tr><td colSpan="9" className="muted">Nothing here yet.</td></tr>}</tbody></table></div>
  {edit&&<div className="modal" onClick={e=>e.target===e.currentTarget&&setEdit(null)}><form className="card" onSubmit={save}><h3>{edit._id?'Edit':'Add'} {cfg.label}</h3>
   {cfg.upload&&!edit._id&&<label>File (PDF, DOCX, PPTX, image – max 25 MB)<input type="file" accept=".pdf,.docx,.pptx,.png,.jpg" onChange={e=>setFile(e.target.files[0])}/></label>}
   {cfg.fields.map(f=><Field key={f[0]} f={f} v={edit[f[0]]} refs={refs} set={v=>setEdit({...edit,[f[0]]:v})}/>)}
   {msg&&<div className="err">{msg}</div>}<div className="row"><button type="button" className="btn ghost" onClick={()=>setEdit(null)}>Cancel</button><button className="btn">Save</button></div></form></div>}</>}

function Field({f:[n,t,src],v,set,refs}){const [s,setS]=useState('');
 if(t==='bool')return <label className="chk"><input type="checkbox" checked={!!v} onChange={e=>set(e.target.checked)}/>Published</label>;
 if(t==='textarea')return <label>{n}<textarea rows={n==='text'?3:2} value={v||''} onChange={e=>set(e.target.value)} required={n==='text'}/></label>;
 if(t==='select')return <label>{n}<select value={v||''} onChange={e=>set(e.target.value)}>{!v&&<option value=""/>}{src.map(o=><option key={o}>{o}</option>)}</select></label>;
 if(t==='ref')return <label>{n}<select value={v||''} onChange={e=>set(e.target.value||undefined)}><option value="">—</option>{(refs[src]||[]).map(r=><option key={r._id} value={r._id}>{lbl(r)}</option>)}</select></label>;
 if(t==='options')return <fieldset><legend>Options</legend>{[0,1,2,3].map(i=><input key={i} required placeholder={'Option '+'ABCD'[i]} value={(v||[])[i]||''} onChange={e=>{const o=[...(v||['','','',''])];o[i]=e.target.value;set(o)}}/>)}</fieldset>;
 if(t==='answer')return <label>Correct answer<select value={v??0} onChange={e=>set(+e.target.value)}>{[0,1,2,3].map(i=><option key={i} value={i}>{'ABCD'[i]}</option>)}</select></label>;
 if(t==='multiref'){const all=(refs[src]||[]).filter(r=>r.type&&JSON.stringify(r).toLowerCase().includes(s.toLowerCase()));const sel=v||[];
  return <fieldset><legend>Questions ({sel.length} selected)</legend><input placeholder="Search questions…" value={s} onChange={e=>setS(e.target.value)}/><div className="pick">{all.map(r=><label key={r._id} className="chk"><input type="checkbox" checked={sel.includes(r._id)} onChange={e=>set(e.target.checked?[...sel,r._id]:sel.filter(x=>x!==r._id))}/>{lbl(r)} <i className="muted">{r.subject} {r.year||''}</i></label>)}</div></fieldset>}
 return <label>{n}<input type={t||'text'} step={t==='number'?'any':undefined} value={t==='date'?(v||'').slice(0,10):(v??'')} onChange={e=>set(t==='number'?+e.target.value:e.target.value)} required={n==='title'||n==='name'}/></label>}

function Students(){const [rows,setRows]=useState([]);const [perf,setPerf]=useState(null);const [q,setQ]=useState('');
 const load=()=>api('/admin/students').then(setRows);useEffect(()=>{load()},[]);
 const view=async u=>setPerf({u,a:await api(`/admin/students/${u._id}/performance`)});
 return <><div className="bar"><h1>Students</h1><input placeholder="Search name or email…" value={q} onChange={e=>setQ(e.target.value)}/></div>
  <div className="card scroll"><table><thead><tr><th>Name</th><th>Email</th><th>Mobile</th><th>Target</th><th>Status</th><th/></tr></thead><tbody>
   {rows.filter(u=>(u.name+u.email).toLowerCase().includes(q.toLowerCase())).map(u=><tr key={u._id}><td>{u.name}</td><td>{u.email}</td><td>{u.mobile}</td><td>{u.targetYear}</td><td>{u.active?'Active':'Blocked'}</td>
    <td className="act"><button className="link" onClick={()=>view(u)}>Performance</button><button className="link red" onClick={async()=>{await api('/admin/students/'+u._id,{method:'PATCH',body:{active:!u.active}});load()}}>{u.active?'Block':'Unblock'}</button></td></tr>)}</tbody></table></div>
  {perf&&<div className="modal" onClick={e=>e.target===e.currentTarget&&setPerf(null)}><div className="card wide"><h3>{perf.u.name} – performance</h3>
   {perf.a.length?<table><thead><tr><th>Test</th><th>Score</th><th>Accuracy</th><th>Time</th><th>Date</th></tr></thead><tbody>{perf.a.map(a=><tr key={a._id}><td>{a.title}</td><td>{a.score}/{a.total}</td><td>{a.accuracy}%</td><td>{fmt(a.timeTaken)}</td><td>{a.createdAt.slice(0,10)}</td></tr>)}</tbody></table>:<p className="muted">No attempts yet.</p>}
   <button className="btn ghost" onClick={()=>setPerf(null)}>Close</button></div></div>}</>}

function Results(){const [tests,setTests]=useState([]);const [id,setId]=useState('');const [rows,setRows]=useState([]);
 useEffect(()=>{api('/admin/tests').then(setTests)},[]);useEffect(()=>{id&&api(`/admin/tests/${id}/results`).then(setRows)},[id]);
 return <><div className="bar"><h1>Test results</h1><select value={id} onChange={e=>setId(e.target.value)}><option value="">Select a test…</option>{tests.map(t=><option key={t._id} value={t._id}>{t.title}</option>)}</select><div className="sp"/>
  {id&&<button className="btn" onClick={async()=>dl(await api(`/admin/tests/${id}/results.csv`),'results.csv')}>Export CSV</button>}</div>
  <div className="card scroll"><table><thead><tr><th>Student</th><th>Score</th><th>Correct</th><th>Wrong</th><th>Skipped</th><th>Accuracy</th><th>Time</th></tr></thead><tbody>
   {rows.map(a=><tr key={a._id}><td>{a.user?.name}<br/><span className="muted">{a.user?.email}</span></td><td>{a.score}/{a.total}</td><td>{a.correct}</td><td>{a.wrong}</td><td>{a.unattempted}</td><td>{a.accuracy}%</td><td>{fmt(a.timeTaken)}</td></tr>)}</tbody></table></div></>}

function Roles(){const [d,setD]=useState();const [f,setF]=useState({email:'',role:'admin',permissions:[]});const [msg,setMsg]=useState('');
 const load=()=>api('/admin/admins').then(setD);useEffect(()=>{load()},[]);if(!d)return <p>Loading…</p>;
 const save=async(b)=>{setMsg('');try{await api('/admin/admins',{method:'POST',body:b});setF({email:'',role:'admin',permissions:[]});load()}catch(x){setMsg(x.message)}};
 return <><h1>Roles & Permissions</h1><div className="card"><h3>Grant or change access</h3><p className="muted">The person must have registered as a student first.</p>
  <div className="grid2"><label>Email<input value={f.email} onChange={e=>setF({...f,email:e.target.value})}/></label><label>Role<select value={f.role} onChange={e=>setF({...f,role:e.target.value})}><option value="admin">admin</option><option value="student">student (revoke)</option></select></label></div>
  {f.role==='admin'&&<div className="pick row">{d.perms.map(p=><label key={p} className="chk"><input type="checkbox" checked={f.permissions.includes(p)} onChange={e=>setF({...f,permissions:e.target.checked?[...f.permissions,p]:f.permissions.filter(x=>x!==p)})}/>{p}</label>)}</div>}
  {msg&&<div className="err">{msg}</div>}<button className="btn" onClick={()=>save(f)}>Save</button></div>
  <div className="card"><h3>Administrators</h3><table><tbody>{d.admins.map(a=><tr key={a._id}><td>{a.name}<br/><span className="muted">{a.email}</span></td><td>{a.role}</td><td className="muted">{a.role==='superadmin'?'all':a.permissions.join(', ')}</td>
   <td>{a.role==='admin'&&<button className="link red" onClick={()=>save({email:a.email,role:'student'})}>Revoke</button>}</td></tr>)}</tbody></table></div></>}
