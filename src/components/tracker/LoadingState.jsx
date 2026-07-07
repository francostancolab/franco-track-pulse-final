import React from 'react';
import { Loader2 } from 'lucide-react';

export default function LoadingState() {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <Loader2 className="w-8 h-8 text-primary animate-spin" />
      <div className="text-sm text-muted-foreground">Loading data from DEX Screener...</div>
    </div>
  );
}