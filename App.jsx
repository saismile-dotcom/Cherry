import {Routes,Route,Navigate} from 'react-router-dom';import {useAuth,home} from './AuthContext';
import {Login,Register,Forgot,Action,VerifyEmail} from './Auth';import Admin from './admin/Admin';import Student from './student/Student';
const Splash=()=><div className="center"><div className="spin"/></div>;
function Protect({roles,children}){const {loading,user,fbUser}=useAuth();
 if(loading)return <Splash/>;if(!fbUser)return <Navigate to="/login" replace/>;if(!user)return <Navigate to="/verify-email" replace/>;
 return roles.includes(user.role)?children:<Navigate to={home(user.role)} replace/>}
function Root(){const {loading,user,fbUser}=useAuth();if(loading)return <Splash/>;
 return <Navigate to={user?home(user.role):fbUser?'/verify-email':'/login'} replace/>}
export default function App(){return <Routes>
 <Route path="/" element={<Root/>}/><Route path="/login" element={<Login/>}/><Route path="/register" element={<Register/>}/>
 <Route path="/forgot-password" element={<Forgot/>}/><Route path="/reset-password" element={<Action/>}/><Route path="/auth/action" element={<Action/>}/>
 <Route path="/verify-email" element={<VerifyEmail/>}/>
 <Route path="/student/*" element={<Protect roles={['student']}><Student/></Protect>}/>
 <Route path="/admin/*" element={<Protect roles={['admin','superadmin']}><Admin/></Protect>}/>
 <Route path="*" element={<Navigate to="/"/>}/></Routes>}
