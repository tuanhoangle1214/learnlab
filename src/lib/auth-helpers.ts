import { getServerSession } from 'next-auth';
import { authOptions } from './auth';
import prisma from './prisma';

/**
 * Get the authenticated user from the session
 * Returns null if not authenticated
 */
export async function getAuthenticatedUser() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return null;
  }

  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      avatar: true,
    },
  });

  return user;
}

/**
 * Get the authenticated user ID from the session
 * Throws an error if not authenticated
 */
export async function getAuthenticatedUserId(): Promise<string> {
  const user = await getAuthenticatedUser();
  if (!user) {
    throw new Error('Unauthorized');
  }
  return user.id;
}

/**
 * Get the authenticated user ID from the session (optional)
 * Returns null if not authenticated instead of throwing
 */
export async function getOptionalUserId(): Promise<string | null> {
  const user = await getAuthenticatedUser();
  return user?.id || null;
}