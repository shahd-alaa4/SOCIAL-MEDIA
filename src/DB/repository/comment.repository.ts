import { IComment } from "../../common/interfaces";
import { CommentModel } from "../model";
import { DatabaseRespository } from "./base.repostiory";


export class CommentRepository extends DatabaseRespository<IComment> {
    constructor() {
        super(CommentModel)
    }
}