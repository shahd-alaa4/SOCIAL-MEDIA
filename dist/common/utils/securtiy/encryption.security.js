"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generatDecryption = exports.generateEncryption = void 0;
const node_crypto_1 = __importDefault(require("node:crypto"));
const config_1 = require("../../../config/config");
const exceptions_1 = require("../../exceptions");
const generateEncryption = async (plaintext) => {
    const iv = node_crypto_1.default.randomBytes(config_1.IV_LENGTH);
    const cipherIV = node_crypto_1.default.createCipheriv('aes-256-cbc', config_1.ENC_SECRET_KEY, iv);
    let cipherText = cipherIV.update(plaintext, 'utf-8', 'hex');
    cipherText += cipherIV.final('hex');
    return `${iv.toString('hex')}:${cipherText}`;
};
exports.generateEncryption = generateEncryption;
const generatDecryption = async (cipherText) => {
    const [iv, encryptedData] = cipherText.split(":") || [];
    if (!iv || !encryptedData) {
        throw new exceptions_1.BadRequestException("Invalid encryption parts");
    }
    const ivLIKEBainary = Buffer.from(iv, 'hex');
    let deCipherIV = node_crypto_1.default.createDecipheriv('aes-256-cbc', config_1.ENC_SECRET_KEY, ivLIKEBainary);
    let plaintext = deCipherIV.update(encryptedData, 'hex', 'utf-8');
    plaintext += deCipherIV.final('utf-8');
    return plaintext;
};
exports.generatDecryption = generatDecryption;
