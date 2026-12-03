import React, { useState, useEffect } from 'react';
import { RefreshCw, WifiOff, CloudUpload } from 'lucide-react';
import {
  flushOfflineQueue,
  QueuedOfflineAction,
  subscribeOfflineQueue
} from '../utils/offlineQueue';

export const OfflineIndicator: React.FC = () => {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [queuedItems, setQueuedItems] = useState<QueuedOfflineAction[]>([]);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      void flushOfflineQueue();
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    const unsubscribe = subscribeOfflineQueue((items, isSync) => {
      setQueuedItems(items);
      setSyncing(isSync);
    });

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      unsubscribe();
    };
  }, []);

  if (isOnline && queuedItems.length === 0 && !syncing) return null;

  return (
    <div className="fixed bottom-20 lg:bottom-4 left-4 z-[85] flex items-center gap-2.5 rounded-xl bg-slate-900/95 text-white backdrop-blur-md px-3.5 py-2.5 text-xs font-semibold shadow-xl border border-slate-700/90 max-w-[calc(100vw-2rem)]">
      {!isOnline ? (
        <WifiOff className="w-4 h-4 text-amber-400 shrink-0" />
      ) : (
        <CloudUpload className="w-4 h-4 text-blue-400 shrink-0" />
      )}

      <div className="min-w-0 leading-tight">
        {!isOnline ? (
          <span>
            Connessione assente
            {queuedItems.length > 0
              ? ` · ${queuedItems.length} ${queuedItems.length === 1 ? 'modifica in coda' : 'modifiche in coda'}`
              : ' · Modalità offline'}
          </span>
        ) : syncing ? (
          <span>Sincronizzazione modifiche ({queuedItems.length})...</span>
        ) : (
          <span>
            {queuedItems.length} {queuedItems.length === 1 ? 'modifica in attesa di invio' : 'modifiche in attesa di invio'}
          </span>
        )}
      </div>

      {isOnline && queuedItems.length > 0 && !syncing && (
        <button
          type="button"
          onClick={() => void flushOfflineQueue()}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[11px] font-semibold transition cursor-pointer shrink-0"
        >
          <RefreshCw className="w-3 h-3" />
          <span>Riprova ora</span>
        </button>
      )}
    </div>
  );
};
