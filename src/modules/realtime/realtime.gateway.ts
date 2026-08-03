import { TokenService } from '../../common/service/token.service';
import { RedisService, redisService } from '../../common/service';
import { IAuthSocket } from '../../common/types/express.types';
import { Server } from 'socket.io'
import { Server as HttServerType } from "node:http"
import { chatGateway, ChatGateway, } from '../chat';


export class RealtimeGateway {
    private io!: Server;
    private redis: RedisService
    private tokenService: TokenService;
    private chatGateway: ChatGateway



    constructor() {
        this.redis = redisService
        this.tokenService = new TokenService()
        this.chatGateway = chatGateway
    }

    authenticate = async (socket: IAuthSocket, next: any) => {
        try {
            const { user, decoded } = await this.tokenService.decodeToken({
                token:
                    socket.handshake.auth.authorization ||
                    socket.handshake.headers.authorization,
            });

            socket.data = { user, decoded }

            await this.redis.addSocket(user._id, socket.id)

            next();
        } catch (error) {
            next(error)
        }
    };

    initializeIo = (httpServer: HttServerType) => {
        this.io = new Server(httpServer, {
            cors: { origin: '*', },
        })

        this.io.use(this.authenticate);

        this.io.on('connection', async (socket: IAuthSocket) => {

            this.chatGateway.registerEvents(socket, this.io)

            socket.on('disconnect', async () => {
                await this.redis.removeSocket(
                    socket.data.user._id,
                    socket.id
                )

                const connections =
                    (await this.redis.getSocket(
                        socket.data.user._id
                    )) || []

                if (connections.length < 1) {
                    this.io.emit('offline_user', {
                        userId: socket.data.user._id,
                    })
                }
            })
        })
    }

    getIo() {
        return this.io
    }
}
export const realtimeGateway = new RealtimeGateway()