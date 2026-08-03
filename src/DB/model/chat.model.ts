import { HydratedDocument, model, models, Schema, Types } from "mongoose";
import { ChatEnum } from "../../common/enums";
import { IChat } from "../../common/interfaces";
import { IMessage } from './../../common/interfaces/chat.interface';

const messageSchema = new Schema<IMessage>({

    content: {
        type: String, reqiured: function (this) {
            return !this.attachments?.length
        }
    },

    attachments: { type: [String] },
    likes: [{ type: Types.ObjectId, ref: "User" }],
    tags: [{ type: Types.ObjectId, ref: "User" }],
    createdBy: { type: Types.ObjectId, ref: "User", required: true },
    deletedAt: { type: Date },
    restoredAt: { type: Date },
}, {
    timestamps: true,
    toObject: { virtuals: true },
    toJSON: { virtuals: true },
    strict: true,
    strictQuery: true
})


const chatSchema = new Schema<IChat>({
    participants: [{ type: Types.ObjectId, ref: "User", required: true }],
    type: { type: String, enum: ChatEnum, default: ChatEnum.OVO },



    group: {
        type: String, required: function (this) {
            return this.type == ChatEnum.OVM
        }
    },

    roomId: {
        type: String, required: function (this) {
            return this.type == ChatEnum.OVM
        }
    },
    group_image: {
        type: String,
    },
    message: { type: [messageSchema], required: true },

    createdBy: { type: Types.ObjectId, ref: "User", required: true },
    deletedAt: { type: Date },
    restoredAt: { type: Date },

}, {
    timestamps: true,
    toObject: { virtuals: true },
    toJSON: { virtuals: true },
    strict: true,
    strictQuery: true
})



chatSchema.pre(["findOne", "find", "countDocuments"], function () {
    const query = this.getQuery()
    if (query.paranoid === false) {
        this.setQuery({ ...query })
    } else {
        this.setQuery({ ...query, deletedAt: { $exists: false } })

    }
})

chatSchema.pre(["updateOne", "findOneAndUpdate"], function () {

    const update = this.getUpdate() as HydratedDocument<IChat>
    if (update.restoredAt) {
        this.setUpdate({ ...update, $unset: { deletedAt: 1 } })
        this.setQuery({ ...this.getQuery(), deletedAt: { $exists: true } })

    }

    const query = this.getQuery()
    if (query.paranoid === false) {
        this.setQuery({ ...query })
    } else {
        this.setQuery({ deletedAt: { $exists: false }, ...query })

    }
})


chatSchema.pre(["deleteOne", "findOneAndDelete"], function () {

    const query = this.getQuery()
    if (query.setQuery === true) {
        this.setQuery({ ...query })
    } else {
        this.setQuery({ deletedAt: { $exists: true }, ...query })

    }
})





export const chatModel = models.chat || model<IChat>("chat", chatSchema)
chatModel.syncIndexes()
