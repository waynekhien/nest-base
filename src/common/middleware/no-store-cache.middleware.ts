import type { NextFunction, Request, Response } from 'express';
import {
  CACHE_CONTROL_HEADER,
  NO_STORE_CACHE_CONTROL,
} from '../constant/security.constant.js';

export function noStoreCacheMiddleware(
  _request: Request,
  response: Response,
  next: NextFunction,
): void {
  response.setHeader(CACHE_CONTROL_HEADER, NO_STORE_CACHE_CONTROL);
  next();
}
