"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.postService = exports.PostService = void 0;
const mongoose_1 = require("mongoose");
const post_repository_1 = require("./../../DB/repository/post.repository");
const service_1 = require("../../common/service");
const repository_1 = require("../../DB/repository");
const exceptions_1 = require("../../common/exceptions");
const node_crypto_1 = require("node:crypto");
const post_1 = require("../../common/utils/post");
const objectId_1 = require("../../common/utils/objectId");
const realtime_gateway_1 = require("./../realtime/realtime.gateway");
class PostService {
    populate = [
        { path: "likes" },
        { path: "createdBy" },
        { path: "tags" },
        { path: "updatedBy" },
        { path: "comments", populate: [{ path: "reply", populate: [{ path: "reply" }] }] },
    ];
    redis;
    postRepository;
    s3;
    userRepository;
    notification;
    realTime;
    constructor() {
        this.redis = service_1.redisService;
        this.postRepository = new post_repository_1.PostRepository();
        this.userRepository = new repository_1.UserRepository();
        this.s3 = service_1.s3Service;
        this.notification = service_1.notificationService;
        this.realTime = realtime_gateway_1.realtimeGateway;
    }
    async postList({ page, search, size }, user) {
        const posts = await this.postRepository.paginate({
            filter: {
                $or: (0, post_1.getAvailability)(user),
                ...(search ? { content: { $regex: search, $options: "i" } } : {})
            },
            page,
            size,
            options: {
                populate: this.populate
            }
        });
        return posts;
    }
    async createPost({ availability, content, files, tags }, user) {
        const mentions = [];
        const FCM_Tokens = [];
        if (tags?.length) {
            const mentionedAccounts = await this.userRepository.find({
                filter: {
                    _id: { $in: tags }
                }
            });
            if (mentionedAccounts.length != tags.length) {
                throw new exceptions_1.NotfoundException("Fail to find some or all mentioned accounts");
            }
            for (const tag of tags) {
                mentions.push(mongoose_1.Types.ObjectId.createFromHexString(tag));
                (await this.redis.getFCMs(tag) || []).map(token => FCM_Tokens.push(token));
            }
        }
        const folderId = (0, node_crypto_1.randomUUID)();
        let attachments = [];
        if (files?.length) {
            attachments = await this.s3.uploadAssets({
                files: files,
                path: `Post/${folderId}`
            });
        }
        const post = await this.postRepository.createOne({
            data: {
                createdBy: user._id,
                content: content,
                attachments,
                folderId,
                availability,
                tags: mentions
            }
        });
        if (!post) {
            if (attachments.length) {
                await this.s3.deleteAssets({
                    Keys: attachments.map(ele => { return { Key: ele }; })
                });
            }
            throw new exceptions_1.BadRequestException("Fail");
        }
        if (FCM_Tokens.length) {
            await this.notification.sendNotifications({
                tokens: FCM_Tokens, data: {
                    title: "Post mention",
                    body: JSON.stringify({
                        message: `${user.username} mentioned you in his post`,
                        postId: post._id
                    })
                }
            });
        }
        return post.toJSON();
    }
    async updatePost({ postId }, { availability, content, files = [], tags = [], removeFiles = [], removeTags = [] }, user) {
        const post = await this.postRepository.findOne({
            filter: {
                _id: postId,
                createdBy: user._id
            }
        });
        if (!post) {
            throw new exceptions_1.NotfoundException("Fail to find matching post");
        }
        if (!post.content && !content && !files?.length && post.attachments?.length == removeFiles.length) {
            throw new exceptions_1.BadRequestException("we cannot leav empty post");
        }
        const mentions = [];
        const FCM_Tokens = [];
        if (tags?.length) {
            const mentionedAccounts = await this.userRepository.find({
                filter: {
                    _id: { $in: tags }
                }
            });
            if (mentionedAccounts.length != tags.length) {
                throw new exceptions_1.NotfoundException("Fail to find some or all mentioned accounts");
            }
            for (const tag of tags) {
                mentions.push((0, objectId_1.toObjectId)(tag));
                (await this.redis.getFCMs(tag) || []).map(token => FCM_Tokens.push(token));
            }
        }
        const folderId = post.folderId;
        let attachments = [];
        if (files?.length) {
            attachments = await this.s3.uploadAssets({
                files: files,
                path: `Post/${folderId}`
            });
        }
        const updatePost = await this.postRepository.findOneAndUpdate({
            filter: {
                _id: postId,
                createdBy: user._id
            },
            update: [{
                    $set: {
                        content: content || post.content,
                        availability: Number(availability || post.availability),
                        updatedBy: user._id,
                        attachments: {
                            $setUnion: [{
                                    $setDifference: [
                                        "$attachments",
                                        removeFiles
                                    ]
                                },
                                attachments
                            ]
                        },
                        tags: {
                            $setUnion: [
                                {
                                    $setDifference: [
                                        "$tags",
                                        removeTags.map(ele => { return (0, objectId_1.toObjectId)(ele); })
                                    ]
                                },
                                mentions
                            ]
                        }
                    }
                }]
        });
        if (!updatePost) {
            if (attachments.length) {
                await this.s3.deleteAssets({
                    Keys: attachments.map(ele => { return { Key: ele }; })
                });
            }
            throw new exceptions_1.BadRequestException("Fail");
        }
        if (removeFiles.length) {
            await this.s3.deleteAssets({
                Keys: removeFiles.map(ele => { return { Key: ele }; })
            });
        }
        if (FCM_Tokens.length) {
            await this.notification.sendNotifications({
                tokens: FCM_Tokens, data: {
                    title: "Post mention",
                    body: JSON.stringify({
                        message: `${user.username} mentioned you in his post`,
                        postId: post._id
                    })
                }
            });
        }
        return updatePost.toJSON();
    }
    async reactPost({ postId }, { react }, user) {
        const post = await this.postRepository.findOneAndUpdate({
            filter: {
                _id: postId,
                $or: (0, post_1.getAvailability)(user)
            },
            update: {
                ...(Number(react) > 0 ? { $addToSet: { likes: user._id } } : { $pull: { likes: user._id } })
            },
            populate: this.populate
        });
        if (!post) {
            throw new exceptions_1.NotfoundException("fail to find matching post");
        }
        const owner = post.createdBy;
        const socktIds = await this.redis.getSocket(owner._id);
        if (socktIds.length & Number(react) || 0 > 0) {
            this.realTime.getIo().to(socktIds).emit("likePost", { postId, userId: user._id, react });
        }
        return post.toJSON();
    }
}
exports.PostService = PostService;
exports.postService = new PostService();
