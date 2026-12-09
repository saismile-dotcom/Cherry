import {useState,useEffect} from 'react';import {Link,Navigate,useNavigate,useSearchParams} from 'react-router-dom';
import {signInWithEmailAndPassword,signInWithPopup,createUserWithEmailAndPassword,updateProfile,sendEmailVerification,sendPasswordResetEmail,deleteUser,
 setPersistence,browserLocalPersistence,browserSessionPersistence,verifyPasswordResetCode,confirmPasswordReset,applyActionCode} from 'firebase/auth';
import {fb,google} from './firebase';import {api} from './api';import {useAuth,home} from './AuthContext';
const MSG={'auth/invalid-credential':'Incorrect email or password.','auth/email-already-in-use':'This email is already registered. Try logging in.','auth/weak-password':'Password is too weak.',
 'auth/too-many-requests':'Too many attempts. Please try again later.','auth/popup-closed-by-user':'Sign-in was cancelled.','auth/expired-action-code':'This link has expired. Request a new one.','auth/invalid-action-code':'This link is invalid or already used.'};
const msg=e=>MSG[e.code]||e.message;
const strong=p=>p.length>=8&&/[A-Za-z]/.test(p)&&/\d/.test(p);
function Shell({title,sub,children}){return <div className="authwrap"><div className="authside"><div className="logo">NT</div><h1>Crack the UPSC CSE with a smarter plan</h1><p>Prelims, Mains and CSAT practice, mock tests and PYQs in one place.</p></div>
 <div className="authform"><h2>{title}</h2><p className="muted">{sub}</p>{children}</div></div>}
function useAction(){const [err,setErr]=useState('');const [busy,setBusy]=useState(false);
 return {err,setErr,busy,run:async fn=>{setBusy(true);setErr('');try{await fn()}catch(e){setErr(msg(e))}setBusy(false)}}}
function Gate({children,hold}){const {user,fbUser}=useAuth();if(user)return <Navigate to={home(user.role)} replace/>;if(!hold&&fbUser&&!fbUser.emailVerified)return <Navigate to="/verify-email" replace/>;return children}
const GBtn=({onClick,busy})=><button type="button" className="btn ghost wide" disabled={busy} onClick={onClick}>Continue with Google</button>;
const persist=r=>setPersistence(fb,r?browserLocalPersistence:browserSessionPersistence);

export function Login(){const [f,setF]=useState({email:'',password:'',remember:true});const {err,run,busy}=useAction();
 const set=k=>e=>setF({...f,[k]:e.target.type==='checkbox'?e.target.checked:e.target.value});
 return <Gate><Shell title="Welcome back" sub="Log in to continue your preparation">
  <GBtn busy={busy} onClick={()=>run(async()=>{await persist(f.remember);await signInWithPopup(fb,google)})}/><div className="or">or</div>
  <form onSubmit={e=>{e.preventDefault();run(async()=>{await persist(f.remember);await signInWithEmailAndPassword(fb,f.email.trim(),f.password)})}}>
   <label>Email address<input type="email" required autoComplete="email" value={f.email} onChange={set('email')}/></label>
   <label>Password<input type="password" required autoComplete="current-password" value={f.password} onChange={set('password')}/></label>
   <div className="row"><label className="chk"><input type="checkbox" checked={f.remember} onChange={set('remember')}/>Remember me</label><Link to="/forgot-password">Forgot password?</Link></div>
   {err&&<div className="err">{err}</div>}<button className="btn wide" disabled={busy}>{busy?'Please wait…':'Login'}</button></form>
  <p className="muted c">New here? <Link to="/register">Create a student account</Link></p></Shell></Gate>}

export function Register(){const [f,setF]=useState({name:'',email:'',mobile:'',password:'',confirm:'',targetYear:new Date().getFullYear()+1,optionalSubject:'',terms:false});const {err,setErr,run,busy}=useAction();const nav=useNavigate();
 const set=k=>e=>setF({...f,[k]:e.target.type==='checkbox'?e.target.checked:e.target.value});
 const submit=e=>{e.preventDefault();
  if(!/^[6-9]\d{9}$/.test(f.mobile))return setErr('Enter a valid 10-digit mobile number.');
  if(!strong(f.password))return setErr('Password needs 8+ characters with letters and numbers.');
  if(f.password!==f.confirm)return setErr('Passwords do not match.');if(!f.terms)return setErr('Please accept the terms and conditions.');
  run(async()=>{const {user}=await createUserWithEmailAndPassword(fb,f.email.trim(),f.password);
   try{await updateProfile(user,{displayName:f.name});await api('/auth/sync',{method:'POST',body:{name:f.name,mobile:f.mobile,targetYear:f.targetYear,optionalSubject:f.optionalSubject}})}
   catch(x){await deleteUser(user).catch(()=>{});throw x}   // roll back so a failed profile never leaves an orphan login
   await sendEmailVerification(user,{url:location.origin+'/login'});nav('/verify-email')})};
 return <Gate hold><Shell title="Create your account" sub="Free student registration">
  <GBtn busy={busy} onClick={()=>run(async()=>{await persist(true);await signInWithPopup(fb,google)})}/><div className="or">or</div>
  <form onSubmit={submit} className="grid2">
   <label className="s2">Full name<input required maxLength={80} value={f.name} onChange={set('name')}/></label>
   <label>Email address<input type="email" required value={f.email} onChange={set('email')}/></label>
   <label>Mobile number<input required inputMode="numeric" maxLength={10} value={f.mobile} onChange={set('mobile')}/></label>
   <label>Password<input type="password" required autoComplete="new-password" value={f.password} onChange={set('password')}/></label>
   <label>Confirm password<input type="password" required autoComplete="new-password" value={f.confirm} onChange={set('confirm')}/></label>
   <label>UPSC target year<input type="number" required min="2026" max="2040" value={f.targetYear} onChange={set('targetYear')}/></label>
   <label>Optional subject (optional)<input value={f.optionalSubject} onChange={set('optionalSubject')}/></label>
   <label className="chk s2"><input type="checkbox" checked={f.terms} onChange={set('terms')}/>I agree to the Terms and Conditions</label>
   {err&&<div className="err s2">{err}</div>}<button className="btn wide s2" disabled={busy}>{busy?'Creating…':'Create account'}</button></form>
  <p className="muted c">Already registered? <Link to="/login">Login</Link></p></Shell></Gate>}

