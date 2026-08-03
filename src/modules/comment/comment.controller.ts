import { type Request, type Response, type NextFunction, Router } from "express";
import * as validators from "./comment.validation";
import { cloudFileUpload, fileFieldValidation } from '../../common/utils/multer';
import { authentication, validation } from '../../middleware';
import { successResponse } from "../../common/response";
import { createCommentParamsDto, createReplyOnCommentParamsDto } from "./comment.dto";
import { IComment } from "../../common/interfaces";
import { commentService } from "./comment.service";

const router = Router({ mergeParams: true })


router.post("/", authentication(),
    cloudFileUpload({ validation: fileFieldValidation.image }).array("attachments", 2),
    validation(validators.createComment),
    async (req: Request, res: Response, next: NextFunction): Promise<Response> => {
        const data = await commentService.createComment(req.params as createCommentParamsDto, { ...req.body, files: req.files }, req.user)
        return successResponse<IComment>({ res, status: 201, data })

    })

router.post("/:commentId/reply",
    authentication(),
    cloudFileUpload({ validation: fileFieldValidation.image }).array("attachments", 2),
    validation(validators.replyOnComment),
    async (req: Request, res: Response, next: NextFunction): Promise<Response> => {
        const data = await commentService.replyOnComment(req.params as createReplyOnCommentParamsDto, { ...req.body, files: req.files }, req.user)
        return successResponse<IComment>({ res, status: 201, data })

    })



export default router