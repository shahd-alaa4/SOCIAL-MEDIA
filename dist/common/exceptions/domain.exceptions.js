"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ForbiddenException = exports.UnauthorizedException = exports.NotfoundException = exports.ConfllictException = exports.BadRequestException = void 0;
const application_exception_1 = require("./application.exception");
class BadRequestException extends application_exception_1.ApplicationException {
    constructor(message = "BadRequest", cause) {
        super(message, 400, cause);
    }
}
exports.BadRequestException = BadRequestException;
class ConfllictException extends application_exception_1.ApplicationException {
    constructor(message = "Confllict", cause) {
        super(message, 409, cause);
    }
}
exports.ConfllictException = ConfllictException;
class NotfoundException extends application_exception_1.ApplicationException {
    constructor(message = "Notfound", cause) {
        super(message, 404, cause);
    }
}
exports.NotfoundException = NotfoundException;
class UnauthorizedException extends application_exception_1.ApplicationException {
    constructor(message = "Unauthorized", cause) {
        super(message, 401, cause);
    }
}
exports.UnauthorizedException = UnauthorizedException;
class ForbiddenException extends application_exception_1.ApplicationException {
    constructor(message = "Forbidden", cause) {
        super(message, 40, cause);
    }
}
exports.ForbiddenException = ForbiddenException;
