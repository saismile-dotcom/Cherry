import {useEffect,useRef,useState,useCallback} from 'react';import {NavLink,Routes,Route,Navigate,useNavigate,useParams,useLocation} from 'react-router-dom';
import {LineChart,Line,BarChart,Bar,XAxis,YAxis,Tooltip,Legend,CartesianGrid,ResponsiveContainer} from 'recharts';
import {api} from '../api';import {useAuth} from '../AuthContext';
const NAV=[['dashboard','Dashboard'],['courses','My Courses'],['prelims','UPSC Prelims'],['mains','UPSC Mains'],['csat','CSAT Practice'],['pyq','Previous Year Questions'],['daily','Daily MCQ Practice'],['tests','Mock Test Series'],
 ['affairs','Current Affairs'],['materials','Study Materials'],['answer-writing','Answer Writing'],['bookmarks','My Bookmarks'],['performance','My Performance'],['profile','My Profile']];
const mmss=s=>`${String(Math.floor(Math.max(s,0)/60)).padStart(2,'0')}:${String(Math.max(s,0)%60).padStart(2,'0')}`;
const qs=o=>new URLSearchParams(Object.entries(o).filter(([,v])=>v)).toString();
function useLoad(path,deps=[]){const [d,setD]=useState();const [err,setErr]=useState('');useEffect(()=>{setD();api(path).then(setD).catch(e=>setErr(e.message))},[path,...deps]);return [d,err,setD]}

export default function Student(){const {user,logout}=useAuth();const [open,setOpen]=useState(false);
 return <div className={'shell student'+(open?' open':'')}><aside className="side"><div className="brand"><b>NT</b><span>UPSC CSE</span></div>
  {NAV.map(([k,l])=><NavLink key={k} to={'/student/'+k} onClick={()=>setOpen(false)}><i>{l[0]}</i><span>{l}</span></NavLink>)}</aside>
  <div className="main"><header className="top"><button className="icon mob" onClick={()=>setOpen(!open)}>☰</button><div className="sp"/><span className="muted">{user.name}</span><button className="btn ghost sm" onClick={logout}>Logout</button></header>
  <main><Routes><Route path="dashboard" element={<Dash/>}/><Route path="courses" element={<Courses/>}/>
   <Route path="prelims" element={<Hub title="UPSC Prelims" exam="Prelims" kind="prelims"/>}/><Route path="csat" element={<Hub title="CSAT Practice" exam="CSAT" kind="csat"/>}/>
   <Route path="mains" element={<Materials title="UPSC Mains" category="mains"/>}/><Route path="answer-writing" element={<Materials title="Answer Writing" category="answer-writing"/>}/><Route path="materials" element={<Materials title="Study Materials"/>}/>
   <Route path="pyq" element={<PYQ/>}/><Route path="daily" element={<Daily/>}/><Route path="tests" element={<Tests/>}/><Route path="test/:id" element={<RunTest/>}/><Route path="session" element={<RunSession/>}/>
   <Route path="results/:id" element={<Results/>}/><Route path="affairs" element={<Affairs/>}/><Route path="bookmarks" element={<Bookmarks/>}/><Route path="performance" element={<Performance/>}/><Route path="profile" element={<Profile/>}/>
   <Route path="*" element={<Navigate to="dashboard"/>}/></Routes></main></div></div>}

