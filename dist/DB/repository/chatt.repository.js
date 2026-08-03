"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChatRepository = void 0;
const model_1 = require("../model");
const base_repostiory_1 = require("./base.repostiory");
class ChatRepository extends base_repostiory_1.DatabaseRespository {
    constructor() {
        super(model_1.chatModel);
    }
    async findOneChat({ filter, projection, options, page = "1", size = "5" }) {
        const doc = this.model.findOne(filter, {
            message: {
                $slice: [-(Number(page) * Number(size)), Number(size)]
            }
        });
        if (options?.populate)
            doc.populate(options.populate);
        if (options?.lean)
            doc.lean(options.lean);
        return await doc.exec();
    }
}
exports.ChatRepository = ChatRepository;
