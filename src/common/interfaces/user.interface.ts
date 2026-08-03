import { Types } from "mongoose";
import { GenderEnum, ProviderEnum, RoleEnum } from "../enums";

export interface IUser {
    firstname: string;
    lastname: string;
    username?: string;
    email: string;
    phone?: string;
    password: string;
    sulg: string;
    profilePicture: string;
    profileCoverPicture?: string[];
    friends?: Types.ObjectId[] | IUser[];
    gender: GenderEnum;
    role: RoleEnum;
    provider: ProviderEnum;

    changeCredentialsTime?: Date;
    DOB?: Date;
    confirmEmail?: Date;

    creadedAt?: Date;
    updateAt?: Date;
    deletedAt?: Date;
    restoredAt?: Date;


}