function Dash(){const {user}=useAuth();const [d]=useLoad('/student/home');if(!d)return <p>Loading…</p>;
 return <><h1>Hello, {user.name.split(' ')[0]}</h1><div className="cards">
  <div className="card stat"><span className="muted">Target year</span><b>{user.targetYear||'—'}</b></div>
  <div className="card stat"><span className="muted">Study streak</span><b>{d.streak} day{d.streak===1?'':'s'}</b></div>
  <div className="card stat"><span className="muted">Preparation progress</span><b>{d.progress}%</b><div className="bar2"><div style={{width:d.progress+'%'}}/></div></div></div>
  <div className="cols"><div className="card"><h3>Today's tasks</h3>{d.tasks.map(t=><p key={t.label}>{t.done?'✅':'⬜'} {t.label} {t.detail&&<span className="muted">({t.detail})</span>}</p>)}
   <h3>Announcements</h3>{d.announcements.length?d.announcements.map(a=><p key={a._id}><b>{a.title}</b><br/><span className="muted">{a.message}</span></p>):<p className="muted">Nothing new.</p>}</div>
   <div className="card"><h3>Upcoming tests</h3>{d.upcoming.length?d.upcoming.map(t=><p key={t._id}><NavLink to={'/student/test/'+t._id}>{t.title}</NavLink> <span className="muted">· {t.duration} min</span></p>):<p className="muted">No pending tests.</p>}
   <h3>Recent scores</h3>{d.recent.length?d.recent.map(a=><p key={a._id}><NavLink to={'/student/results/'+a._id}>{a.title}</NavLink> <b>{a.score}/{a.total}</b></p>):<p className="muted">Take a test to see scores here.</p>}</div></div></>}

function Courses(){const [d]=useLoad('/student/courses');if(!d)return <p>Loading…</p>;
 return <><h1>My Courses</h1>{d.map(c=><div className="card" key={c._id}><h3>{c.title}</h3><p className="muted">{c.description}</p>{c.subjects.map(s=><span className="pill on" key={s._id}>{s.name}</span>)}</div>)}{!d.length&&<p className="muted">No courses published yet.</p>}</>}

function useBookmarks(){const [ids,setIds]=useState(new Set());useEffect(()=>{api('/student/bookmarks').then(b=>setIds(new Set(b.map(x=>x._id))))},[]);
 return [ids,useCallback(async id=>{const r=await api('/student/bookmarks/'+id,{method:'POST'});setIds(s=>{const n=new Set(s);r.bookmarked?n.add(id):n.delete(id);return n})},[])]}
function QCard({q,saved,toggle}){const [pick,setPick]=useState(null);const [res,setRes]=useState(null);
 const check=async i=>{if(res)return;setPick(i);setRes(await api(`/student/questions/${q._id}/check`,{method:'POST',body:{choice:i}}))};
 return <div className="card q"><div className="row"><b className="muted">{[q.exam,q.year,q.subject,q.topic].filter(Boolean).join(' · ')}</b><button className="icon" title="Bookmark" onClick={()=>toggle(q._id)}>{saved?'★':'☆'}</button></div><p>{q.text}</p>
  {q.options.map((o,i)=><button key={i} className={'opt'+(res?(i===res.answer?' ok':i===pick?' bad':''):'')} onClick={()=>check(i)}>{'ABCD'[i]}. {o}</button>)}
  {res&&<div className="exp"><b>{res.correct?'✔ Correct':'✘ Incorrect – answer '+'ABCD'[res.answer]}</b><br/>{res.explanation}</div>}</div>}
function QList({path,empty}){const [d,err]=useLoad(path);const [ids,toggle]=useBookmarks();if(err)return <div className="err">{err}</div>;if(!d)return <p>Loading…</p>;
 return d.length?d.map(q=><QCard key={q._id} q={q} saved={ids.has(q._id)} toggle={toggle}/>):<p className="muted">{empty||'No questions available yet.'}</p>}

function Hub({title,exam,kind}){return <><h1>{title}</h1><h3>Mock tests</h3><TestList kind={kind}/><h3>Practice questions</h3><QList path={'/student/questions?'+qs({exam,type:'mcq'})}/></>}
function Materials({title,category}){const [d]=useLoad('/student/materials'+(category?'?category='+category:''));
 const open=async m=>{const b=await api('/files/'+m.file);window.open(URL.createObjectURL(b),'_blank')};
 return <><h1>{title}</h1>{!d?<p>Loading…</p>:d.map(m=><div className="card row" key={m._id}><div><b>{m.title}</b><br/><span className="muted">{m.subject} · {m.category}</span></div><button className="btn sm" onClick={()=>open(m)}>Open</button></div>)}
  {d&&!d.length&&<p className="muted">Nothing published here yet.</p>}</>}
