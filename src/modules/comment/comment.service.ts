import { HydratedDocument, Types } from "mongoose";
import { CreateCommentBodyDto, createCommentParamsDto, createReplyOnCommentParamsDto } from "./comment.dto";
import { IComment, IPost, IUser } from "../../common/interfaces";
import { PostRepository } from '../../DB/repository/post.repository';
import { NotificationService, notificationService, redisService, RedisService, s3Service, S3Service } from "../../common/service";
import { UserRepository } from "../../DB/repository";
import { BadRequestException, NotfoundException } from "../../common/exceptions";
import { CommentRepository } from "../../DB/repository/comment.repository";
import { getAvailability } from "../../common/utils/post";

export class CommentService {
    private readonly redis: RedisService
    private readonly postRepository: PostRepository
    private readonly commentRepository: CommentRepository
    private readonly s3: S3Service
    private readonly userRepository: UserRepository
    private readonly notification: NotificationService


    constructor() {
        this.redis = redisService
        this.postRepository = new PostRepository()
        this.userRepository = new UserRepository()
        this.commentRepository = new CommentRepository()
        this.s3 = s3Service
        this.notification = notificationService

    }



    async createComment({ postId }: createCommentParamsDto, { content, files, tags }: CreateCommentBodyDto, user: HydratedDocument<IUser>): Promise<IComment> {

        const post = await this.postRepository.findOne({
            filter: {
                _id: postId,
                $or: getAvailability(user)
            }
        })

        if (!post) {
            throw new NotfoundException("Fail to find matching post")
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
                mentions.push(Types.ObjectId.createFromHexString(tag));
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

        const comment = await this.commentRepository.createOne({
            data: {
                createdBy: user._id,
                content: content as string,
                attachments,
                postId: post._id,
                tags: mentions
            }
        })

        if (!comment) {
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
                        message: `${user.username} mentioned you in his comment`,
                        postId: post._id,
                        commentId: comment._id
                    })
                }
            })
        }
        return comment.toJSON()
    }



    async replyOnComment({ postId, commentId }: createReplyOnCommentParamsDto, { content, files, tags }: CreateCommentBodyDto, user: HydratedDocument<IUser>): Promise<IComment> {

        const comment = await this.commentRepository.findOne({
            filter: {
                _id: commentId,
                postId: postId
            },
            options: {
                populate: [{
                    path: "postId", match: {
                        $or: getAvailability(user)

                    }
                }]
            }
        })

        if (!comment?.postId) {
            throw new NotfoundException("Fail to find matching comment")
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
                mentions.push(Types.ObjectId.createFromHexString(tag));
                (await this.redis.getFCMs(tag) || []).map(token => FCM_Tokens.push(token))
            }

        }

        const post = comment.postId as HydratedDocument<IPost>
        const folderId = post.folderId
        let attachments: string[] = []
        if (files?.length) {
            attachments = await this.s3.uploadAssets({
                files: files as Express.Multer.File[],
                path: `Post/${folderId}`
            })
        }

        const reply = await this.commentRepository.createOne({
            data: {
                createdBy: user._id,
                content: content as string,
                attachments,
                postId: post._id,
                commentId: comment._id,
                tags: mentions
            }
        })

        if (!reply) {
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
                        message: `${user.username} mentioned you in his comment`,
                        postId: post._id,
                        commentId: comment._id,
                        replyId: reply._id,

                    })
                }
            })
        }
        return reply.toJSON()
    }


}
export const commentService = new CommentService()