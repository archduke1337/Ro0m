import { auth } from '@clerk/nextjs/server';
import { StreamClient } from '@stream-io/node-sdk';

const STREAM_API_KEY = process.env.NEXT_PUBLIC_STREAM_API_KEY || process.env.STREAM_API_KEY;
const STREAM_API_SECRET =
  process.env.STREAM_SECRET_KEY || process.env.STREAM_API_SECRET || process.env.STREAM_SECRET;

export async function GET() {
  const { userId } = await auth();

  if (!userId) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (!STREAM_API_KEY || !STREAM_API_SECRET) {
    console.error('Stream API credentials not configured');
    return Response.json({ error: 'Server configuration error' }, { status: 500 });
  }

  try {
    const streamClient = new StreamClient(STREAM_API_KEY, STREAM_API_SECRET);

    const expirationTime = Math.floor(Date.now() / 1000) + 3600;
    const issuedAt = Math.floor(Date.now() / 1000) - 60;

    const token = streamClient.createToken(userId, expirationTime, issuedAt);

    return Response.json({ token });
  } catch (error) {
    console.error('Failed to generate Stream token:', error);
    return Response.json({ error: 'Failed to generate token' }, { status: 500 });
  }
}
