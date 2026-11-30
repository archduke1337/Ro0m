'use client';

import { ReactNode, useEffect, useRef, useState } from 'react';
import { StreamVideoClient, StreamVideo } from '@stream-io/video-react-sdk';
import { useUser } from '@clerk/nextjs';

import { tokenProvider } from '@/actions/stream.actions';
import Loader from '@/components/Loader';

const API_KEY = process.env.NEXT_PUBLIC_STREAM_API_KEY;

const StreamVideoProvider = ({ children }: { children: ReactNode }) => {
  const [videoClient, setVideoClient] = useState<StreamVideoClient>();
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const { user, isLoaded } = useUser();

  const prevClientRef = useRef<StreamVideoClient | undefined>(undefined);

  useEffect(() => {
    if (!isLoaded || !user || !API_KEY) {
      return;
    }

    // If client already exists for this user, don't re-create
    if (prevClientRef.current) {
      return;
    }

    let mounted = true;
    let client: StreamVideoClient | undefined;

    const initClient = async () => {
      if (!mounted) return;

      try {
        client = new StreamVideoClient({
          apiKey: API_KEY,
          user: {
            id: user.id,
            name: user.username || user.id,
            image: user.imageUrl,
          },
          tokenProvider,
        });

        if (!mounted) {
          await client.disconnectUser();
          return;
        }

        prevClientRef.current = client;
        setConnectionError(null);
        setVideoClient(client);
      } catch (error) {
        console.error('Failed to initialize Stream video client:', error);

        if (!mounted) return;

        setVideoClient(undefined);
        setConnectionError('Unable to connect to Stream. Please refresh and try again.');
      }
    };

    initClient();

    return () => {
      mounted = false;

      if (client && client !== prevClientRef.current) {
        client.disconnectUser().catch((error) => {
          console.error('Failed to disconnect Stream user:', error);
        });
      }
    };
  // Only depend on user.id - username/imageUrl changes should not re-create client
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoaded, user?.id]);

  // Cleanup on unmount only
  useEffect(() => {
    return () => {
      if (prevClientRef.current) {
        prevClientRef.current.disconnectUser().catch(() => {});
        prevClientRef.current = undefined;
      }
    };
  }, []);

  if (!isLoaded) return <Loader />;

  const missingApiKeyError = !API_KEY
    ? 'Stream API key is missing. Set NEXT_PUBLIC_STREAM_API_KEY.'
    : null;
  const effectiveError = user ? missingApiKeyError || connectionError : null;
  const activeVideoClient = user && API_KEY ? videoClient : undefined;

  if (effectiveError) {
    return (
      <div className="flex-center h-screen w-full bg-bg-primary px-6 text-center text-fg-primary">
        <div className="max-w-md rounded-swift-lg border border-border-subtle bg-bg-elevated p-6">
          <h2 className="text-lg font-semibold">Unable to start video client</h2>
          <p className="mt-2 text-sm text-fg-secondary">{effectiveError}</p>
        </div>
      </div>
    );
  }

  if (!activeVideoClient) return <Loader />;

  return <StreamVideo client={activeVideoClient}>{children}</StreamVideo>;
};

export default StreamVideoProvider;
