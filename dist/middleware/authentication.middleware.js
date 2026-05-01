"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authentication = void 0;
const enums_1 = require("../common/enums");
const token_service_1 = require("./../common/service/token.service");
const exceptions_1 = require("../common/exceptions");
const authentication = (tokenType = enums_1.TokenTypeEnum.ACCESS) => {
    return async (req, res, next) => {
        const tokenService = new token_service_1.TokenService();
        const [flag, credential] = req.headers?.authorization?.split(" ") || [];
        if (!flag || !credential) {
            throw new exceptions_1.BadRequestException("missing authorization parts");
        }
        switch (flag) {
            case 'Basic':
            default:
                const { user, decoded } = await tokenService.decodeToken({ token: credential, tokenType });
                if (!user) {
                    throw new exceptions_1.BadRequestException("Not Registered account or token invalid");
                }
                req.user = user;
                req.decoded = decoded;
                break;
        }
        next();
    };
};
exports.authentication = authentication;