function Affairs(){const [d]=useLoad('/student/affairs');const [q,setQ]=useState('');
 return <><div className="bar"><h1>Current Affairs</h1><input placeholder="Search…" value={q} onChange={e=>setQ(e.target.value)}/></div>{!d?<p>Loading…</p>:d.filter(a=>(a.title+a.summary).toLowerCase().includes(q.toLowerCase())).map(a=><div className="card" key={a._id}><h3>{a.title}</h3><span className="muted">{(a.date||'').slice(0,10)} · {a.category}</span><p>{a.summary}</p></div>)}</>}

function PYQ(){const nav=useNavigate();const [f,setF]=useState({exam:'Prelims',year:'',subject:'',topic:'',paper:''});const [ids,toggle]=useBookmarks();const [d,setD]=useState();const [err,setErr]=useState('');
 useEffect(()=>{setD();api('/student/questions?'+qs({...f,type:'pyq'})).then(setD).catch(e=>setErr(e.message))},[f]);const set=k=>e=>setF({...f,[k]:e.target.value});
 return <><h1>Previous Year Questions</h1><div className="card filters"><select value={f.exam} onChange={set('exam')}><option>Prelims</option><option>CSAT</option><option>Mains</option></select>
  <input type="number" placeholder="Year" value={f.year} onChange={set('year')}/><input placeholder="Subject" value={f.subject} onChange={set('subject')}/><input placeholder="Topic" value={f.topic} onChange={set('topic')}/>
  <select value={f.paper} onChange={set('paper')}><option value="">Any paper</option>{['GS1','GS2','GS3','GS4','CSAT','Optional'].map(p=><option key={p}>{p}</option>)}</select>
  {d?.length>0&&<button className="btn" onClick={()=>nav('/student/session',{state:{title:`PYQ ${f.exam} ${f.year||''} ${f.subject||''}`.trim(),questions:d,minutes:Math.ceil(d.length*1.2)}})}>Attempt as timed paper ({d.length})</button>}</div>
  {err&&<div className="err">{err}</div>}{!d?<p>Loading…</p>:d.length?d.map(q=><QCard key={q._id} q={q} saved={ids.has(q._id)} toggle={toggle}/>):<p className="muted">No questions match these filters.</p>}</>}

function Daily(){const nav=useNavigate();const [n,setN]=useState(0);const [d]=useLoad('/student/questions?type=mcq&random=10',[n]);const [ids,toggle]=useBookmarks();
 return <><div className="bar"><h1>Daily MCQ Practice</h1><div className="sp"/><button className="btn ghost" onClick={()=>setN(n+1)}>New set</button>
  {d?.length>0&&<button className="btn" onClick={()=>nav('/student/session',{state:{title:'Daily MCQ quiz',questions:d,minutes:10}})}>Take as timed quiz</button>}</div>
  {!d?<p>Loading…</p>:d.length?d.map(q=><QCard key={q._id+n} q={q} saved={ids.has(q._id)} toggle={toggle}/>):<p className="muted">No MCQs published yet.</p>}</>}

function TestList({kind}){const [d]=useLoad('/student/tests'+(kind?'?kind='+kind:''));
 return !d?<p>Loading…</p>:d.length?<div className="cards">{d.map(t=><div className="card" key={t._id}><h3>{t.title}</h3><p className="muted">{t.scope} · {t.kind.toUpperCase()}{t.subject&&' · '+t.subject}<br/>{t.count} questions · {t.duration} min · +{t.marks} / −{t.negative}</p><NavLink className="btn sm" to={'/student/test/'+t._id}>Start test</NavLink></div>)}</div>:<p className="muted">No tests published yet.</p>}
function Tests(){return <><h1>Mock Test Series</h1><TestList/></>}
function RunTest(){const {id}=useParams();const [d,err]=useLoad('/student/tests/'+id);if(err)return <div className="err">{err}</div>;if(!d)return <p>Loading…</p>;
 return <Runner title={d.test.title} questions={d.questions} minutes={d.test.duration} submit={b=>api(`/student/tests/${id}/submit`,{method:'POST',body:b})}/>}
function RunSession(){const {state}=useLocation();if(!state)return <Navigate to="/student/dashboard"/>;
 return <Runner title={state.title} questions={state.questions} minutes={state.minutes} submit={b=>api('/student/sessions/submit',{method:'POST',body:{...b,ids:state.questions.map(q=>q._id),title:state.title}})}/>}

