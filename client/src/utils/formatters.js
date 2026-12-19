export const formatDateTime = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const formatTimeAgo = (value) => {
  if (!value) return '—';
  const diffSec = Math.floor((Date.now() - new Date(value).getTime()) / 1000);
  if (diffSec < 60) return `${Math.max(1, diffSec)}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return `${Math.floor(diffHr / 24)}d ago`;
};

export const formatDuration = (start, end) => {
  if (!start || !end) return '—';
  const sec = Math.max(0, Math.round((new Date(end) - new Date(start)) / 1000));
  if (sec < 60) return `${sec}s`;
  const min = Math.floor(sec / 60);
  const remSec = sec % 60;
  return `${min}m ${remSec}s`;
};

export const getUtilizationColor = (value) => {
  if (value > 90) return 'bg-red-500';
  if (value > 75) return 'bg-amber-500';
  return 'bg-emerald-500';
};

export const getUtilizationTextColor = (value) => {
  if (value > 90) return 'text-red-400';
  if (value > 75) return 'text-amber-400';
  return 'text-emerald-400';
};
