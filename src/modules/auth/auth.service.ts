import { confirmEmailDto, LoginDto, reSendConfirmEmailDto, resetPasswordDto, SignupDto } from "./auth.dto"
import { IUser } from "../../common/interfaces";
import { BadRequestException, ConfllictException, NotfoundException } from "../../common/exceptions";
import { UserRepository } from './../../DB/repository/user.repository';
import { generateHash, compareHash } from './../../common/utils/securtiy/index';
import { emailEmitter, emailTemplate, sendEmail } from "../../common/utils/email";
import { NotificationService, notificationService, redisService, RedisService, TokenService } from "../../common/service";
import { EmailEnum, ProviderEnum } from "../../common/enums";
import { createNumberOtp } from "../../common/utils/otp";
import { ILoginResponse } from "./auth.entity";
import { OAuth2Client, TokenPayload } from "google-auth-library";


export class AuthenticationService {
  private readonly userRepository: UserRepository
  private readonly redis: RedisService
  private readonly tokenService: TokenService
  private readonly notification: NotificationService

  constructor() {
    this.userRepository = new UserRepository()
    this.tokenService = new TokenService()
    this.redis = redisService
    this.notification = notificationService
  }
  public async login({ email, password, FCM }: LoginDto, issuer: string): Promise<ILoginResponse> {

    const user = await this.userRepository.findOne({
      filter: { email, provider: ProviderEnum.SYSTEM, confirmEmail: { $exists: false } },

    })

    if (!user) {
      throw new BadRequestException("Invalid login credentials ")
    }

    // const failKey = `login_fail:${email}`

    // const attempts = await this.redis.increment(failKey)

    // if(attempts == 1){
    //  await this.redis.set({
    //    key: failKey,
    //    value: 1,
    //    ttl: 300
    //  })
    // }

    // if(attempts >= 5){
    //  throw new ConfllictException("Account blocked for 5 minutes")
    // }


    if (! await compareHash({ plaintext: password, cipherText: user.password })) {
      throw new NotfoundException("Invalid login credentials");
    }

    if (FCM) {
      await this.redis.addFCM(user._id, FCM)

      const tokens = await this.redis.getFCMs(user._id)
      if (tokens?.length) {
        await this.notification.sendNotifications({ tokens, data: { title: "Login", body: `New Login at ${new Date()}` } })
      }
    }

    return await this.tokenService.createLoginCredentials(user, issuer)
  }


  public async signup({ email, username, password, phone }: SignupDto): Promise<IUser> {
    const checkUserExist = await this.userRepository.findOne({
      filter: { email },
      projection: "email",
      options: { lean: false }
    })
    if (checkUserExist) throw new ConfllictException("Email exist")

    const result = await this.userRepository.createOne({
      data: {
        email,
        username,
        password,
        phone: phone as string,
        provider: ProviderEnum.SYSTEM

      }
    })
    if (!result) {
      throw new BadRequestException("Fail")
    }


    this.sendEmailOtp({
      email,
      subject: EmailEnum.CONFIRM_EMAIL,
      title: "Verify account"
    })


    return result.toJSON()
  }

  private async sendEmailOtp({ title, subject, email }: { title: string, subject: EmailEnum, email: string }) {
    const blockOtpTTl = await this.redis.ttl(this.redis.otpBlokKey({ email, subject }))
    if (blockOtpTTl > 0) {
      throw new BadRequestException(`Sorry we cannot request new otp while current otp is blocked ${blockOtpTTl}`)
    }

    const currentOtpTTL = await this.redis.ttl(this.redis.otpKey({ email, subject }))
    if (currentOtpTTL > 0) {
      throw new BadRequestException(`Sorry we cannot request new otp while current otp is  ${currentOtpTTL}`)
    }


    if (await this.redis.get(this.redis.maxAttemptOtpKey({ email, subject })) >= 3) {
      await this.redis.set({
        key: this.redis.otpBlokKey({ email, subject }),
        value: 1,
        ttl: 300
      })
      throw new BadRequestException(`Sorry we cannot request new otp while current otp is blocked${300}seconds`);
    }

    const code = await createNumberOtp()
    await this.redis.set({
      key: this.redis.otpKey({ email, subject }),
      value: await generateHash({ plaintext: `${code}` }),
      ttl: 120
    })

    emailEmitter.emit("sendEmail", async () => {
      await sendEmail({
        to: email,
        subject,
        html: emailTemplate({ code, title })
      })

      await this.redis.increment(this.redis.maxAttemptOtpKey({ email, subject }))

    })

    return;

  }

