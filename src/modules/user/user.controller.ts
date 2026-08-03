import { Router } from "express";
import { authentication, authorization } from "../../middleware";
import { endpoint } from "./user.authorization";
import { NextFunction, Request, Response } from 'express';
import { successResponse } from "../../common/response";
import userService from "./user.service";
import { storageApproachEnum, TokenTypeEnum } from "../../common/enums";
import { cloudFileUpload, fileFieldValidation } from "../../common/utils/multer";
import { chatRouter } from "../chat";


const router = Router()
router.use("/:userId/chat", chatRouter)


router.patch("/profile-image",
    authentication(),
    async (req: Request, res: Response, next: NextFunction) => {

        const data = await userService.profileImage(req.body, req.user)
        return successResponse({ res, data })
    })

router.patch("/profile-cover-image",
    authentication(),
    cloudFileUpload({
        storageApproach: storageApproachEnum.DISK,
        validation: fileFieldValidation.image,
    }).array("attachments", 2),
    async (req: Request, res: Response, next: NextFunction) => {

        const data = await userService.profileCoverImage(req.files as Express.Multer.File[], req.user)
        return successResponse({ res, data })
    })


router.get("/",
    authentication(),
    authorization(endpoint.profile),
    async (req: Request, res: Response, next: NextFunction) => {

        const data = await userService.profile(req.user)
        return successResponse({ res, data })
    })



router.post("/logout", authentication(),
    async (req: Request, res: Response, next: NextFunction) => {
        const status = await userService.logout(req.body, req.user, req.decoded as { jti: string, iat: number, sub: string })
        return successResponse({ res, status })

    })

router.post("/rotate", authentication(TokenTypeEnum.REFRESH),
    async (req: Request, res: Response, next: NextFunction) => {
        const credentials = await userService.rotateToken(req.user,
            req.decoded as { jti: string, iat: number, sub: string }, `${req.protocol}://${req.host}`)
        return successResponse({ res, data: { ...credentials } })

    })

router.delete("/", authentication(),
    async (req: Request, res: Response, next: NextFunction) => {
        const data = await userService.deleteProfile(req.user)
        return successResponse({ res, data })

    })


export default router