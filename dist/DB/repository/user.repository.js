"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserRepository = void 0;
const base_repostiory_1 = require("./base.repostiory");
const user_model_1 = require("./../model/user.model");
class UserRepository extends base_repostiory_1.DatabaseRespository {
    constructor() {
        super(user_model_1.UserModel);
    }
}
exports.UserRepository = UserRepository;