  public async confirmEmail({ email, otp }: confirmEmailDto) {


    const account = await this.userRepository.findOne({

      filter: {
        email,
        confirmEmail: { $exists: false },
        provider: ProviderEnum.SYSTEM
      }
    });
    if (!account) {
      throw new NotfoundException("Fail to find matching account");
    }

    const hashOtp = await this.redis.get(this.redis.otpKey({ email, subject: EmailEnum.CONFIRM_EMAIL }))
    if (!hashOtp) {
      throw new NotfoundException("Expired otp");
    }
    if (!await compareHash({ plaintext: otp, cipherText: hashOtp })) {
      throw new ConfllictException("Invalid otp");
    }

    account.confirmEmail = new Date()
    await account.save()

    await this.redis.deleteKey(await this.redis.keys(this.redis.otpKey({ email })))
    console.log("email:", email);
    return;
  };

  public async reSendConfirmEmail({ email }: reSendConfirmEmailDto) {

    const account = await this.userRepository.findOne({
      filter: {
        email,
        confirmEmail: { $exists: false },
        provider: ProviderEnum.SYSTEM
      }
    });

    if (!account) {
      throw new NotfoundException("Fail to find matching account");
    }


    const remainingTime = await this.redis.ttl(
      this.redis.otpKey({ email, subject: EmailEnum.CONFIRM_EMAIL })
    )

    if (remainingTime > 0) {
      throw new ConfllictException(`Sorry we cannot provide new otp until one is expired you can try again later after ${remainingTime}`);
    }
    await this.sendEmailOtp({ title: "verify_Email", subject: EmailEnum.CONFIRM_EMAIL, email })

    return;
  };



  private async verifyGoogleAccount(idToken: string): Promise<TokenPayload> {
    const client = new OAuth2Client();


    const ticket = await client.verifyIdToken({
    idToken,
    audience: process.env.CLIENT_IDS as string
});

if (!ticket) {
    throw new BadRequestException("Google verification failed");
}

const payload = ticket.getPayload();

if (!payload) {
    throw new BadRequestException("Invalid Google payload");
}
    return payload

    // في مشكله هنا مش عارفه ايه هي
  }

  async loginWithGmail(idToken: string, issuer: string) {



    const payload = await this.verifyGoogleAccount(idToken)

    const user = await this.userRepository.findOne({
      filter: {
        email: payload.email as string,
        provider: ProviderEnum.GOOGLE
      }
    })

    if (!user) {
      throw new NotfoundException("Not registered account")
    }


    return await this.tokenService.createLoginCredentials(user, issuer);

  }

  async signupWithGmail(idToken: string, issuer: string) {



    const payload = await this.verifyGoogleAccount(idToken)

    const checkExist = await this.userRepository.findOne({

      filter: { email: payload.email as string }
    })

    if (checkExist) {
      if (checkExist.provider != ProviderEnum.GOOGLE) {
        throw new ConfllictException("Invalid Login provider")
      }
      return { status: 200, credentials: await this.loginWithGmail(idToken, issuer) }

    }

    const user = await this.userRepository.createOne({

      data: {
        firstname: payload.given_name as string,
        lastname: payload.family_name as string,
        email: payload.email as string,
        profilePicture: payload.picture as string,
        confirmEmail: new Date(),
        provider: ProviderEnum.GOOGLE,
      }
    })
    return { status: 201, credentials: await this.tokenService.createLoginCredentials(user, issuer) }

  }







  async requestForgotPasswordCode({ email }: reSendConfirmEmailDto) {

    const account = await this.userRepository.findOne({

      filter: {
        email,
        confirmEmail: { $exists: true },
        provider: ProviderEnum.SYSTEM
      }
    });
    if (!account) {
      throw new NotfoundException("Fail to find matching account");
    }

    await this.sendEmailOtp({ title: "Reset Password", subject: EmailEnum.FORGOT_PASSWORD, email })

    return;
  };

  async verifyForgotPasswordCode({ email, otp }: confirmEmailDto) {

    const hashOtp = await this.redis.get(this.redis.otpKey({ email, subject: EmailEnum.FORGOT_PASSWORD }))
    if (!hashOtp) {
      throw new NotfoundException("Expired otp");
    }
    if (!await compareHash({ plaintext: otp, cipherText: hashOtp })) {
      throw new ConfllictException("Invalid otp");
    }

    return;
  };

  async resetForgotPasswordCode({ email, password, otp }: resetPasswordDto) {

    await this.verifyForgotPasswordCode({ email, otp })
    const account = await this.userRepository.findOneAndUpdate({

      filter: { email },
      update: {
        password: await generateHash({ plaintext: password }),
        changeCredentialsTime: new Date(Date.now())
      },

      options: { new: true }
    });
    if (!account?._id) {
      throw new NotfoundException("Fail to reset this account password");
    }

    const otpKeys = await this.redis.keys(this.redis.otpKey({ email, subject: EmailEnum.FORGOT_PASSWORD }))
    const tokenKeys = await this.redis.keys(this.redis.baseRevokeTokenKey(account._id))
    await this.redis.deleteKey([...otpKeys, ...tokenKeys])
    return;
  };



}

export default new AuthenticationService()