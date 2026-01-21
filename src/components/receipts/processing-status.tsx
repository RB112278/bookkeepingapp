'use client';

import { useEffect, useState } from 'react';
import { Clock, CheckCircle, XCircle, RefreshCw, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import type { Tables } from '@/types/database';

type ProcessingStatus = Tables<'receipts'>['status'];

interface ProcessingStatusProps {
  status: ProcessingStatus;
  confidence?: number | null;
  onRetry?: () => void;
  isRetrying?: boolean;
}

const statusConfig: Record<
  ProcessingStatus,
  {
    title: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
    color: string;
  }
> = {
  pending: {
    title: 'Processing Receipt',
    description: 'AI is extracting information from your receipt...',
    icon: Loader2,
    color: 'text-yellow-600',
  },
  processed: {
    title: 'Extraction Complete',
    description: 'Receipt data has been extracted successfully.',
    icon: CheckCircle,
    color: 'text-green-600',
  },
  failed: {
    title: 'Extraction Failed',
    description: 'We couldn\'t extract data from this receipt. You can try again or enter the details manually.',
    icon: XCircle,
    color: 'text-red-600',
  },
};

export function ProcessingStatusCard({
  status,
  confidence,
  onRetry,
  isRetrying = false,
}: ProcessingStatusProps) {
  const config = statusConfig[status];
  const Icon = config.icon;
  const [progress, setProgress] = useState(0);

  // Simulate progress for pending status
  useEffect(() => {
    if (status === 'pending') {
      const interval = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 90) return prev;
          return prev + Math.random() * 10;
        });
      }, 500);
      return () => clearInterval(interval);
    } else if (status === 'processed') {
      setProgress(100);
    }
  }, [status]);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          <Icon
            className={cn(
              'h-6 w-6',
              config.color,
              status === 'pending' && 'animate-spin'
            )}
          />
          <div>
            <CardTitle className="text-lg">{config.title}</CardTitle>
            <CardDescription>{config.description}</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {status === 'pending' && (
          <Progress value={progress} className="h-2" />
        )}

        {status === 'processed' && confidence !== null && confidence !== undefined && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Extraction Confidence</span>
              <span className="font-medium">{Math.round(confidence * 100)}%</span>
            </div>
            <Progress value={confidence * 100} className="h-2" />
            {confidence < 0.7 && (
              <p className="text-xs text-muted-foreground">
                Low confidence - please review the extracted data carefully
              </p>
            )}
          </div>
        )}

        {status === 'failed' && onRetry && (
          <Button onClick={onRetry} disabled={isRetrying} variant="outline">
            {isRetrying ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Retrying...
              </>
            ) : (
              <>
                <RefreshCw className="mr-2 h-4 w-4" />
                Retry Extraction
              </>
            )}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

export function ProcessingStatusBadge({ status }: { status: ProcessingStatus }) {
  const config = statusConfig[status];
  const Icon = config.icon;

  return (
    <div className={cn('flex items-center gap-1 text-sm', config.color)}>
      <Icon className={cn('h-4 w-4', status === 'pending' && 'animate-spin')} />
      <span>{config.title}</span>
    </div>
  );
}
