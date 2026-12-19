const BADGE_MAP = {
  // Server health statuses
  Healthy: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300',
  Warning: 'border-amber-500/30 bg-amber-500/15 text-amber-300',
  Critical: 'border-red-500/30 bg-red-500/15 text-red-300',
  Offline: 'border-slate-500/30 bg-slate-500/15 text-slate-300',

  // Deployment statuses
  Successful: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300',
  Running: 'border-blue-500/30 bg-blue-500/15 text-blue-300',
  Pending: 'border-amber-500/30 bg-amber-500/15 text-amber-300',
  Failed: 'border-red-500/30 bg-red-500/15 text-red-300',

  // Incident statuses
  Open: 'border-red-500/30 bg-red-500/15 text-red-300',
  Investigating: 'border-amber-500/30 bg-amber-500/15 text-amber-300',
  Resolved: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300',

  // Severities
  High: 'border-orange-500/30 bg-orange-500/15 text-orange-300',
  Medium: 'border-amber-500/30 bg-amber-500/15 text-amber-300',
  Low: 'border-sky-500/30 bg-sky-500/15 text-sky-300',

  // Log levels
  INFO: 'border-blue-500/30 bg-blue-500/15 text-blue-300',
  WARNING: 'border-amber-500/30 bg-amber-500/15 text-amber-300',
  ERROR: 'border-red-500/30 bg-red-500/15 text-red-300',
  DEBUG: 'border-slate-500/30 bg-slate-500/15 text-slate-300',

  // Environments
  Production: 'border-purple-500/30 bg-purple-500/15 text-purple-300',
  Testing: 'border-cyan-500/30 bg-cyan-500/15 text-cyan-300',
  Development: 'border-indigo-500/30 bg-indigo-500/15 text-indigo-300',

  // Roles
  ADMIN: 'border-cyan-500/30 bg-cyan-500/15 text-cyan-300',
  ENGINEER: 'border-blue-500/30 bg-blue-500/15 text-blue-300',
};

const DOT_MAP = {
  Healthy: 'bg-emerald-400',
  Successful: 'bg-emerald-400',
  Resolved: 'bg-emerald-400',
  Warning: 'bg-amber-400',
  Investigating: 'bg-amber-400',
  Pending: 'bg-amber-400',
  Critical: 'bg-red-400 animate-pulse',
  Failed: 'bg-red-400',
  Open: 'bg-red-400 animate-pulse',
  Running: 'bg-blue-400 animate-pulse',
  Offline: 'bg-slate-400',
};

const StatusBadge = ({ value, showDot = false, className = '' }) => {
  const styles = BADGE_MAP[value] || 'border-slate-600 bg-slate-700/40 text-slate-300';
  const dotStyle = DOT_MAP[value];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${styles} ${className}`}
    >
      {showDot && dotStyle && <span className={`h-1.5 w-1.5 rounded-full ${dotStyle}`} />}
      {value}
    </span>
  );
};

export default StatusBadge;
