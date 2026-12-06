import { createMiddleware } from '@tanstack/react-start';
import { getRequest } from '@tanstack/react-start/server';
import { verifyAdminOrThrow } from '../lib/access';

export const adminMiddleware = createMiddleware({ type: 'function' }).server(
  async ({ next }) => {
    const request = getRequest();
    const adminEmail = await verifyAdminOrThrow(request);
    return next({
      context: { adminEmail },
    });
  },
);
