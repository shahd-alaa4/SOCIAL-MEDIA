import { z } from "zod";
import { confirmEmail, login, reSendConfirmEmail, resetPassword, signup } from "./auth.validation";

export type LoginDto = z.infer<typeof login.body>

export type SignupDto = z.infer<typeof signup.body>

export type reSendConfirmEmailDto = z.infer<typeof reSendConfirmEmail.body> 

export type confirmEmailDto = z.infer<typeof confirmEmail.body>

export type resetPasswordDto = z.infer<typeof resetPassword.body>

