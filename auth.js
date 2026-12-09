const r=require('express').Router();const {User}=require('../models');const {auth}=require('../auth');
const pub=u=>({_id:u._id,email:u.email,name:u.name,mobile:u.mobile,targetYear:u.targetYear,optionalSubject:u.optionalSubject,role:u.role,permissions:u.permissions});
// Creates the profile on first login/registration. Role is ALWAYS 'student' here; the request body can never set it.
r.post('/sync',auth({sync:true}),async(q,s)=>{
 let u=await User.findOne({uid:q.fb.uid});const b=q.body||{};
 if(!u){const email=(q.fb.email||'').toLowerCase();
  if(!email)return s.status(400).json({error:'Email required'});
  if(await User.findOne({email}))return s.status(409).json({error:'This email is already registered'});
  if(b.mobile&&!/^[6-9]\d{9}$/.test(b.mobile))return s.status(400).json({error:'Enter a valid 10-digit mobile number'});
  try{u=await User.create({uid:q.fb.uid,email,name:String(b.name||q.fb.name||email).slice(0,80),mobile:b.mobile||undefined,
   targetYear:Number(b.targetYear)||undefined,optionalSubject:String(b.optionalSubject||'').slice(0,60),role:'student'})}
  catch(e){if(e.code===11000)return s.status(409).json({error:'Email or mobile number already registered'});throw e}}
 if(!u.active)return s.status(403).json({error:'Account unavailable'});
 s.json(pub(u))});
r.get('/me',auth(),(q,s)=>s.json(pub(q.user)));
module.exports=r;
