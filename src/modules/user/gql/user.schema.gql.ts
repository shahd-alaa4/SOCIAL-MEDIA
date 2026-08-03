import { userResolver, UserResolver } from "./user.resolver";
import * as UserGQLArgs from './user.args.gql';
import * as UserGQLTypes from './user.types.gql';

export class UserGQLSchema {
    private userResolver: UserResolver
    constructor() {
        this.userResolver = userResolver
    }

    registerQuery() {
        return {
            profile: {
                description: "test profile point",
                type: UserGQLTypes.profile,
                args: UserGQLArgs.profile,
                resolve: this.userResolver.profile,

            }
        }
    }

    registerMutation() {
        return {
            like: {
                description: "test profile point",
                type: UserGQLTypes.profile,
                args: UserGQLArgs.profile,
                resolve: this.userResolver.profile,

            }
        }
    }
}


export const userGQLSchema = new UserGQLSchema()