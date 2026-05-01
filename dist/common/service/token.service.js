"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TokenService = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const config_1 = require("../../config/config");
const enums_1 = require("../enums");
const exceptions_1 = require("../exceptions");
const repository_1 = require("../../DB/repository");
const redis_service_1 = require("./redis.service");
const crypto_1 = require("crypto");
class TokenService {
    userRepository;
    redis;
    constructor() {
        this.userRepository = new repository_1.UserRepository();
        this.redis = redis_service_1.redisService;
    }
    sign = async ({ payload, secret = config_1.USER_ACCESS_TOKEN_SIGNATURE, options }) => {
        return jsonwebtoken_1.default.sign(payload, secret, options);
    };
    verify = async ({ token, secret = config_1.USER_ACCESS_TOKEN_SIGNATURE, }) => {
        return jsonwebtoken_1.default.verify(token, secret);
    };
    detectSignatureLevel = async (role) => {
        let signature;
        switch (role) {
            case enums_1.RoleEnum.ADMIN:
                signature = {
                    accessSignature: config_1.SYSTEM_ACCESS_TOKEN_SIGNATURE,
                    refreshSignature: config_1.SYSTEM_REFRESH_TOKEN_SIGNATURE
                };
                break;
            default:
                signature = {
                    accessSignature: config_1.USER_ACCESS_TOKEN_SIGNATURE,
                    refreshSignature: config_1.USER_REFRESH_TOKEN_SIGNATURE
                };
                break;
        }
        return signature;
    };
    getSignature = async (tokenType = enums_1.TokenTypeEnum.ACCESS, SignatureLevel) => {
        const signatures = await this.detectSignatureLevel(SignatureLevel);
        let signature;
        switch (tokenType) {
            case enums_1.TokenTypeEnum.REFRESH:
                signature = signatures.refreshSignature;
                break;
            default:
                signature = signatures.accessSignature;
                break;
        }
        return signature;
    };
    createLoginCredentials = async (user, issuer) => {
        const { accessSignature, refreshSignature } = await this.detectSignatureLevel(user.role);
        const jwtid = (0, crypto_1.randomUUID)();
        const access_token = await this.sign({
            payload: { sub: user._id },
            secret: accessSignature,
            options: {
                issuer,
                audience: [enums_1.TokenTypeEnum.ACCESS, user.role],
                expiresIn: config_1.ACCESS_TOKEN_EXPIRES_IN,
                jwtid
            }
        });
        const refresh_token = await this.sign({
            payload: { sub: user._id },
            secret: refreshSignature,
            options: {
                issuer,
                audience: [enums_1.TokenTypeEnum.REFRESH, user.role],
                expiresIn: config_1.REFRESH_TOKEN_EXPIRES_IN,
                jwtid
            }
        });
        return { access_token, refresh_token };
    };
    decodeToken = async ({ token, tokenType = enums_1.TokenTypeEnum.ACCESS }) => {
        const decoded = jsonwebtoken_1.default.decode(token);
        if (!decoded?.aud?.length) {
            throw new exceptions_1.BadRequestException("fail to decode this token");
        }
        const [tokenApproach, signatureLevel] = decoded.aud;
        if (tokenApproach == undefined || signatureLevel == undefined) {
            throw new exceptions_1.BadRequestException("Missing token audience");
        }
        if (tokenType !== tokenApproach) {
            throw new exceptions_1.BadRequestException("Invalid token type");
        }
        if (decoded.jti && await this.redis.get(this.redis.revokeTokenKey({
            userId: decoded.sub,
            jti: decoded.jti
        }))) {
            throw new exceptions_1.UnauthorizedException("Invalid login session");
        }
        const secret = await this.getSignature(tokenApproach, signatureLevel);
        const verifedData = await this.verify({
            token,
            secret
        });
        if (!verifedData?.sub) {
            throw new exceptions_1.BadRequestException("Invalid token payload");
        }
        const user = await this.userRepository.findOne({
            filter: {
                _id: verifedData.sub
            }
        });
        if (!user) {
            throw new exceptions_1.NotfoundException("Not Register account");
        }
        if (user.changeCredentialsTime && user.changeCredentialsTime?.getTime() >= (decoded.iat || 0) * 1000) {
            throw new exceptions_1.UnauthorizedException("Not Register account");
        }
        return { user, decoded };
    };
    createRevokeToken = async ({ userId, jti, ttl }) => {
        await this.redis.set({
            key: this.redis.revokeTokenKey({ userId, jti }),
            value: jti,
            ttl
        });
        return;
    };
}
exports.TokenService = TokenService;
