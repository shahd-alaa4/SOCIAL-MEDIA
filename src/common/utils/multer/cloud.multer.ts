import { type Request } from "express";
import { storageApproachEnum } from "../../enums"
import multer from 'multer';
import { tmpdir } from "node:os";
import { randomUUID } from "node:crypto";

export const cloudFileUpload = ({
    storageApproach = storageApproachEnum.MEMORY,
    validation = [],
    maxSize = 2
}: {
    storageApproach?: storageApproachEnum,
    validation?: string[],
    maxSize?: number
}) => {
    const storage = storageApproach == storageApproachEnum.MEMORY ? multer.memoryStorage() : multer.diskStorage({
        destination: function (req: Request, file: Express.Multer.File, callback: (error: Error | null, destination: string) => void) {
            callback(null, tmpdir())
        },
        filename: function (req: Request, file: Express.Multer.File, callback: (error: Error | null, destination: string) => void) {
            callback(null, `${randomUUID()}__${file.originalname}`)
        },
    })
    return multer({ storage })
}