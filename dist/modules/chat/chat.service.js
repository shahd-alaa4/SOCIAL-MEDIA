"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.chatService = exports.ChatService = void 0;
const chatt_repository_1 = require("./../../DB/repository/chatt.repository");
const objectId_1 = require("./../../common/utils/objectId");
const exceptions_1 = require("../../common/exceptions");
const enums_1 = require("../../common/enums");
const repository_1 = require("../../DB/repository");
const s3_service_1 = require("./../../common/service/s3.service");
const node_crypto_1 = require("node:crypto");
class ChatService {
    chatRepository;
    userRepository;
    s3Service;
    constructor() {
        this.chatRepository = new chatt_repository_1.ChatRepository();
        this.userRepository = new repository_1.UserRepository();
        this.s3Service = s3_service_1.s3Service;
    }
    sayHi = () => {
        return "Done";
    };
    async getChat(participantId, { page, size }, user) {
        const chat = await this.chatRepository.findOneChat({
            filter: {
                participants: { $all: [user._id, (0, objectId_1.toObjectId)(participantId)] }
            },
            options: {
                populate: [{ path: 'participants' }]
            },
            page,
            size
        });
        if (!chat) {
            throw new exceptions_1.NotfoundException("Fail to find Matching Conversation");
        }
        return chat.toJSON();
    }
    async sendMessage({ content, sendTo }, user) {
        let chat = await this.chatRepository.findOneAndUpdate({
            filter: {
                participants: { $all: [user._id, (0, objectId_1.toObjectId)(sendTo)] },
                type: enums_1.ChatEnum.OVO
            },
            update: {
                $addToSet: {
                    message: {
                        content,
                        createdBy: user._id
                    }
                }
            }
        });
        if (!chat) {
            chat = await this.chatRepository.createOne({
                data: {
                    participants: [user._id, (0, objectId_1.toObjectId)(sendTo)],
                    createdBy: user._id,
                    type: enums_1.ChatEnum.OVO,
                    message: [{
                            content,
                            createdBy: user._id
                        }]
                }
            });
        }
        return chat.toJSON();
    }
    async sendGroupMessage({ content, groupId }, user) {
        let chat = await this.chatRepository.findOneAndUpdate({
            filter: {
                _id: (0, objectId_1.toObjectId)(groupId),
                participants: { $in: [user._id] },
                type: enums_1.ChatEnum.OVM
            },
            update: {
                $addToSet: {
                    message: {
                        content,
                        createdBy: user._id
                    }
                }
            }
        });
        if (!chat) {
            throw new exceptions_1.NotfoundException("Fail to find matching group");
        }
        return chat.roomId;
    }
    async createGroup({ participantIds = [], group }, user, file) {
        participantIds = [...new Set(participantIds.map(ele => { return (0, objectId_1.toObjectId)(ele); }))];
        const users = await this.userRepository.find({ filter: { _id: { $in: participantIds }, friends: { $in: [user._id] } } });
        if (users.length != participantIds.length) {
            throw new exceptions_1.NotfoundException("Fail to find all participants");
        }
        let group_image;
        const roomId = (0, node_crypto_1.randomUUID)();
        const path = `Chat/group/${roomId}`;
        if (file) {
            group_image = await this.s3Service.uploadAsset({
                path,
                file
            });
        }
        const chattingGroup = await this.chatRepository.createOne({
            data: {
                participants: [...participantIds, user._id],
                createdBy: user._id,
                message: [],
                type: enums_1.ChatEnum.OVM,
                group,
                roomId,
                group_image
            }
        });
        return chattingGroup.toJSON();
    }
    async getGroupChat(groupId, { page, size }, user) {
        const chat = await this.chatRepository.findOneChat({
            filter: {
                _id: (0, objectId_1.toObjectId)(groupId),
                participants: { $in: [user._id] },
                type: enums_1.ChatEnum.OVM
            },
            options: {
                populate: [{ path: 'participants' }, { path: "message.createdBy" }]
            },
            page,
            size
        });
        if (!chat) {
            throw new exceptions_1.NotfoundException("Fail to find Matching Conversation");
        }
        return chat.toJSON();
    }
}
exports.ChatService = ChatService;
exports.chatService = new ChatService();
