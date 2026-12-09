const {Schema,model}=require('mongoose');const Id=Schema.Types.ObjectId;
const mk=(n,d,ix)=>{const s=new Schema(d,{timestamps:true});ix&&ix(s);return model(n,s)};
exports.PERMS=['students','courses','subjects','chapters','topics','materials','questions','tests','results','affairs','announcements'];
exports.User=mk('User',{uid:{type:String,unique:true,required:true},email:{type:String,unique:true,lowercase:true,required:true},name:String,
 mobile:{type:String,unique:true,sparse:true},targetYear:Number,optionalSubject:String,
 role:{type:String,enum:['student','admin','superadmin'],default:'student'},permissions:[String],active:{type:Boolean,default:true}});
exports.Course=mk('Course',{title:{type:String,required:true},description:String,price:Number,published:{type:Boolean,default:false}});
exports.Subject=mk('Subject',{name:{type:String,required:true},paper:String,course:{type:Id,ref:'Course'}});
exports.Chapter=mk('Chapter',{name:{type:String,required:true},subject:{type:Id,ref:'Subject'}});
exports.Topic=mk('Topic',{name:{type:String,required:true},chapter:{type:Id,ref:'Chapter'}});
exports.Material=mk('Material',{title:{type:String,required:true},category:{type:String,default:'notes'},subject:String,file:String,published:{type:Boolean,default:false}});
exports.Question=mk('Question',{text:{type:String,required:true},options:{type:[String],validate:v=>v.length===4},answer:{type:Number,min:0,max:3,required:true},
 explanation:String,subject:String,topic:String,exam:{type:String,default:'Prelims'},paper:String,type:{type:String,enum:['mcq','pyq'],default:'mcq'},
 year:Number,published:{type:Boolean,default:false}});
exports.Test=mk('Test',{title:{type:String,required:true},kind:{type:String,enum:['prelims','csat'],default:'prelims'},scope:{type:String,enum:['sectional','full'],default:'full'},
 subject:String,duration:{type:Number,default:120},marks:{type:Number,default:2},negative:{type:Number,default:0.66},questions:[{type:Id,ref:'Question'}],published:{type:Boolean,default:false}});
exports.Affair=mk('Affair',{title:{type:String,required:true},date:Date,category:String,summary:String,published:{type:Boolean,default:false}});
exports.Announcement=mk('Announcement',{title:{type:String,required:true},message:String,published:{type:Boolean,default:false}});
exports.Attempt=mk('Attempt',{user:{type:Id,ref:'User',index:true},test:{type:Id,ref:'Test'},title:String,answers:[{_id:false,q:Id,choice:Number}],
 score:Number,total:Number,correct:Number,wrong:Number,unattempted:Number,accuracy:Number,timeTaken:Number,
 bySubject:[{_id:false,subject:String,correct:Number,wrong:Number,unattempted:Number}]});
exports.Practice=mk('Practice',{user:Id,question:{type:Id,ref:'Question'},correct:Boolean},s=>s.index({user:1,question:1},{unique:true}));
exports.Activity=mk('Activity',{user:Id,day:String},s=>s.index({user:1,day:1},{unique:true}));
exports.Bookmark=mk('Bookmark',{user:Id,question:{type:Id,ref:'Question'}},s=>s.index({user:1,question:1},{unique:true}));
