import { HydratedDocument } from "mongoose";
import { IChat, IUser } from "../../common/interfaces";
import { REFRESH_TOKEN_EXPIRES_IN } from "../../config/config";
import { ChatEnum, LogoutEnum, storageApproachEnum, UploadApproachEnum } from "../../common/enums";
import { redisService, RedisService, s3Service, S3Service, TokenService } from "../../common/service";
import { UserRepository } from './../../DB/repository/user.repository';
import { NotfoundException } from "../../common/exceptions";
import { ChatRepository } from './../../DB/repository/chatt.repository';

export class UserService {
    private readonly redis: RedisService
    private readonly tokenService: TokenService
    private readonly s3: S3Service
    private readonly userRepository: UserRepository
    private readonly chatRepository: ChatRepository

    constructor() {
        this.redis = redisService
        this.tokenService = new TokenService()
        this.userRepository = new UserRepository()
        this.s3 = s3Service
        this.chatRepository = new ChatRepository()

    }

    async profileImage({ ContentType, Originalname }: { ContentType: string, Originalname: string }
        , user: HydratedDocument<IUser>): Promise<{ user: IUser, url: string }> {
        const oldPic = user.profilePicture
        const { url, Key } = await this.s3.createPreSinedUploadLink({
            path: `Users/${user._id.toString()}/Profile`,
            ContentType,
            Originalname
        })
        user.profilePicture = Key as string
        await user.save()

        if (oldPic) {
            await this.s3.deleteAsset({ Key: oldPic })
        }

        return {
            user: user.toJSON(),
            url
        }
    }

    async profileCoverImage(files: Express.Multer.File[], user: HydratedDocument<IUser>): Promise<IUser> {
        const oldUrls = user.profileCoverPicture
        user.profileCoverPicture = await this.s3.uploadAssets({
            files,
            path: `Users/${user._id.toString()}/Profile/Cover`,
            storageApproach: storageApproachEnum.DISK,
            UploadApproach: UploadApproachEnum.LARGE
        })
        await user.save()

        if (oldUrls?.length) {
            await this.s3.deleteAssets({
                Keys: oldUrls.map(ele => { return { Key: ele } })

            })
        }

        return user.toJSON()
    }

    async profile(user: HydratedDocument<IUser>): Promise<{ user: IUser, groups: HydratedDocument<IChat>[] }> {
        await user.populate([{ path: "friends" }])
        const groups = await this.chatRepository.find({ filter: { type: ChatEnum.OVM, participants: { $in: [user._id] } } })
        return { user: user.toJSON(), groups }
    }



    async logout({ flag }: { flag: LogoutEnum }, user: HydratedDocument<IUser>,
        { jti, iat, sub }: { jti: string, iat: number, sub: string }): Promise<number> {
        let status = 200
        switch (flag) {
            case LogoutEnum.ALL:
                user.changeCredentialsTime = new Date()
                await user.save()

                await this.redis.deleteKey(await this.redis.keys(this.redis.baseRevokeTokenKey(sub)))

                break;

            default:
                await this.tokenService.createRevokeToken({
                    userId: sub,
                    jti,
                    ttl: iat + REFRESH_TOKEN_EXPIRES_IN

                })

                status = 201

                break;
        }
        return status
    }



    async rotateToken(user: HydratedDocument<IUser>,
        { sub, jti, iat }: { jti: string, iat: number, sub: string }, issuer: string) {
        // if ((iat + ACCESS_TOKEN_EXPIRES_IN) * 1000 > Date.now() + (30000)) {
        //     throw new ConfllictException( "Current access token still valid" )
        // }

        await this.tokenService.createRevokeToken({
            userId: sub,
            jti,
            ttl: iat + REFRESH_TOKEN_EXPIRES_IN
        })


        return await this.tokenService.createLoginCredentials(user, issuer)
    }

    async deleteProfile(user: HydratedDocument<IUser>) {
        const account = await this.userRepository.deleteOne({ filter: { _id: user._id, force: true } })
        if (!account.deletedCount) {
            throw new NotfoundException("Invalid account")
        }

        await this.s3.deleteFolderByPrefix({ prefix: `Users/${user._id.toString()}` })
        return account
    }



}

export default new UserService