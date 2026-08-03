"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.redisService = exports.RedisService = void 0;
const redis_1 = require("redis");
const config_1 = require("../../config/config");
const enums_1 = require("../enums");
class RedisService {
    client;
    constructor() {
        this.client = (0, redis_1.createClient)({ url: config_1.REDIS_URI });
        this.handelEvents();
    }
    handelEvents() {
        this.client.on("error", (error) => { console.log(`Redise error ${error}`); });
        this.client.on("ready", () => { console.log(`Redise is ready`); });
    }
    async connect() {
        await this.client.connect();
        console.log(`Redis is connected`);
    }
    baseRevokeTokenKey = (userId) => {
        return `RevokeToken::${userId.toString()}`;
    };
    revokeTokenKey = ({ userId, jti }) => {
        return `this.RevokeToken::${userId}::${jti}`;
    };
    otpKey = ({ email, subject = enums_1.EmailEnum.CONFIRM_EMAIL }) => {
        return `OTP::User::${email}::${subject}`;
    };
    maxAttemptOtpKey = ({ email, subject = enums_1.EmailEnum.CONFIRM_EMAIL }) => {
        return `${this.otpKey({ email, subject })}::Request`;
    };
    otpBlokKey = ({ email, subject = enums_1.EmailEnum.CONFIRM_EMAIL }) => {
        return `${this.otpKey({ email, subject })}::Block`;
    };
    set = async ({ key, value, ttl }) => {
        try {
            let data = typeof value === 'string' ? value : JSON.stringify(value);
            return ttl ? await this.client.set(key, data, { EX: ttl }) : await this.client.set(key, data);
        }
        catch (error) {
            console.log(`Fail in set operation ${error}`);
        }
        return null;
    };
    update = async ({ key, value, ttl }) => {
        try {
            if (!await this.client.exists(key)) {
                return 0;
            }
            return await this.set({ key, value, ttl });
        }
        catch (error) {
            console.log(`Fail in update operation ${error}`);
        }
        return null;
    };
    increment = async (key) => {
        try {
            if (!await this.client.exists(key)) {
                return 0;
            }
            return this.client.incr(key);
        }
        catch (error) {
            console.log(`Fail in increment operation ${error}`);
            return -2;
        }
    };
    get = async (key) => {
        try {
            try {
                return JSON.parse(await this.client.get(key));
            }
            catch (error) {
                return await this.client.get(key);
            }
        }
        catch (error) {
            console.log(`Fail in get operation ${error}`);
        }
    };
    exists = async (key) => {
        try {
            return await this.client.exists(key);
        }
        catch (error) {
            console.log(`Fail in exists operation ${error}`);
            return -2;
        }
    };
    expire = async ({ key, ttl }) => {
        try {
            return await this.client.expire(key, ttl);
        }
        catch (error) {
            console.log(`Fail in expire operation ${error}`);
            return 0;
        }
    };
    mGet = async (keys) => {
        try {
            if (!keys.length) {
                return 0;
            }
            return await this.client.mGet(keys);
        }
        catch (error) {
            console.log(`Fail in mget operation ${error}`);
            return [];
        }
    };
    keys = async (prefix) => {
        try {
            return await this.client.keys(`${prefix}`);
        }
        catch (error) {
            console.log(`Fail in keys operation ${error}`);
            return [];
        }
    };
    ttl = async (key) => {
        try {
            return await this.client.ttl(key);
        }
        catch (error) {
            console.log(`Fail in ttl operation ${error}`);
            return -2;
        }
    };
    deleteKey = async (key) => {
        try {
            return await this.client.del(key);
        }
        catch (error) {
            console.log(`Fail in dell operation ${error}`);
            return 0;
        }
    };
    FCM_key(userId) {
        return `user:FCM:${userId}`;
    }
    async addFCM(userId, FCMToken) {
        return await this.client.sAdd(this.FCM_key(userId), FCMToken);
    }
    async removeFCM(userId, FCMToken) {
        return await this.client.sRem(this.FCM_key(userId), FCMToken);
    }
    async getFCMs(userId) {
        return await this.client.sMembers(this.FCM_key(userId));
    }
    async hasFCMs(userId) {
        return await this.client.sCard(this.FCM_key(userId));
    }
    async removeFCMUser(userId) {
        return await this.client.del(this.FCM_key(userId));
    }
    socketKey(userId) {
        return `user:sockets:${userId.toString()}`;
    }
    async addSocket(userId, socketId) {
        return await this.client.sAdd(this.socketKey(userId), socketId);
    }
    async removeSocket(userId, socketId) {
        return await this.client.sRem(this.socketKey(userId), socketId);
    }
    async getSocket(userId) {
        return await this.client.sMembers(this.socketKey(userId));
    }
    async hasSocket(userId) {
        return await this.client.sCard(this.socketKey(userId));
    }
    async removeUser(userId) {
        return await this.client.del(this.socketKey(userId));
    }
}
exports.RedisService = RedisService;
exports.redisService = new RedisService();
