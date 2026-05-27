import { useEffect, useMemo, useState } from 'react';
import { useUser } from '@clerk/nextjs';
import { Call, useStreamVideoClient } from '@stream-io/video-react-sdk';

const getTimestamp = (value?: string | Date) => {
  if (!value) return 0;
  const ts = new Date(value).getTime();
  return Number.isNaN(ts) ? 0 : ts;
};

export const useGetCalls = () => {
  const { user } = useUser();
  const client = useStreamVideoClient();
  const [calls, setCalls] = useState<Call[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const intervalId = setInterval(() => {
      setNow(new Date());
    }, 30_000);

    return () => clearInterval(intervalId);
  }, []);

  useEffect(() => {
    let isCancelled = false;

    const loadCalls = async () => {
      if (!client || !user?.id) return;

      setIsLoading(true);

      try {
        // https://getstream.io/video/docs/react/guides/querying-calls/#filters
        const { calls: fetchedCalls } = await client.queryCalls({
          sort: [{ field: 'starts_at', direction: -1 }],
          limit: 50,
          filter_conditions: {
            starts_at: { $exists: true },
            $or: [
              { created_by_user_id: user.id },
              { members: { $in: [user.id] } },
            ],
          },
        });

        if (isCancelled) return;
        setCalls(fetchedCalls ?? []);
      } catch (error) {
        if (isCancelled) return;
        console.error(error);
      } finally {
        if (!isCancelled) setIsLoading(false);
      }
    };

    loadCalls();

    return () => {
      isCancelled = true;
    };
  }, [client, user?.id]);

  const endedCalls = useMemo(() => {
    return calls
      .filter(({ state: { endedAt } }: Call) => Boolean(endedAt))
      .sort((a, b) => {
        const aTimestamp = getTimestamp(a.state.endedAt ?? a.state.startsAt);
        const bTimestamp = getTimestamp(b.state.endedAt ?? b.state.startsAt);
        return bTimestamp - aTimestamp;
      });
  }, [calls]);

  const upcomingCalls = useMemo(() => {
    return calls
      .filter(({ state: { startsAt, endedAt } }: Call) => {
        return Boolean(startsAt) && !endedAt && getTimestamp(startsAt) > now.getTime();
      })
      .sort((a, b) => getTimestamp(a.state.startsAt) - getTimestamp(b.state.startsAt));
  }, [calls, now]);

  return { endedCalls, upcomingCalls, calls, isLoading };
};