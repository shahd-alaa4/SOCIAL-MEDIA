import express from 'express'
import { authRouter } from './modules'
import { globalErrorHandler } from './middleware'
import connectionDB from './DB/connection.db'
import { PORT } from './config/config'
import { redisService } from './common/service'
import { userRouter } from './modules/user'
import cors from "cors"

const bootstrap = async () => {
const app:express.Express=express()

app.use(express.json(),cors())

//application routing
app.use("/auth",authRouter)
// app.use("/post",postRouter)
app.use("/user",userRouter)

app.get("/*dummy",(req:express.Request,res:express.Response,next:express.NextFunction):express.Response=>{
    return res.status(404).json({message:"Invalid application routing"})
})

app.use(globalErrorHandler)

await connectionDB()
await redisService.connect()

app.listen(PORT,()=>{
    console.log(`Server is running on port ${PORT}`);
    
})

    console.log("Application bootstrap successfully");

}

export default bootstrap