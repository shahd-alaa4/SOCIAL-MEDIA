"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthenticationService = void 0;
const exceptions_1 = require("../../common/exceptions");
const user_repository_1 = require("./../../DB/repository/user.repository");
const index_1 = require("./../../common/utils/securtiy/index");
const email_1 = require("../../common/utils/email");
const service_1 = require("../../common/service");
const enums_1 = require("../../common/enums");
const otp_1 = require("../../common/utils/otp");
const google_auth_library_1 = require("google-auth-library");
class AuthenticationService {
    userRepository;
    redis;
    tokenService;
    notification;
    constructor() {
        this.userRepository = new user_repository_1.UserRepository();
        this.tokenService = new service_1.TokenService();
        this.redis = service_1.redisService;
        this.notification = service_1.notificationService;
    }
    async login({ email, password, FCM }, issuer) {
        const user = await this.userRepository.findOne({
            filter: { email, provider: enums_1.ProviderEnum.SYSTEM, confirmEmail: { $exists: false } },
        });
        if (!user) {
            throw new exceptions_1.BadRequestException("Invalid login credentials ");
        }
        if (!await (0, index_1.compareHash)({ plaintext: password, cipherText: user.password })) {
            throw new exceptions_1.NotfoundException("Invalid login credentials");
        }
        if (FCM) {
            await this.redis.addFCM(user._id, FCM);
            const tokens = await this.redis.getFCMs(user._id);
            if (tokens?.length) {
                await this.notification.sendNotifications({ tokens, data: { title: "Login", body: `New Login at ${new Date()}` } });
            }
        }
        return await this.tokenService.createLoginCredentials(user, issuer);
    }
    async signup({ email, username, password, phone }) {
        const checkUserExist = await this.userRepository.findOne({
            filter: { email },
            projection: "email",
            options: { lean: false }
        });
        if (checkUserExist)
            throw new exceptions_1.ConfllictException("Email exist");
        const result = await this.userRepository.createOne({
            data: {
                email,
                username,
                password,
                phone: phone,
                provider: enums_1.ProviderEnum.SYSTEM
            }
        });
        if (!result) {
            throw new exceptions_1.BadRequestException("Fail");
        }
        this.sendEmailOtp({
            email,
            subject: enums_1.EmailEnum.CONFIRM_EMAIL,
            title: "Verify account"
        });
        return result.toJSON();
    }
    async sendEmailOtp({ title, subject, email }) {
        const blockOtpTTl = await this.redis.ttl(this.redis.otpBlokKey({ email, subject }));
        if (blockOtpTTl > 0) {
            throw new exceptions_1.BadRequestException(`Sorry we cannot request new otp while current otp is blocked ${blockOtpTTl}`);
        }
        const currentOtpTTL = await this.redis.ttl(this.redis.otpKey({ email, subject }));
        if (currentOtpTTL > 0) {
            throw new exceptions_1.BadRequestException(`Sorry we cannot request new otp while current otp is  ${currentOtpTTL}`);
        }
        if (await this.redis.get(this.redis.maxAttemptOtpKey({ email, subject })) >= 3) {
            await this.redis.set({
                key: this.redis.otpBlokKey({ email, subject }),
                value: 1,
                ttl: 300
            });
            throw new exceptions_1.BadRequestException(`Sorry we cannot request new otp while current otp is blocked${300}seconds`);
        }
        const code = await (0, otp_1.createNumberOtp)();
        await this.redis.set({
            key: this.redis.otpKey({ email, subject }),
            value: await (0, index_1.generateHash)({ plaintext: `${code}` }),
            ttl: 120
        });
        email_1.emailEmitter.emit("sendEmail", async () => {
            await (0, email_1.sendEmail)({
                to: email,
                subject,
                html: (0, email_1.emailTemplate)({ code, title })
            });
            await this.redis.increment(this.redis.maxAttemptOtpKey({ email, subject }));
        });
        return;
    }
    async confirmEmail({ email, otp }) {
        const account = await this.userRepository.findOne({
            filter: {
                email,
                confirmEmail: { $exists: false },
                provider: enums_1.ProviderEnum.SYSTEM
            }
        });
        if (!account) {
            throw new exceptions_1.NotfoundException("Fail to find matching account");
        }
        const hashOtp = await this.redis.get(this.redis.otpKey({ email, subject: enums_1.EmailEnum.CONFIRM_EMAIL }));
        if (!hashOtp) {
            throw new exceptions_1.NotfoundException("Expired otp");
        }
        if (!await (0, index_1.compareHash)({ plaintext: otp, cipherText: hashOtp })) {
            throw new exceptions_1.ConfllictException("Invalid otp");
        }
        account.confirmEmail = new Date();
        await account.save();
        await this.redis.deleteKey(await this.redis.keys(this.redis.otpKey({ email })));
        console.log("email:", email);
        return;
    }
    ;
    async reSendConfirmEmail({ email }) {
        const account = await this.userRepository.findOne({
            filter: {
                email,
                confirmEmail: { $exists: false },
                provider: enums_1.ProviderEnum.SYSTEM
            }
        });
        if (!account) {
            throw new exceptions_1.NotfoundException("Fail to find matching account");
        }
        const remainingTime = await this.redis.ttl(this.redis.otpKey({ email, subject: enums_1.EmailEnum.CONFIRM_EMAIL }));
        if (remainingTime > 0) {
            throw new exceptions_1.ConfllictException(`Sorry we cannot provide new otp until one is expired you can try again later after ${remainingTime}`);
        }
        await this.sendEmailOtp({ title: "verify_Email", subject: enums_1.EmailEnum.CONFIRM_EMAIL, email });
        return;
    }
    ;
    async verifyGoogleAccount(idToken) {
        const client = new google_auth_library_1.OAuth2Client();
        const ticket = await client.verifyIdToken({
            idToken,
            audience: process.env.CLIENT_IDS
        });
        if (!ticket) {
            throw new exceptions_1.BadRequestException("Google verification failed");
        }
        const payload = ticket.getPayload();
        if (!payload) {
            throw new exceptions_1.BadRequestException("Invalid Google payload");
        }
        return payload;
    }
    async loginWithGmail(idToken, issuer) {
        const payload = await this.verifyGoogleAccount(idToken);
        const user = await this.userRepository.findOne({
            filter: {
                email: payload.email,
                provider: enums_1.ProviderEnum.GOOGLE
            }
        });
        if (!user) {
            throw new exceptions_1.NotfoundException("Not registered account");
        }
        return await this.tokenService.createLoginCredentials(user, issuer);
    }
    async signupWithGmail(idToken, issuer) {
        const payload = await this.verifyGoogleAccount(idToken);
        const checkExist = await this.userRepository.findOne({
            filter: { email: payload.email }
        });
        if (checkExist) {
            if (checkExist.provider != enums_1.ProviderEnum.GOOGLE) {
                throw new exceptions_1.ConfllictException("Invalid Login provider");
            }
            return { status: 200, credentials: await this.loginWithGmail(idToken, issuer) };
        }
        const user = await this.userRepository.createOne({
            data: {
                firstname: payload.given_name,
                lastname: payload.family_name,
                email: payload.email,
                profilePicture: payload.picture,
                confirmEmail: new Date(),
                provider: enums_1.ProviderEnum.GOOGLE,
            }
        });
        return { status: 201, credentials: await this.tokenService.createLoginCredentials(user, issuer) };
    }
    async requestForgotPasswordCode({ email }) {
        const account = await this.userRepository.findOne({
            filter: {
                email,
                confirmEmail: { $exists: true },
                provider: enums_1.ProviderEnum.SYSTEM
            }
        });
        if (!account) {
            throw new exceptions_1.NotfoundException("Fail to find matching account");
        }
        await this.sendEmailOtp({ title: "Reset Password", subject: enums_1.EmailEnum.FORGOT_PASSWORD, email });
        return;
    }
    ;
    async verifyForgotPasswordCode({ email, otp }) {
        const hashOtp = await this.redis.get(this.redis.otpKey({ email, subject: enums_1.EmailEnum.FORGOT_PASSWORD }));
        if (!hashOtp) {
            throw new exceptions_1.NotfoundException("Expired otp");
        }
        if (!await (0, index_1.compareHash)({ plaintext: otp, cipherText: hashOtp })) {
            throw new exceptions_1.ConfllictException("Invalid otp");
        }
        return;
    }
    ;
    async resetForgotPasswordCode({ email, password, otp }) {
        await this.verifyForgotPasswordCode({ email, otp });
        const account = await this.userRepository.findOneAndUpdate({
            filter: { email },
            update: {
                password: await (0, index_1.generateHash)({ plaintext: password }),
                changeCredentialsTime: new Date(Date.now())
            },
            options: { new: true }
        });
        if (!account?._id) {
            throw new exceptions_1.NotfoundException("Fail to reset this account password");
        }
        const otpKeys = await this.redis.keys(this.redis.otpKey({ email, subject: enums_1.EmailEnum.FORGOT_PASSWORD }));
        const tokenKeys = await this.redis.keys(this.redis.baseRevokeTokenKey(account._id));
        await this.redis.deleteKey([...otpKeys, ...tokenKeys]);
        return;
    }
    ;
}
exports.AuthenticationService = AuthenticationService;
exports.default = new AuthenticationService();
