import { GraphQLEnumType, GraphQLID, GraphQLInt, GraphQLList, GraphQLNonNull, GraphQLObjectType, GraphQLString } from "graphql";
import { AvailabilityEnum } from "../../../common/enums";
import { OneUserType } from "../../user/gql/user.types.gql";

export const AvailabilityGQLEnumType = new GraphQLEnumType({
    name: "AvailabilityEnum",
    values: {
        Public: { value: AvailabilityEnum.PUBLIC },
        Friends: { value: AvailabilityEnum.FRIENDS },
        Only_me: { value: AvailabilityEnum.ONLY_ME },
    }
})


export const onePostType = new GraphQLObjectType({
    name: "onePostType",
    fields: {
        _id: { type: new GraphQLNonNull(GraphQLID) },
        folderId: { type: new GraphQLNonNull(GraphQLString) },
        content: { type: GraphQLString },
        attachments: { type: new GraphQLList(GraphQLString) },

        likes: { type: new GraphQLList(OneUserType) },
        tags: { type: new GraphQLList(OneUserType) },
        availability: { type: AvailabilityGQLEnumType },

        createdBy: { type: new GraphQLNonNull(OneUserType) },
        updatedBy: { type: OneUserType },

        createdAt: { type: new GraphQLNonNull(GraphQLString) },
        updatedAt: { type: GraphQLString },
        deletedAt: { type: GraphQLString },
        restoredAt: { type: GraphQLString },
    }
})

export const postList = new GraphQLObjectType({
    name: "PostListResponse",
    fields: {
        message: { type: new GraphQLNonNull(GraphQLString) },
        data: {
            type: new GraphQLObjectType({
                name: "PostPaginationResponse",
                fields: {
                    docs: { type: new GraphQLList(OneUserType) },
                    currentPage: { type: GraphQLInt },
                    pages: { type: GraphQLInt },
                    size: { type: GraphQLInt },
                }
            })
        }
    }
})

export const reactOnPost = new GraphQLObjectType({
    name: "ReactOnePostResponse",
    fields: {
        message: { type: new GraphQLNonNull(GraphQLString) },
        data: { type: onePostType }
    }
})