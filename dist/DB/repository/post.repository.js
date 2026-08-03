"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PostRepository = void 0;
const model_1 = require("../model");
const base_repostiory_1 = require("./base.repostiory");
class PostRepository extends base_repostiory_1.DatabaseRespository {
    constructor() {
        super(model_1.PostModel);
    }
}
exports.PostRepository = PostRepository;
