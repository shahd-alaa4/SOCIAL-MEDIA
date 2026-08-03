import { HydratedDocument, PopulateOptions, Types } from "mongoose";
import { CreatePostBodyDto, ReactPostParamsDto, ReactPostQueryDto, UpdatePostBodyDto, UpdatePostParamsDto } from "./post.dto";
import { IPost, IUser } from "../../common/interfaces";
import { PostRepository } from './../../DB/repository/post.repository';
import { NotificationService, notificationService, redisService, RedisService, s3Service, S3Service } from "../../common/service";
import { UserRepository } from "../../DB/repository";
import { BadRequestException, NotfoundException } from "../../common/exceptions";
import { randomUUID } from "node:crypto";
import { getAvailability } from "../../common/utils/post";
import { PaginateDto } from "../../common/validation";
import { IPaginate } from './../../common/interfaces/pagination.interface';
import { toObjectId } from "../../common/utils/objectId";
import { realtimeGateway, RealtimeGateway } from './../realtime/realtime.gateway';

export class PostService {
    private populate: PopulateOptions[] = [
        { path: "likes" },
        { path: "createdBy" },
        { path: "tags" },
        { path: "updatedBy" },
        { path: "comments", populate: [{ path: "reply", populate: [{ path: "reply" }] }] },
    ]
    private readonly redis: RedisService
    private readonly postRepository: PostRepository
    private readonly s3: S3Service
    private readonly userRepository: UserRepository
    private readonly notification: NotificationService
    private readonly realTime: RealtimeGateway


    constructor() {
        this.redis = redisService
        this.postRepository = new PostRepository()
        this.userRepository = new UserRepository()
        this.s3 = s3Service
        this.notification = notificationService
        this.realTime = realtimeGateway

    }

    async postList({ page, search, size }: PaginateDto, user: HydratedDocument<IUser>): Promise<IPaginate<IPost>> {

        const posts = await this.postRepository.paginate({
            filter: {
                $or: getAvailability(user),
                ...(search ? { content: { $regex: search, $options: "i" } } : {})
            },
            page,
            size,
            options: {
                populate: this.populate
            }
        })

        return posts
    }

    async createPost({ availability, content, files, tags }: CreatePostBodyDto, user: HydratedDocument<IUser>): Promise<IPost> {
        const mentions: Types.ObjectId[] = []
        const FCM_Tokens: string[] = []

        if (tags?.length) {
            const mentionedAccounts = await this.userRepository.find({
                filter: {
                    _id: { $in: tags }
                }
            })
            if (mentionedAccounts.length != tags.length) {
                throw new NotfoundException("Fail to find some or all mentioned accounts")
            }
            for (const tag of tags) {
                mentions.push(Types.ObjectId.createFromHexString(tag));
                (await this.redis.getFCMs(tag) || []).map(token => FCM_Tokens.push(token))
            }

        }

        const folderId = randomUUID()
        let attachments: string[] = []
        if (files?.length) {
            attachments = await this.s3.uploadAssets({
                files: files as Express.Multer.File[],
                path: `Post/${folderId}`
            })
        }

        const post = await this.postRepository.createOne({
            data: {
                createdBy: user._id,
                content: content as string,
                attachments,
                folderId,
                availability,
                tags: mentions
            }
        })

        if (!post) {
            if (attachments.length) {
                await this.s3.deleteAssets({
                    Keys: attachments.map(ele => { return { Key: ele } })
                })
            }

            throw new BadRequestException("Fail")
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
            })
        }
        return post.toJSON()
    }

    async updatePost({ postId }: UpdatePostParamsDto, { availability, content, files = [], tags = [], removeFiles = [], removeTags = [] }: UpdatePostBodyDto, user: HydratedDocument<IUser>): Promise<IPost> {

        const post = await this.postRepository.findOne({
            filter: {
                _id: postId,
                createdBy: user._id
            }
        })
        if (!post) {
            throw new NotfoundException("Fail to find matching post")
        }
        if (!post.content && !content && !files?.length && post.attachments?.length == removeFiles.length) {
            throw new BadRequestException("we cannot leav empty post")
        }

        const mentions: Types.ObjectId[] = []
        const FCM_Tokens: string[] = []

        if (tags?.length) {
            const mentionedAccounts = await this.userRepository.find({
                filter: {
                    _id: { $in: tags }
                }
            })
            if (mentionedAccounts.length != tags.length) {
                throw new NotfoundException("Fail to find some or all mentioned accounts")
            }
            for (const tag of tags) {
                mentions.push(toObjectId(tag));
                (await this.redis.getFCMs(tag) || []).map(token => FCM_Tokens.push(token))
            }

        }

        const folderId = post.folderId
        let attachments: string[] = []
        if (files?.length) {
            attachments = await this.s3.uploadAssets({
                files: files as Express.Multer.File[],
                path: `Post/${folderId}`
            })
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
                                    removeTags.map(ele => { return toObjectId(ele) })

                                ]
                            },
                            mentions
                        ]
                    }
                }
            }]
        })

        if (!updatePost) {
            if (attachments.length) {
                await this.s3.deleteAssets({
                    Keys: attachments.map(ele => { return { Key: ele } })
                })
            }

            throw new BadRequestException("Fail")
        }

        if (removeFiles.length) {
            await this.s3.deleteAssets({
                Keys: removeFiles.map(ele => { return { Key: ele } })
            })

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
            })
        }
        return updatePost.toJSON()
    }

    async reactPost({ postId }: ReactPostParamsDto, { react }: ReactPostQueryDto, user: HydratedDocument<IUser>): Promise<IPost> {


        const post = await this.postRepository.findOneAndUpdate({
            filter: {
                _id: postId,
                $or: getAvailability(user)
            },
            update: {
                ...(Number(react) > 0 ? { $addToSet: { likes: user._id } } : { $pull: { likes: user._id } })
            },
            populate: this.populate
        })
        if (!post) {
            throw new NotfoundException("fail to find matching post")
        }

        const owner = post.createdBy as HydratedDocument<IUser>
        const socktIds = await this.redis.getSocket(owner._id)
        if (socktIds.length & Number(react) || 0 > 0) {
            this.realTime.getIo().to(socktIds).emit("likePost", { postId, userId: user._id, react })
        }

        return post.toJSON()
    }

}
export const postService = new PostService()