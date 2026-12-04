import type { ErrorRequestHandler, NextFunction, Request, Response } from 'express';
const globalErrorHandler: ErrorRequestHandler = (
  err : any,
  req : Request,
  res : Response,
  next : NextFunction,
) => {
  let statusCode = 500;
  let message = 'Internal Server Error';
  if (err) {
    statusCode = err.statusCode;
    message = err.message;
  }
  if (res.headersSent) {
    return next(err);
  }
  if (statusCode === 500) {
    console.error(err);
  }
  res.status(statusCode).json({
    success: false,
    message,
  });
};

export default globalErrorHandler;