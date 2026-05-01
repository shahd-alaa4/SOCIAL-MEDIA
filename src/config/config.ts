import { resolve } from 'node:path'
import { config } from 'dotenv'



config({ path: resolve(`./.env.${process.env.NODE_ENV}`) })

export const PORT = process.env.PORT ?? 7000

export const DB_URI = process.env.DB_URI as string
export const REDIS_URI = process.env.REDIS_URI as string

export const EMAIL_USER = process.env.EMAIL_USER as string
export const EMAIL_PASS = process.env.EMAIL_PASS as string
export const APPLICATION_NAME = process.env.APPLICATION_NAME as string

export const TWITTER_LINK = process.env.TWITTER_LINK as string
export const INSTRAGRAM_LINK = process.env.INSTRAGRAM_LINK as string
export const FACEBOOK_LINK = process.env.FACEBOOK_LINK as string


export const SALT_ROUND = parseInt(process.env.SALT_ROUND ?? '10')
export const IV_LENGTH = parseInt(process.env.IV_LENGTH ?? '16')  
export const ENC_SECRET_KEY = process.env.ENC_SECRET_KEY as string


export const USER_ACCESS_TOKEN_SIGNATURE = process.env.USER_ACCESS_TOKEN_SIGNATURE as string
export const USER_REFRESH_TOKEN_SIGNATURE = process.env.USER_REFRESH_TOKEN_SIGNATURE as string

export const SYSTEM_REFRESH_TOKEN_SIGNATURE = process.env.SYSTEM_REFRESH_TOKEN_SIGNATURE as string
export const SYSTEM_ACCESS_TOKEN_SIGNATURE = process.env.SYSTEM_ACCESS_TOKEN_SIGNATURE as string

export const ACCESS_TOKEN_EXPIRES_IN = parseInt(process.env.ACCESS_TOKEN_EXPIRES_IN ?? "1800")
export const REFRESH_TOKEN_EXPIRES_IN = parseInt(process.env.REFRESH_TOKEN_EXPIRES_IN ?? "1800")

export const ORIGINS = (process.env.ORIGINS?.split(",") || []) as string []

export const CLIENT_IDS = (process.env.CLIENT_IDS?.split(",") || []) as string []
