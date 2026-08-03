
import { HydratedDocument } from 'mongoose';
import { ChatRepository } from './../../DB/repository/chatt.repository';
import { IChat, IUser } from '../../common/interfaces';
import { toObjectId } from './../../common/utils/objectId';
import { NotfoundException } from '../../common/exceptions';
import { ChatEnum } from '../../common/enums';
import { UserRepository } from '../../DB/repository';
import { Types } from 'mongoose';
import { S3Service, s3Service } from './../../common/service/s3.service';
import { randomUUID } from 'node:crypto';
export class ChatService {
    private chatRepository: ChatRepository
    private userRepository: UserRepository
    private s3Service: S3Service
    constructor() {
        this.chatRepository = new ChatRepository()
        this.userRepository = new UserRepository()
        this.s3Service = s3Service

    }
    sayHi = () => {
        return "Done"
    }

    async getChat(participantId: string, { page, size }: { page?: string, size?: string }, user: HydratedDocument<IUser>): Promise<IChat> {
        const chat = await this.chatRepository.findOneChat({
            filter: {
                participants: { $all: [user._id, toObjectId(participantId)] }
            },
            options: {
                populate: [{ path: 'participants' }]
            },
            page,
            size
        })
        if (!chat) {
            throw new NotfoundException("Fail to find Matching Conversation")
        }
        return chat.toJSON()
    }

    async sendMessage({ content, sendTo }: { content: string, sendTo: string }, user: HydratedDocument<IUser>): Promise<IChat> {
        let chat = await this.chatRepository.findOneAndUpdate({
            filter: {
                participants: { $all: [user._id, toObjectId(sendTo)] },
                type: ChatEnum.OVO
            },
            update: {
                $addToSet: {
                    message: {
                        content,
                        createdBy: user._id
                    }
                }
            }
        })
        if (!chat) {
            chat = await this.chatRepository.createOne({
                data: {
                    participants: [user._id, toObjectId(sendTo)],
                    createdBy: user._id,
                    type: ChatEnum.OVO,
                    message: [{
                        content,
                        createdBy: user._id

                    }]

                }
            })
        }
        return chat.toJSON()
    }


    async sendGroupMessage({ content, groupId }: { content: string, groupId: string }, user: HydratedDocument<IUser>): Promise<string> {
        let chat = await this.chatRepository.findOneAndUpdate({
            filter: {
                _id: toObjectId(groupId),
                participants: { $in: [user._id] },
                type: ChatEnum.OVM
            },
            update: {
                $addToSet: {
                    message: {
                        content,
                        createdBy: user._id
                    }
                }
            }
        })
        if (!chat) {
            throw new NotfoundException("Fail to find matching group")
        }
        return chat.roomId
    }


    async createGroup(
        { participantIds = [], group }: { participantIds: string[] | Types.ObjectId[], group: string },
        user: HydratedDocument<IUser>, file?: Express.Multer.File): Promise<IChat> {
        participantIds = [... new Set(participantIds.map(ele => { return toObjectId(ele as string) }))]

        const users = await this.userRepository.find({ filter: { _id: { $in: participantIds }, friends: { $in: [user._id] } } })

        if (users.length != participantIds.length) {
            throw new NotfoundException("Fail to find all participants")
        }
        let group_image!: string;
        const roomId = randomUUID()
        const path = `Chat/group/${roomId}`
        if (file) {
            group_image = await this.s3Service.uploadAsset({
                path,
                file
            })
        }

        const chattingGroup = await this.chatRepository.createOne({
            data: {
                participants: [...participantIds, user._id],
                createdBy: user._id,
                message: [],
                type: ChatEnum.OVM,
                group,
                roomId,
                group_image

            }
        })
        return chattingGroup.toJSON()
    }



    async getGroupChat(groupId: string, { page, size }: { page?: string, size?: string }, user: HydratedDocument<IUser>): Promise<IChat> {
        const chat = await this.chatRepository.findOneChat({
            filter: {
                _id: toObjectId(groupId),
                participants: { $in: [user._id] },
                type: ChatEnum.OVM
            },
            options: {
                populate: [{ path: 'participants' }, { path: "message.createdBy" }]
            },
            page,
            size
        })
        if (!chat) {
            throw new NotfoundException("Fail to find Matching Conversation")
        }
        return chat.toJSON()
    }
}


export const chatService = new ChatService()