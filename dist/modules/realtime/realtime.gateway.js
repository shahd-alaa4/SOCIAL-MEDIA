"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.realtimeGateway = exports.RealtimeGateway = void 0;
const token_service_1 = require("../../common/service/token.service");
const service_1 = require("../../common/service");
const socket_io_1 = require("socket.io");
const chat_1 = require("../chat");
class RealtimeGateway {
    io;
    redis;
    tokenService;
    chatGateway;
    constructor() {
        this.redis = service_1.redisService;
        this.tokenService = new token_service_1.TokenService();
        this.chatGateway = chat_1.chatGateway;
    }
    authenticate = async (socket, next) => {
        try {
            const { user, decoded } = await this.tokenService.decodeToken({
                token: socket.handshake.auth.authorization ||
                    socket.handshake.headers.authorization,
            });
            socket.data = { user, decoded };
            await this.redis.addSocket(user._id, socket.id);
            next();
        }
        catch (error) {
            next(error);
        }
    };
    initializeIo = (httpServer) => {
        this.io = new socket_io_1.Server(httpServer, {
            cors: { origin: '*', },
        });
        this.io.use(this.authenticate);
        this.io.on('connection', async (socket) => {
            this.chatGateway.registerEvents(socket, this.io);
            socket.on('disconnect', async () => {
                await this.redis.removeSocket(socket.data.user._id, socket.id);
                const connections = (await this.redis.getSocket(socket.data.user._id)) || [];
                if (connections.length < 1) {
                    this.io.emit('offline_user', {
                        userId: socket.data.user._id,
                    });
                }
            });
        });
    };
    getIo() {
        return this.io;
    }
}
exports.RealtimeGateway = RealtimeGateway;
exports.realtimeGateway = new RealtimeGateway();
