/**
 * Error de aplicación con código de estado HTTP para un manejo uniforme en controladores.
 */
export class AppError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}
