"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const modules_1 = require("./modules");
const middleware_1 = require("./middleware");
const connection_db_1 = __importDefault(require("./DB/connection.db"));
const config_1 = require("./config/config");
const service_1 = require("./common/service");
const user_1 = require("./modules/user");
const cors_1 = __importDefault(require("cors"));
const bootstrap = async () => {
    const app = (0, express_1.default)();
    app.use(express_1.default.json(), (0, cors_1.default)());
    app.use("/auth", modules_1.authRouter);
    app.use("/user", user_1.userRouter);
    app.get("/*dummy", (req, res, next) => {
        return res.status(404).json({ message: "Invalid application routing" });
    });
    app.use(middleware_1.globalErrorHandler);
    await (0, connection_db_1.default)();
    await service_1.redisService.connect();
    app.listen(config_1.PORT, () => {
        console.log(`Server is running on port ${config_1.PORT}`);
    });
    console.log("Application bootstrap successfully");
};
exports.default = bootstrap;
