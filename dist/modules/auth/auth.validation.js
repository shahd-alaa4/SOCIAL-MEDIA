"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.signup = exports.login = exports.resetPassword = exports.confirmEmail = exports.reSendConfirmEmail = void 0;
const zod_1 = require("zod");
const general_validation_1 = require("../../common/validation/general.validation");
exports.reSendConfirmEmail = {
    body: zod_1.z.strictObject({
        email: general_validation_1.generalValidationFields.email,
    })
};
exports.confirmEmail = {
    body: exports.reSendConfirmEmail.body.safeExtend({
        otp: general_validation_1.generalValidationFields.otp,
    })
};
exports.resetPassword = {
    body: exports.confirmEmail.body.safeExtend({
        password: general_validation_1.generalValidationFields.password,
        confirmPassword: general_validation_1.generalValidationFields.confirmPassword
    }).refine((data) => data.password === data.confirmPassword, {
        message: "password mismatch with confirm password"
    })
};
exports.login = {
    body: exports.reSendConfirmEmail.body.safeExtend({
        email: general_validation_1.generalValidationFields.email,
        password: general_validation_1.generalValidationFields.password,
        FCM: zod_1.z.string().optional()
    })
};
exports.signup = {
    body: exports.login.body.safeExtend({
        username: general_validation_1.generalValidationFields.username,
        phone: general_validation_1.generalValidationFields.phone.optional(),
        confirmPassword: general_validation_1.generalValidationFields.confirmPassword
    }).refine((data) => data.password === data.confirmPassword, {
        message: "password mismatch with confirm password"
    })
};
