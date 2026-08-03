import { GraphQLEnumType, GraphQLID, GraphQLList, GraphQLNonNull, GraphQLObjectType, GraphQLString } from "graphql";
import { GenderEnum, ProviderEnum, RoleEnum } from "../../../common/enums";
import { HydratedDocument } from "mongoose";
import { IUser } from "../../../common/interfaces";


export const GenderGQLEnumType = new GraphQLEnumType({
    name: "GenderGQLEnumType",
    values: {
        Male: {
            value: GenderEnum.MALE
        },
        Female: {
            value: GenderEnum.FEMALE
        },
    }
})

export const ProviderGQLEnumType = new GraphQLEnumType({
    name: "GraphQLEnumType",
    values: {
        Google: {
            value: ProviderEnum.GOOGLE
        },

        System: {
            value: ProviderEnum.SYSTEM
        },
    }
})

export const RoleGQLEnumType = new GraphQLEnumType({
    name: "RoleGQLEnumType",
    values: {
        Admin: {
            value: RoleEnum.ADMIN
        },
        User: {
            value: RoleEnum.USER
        },
    }
})


export const OneUserType = new GraphQLObjectType({
    name: "OneUserType",
    fields: () => ({
        _id: { type: new GraphQLNonNull(GraphQLID) },
        firstname: { type: new GraphQLNonNull(GraphQLString) },
        lastname: { type: new GraphQLNonNull(GraphQLString) },
        username: {
            type: GraphQLString,
            resolve: (parent: HydratedDocument<IUser>) => {
                return parent.gender === GenderEnum.MALE ? `Mr:${parent.username}` : `Mis:${parent.username}`
            }
        },
        email: { type: new GraphQLNonNull(GraphQLString) },
        phone: { type: GraphQLString },
        sulg: { type: new GraphQLNonNull(GraphQLString) },
        password: { type: GraphQLString },
        profilePicture: { type: GraphQLString },
        profileCoverPicture: { type: new GraphQLList(GraphQLString) },
        DOB: { type: GraphQLString },
        changeCredentialsTime: { type: GraphQLString },
        confirmEmail: { type: GraphQLString },
        deletedAt: { type: GraphQLString },
        restoredAt: { type: GraphQLString },
        createdAt: { type: new GraphQLNonNull(GraphQLString) },
        updatedAt: { type: GraphQLString },

        gender: { type: GenderGQLEnumType },
        role: { type: RoleGQLEnumType },
        provider: { type: ProviderGQLEnumType },


        friends: { type: new GraphQLList(GraphQLID) }

    })
})

export const profile = new GraphQLObjectType({
    name: "ProfileResponse",
    fields: {

        message: {
            type: new GraphQLNonNull(GraphQLString)
        },
        data: {
            type: OneUserType

        }
    },

})