// MCQ engine: four options, countdown, palette, next/prev, mark for review, clear, submit. Grading happens on the server.
function Runner({title,questions,minutes,submit}){const nav=useNavigate();const [i,setI]=useState(0);const [ans,setAns]=useState({});const [mark,setMark]=useState({});const [seen,setSeen]=useState({0:1});
 const [left,setLeft]=useState(minutes*60);const done=useRef(false),ansRef=useRef(ans),t0=useRef(Date.now());ansRef.current=ans;const [err,setErr]=useState('');
 const finish=async()=>{if(done.current)return;done.current=true;try{const r=await submit({answers:questions.map(q=>({q:q._id,choice:ansRef.current[q._id]??null})),timeTaken:Math.min(minutes*60,Math.round((Date.now()-t0.current)/1000))});nav('/student/results/'+r._id,{replace:true})}catch(e){done.current=false;setErr(e.message)}};
 useEffect(()=>{const t=setInterval(()=>setLeft(l=>l-1),1000);const h=e=>{if(!done.current){e.preventDefault();e.returnValue=''}};addEventListener('beforeunload',h);return()=>{clearInterval(t);removeEventListener('beforeunload',h)}},[]);
 useEffect(()=>{if(left<=0)finish()},[left]);
 if(!questions.length)return <p className="muted">This test has no questions yet.</p>;
 const q=questions[i];const go=n=>{setI(n);setSeen(s=>({...s,[n]:1}))};
 const st=k=>{const id=questions[k]._id,a=ans[id]!=null;return mark[id]?(a?'mr ans':'mr'):a?'ans':seen[k]?'seen':''};
 const sub=()=>{const un=questions.filter(x=>ans[x._id]==null).length;if(confirm(un?`${un} question(s) unanswered. Submit the test?`:'Submit the test?'))finish()};
 return <div className="runner"><div className="card rhead"><b>{title}</b><div className="sp"/><span className={'timer'+(left<300?' low':'')}>⏱ {mmss(left)}</span><button className="btn" onClick={sub}>Submit test</button></div>
  <div className="rbody"><div className="card"><div className="muted">Question {i+1} of {questions.length}{q.subject&&' · '+q.subject}</div><p className="qt">{q.text}</p>
   {q.options.map((o,k)=><button key={k} className={'opt'+(ans[q._id]===k?' sel':'')} onClick={()=>setAns({...ans,[q._id]:k})}>{'ABCD'[k]}. {o}</button>)}
   <div className="row"><button className="btn ghost" disabled={i===0} onClick={()=>go(i-1)}>Previous</button>
    <button className="btn ghost" onClick={()=>setMark({...mark,[q._id]:!mark[q._id]})}>{mark[q._id]?'Unmark review':'Mark for review'}</button>
    <button className="btn ghost" onClick={()=>{const a={...ans};delete a[q._id];setAns(a)}}>Clear response</button>
    <button className="btn" disabled={i===questions.length-1} onClick={()=>go(i+1)}>Next</button></div>{err&&<div className="err">{err}</div>}</div>
  <div className="card"><h3>Question palette</h3><div className="pal">{questions.map((x,k)=><button key={x._id} className={st(k)+(k===i?' cur':'')} onClick={()=>go(k)}>{k+1}</button>)}</div>
   <p className="legend"><i className="ans"/>Answered <i className="seen"/>Not answered <i className="mr"/>Review <i/>Not visited</p></div></div></div>}

