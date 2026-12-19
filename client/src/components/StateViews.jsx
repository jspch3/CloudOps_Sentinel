import { AlertCircle, Loader2, Inbox, RefreshCw } from 'lucide-react';

export const LoadingState = ({ message = 'Loading data from MongoDB...' }) => (
  <div className="flex flex-col items-center justify-center gap-3 py-16 text-slate-400">
    <Loader2 className="h-7 w-7 animate-spin text-blue-400" />
    <p className="text-sm">{message}</p>
  </div>
);

export const ErrorState = ({ message, onRetry }) => (
  <div className="panel flex flex-col items-center justify-center gap-3 border-red-500/30 bg-red-950/20 px-6 py-12 text-center">
    <AlertCircle className="h-8 w-8 text-red-400" />
    <p className="max-w-md text-sm text-red-200">{message || 'Unable to load data.'}</p>
    {onRetry && (
      <button type="button" onClick={onRetry} className="btn-secondary mt-1">
        <RefreshCw className="h-4 w-4" />
        Retry
      </button>
    )}
  </div>
);

export const EmptyState = ({ title = 'No records found', description, action }) => (
  <div className="flex flex-col items-center justify-center gap-2 py-14 text-center">
    <div className="flex h-12 w-12 items-center justify-center rounded-full border border-borderline bg-elevated text-slate-400">
      <Inbox className="h-5 w-5" />
    </div>
    <p className="mt-1 text-sm font-medium text-slate-200">{title}</p>
    {description && <p className="max-w-sm text-xs text-slate-400">{description}</p>}
    {action && <div className="mt-3">{action}</div>}
  </div>
);
