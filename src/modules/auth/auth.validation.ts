import { z } from "zod";
import { generalValidationFields } from "../../common/validation/general.validation";

export const reSendConfirmEmail = {
    body: z.strictObject({
        email: generalValidationFields.email,
    })
}

export const confirmEmail = {
    body: reSendConfirmEmail.body.safeExtend({
        otp: generalValidationFields.otp,
    })
}

export const resetPassword = {
    body: confirmEmail.body.safeExtend({
        password: generalValidationFields.password,
        confirmPassword: generalValidationFields.confirmPassword
    }).refine((data) => data.password === data.confirmPassword, {
        message: "password mismatch with confirm password"
    })
}

export const login = {
    body: reSendConfirmEmail.body.safeExtend({
        email: generalValidationFields.email,
        password: generalValidationFields.password,
        FCM: z.string().optional()
    })
}

export const signup = {
    body: login.body.safeExtend({
        username: generalValidationFields.username,
        phone: generalValidationFields.phone.optional(),
        confirmPassword: generalValidationFields.confirmPassword
    }).refine((data) => data.password === data.confirmPassword, {
        message: "password mismatch with confirm password"
    })

}




