"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.reactOnPost = exports.postList = exports.ReactGQlEnumType = void 0;
const graphql_1 = require("graphql");
exports.ReactGQlEnumType = new graphql_1.GraphQLEnumType({
    name: "ReactEnum",
    values: {
        DisLike: { value: 0 },
        Like: { value: 1 },
    }
});
exports.postList = {
    page: { type: graphql_1.GraphQLInt },
    size: { type: graphql_1.GraphQLInt },
    search: { type: graphql_1.GraphQLString }
};
exports.reactOnPost = {
    postId: {
        type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLID)
    },
    react: {
        type: exports.ReactGQlEnumType
    }
};
