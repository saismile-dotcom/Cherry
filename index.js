require('dotenv').config();
const express=require('express'),mongoose=require('mongoose'),cors=require('cors'),helmet=require('helmet'),rate=require('express-rate-limit'),path=require('path');
const {auth}=require('./auth');const {Material}=require('./models');
const app=express();
app.use(helmet(),cors({origin:process.env.CLIENT_URL}),express.json({limit:'1mb'}),rate({windowMs:60000,limit:300}));
app.use('/api/auth',require('./routes/auth'));
app.use('/api/admin',require('./routes/admin'));
app.use('/api/student',require('./routes/student'));
// Study files are never public: signed-in verified users only, and students only see published items.
app.get('/api/files/:name',auth(),async(q,s)=>{const f=path.basename(q.params.name);const m=await Material.findOne({file:f});
 if(!m||(!m.published&&q.user.role==='student'))return s.status(404).json({error:'Not found'});s.sendFile(path.resolve(__dirname,'uploads',f))});
app.use((e,q,s,n)=>{console.error(e);const bad=['CastError','ValidationError'].includes(e.name);s.status(bad?400:500).json({error:bad?e.message:'Request failed'})});
mongoose.connect(process.env.MONGO_URI).then(()=>app.listen(process.env.PORT||5000,()=>console.log('API ready')));
