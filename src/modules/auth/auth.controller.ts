import { type Request, type Response, type NextFunction, Router } from "express";
import authService from "./auth.service"
import { successResponse } from "../../common/response";
import * as validators from "./auth.validation";
import { validation } from "../../middleware/validation.middleware";
import { ILoginResponse } from "./auth.entity";

const router = Router()

router.post("/login",
  validation(validators.login),
  async (req: Request, res: Response, next: NextFunction): Promise<Response> => {

    const data = await authService.login(req.body, `${req.protocol}://${req.host}`)
    return successResponse<ILoginResponse>({ res, data })
  })

router.post("/signup",
  validation(validators.signup),
  async (req: Request, res: Response, next: NextFunction): Promise<Response> => {

    const data = await authService.signup(req.body)
    return successResponse<any>({ res, status: 201, data })
  })


router.patch("/confirm-email", validation(validators.confirmEmail),
  async (req: Request, res: Response, next: NextFunction): Promise<Response> => {
    const data = await authService.confirmEmail(req.body);
    return successResponse<any>({ res, data })
  });

router.patch("/resend-confirm-email", validation(validators.reSendConfirmEmail),
  async (req: Request, res: Response, next: NextFunction): Promise<Response> => {
    const data = await authService.reSendConfirmEmail(req.body);
    return successResponse<any>({ res, data })
  });


router.post("/signup/gmail", async (req, res, next) => {

  const { status, credentials } = await authService.signupWithGmail(req.body.idToken, `${req.protocol}://${req.host}`)
  return successResponse({ res, status, data: { ...credentials } })
})




router.post("/request-forgot-password-code", validation(validators.reSendConfirmEmail), async (req, res, next) => {
  await authService.requestForgotPasswordCode(req.body);
  return successResponse({ res, status: 201 });
});

router.patch("/verify-forgot-password-code", validation(validators.confirmEmail),
  async (req, res, next) => {
    await authService.verifyForgotPasswordCode(req.body);
    return successResponse({ res, status: 200 });
  });

router.patch("/reset-forgot-password-code", validation(validators.resetPassword),
  async (req, res, next) => {
    await authService.resetForgotPasswordCode(req.body);
    return successResponse({ res, status: 200 });
  });

export default router