function Results(){const {id}=useParams();const [d]=useLoad('/student/attempts/'+id);if(!d)return <p>Loading…</p>;const {a,questions}=d;const ch=new Map(a.answers.map(x=>[x.q,x.choice]));
 return <><h1>{a.title}</h1><div className="cards">{[['Marks',`${a.score}/${a.total}`],['Accuracy',a.accuracy+'%'],['Correct',a.correct],['Wrong',a.wrong],['Unanswered',a.unattempted],['Time taken',mmss(a.timeTaken)]].map(([x,y])=><div className="card stat" key={x}><span className="muted">{x}</span><b>{y}</b></div>)}</div>
  <div className="card"><h3>Subject-wise analysis</h3><ResponsiveContainer width="100%" height={260}><BarChart data={a.bySubject}><CartesianGrid strokeDasharray="3 3"/><XAxis dataKey="subject"/><YAxis allowDecimals={false}/><Tooltip/><Legend/>
   <Bar dataKey="correct" stackId="s" fill="#16a34a"/><Bar dataKey="wrong" stackId="s" fill="#dc2626"/><Bar dataKey="unattempted" stackId="s" fill="#9ca3af"/></BarChart></ResponsiveContainer></div>
  <h3>Review & explanations</h3>{questions.map((q,n)=><Review key={q._id} q={q} n={n+1} pick={ch.get(q._id)}/>)}</>}
function Review({q,n,pick}){return <div className="card q"><p><b>{n}.</b> {q.text}</p>{q.options.map((o,i)=><div key={i} className={'opt static'+(i===q.answer?' ok':i===pick?' bad':'')}>{'ABCD'[i]}. {o}{i===pick&&' (your answer)'}</div>)}
 {pick==null&&<p className="muted">Not attempted</p>}<div className="exp">{q.explanation||'No explanation provided.'}</div></div>}

function Bookmarks(){const [d,err,setD]=useLoad('/student/bookmarks');
 return <><h1>My Bookmarks</h1>{err&&<div className="err">{err}</div>}{!d?<p>Loading…</p>:d.length?d.map(q=><QCard key={q._id} q={q} saved toggle={async id=>{await api('/student/bookmarks/'+id,{method:'POST'});setD(d.filter(x=>x._id!==id))}}/>):<p className="muted">Tap ☆ on any question to save it here.</p>}</>}

function Performance(){const [p]=useLoad('/student/performance');const [inc]=useLoad('/student/incorrect');if(!p)return <p>Loading…</p>;
 return <><h1>My Performance</h1><div className="card"><h3>Score trend</h3>{p.trend.length?<ResponsiveContainer width="100%" height={240}><LineChart data={p.trend}><CartesianGrid strokeDasharray="3 3"/><XAxis dataKey="date"/><YAxis/><Tooltip/><Line dataKey="score" stroke="#16a34a" strokeWidth={2}/></LineChart></ResponsiveContainer>:<p className="muted">No attempts yet.</p>}</div>
  <div className="card"><h3>Accuracy by subject (%)</h3>{p.subjects.length?<ResponsiveContainer width="100%" height={240}><BarChart data={p.subjects}><CartesianGrid strokeDasharray="3 3"/><XAxis dataKey="subject"/><YAxis domain={[0,100]}/><Tooltip/><Bar dataKey="accuracy" fill="#16a34a"/></BarChart></ResponsiveContainer>:<p className="muted">No data yet.</p>}</div>
  <h3>Review incorrect answers</h3>{inc?.length?inc.map((q,n)=><Review key={q._id} q={q} n={n+1}/>):<p className="muted">No incorrect answers to review.</p>}</>}

function Profile(){const {user,setUser}=useAuth();const [f,setF]=useState({name:user.name||'',mobile:user.mobile||'',targetYear:user.targetYear||'',optionalSubject:user.optionalSubject||''});const [m,setM]=useState('');
 return <><h1>My Profile</h1><form className="card grid2" onSubmit={async e=>{e.preventDefault();setM('');try{setUser({...user,...await api('/student/profile',{method:'PUT',body:f})});setM('Saved.')}catch(x){setM(x.message)}}}>
  <label>Full name<input value={f.name} onChange={e=>setF({...f,name:e.target.value})}/></label><label>Email<input disabled value={user.email}/></label>
  <label>Mobile<input value={f.mobile} onChange={e=>setF({...f,mobile:e.target.value})}/></label><label>Target year<input type="number" value={f.targetYear} onChange={e=>setF({...f,targetYear:e.target.value})}/></label>
  <label className="s2">Optional subject<input value={f.optionalSubject} onChange={e=>setF({...f,optionalSubject:e.target.value})}/></label>{m&&<div className="ok s2">{m}</div>}<button className="btn s2">Save changes</button></form></>}
