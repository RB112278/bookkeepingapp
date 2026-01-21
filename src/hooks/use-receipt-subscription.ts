'use client';

import { useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { Tables } from '@/types/database';
import type { RealtimePostgresChangesPayload } from '@supabase/supabase-js';

type Receipt = Tables<'receipts'>;

interface UseReceiptSubscriptionOptions {
  userId: string;
  onInsert?: (receipt: Receipt) => void;
  onUpdate?: (receipt: Receipt) => void;
  onDelete?: (oldReceipt: Receipt) => void;
}

export function useReceiptSubscription({
  userId,
  onInsert,
  onUpdate,
  onDelete,
}: UseReceiptSubscriptionOptions) {
  useEffect(() => {
    if (!userId) return;

    const supabase = createClient();

    const channel = supabase
      .channel(`receipts:${userId}`)
      .on<Receipt>(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'receipts',
          filter: `user_id=eq.${userId}`,
        },
        (payload: RealtimePostgresChangesPayload<Receipt>) => {
          if (payload.eventType === 'INSERT' && onInsert) {
            onInsert(payload.new as Receipt);
          } else if (payload.eventType === 'UPDATE' && onUpdate) {
            onUpdate(payload.new as Receipt);
          } else if (payload.eventType === 'DELETE' && onDelete) {
            onDelete(payload.old as Receipt);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, onInsert, onUpdate, onDelete]);
}
