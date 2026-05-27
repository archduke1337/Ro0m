import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';

const protectedRoute = createRouteMatcher([
  '/',
  '/upcoming',
  '/meeting(.*)',
  '/previous',
  '/recordings',
  '/personal-room',
]);

const apiRoute = createRouteMatcher(['/api/(.*)']);

export default clerkMiddleware(async (auth, req) => {
  // For API routes, return JSON 401 instead of redirecting to sign-in
  if (apiRoute(req)) {
    try {
      await auth().protect();
    } catch {
      return Response.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    return;
  }

  if (protectedRoute(req)) auth().protect();
});

export const config = {
  matcher: ['/((?!.+\\.[\\w]+$|_next).*)', '/', '/(api|trpc)(.*)'],
};
