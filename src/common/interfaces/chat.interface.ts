import { Types } from "mongoose";
import { IUser } from "./user.interface";
import { ChatEnum } from "../enums";

export interface IMessage {
    content?: string;
    attachments?: string[];
    likes?: Types.ObjectId[] | IUser[];
    tags?: Types.ObjectId[] | IUser[];

    createdBy: Types.ObjectId | IUser;

    updatedAt?: Date;
    createdAt: Date;
    deletedAt?: Date;
    restoredAt: Date;

}

export interface IChat {
    participants: Types.ObjectId[] | IUser[];
    message: IMessage[]

    group: string,
    group_image: string,
    roomId: string,

    type: ChatEnum;
    createdBy: Types.ObjectId | IUser;

    updatedAt?: Date;
    createdAt: Date;
    deletedAt?: Date;
    restoredAt: Date;




}