import { TokenTypeEnum } from "../common/enums";
import { NextFunction, Request, Response } from 'express';
import { TokenService } from './../common/service/token.service';
import { BadRequestException } from "../common/exceptions";


export const authentication = (tokenType: TokenTypeEnum = TokenTypeEnum.ACCESS) => {
    return async (req: Request, res: Response, next: NextFunction) => {
        const tokenService = new TokenService()

        const [flag, credential] = req.headers?.authorization?.split(" ") || [];


        if (!flag || !credential) {
            throw new BadRequestException("missing authorization parts")
        }
        switch (flag) {
            case 'Basic':
            default:
                const { user, decoded } = await tokenService.decodeToken({ token: credential, tokenType })

                if (!user) {
                    throw new BadRequestException("Not Registered account or token invalid");
                }
                req.user = user;
                req.decoded = decoded

                break;
        }

        next()
    }
}
