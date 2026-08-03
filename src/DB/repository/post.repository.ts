import { IPost } from "../../common/interfaces";
import { PostModel } from "../model";
import { DatabaseRespository } from "./base.repostiory";


export class PostRepository extends DatabaseRespository<IPost> {
    constructor() {
        super(PostModel)
    }
}