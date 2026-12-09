const r=require('express').Router();const M=require('../models');const {auth,role}=require('../auth');const grade=require('../grade');
r.use(auth(),role('student'));
const iso=d=>d.toISOString().slice(0,10);const HIDE='-answer -explanation';
r.get('/home',async(q,s)=>{const u=q.user._id;
 const [days,attempts,tests,ann,practised,totalQ,today]=await Promise.all([M.Activity.find({user:u}),M.Attempt.find({user:u}).sort('-createdAt').limit(5),
  M.Test.find({published:true}).sort('-createdAt').limit(20),M.Announcement.find({published:true}).sort('-createdAt').limit(5),
  M.Practice.countDocuments({user:u}),M.Question.countDocuments({published:true}),M.Practice.countDocuments({user:u,updatedAt:{$gte:new Date(iso(new Date()))}})]);
 const set=new Set(days.map(d=>d.day));let streak=0,d=new Date();if(!set.has(iso(d)))d.setDate(d.getDate()-1);while(set.has(iso(d))){streak++;d.setDate(d.getDate()-1)}
 const done=new Set((await M.Attempt.find({user:u,test:{$ne:null}}).select('test')).map(a=>String(a.test)));
 const weekAgo=new Date(Date.now()-7*864e5);
 s.json({streak,progress:totalQ?Math.round(practised/totalQ*100):0,announcements:ann,recent:attempts,upcoming:tests.filter(t=>!done.has(String(t._id))).slice(0,5),
  tasks:[{label:'Practise 10 questions today',done:today>=10,detail:`${Math.min(today,10)}/10`},{label:'Complete one test this week',done:attempts.some(a=>a.createdAt>weekAgo)}]})});
r.get('/courses',async(q,s)=>{const c=await M.Course.find({published:true}).lean();const subs=await M.Subject.find().lean();s.json(c.map(x=>({...x,subjects:subs.filter(y=>String(y.course)===String(x._id))})))});
r.get('/materials',async(q,s)=>s.json(await M.Material.find({published:true,...(q.query.category&&{category:String(q.query.category)})}).sort('-createdAt')));
r.get('/affairs',async(q,s)=>s.json(await M.Affair.find({published:true}).sort('-date').limit(200)));
r.get('/questions',async(q,s)=>{const f={published:true};
 for(const k of ['exam','subject','topic','paper','type'])if(q.query[k])f[k]=String(q.query[k]);if(q.query.year)f.year=Number(q.query.year);
 if(q.query.random)return s.json(await M.Question.aggregate([{$match:f},{$sample:{size:Math.min(+q.query.random||10,50)}},{$project:{answer:0,explanation:0}}]));
 s.json(await M.Question.find(f).select(HIDE).sort('-year').limit(300))});
r.post('/questions/:id/check',async(q,s)=>{const x=await M.Question.findOne({_id:q.params.id,published:true});if(!x)return s.status(404).json({error:'Not found'});
 const ok=Number(q.body.choice)===x.answer;await M.Practice.updateOne({user:q.user._id,question:x._id},{correct:ok},{upsert:true});
 await M.Activity.updateOne({user:q.user._id,day:iso(new Date())},{},{upsert:true});s.json({correct:ok,answer:x.answer,explanation:x.explanation})});
r.get('/tests',async(q,s)=>{const f={published:true};if(q.query.kind)f.kind=String(q.query.kind);
 s.json((await M.Test.find(f).sort('-createdAt').lean()).map(t=>({...t,count:t.questions.length,questions:undefined})))});
r.get('/tests/:id',async(q,s)=>{const t=await M.Test.findOne({_id:q.params.id,published:true}).lean();if(!t)return s.status(404).json({error:'Not found'});
 const qs=await M.Question.find({_id:{$in:t.questions},published:true}).select(HIDE).lean();const by=new Map(qs.map(x=>[String(x._id),x]));
 s.json({test:{...t,questions:undefined},questions:t.questions.map(i=>by.get(String(i))).filter(Boolean)})});
r.post('/tests/:id/submit',async(q,s)=>{const t=await M.Test.findOne({_id:q.params.id,published:true});if(!t)return s.status(404).json({error:'Not found'});
 const qs=await M.Question.find({_id:{$in:t.questions},published:true});
 s.json(await grade(q.user,qs,q.body.answers||[],q.body.timeTaken,{title:t.title,test:t._id,marks:t.marks,negative:t.negative}))});
r.post('/sessions/submit',async(q,s)=>{const ids=(q.body.ids||[]).slice(0,200);const qs=await M.Question.find({_id:{$in:ids},published:true});
 s.json(await grade(q.user,qs,q.body.answers||[],q.body.timeTaken,{title:String(q.body.title||'Practice').slice(0,100)}))});
r.get('/attempts',async(q,s)=>s.json(await M.Attempt.find({user:q.user._id}).sort('-createdAt').limit(100)));
r.get('/attempts/:id',async(q,s)=>{const a=await M.Attempt.findOne({_id:q.params.id,user:q.user._id});if(!a)return s.status(404).json({error:'Not found'});
 const qs=await M.Question.find({_id:{$in:a.answers.map(x=>x.q)}});const by=new Map(qs.map(x=>[String(x._id),x]));
 s.json({a,questions:a.answers.map(x=>by.get(String(x.q))).filter(Boolean)})});
r.get('/bookmarks',async(q,s)=>{const b=await M.Bookmark.find({user:q.user._id}).populate({path:'question',select:HIDE});s.json(b.map(x=>x.question).filter(Boolean))});
r.post('/bookmarks/:qid',async(q,s)=>{const f={user:q.user._id,question:q.params.qid};const d=await M.Bookmark.findOneAndDelete(f);if(!d)await M.Bookmark.create(f);s.json({bookmarked:!d})});
r.get('/incorrect',async(q,s)=>{const p=await M.Practice.find({user:q.user._id,correct:false}).populate('question');s.json(p.map(x=>x.question).filter(Boolean))});
r.get('/performance',async(q,s)=>{const as=await M.Attempt.find({user:q.user._id}).sort('createdAt');const sub={};
 as.forEach(a=>a.bySubject.forEach(b=>{const x=sub[b.subject]??={subject:b.subject,correct:0,wrong:0,unattempted:0};x.correct+=b.correct;x.wrong+=b.wrong;x.unattempted+=b.unattempted}));
 s.json({trend:as.map(a=>({date:a.createdAt.toISOString().slice(5,10),title:a.title,score:a.score,accuracy:a.accuracy})),
  subjects:Object.values(sub).map(x=>({...x,accuracy:x.correct+x.wrong?Math.round(x.correct/(x.correct+x.wrong)*100):0}))})});
r.put('/profile',async(q,s)=>{const b=q.body;if(b.mobile&&!/^[6-9]\d{9}$/.test(b.mobile))return s.status(400).json({error:'Invalid mobile number'});
 Object.assign(q.user,{name:String(b.name||q.user.name).slice(0,80),targetYear:Number(b.targetYear)||q.user.targetYear,optionalSubject:String(b.optionalSubject??q.user.optionalSubject).slice(0,60),...(b.mobile&&{mobile:b.mobile})});
 await q.user.save();s.json(q.user)});
module.exports=r;
