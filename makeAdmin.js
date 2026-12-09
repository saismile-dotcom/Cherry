// Usage: npm run make-admin -- you@example.com   (the person must have signed up once first)
require('dotenv').config();const m=require('mongoose');const {User}=require('../models');
(async()=>{await m.connect(process.env.MONGO_URI);const u=await User.findOneAndUpdate({email:String(process.argv[2]||'').toLowerCase()},{role:'superadmin'});
console.log(u?'Superadmin set':'User not found – sign up first');process.exit()})();