export function Forgot(){const [email,setEmail]=useState('');const [sent,setSent]=useState(false);const {err,run,busy}=useAction();
 return <Shell title="Forgot password" sub="We'll email you a reset link">
  {sent?<div className="ok">If an account exists for that email, a reset link is on its way.</div>:
  <form onSubmit={e=>{e.preventDefault();run(async()=>{try{await sendPasswordResetEmail(fb,email.trim(),{url:location.origin+'/login'})}catch(x){if(x.code!=='auth/user-not-found')throw x}setSent(true)})}}>
   <label>Email address<input type="email" required value={email} onChange={e=>setEmail(e.target.value)}/></label>{err&&<div className="err">{err}</div>}<button className="btn wide" disabled={busy}>Send reset link</button></form>}
  <p className="muted c"><Link to="/login">Back to login</Link></p></Shell>}

// Firebase email links (set Action URL to /auth/action in Firebase console): handles resetPassword and verifyEmail callbacks.
export function Action(){const [p]=useSearchParams();const mode=p.get('mode'),code=p.get('oobCode');const [state,setState]=useState(mode==='verifyEmail'?'verifying':'form');
 const [pw,setPw]=useState('');const {err,setErr,run,busy}=useAction();
 useEffect(()=>{if(mode==='verifyEmail'&&code)applyActionCode(fb,code).then(()=>setState('verified')).catch(e=>{setErr(msg(e));setState('error')})},[]);
 if(!code||!['verifyEmail','resetPassword'].includes(mode))return <Shell title="Invalid link" sub=""><Link to="/login">Back to login</Link></Shell>;
 if(mode==='verifyEmail')return <Shell title="Email verification" sub="">{state==='verifying'&&<p>Verifying…</p>}{state==='verified'&&<div className="ok">Email verified. You can now log in.</div>}{state==='error'&&<div className="err">{err}</div>}<Link className="btn wide" to="/login">Go to login</Link></Shell>;
 return <Shell title="Reset password" sub="Choose a new password">{state==='done'?<><div className="ok">Password updated.</div><Link className="btn wide" to="/login">Login</Link></>:
  <form onSubmit={e=>{e.preventDefault();if(!strong(pw))return setErr('Password needs 8+ characters with letters and numbers.');run(async()=>{await verifyPasswordResetCode(fb,code);await confirmPasswordReset(fb,code,pw);setState('done')})}}>
   <label>New password<input type="password" required autoComplete="new-password" value={pw} onChange={e=>setPw(e.target.value)}/></label>{err&&<div className="err">{err}</div>}<button className="btn wide" disabled={busy}>Update password</button></form>}</Shell>}

export function VerifyEmail(){const {fbUser,user,refresh,logout,error}=useAuth();const [note,setNote]=useState('');const {err,run,busy}=useAction();
 if(user)return <Navigate to={home(user.role)} replace/>;if(!fbUser)return <Navigate to="/login" replace/>;
 if(fbUser.emailVerified)return <Shell title="Account unavailable" sub={error||'This account cannot be used right now.'}><button className="btn wide" onClick={logout}>Log out</button></Shell>;
 return <Shell title="Verify your email" sub={`We sent a link to ${fbUser.email}. Open it, then come back here.`}>
  {note&&<div className="ok">{note}</div>}{err&&<div className="err">{err}</div>}
  <button className="btn wide" disabled={busy} onClick={()=>run(async()=>{await refresh();setNote('Not verified yet – check your inbox.')})}>I've verified my email</button>
  <button className="btn ghost wide" disabled={busy} onClick={()=>run(async()=>{await sendEmailVerification(fbUser,{url:location.origin+'/login'});setNote('Verification email sent again.')})}>Resend email</button>
  <button className="link" onClick={logout}>Use a different account</button></Shell>}
