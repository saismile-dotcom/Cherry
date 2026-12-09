const r=require('express').Router();const M=require('../models');const {auth,role,can}=require('../auth');
const multer=require('multer'),XLSX=require('xlsx'),path=require('path');
r.use(auth(),role('admin','superadmin'));
const R={courses:M.Course,subjects:M.Subject,chapters:M.Chapter,topics:M.Topic,materials:M.Material,questions:M.Question,tests:M.Test,affairs:M.Affair,announcements:M.Announcement};
const strip=({_id,createdAt,updatedAt,__v,...b})=>b;
for(const [k,Model] of Object.entries(R)){
 r.get('/'+k,can(k),async(q,s)=>s.json(await Model.find().sort('-createdAt').limit(2000)));
 r.post('/'+k,can(k),async(q,s)=>s.status(201).json(await Model.create(strip(q.body))));
 r.put('/'+k+'/:id',can(k),async(q,s)=>s.json(await Model.findByIdAndUpdate(q.params.id,strip(q.body),{new:true,runValidators:true})));
 r.delete('/'+k+'/:id',can(k),async(q,s)=>{await Model.findByIdAndDelete(q.params.id);s.json({ok:true})});}
// Study material upload (whitelisted types, random filenames, 25 MB)
const EXT=['.pdf','.docx','.pptx','.png','.jpg'];
const up=multer({storage:multer.diskStorage({destination:path.join(__dirname,'../uploads'),filename:(q,f,cb)=>cb(null,Date.now()+'-'+Math.random().toString(36).slice(2)+path.extname(f.originalname).toLowerCase())}),
 limits:{fileSize:25e6},fileFilter:(q,f,cb)=>cb(null,EXT.includes(path.extname(f.originalname).toLowerCase()))});
r.post('/materials/upload',can('materials'),up.single('file'),async(q,s)=>{
 if(!q.file)return s.status(400).json({error:'Unsupported or missing file (pdf, docx, pptx, png, jpg)'});
 s.status(201).json(await M.Material.create({title:q.body.title||q.file.originalname,category:q.body.category||'notes',subject:q.body.subject,file:q.file.filename,published:q.body.published==='true'}))});
// MCQ / PYQ import from .xlsx or .csv. Columns: text, optionA-D, answer (A-D), explanation, subject, topic, exam, paper, year. Imported as drafts.
r.post('/questions/import',can('questions'),multer().single('file'),async(q,s)=>{
 if(!q.file)return s.status(400).json({error:'No file'});
 const rows=XLSX.utils.sheet_to_json(XLSX.read(q.file.buffer).Sheets[XLSX.read(q.file.buffer).SheetNames[0]]);const docs=[],errors=[];
 rows.forEach((x,i)=>{const o=[x.optionA,x.optionB,x.optionC,x.optionD].map(v=>String(v??'').trim());const a='ABCD'.indexOf(String(x.answer||'').trim().toUpperCase());
  if(!x.text||o.some(v=>!v)||a<0)return errors.push(i+2);
  docs.push({text:String(x.text),options:o,answer:a,explanation:x.explanation,subject:x.subject,topic:x.topic,exam:x.exam||'Prelims',paper:x.paper,year:Number(x.year)||undefined,type:x.year?'pyq':'mcq',published:false})});
 if(docs.length)await M.Question.insertMany(docs);s.json({imported:docs.length,badRows:errors})});
r.get('/stats',async(q,s)=>{const since=new Date(Date.now()-14*864e5);
 const [students,questions,tests,attempts,daily,recent]=await Promise.all([M.User.countDocuments({role:'student'}),M.Question.countDocuments(),M.Test.countDocuments(),M.Attempt.countDocuments(),
  M.Attempt.aggregate([{$match:{createdAt:{$gte:since}}},{$group:{_id:{$dateToString:{format:'%Y-%m-%d',date:'$createdAt'}},count:{$sum:1}}},{$sort:{_id:1}}]),
  M.User.find({role:'student'}).sort('-createdAt').limit(5)]);
 s.json({students,questions,tests,attempts,daily:daily.map(d=>({day:d._id.slice(5),count:d.count})),recent})});
r.get('/students',can('students'),async(q,s)=>s.json(await M.User.find({role:'student'}).sort('-createdAt').limit(2000)));
r.patch('/students/:id',can('students'),async(q,s)=>s.json(await M.User.findOneAndUpdate({_id:q.params.id,role:'student'},{active:!!q.body.active},{new:true})));
r.get('/students/:id/performance',can('students'),async(q,s)=>s.json(await M.Attempt.find({user:q.params.id}).sort('-createdAt').limit(100)));
const results=async id=>M.Attempt.find({test:id}).populate('user','name email').sort('-score');
r.get('/tests/:id/results',can('results'),async(q,s)=>s.json(await results(q.params.id)));
r.get('/tests/:id/results.csv',can('results'),async(q,s)=>{
 const esc=v=>{v=String(v??'');if(/^[=+\-@]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"'};
 const rows=(await results(q.params.id)).map(a=>[a.user?.name,a.user?.email,a.score,a.total,a.correct,a.wrong,a.unattempted,a.accuracy,a.timeTaken,a.createdAt.toISOString()].map(esc).join(','));
 s.type('text/csv').send(['Name,Email,Score,Total,Correct,Wrong,Unattempted,Accuracy %,Time (s),Submitted',...rows].join('\n'))});
// Roles: superadmin only. Superadmin itself can only be set with `npm run make-admin`.
r.get('/admins',role('superadmin'),async(q,s)=>s.json({perms:M.PERMS,admins:await M.User.find({role:{$in:['admin','superadmin']}})}));
r.post('/admins',role('superadmin'),async(q,s)=>{const {email,role:rl,permissions=[]}=q.body;
 if(!['student','admin'].includes(rl))return s.status(400).json({error:'Invalid role'});
 const u=await M.User.findOneAndUpdate({email:String(email).toLowerCase(),role:{$ne:'superadmin'}},{role:rl,permissions:rl==='admin'?permissions.filter(p=>M.PERMS.includes(p)):[]},{new:true});
 u?s.json(u):s.status(404).json({error:'No such user (they must register first)'})});
module.exports=r;
