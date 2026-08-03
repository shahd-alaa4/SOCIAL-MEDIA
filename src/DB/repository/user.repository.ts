import { IUser } from "../../common/interfaces";
import { DatabaseRespository } from "./base.repostiory";
import { UserModel } from './../model/user.model';


export class UserRepository extends DatabaseRespository<IUser> {
    constructor() {
        super(UserModel)
    }
}