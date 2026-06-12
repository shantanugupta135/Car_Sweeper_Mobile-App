import React, { useCallback, useEffect, useState } from 'react';
import type { ApiResult } from '@/types/api';

export function useApi<T>(call: () => Promise<ApiResult<T>>, deps: React.DependencyList = []) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await call();
    if (res.error) {
      setError(res.error.message);
    } else {
      setData(res.data);
    }
    setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    run();
  }, [run]);

  return { data, loading, error, refetch: run };
}
