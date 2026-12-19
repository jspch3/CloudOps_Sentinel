const COLOR_VARIANTS = {
  blue: 'bg-blue-500/15 text-blue-400 border-blue-500/20',
  emerald: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/20',
  amber: 'bg-amber-500/15 text-amber-400 border-amber-500/20',
  red: 'bg-red-500/15 text-red-400 border-red-500/20',
  cyan: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/20',
  purple: 'bg-purple-500/15 text-purple-400 border-purple-500/20',
};

const StatCard = ({ title, value, subtitle, icon: Icon, color = 'blue', badge }) => {
  return (
    <div className="panel flex flex-col justify-between p-5 transition hover:border-slate-600">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">{title}</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-white">{value}</p>
        </div>
        {Icon && (
          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border ${COLOR_VARIANTS[color] || COLOR_VARIANTS.blue}`}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
      {(subtitle || badge) && (
        <div className="mt-3 flex items-center justify-between gap-2 text-xs text-slate-400">
          <span>{subtitle}</span>
          {badge}
        </div>
      )}
    </div>
  );
};

export default StatCard;
