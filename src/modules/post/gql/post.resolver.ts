import { postService, PostService } from './../post.service';
import { IAuthUser } from '../../../common/types/express.types';
import { PaginateDto } from '../../../common/validation';
import { GQLValidation } from '../../../middleware';
import { profileGQL } from '../../user/user.validation';
import { ReactPostArgsDto } from '../post.dto';
import { reactOnPostGQL } from '../post.validation';

export class PostResolver {
    private postService: PostService
    constructor() {
        this.postService = postService
    }
    postList = async (parent: unknown, args: PaginateDto, { user, decoded }: IAuthUser) => {
        await GQLValidation<PaginateDto>(profileGQL, args)
        const data = await this.postService.postList(args, user)
        return { message: "Done", data }
    }

    reactOnPost = async (parent: unknown, { postId, react }: ReactPostArgsDto, { user }: IAuthUser) => {
        await GQLValidation<ReactPostArgsDto>(reactOnPostGQL, { postId, react })
        const data = await this.postService.reactPost({ postId }, { react }, user)
        return { message: "Done", data }
    }
}

export const postResolver = new PostResolver()