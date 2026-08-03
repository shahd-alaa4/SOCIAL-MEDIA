import { RoleEnum } from "../common/enums"
import { NextFunction, Request, Response } from 'express';
import { ForbiddenException, MapGraphQlError } from "../common/exceptions";
import { HydratedDocument } from "mongoose";
import { IUser } from "../common/interfaces";

export const authorization = (accessRoles: RoleEnum[]) => {
    return async (req: Request, res: Response, next: NextFunction) => {
        if (!accessRoles.includes(req.user.role)) {
            throw new ForbiddenException("Not allowed account")
        }
        return next()
    }
}

export const GQLAuthorization = async (accessRoles: RoleEnum[], user: HydratedDocument<IUser>): Promise<boolean> => {
    if (!accessRoles.includes(user.role)) {
        throw MapGraphQlError(new ForbiddenException("Not authorizedn account"))
    }
    return true
}