const M=require('./models');const day=()=>new Date().toISOString().slice(0,10);
// Server-side grading: correct answers never reach the client before submission.
module.exports=async(user,qs,answers,timeTaken,{title,test,marks=2,negative=0.66})=>{
 const pick=new Map(answers.map(a=>[String(a.q),a.choice]));let correct=0,wrong=0,unattempted=0;const sub={},log=[];
 for(const q of qs){const c=pick.get(String(q._id));const b=sub[q.subject||'General']??={subject:q.subject||'General',correct:0,wrong:0,unattempted:0};
  if(!Number.isInteger(c)||c<0||c>3){unattempted++;b.unattempted++}
  else if(c===q.answer){correct++;b.correct++;log.push([q._id,true])}else{wrong++;b.wrong++;log.push([q._id,false])}}
 const attempted=correct+wrong;
 const a=await M.Attempt.create({user:user._id,test,title,answers:qs.map(q=>({q:q._id,choice:Number.isInteger(pick.get(String(q._id)))?pick.get(String(q._id)):null})),
  score:+(correct*marks-wrong*negative).toFixed(2),total:qs.length*marks,correct,wrong,unattempted,accuracy:attempted?Math.round(correct/attempted*100):0,
  timeTaken:Math.max(0,Math.min(+timeTaken||0,86400)),bySubject:Object.values(sub)});
 if(log.length)await M.Practice.bulkWrite(log.map(([q,ok])=>({updateOne:{filter:{user:user._id,question:q},update:{correct:ok},upsert:true}})));
 await M.Activity.updateOne({user:user._id,day:day()},{},{upsert:true});return a};
