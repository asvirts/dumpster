import { env } from 'cloudflare:workers';
import { auth } from '@clerk/tanstack-react-start/server';

export function isClerkServerConfigured(): boolean {
  const secretKey = env.CLERK_SECRET_KEY?.trim();
  const publishableKey =
    env.VITE_CLERK_PUBLISHABLE_KEY?.trim() ||
    env.PUBLIC_CLERK_PUBLISHABLE_KEY?.trim() ||
    import.meta.env.VITE_CLERK_PUBLISHABLE_KEY?.trim();
  return Boolean(secretKey && publishableKey);
}

export async function getServerClerkAuth(): Promise<{
  configured: boolean;
  userId: string | null;
  orgId: string | null;
}> {
  if (!isClerkServerConfigured()) {
    return { configured: false, userId: null, orgId: null };
  }
  const session = await auth();
  return {
    configured: true,
    userId: session.userId ?? null,
    orgId: session.orgId ?? null,
  };
}
