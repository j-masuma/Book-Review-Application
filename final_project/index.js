const express = require('express');
const jwt = require('jsonwebtoken');
const session = require('express-session')
const customer_routes = require('./router/auth_users.js').authenticated;
const genl_routes = require('./router/general.js').general;

const app = express();

app.use(express.json());

app.use("/customer",session({secret:"fingerprint_customer",resave: true, saveUninitialized: true}))

app.use("/customer/auth/*", function auth(req,res,next){
//Write the authenication mechanism here
    try{
        if(!req.session){
            return res.status(401).json({message:'Not Authenticated, no session!'})
        }
        const token = req.session.authorization && req.session.authorization.accessToken;
        if(!token){
            return res.status(401).json({message: 'Not authenticated, no token in session!'})
        }
        const secret = process.env.ACCESS_TOKEN_SECRET || 'access';
        jwt.verify(token, secret, (err, payload)=>{
            if(err){
                return res.status(403).json({ message: 'Invalid or expired session token.' });
            }
            req.user = payload;
            next();
        })
    }catch(err){
        console.error("Auth middleware error:", error);
        res.status(500).json({ message: "Internal Server Error" });
    }
});
 
const PORT =5000;

app.use("/customer", customer_routes);
app.use("/", genl_routes);

app.listen(PORT,()=>console.log("Server is running"));
