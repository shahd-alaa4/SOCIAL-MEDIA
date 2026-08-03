"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserService = void 0;
const config_1 = require("../../config/config");
const enums_1 = require("../../common/enums");
const service_1 = require("../../common/service");
const user_repository_1 = require("./../../DB/repository/user.repository");
const exceptions_1 = require("../../common/exceptions");
const chatt_repository_1 = require("./../../DB/repository/chatt.repository");
class UserService {
    redis;
    tokenService;
    s3;
    userRepository;
    chatRepository;
    constructor() {
        this.redis = service_1.redisService;
        this.tokenService = new service_1.TokenService();
        this.userRepository = new user_repository_1.UserRepository();
        this.s3 = service_1.s3Service;
        this.chatRepository = new chatt_repository_1.ChatRepository();
    }
    async profileImage({ ContentType, Originalname }, user) {
        const oldPic = user.profilePicture;
        const { url, Key } = await this.s3.createPreSinedUploadLink({
            path: `Users/${user._id.toString()}/Profile`,
            ContentType,
            Originalname
        });
        user.profilePicture = Key;
        await user.save();
        if (oldPic) {
            await this.s3.deleteAsset({ Key: oldPic });
        }
        return {
            user: user.toJSON(),
            url
        };
    }
    async profileCoverImage(files, user) {
        const oldUrls = user.profileCoverPicture;
        user.profileCoverPicture = await this.s3.uploadAssets({
            files,
            path: `Users/${user._id.toString()}/Profile/Cover`,
            storageApproach: enums_1.storageApproachEnum.DISK,
            UploadApproach: enums_1.UploadApproachEnum.LARGE
        });
        await user.save();
        if (oldUrls?.length) {
            await this.s3.deleteAssets({
                Keys: oldUrls.map(ele => { return { Key: ele }; })
            });
        }
        return user.toJSON();
    }
    async profile(user) {
        await user.populate([{ path: "friends" }]);
        const groups = await this.chatRepository.find({ filter: { type: enums_1.ChatEnum.OVM, participants: { $in: [user._id] } } });
        return { user: user.toJSON(), groups };
    }
    async logout({ flag }, user, { jti, iat, sub }) {
        let status = 200;
        switch (flag) {
            case enums_1.LogoutEnum.ALL:
                user.changeCredentialsTime = new Date();
                await user.save();
                await this.redis.deleteKey(await this.redis.keys(this.redis.baseRevokeTokenKey(sub)));
                break;
            default:
                await this.tokenService.createRevokeToken({
                    userId: sub,
                    jti,
                    ttl: iat + config_1.REFRESH_TOKEN_EXPIRES_IN
                });
                status = 201;
                break;
        }
        return status;
    }
    async rotateToken(user, { sub, jti, iat }, issuer) {
        await this.tokenService.createRevokeToken({
            userId: sub,
            jti,
            ttl: iat + config_1.REFRESH_TOKEN_EXPIRES_IN
        });
        return await this.tokenService.createLoginCredentials(user, issuer);
    }
    async deleteProfile(user) {
        const account = await this.userRepository.deleteOne({ filter: { _id: user._id, force: true } });
        if (!account.deletedCount) {
            throw new exceptions_1.NotfoundException("Invalid account");
        }
        await this.s3.deleteFolderByPrefix({ prefix: `Users/${user._id.toString()}` });
        return account;
    }
}
exports.UserService = UserService;
exports.default = new UserService;
