import express from 'express'
import { authRouter, chatRouter, postRouter, realtimeGateway, userRouter } from './modules'
import { authentication, globalErrorHandler } from './middleware'
import connectionDB from './DB/connection.db'
import { PORT } from './config/config'
import { redisService, s3Service } from './common/service'
import { pipeline } from "node:stream"
import { promisify } from "node:util"
import { successResponse } from './common/response'
import cors from 'cors';
import { createHandler } from 'graphql-http/lib/use/express'
import { schema } from './modules/graphql/schema.gql'
import { Server as HttpServerType } from "node:http"

const s3WriteStream = promisify(pipeline)

const bootstrap = async () => {
    const app: express.Express = express()
    app.use(cors(), express.json())


    app.all("/graphql", authentication(), createHandler({ schema: schema, context: (req) => ({ user: req.raw.user, decoded: req.raw.decoded }) }))


    //application routing
    app.use("/auth", authRouter)
    app.use("/post", postRouter)
    app.use("/user", userRouter)
    app.use("/chat", chatRouter)

    app.get("/uploads/*path", async (req: express.Request, res: express.Response, next: express.NextFunction) => {
        const { download, filename } = req.query as { download: string, filename: string }
        const { path } = req.params as { path: string[] }
        const Key = path.join("/")
        const { Body, ContentType } = await s3Service.getAsset({ Key })

        res.setHeader(
            "Content-Type",
            ContentType || "application/octet-stream"
        )
        res.set("Cross-Origin-Resource-Policy", "cross-origin")
        if (download === "true") {
            res.setHeader("Content-Disposition", `attachment; filename="${filename || Key.split("/").pop()}"`)
        }
        return await s3WriteStream(Body as NodeJS.ReadableStream, res)
    })


    app.get("/pre-signed/*path", async (req: express.Request, res: express.Response, next: express.NextFunction) => {
        const { download, filename } = req.query as { download: string, filename: string }
        const { path } = req.params as { path: string[] }
        const Key = path.join("/")
        const url = await s3Service.createPreSinedFitchLink({ Key, download, filename })
        return successResponse({ res, data: { url } })
    })

    app.get("/*dummy", (req: express.Request, res: express.Response, next: express.NextFunction): express.Response => {
        return res.status(404).json({ message: "Invalid application routing" })
    })


    app.use(globalErrorHandler)

    await connectionDB()
    await redisService.connect()


    const httpServer: HttpServerType = app.listen(PORT, () => {
        console.log(`Server is running on port ${PORT}`);

    })
    await realtimeGateway.initializeIo(httpServer)

    console.log("Application bootstrap successfully");

}

export default bootstrap