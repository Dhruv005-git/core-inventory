export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
    public readonly errors?: string[]
  ) {
    super(message);
    this.name = "AppError";
    Object.setPrototypeOf(this, AppError.prototype);
  }

  static badRequest(message: string, errors?: string[]) {
    return new AppError(400, message, errors);
  }

  static unauthorized(message = "Unauthorized") {
    return new AppError(401, message);
  }

  static forbidden(message = "Forbidden") {
    return new AppError(403, message);
  }

  static notFound(resource: string) {
    return new AppError(404, `${resource} not found`);
  }

  static conflict(message: string) {
    return new AppError(409, message);
  }

  static internal(message = "Internal server error") {
    return new AppError(500, message);
  }
}
