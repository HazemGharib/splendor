import { useState, useEffect } from 'react';

export function useLoadingState(delay: number = 500) {
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, delay);

    return () => clearTimeout(timer);
  }, [delay]);

  return isLoading;
}

export function LoadingSpinner() {
  return (
    <div className="min-h-screen bg-bg flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="w-16 h-16 border-4 border-gilt border-t-transparent rounded-full animate-spin"></div>
        <div className="text-white text-lg">Loading Splendor...</div>
      </div>
    </div>
  );
}
