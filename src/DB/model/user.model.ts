import { HydratedDocument, model, models, Schema } from "mongoose";
import { IUser } from "../../common/interfaces";
import { GenderEnum, ProviderEnum, RoleEnum } from "../../common/enums";
import { generateEncryption, generateHash } from "../../common/utils/securtiy";
import { Types } from "mongoose";

const userSchema = new Schema<IUser>({
    firstname: { type: String, required: true },
    lastname: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    phone: { type: String },
    sulg: { type: String, required: true },

    password: {
        type: String, required: function (this) {
            return this.provider == ProviderEnum.SYSTEM
        }
    },
    profilePicture: { type: String },
    profileCoverPicture: { type: [String] },
    

    gender: { type: Number, enum: GenderEnum, default: GenderEnum.MALE },
    role: { type: Number, enum: RoleEnum, default: RoleEnum.USER },
    provider: { type: Number, enum: ProviderEnum, default: ProviderEnum.GOOGLE },

    changeCredentialsTime: { type: Date },
    DOB: { type: Date },
    confirmEmail: { type: Date },

    deletedAt: { type: Date },
    restoredAt: { type: Date },

    friends: [{ type: Types.ObjectId, ref: "user" }]



}, {
    timestamps: true,
    toObject: { virtuals: true },
    toJSON: { virtuals: true },
    strict: true,
    strictQuery: true
})

userSchema.virtual("username").set(function (value: string) {
    const [firstname, lastname] = value.split(" ") || []
    this.firstname = firstname as string;
    this.lastname = lastname as string;
    this.sulg = value.replaceAll(/\s+/g, "-")
}).get(function () {
    return `${this.firstname} ${this.lastname}`
})


userSchema.pre(["findOne", "find"], function () {
    const query = this.getQuery()
    if (query.paranoid === false) {
        this.setQuery({ ...query })
    } else {
        this.setQuery({ ...query, deletedAt: { $exists: false } })

    }
})

userSchema.pre(["updateOne", "findOneAndUpdate"], function () {

    const update = this.getUpdate() as HydratedDocument<IUser>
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


userSchema.pre(["deleteOne", "findOneAndDelete"], function () {

    const query = this.getQuery()
    if (query.setQuery === true) {
        this.setQuery({ ...query })
    } else {
        this.setQuery({ deletedAt: { $exists: true }, ...query })

    }
})

userSchema.pre("save", async function (this: HydratedDocument<IUser> & { wasNew: boolean }) {


    if (this.isModified("password")) {
        this.password = await generateHash({ plaintext: this.password })
    }

    if (this.phone && this.isModified("phone")) {
        this.phone = await generateEncryption(this.phone)
    }

})



export const UserModel = models.User || model<IUser>("User", userSchema)
UserModel.syncIndexes()
