import { useEffect, useState } from 'react';
import { Call, useStreamVideoClient } from '@stream-io/video-react-sdk';
import { getCallType } from '@/lib/meeting-utils';

const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 1500;

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const useGetCallById = (id?: string | string[] | null) => {
  const [call, setCall] = useState<Call>();
  const [isCallLoading, setIsCallLoading] = useState(true);

  const client = useStreamVideoClient();
  const callId = Array.isArray(id) ? id[0] : id;
  const preferredCallType = getCallType();

  useEffect(() => {
    if (!client || !callId || callId.trim() === '') {
      setCall(undefined);
      setIsCallLoading(false);
      return;
    }

    setIsCallLoading(true);
    let isCancelled = false;

    const loadCall = async (retryCount = 0) => {
      try {
        // https://getstream.io/video/docs/react/guides/querying-calls/#filters
        const { calls } = await client.queryCalls({ filter_conditions: { id: callId } });

        if (isCancelled) return;

        if (calls.length > 0) {
          const matchingCall = calls.find((candidate) => candidate.type === preferredCallType);
          setCall(matchingCall || calls[0]);
          setIsCallLoading(false);
        } else if (retryCount < MAX_RETRIES) {
          // Call may not be queryable immediately after creation
          await delay(RETRY_DELAY_MS);
          if (!isCancelled) {
            await loadCall(retryCount + 1);
          }
        } else {
          setCall(undefined);
          setIsCallLoading(false);
        }
      } catch (error) {
        if (isCancelled) return;

        console.error(error);
        setCall(undefined);
        setIsCallLoading(false);
      }
    };

    loadCall();

    return () => {
      isCancelled = true;
    };
  }, [client, callId, preferredCallType]);

  return { call, isCallLoading };
};
