import { FlattenMaps, PopulateOptions, QueryFilter, QueryOptions } from "mongoose";
import { IChat } from "../../common/interfaces";
import { chatModel } from "../model";
import { DatabaseRespository } from "./base.repostiory";
import { ProjectionType } from "mongoose";
import { HydratedDocument } from "mongoose";


export class ChatRepository extends DatabaseRespository<IChat> {
    constructor() {
        super(chatModel)
    }



    async findOneChat({
        filter,
        projection,
        options,
        page,
        size
    }: {

        filter?: QueryFilter<IChat>,
        projection?: ProjectionType<IChat> | null | undefined,
        options?: QueryOptions<IChat> & { lean?: false } | null | undefined,
        page?: string | undefined,
        size?: string | undefined
    }): Promise<HydratedDocument<IChat> | null>


    async findOneChat({
        filter,
        projection,
        options,
        page,
        size
    }: {

        filter?: QueryFilter<IChat>,
        projection?: ProjectionType<IChat> | null | undefined,
        options?: QueryOptions<IChat> & { lean?: true } | null | undefined,
        page?: string | undefined,
        size?: string | undefined
    }): Promise<null | FlattenMaps<IChat>>



    async findOneChat({
        filter,
        projection,
        options,
        page = "1",
        size = "5"

    }: {
        filter?: QueryFilter<IChat>,
        projection?: ProjectionType<IChat> | null | undefined,
        options?: QueryOptions<IChat> | null | undefined,
        page?: string | undefined,
        size?: string | undefined
    }): Promise<HydratedDocument<IChat> | FlattenMaps<IChat> | null> {

        const doc = this.model.findOne(filter, {
            message: {
                $slice: [-(Number(page) * Number(size)), Number(size)]
            }
        });

        if (options?.populate)
            doc.populate(options.populate as PopulateOptions[]);

        if (options?.lean)
            doc.lean(options.lean);

        return await doc.exec();
    }
}