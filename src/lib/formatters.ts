export function formatInr(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatInrCompact(amount: number): string {
  if (amount >= 10_000_000) {
    return `₹${(amount / 10_000_000).toFixed(2)} Cr`;
  }
  if (amount >= 100_000) {
    return `₹${(amount / 100_000).toFixed(2)} L`;
  }
  return formatInr(amount);
}

export function formatDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function yearsSinceIncorporation(isoDate: string): string {
  const inc = new Date(isoDate);
  if (Number.isNaN(inc.getTime())) return '';
  const now = new Date();
  let years = now.getFullYear() - inc.getFullYear();
  const monthDiff = now.getMonth() - inc.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < inc.getDate())) {
    years--;
  }
  if (years <= 0) return '< 1 yr since incorporation';
  return `${years} ${years === 1 ? 'yr' : 'yrs'} since incorporation`;
}

export function decodeCinMeta(cin: string): {
  listing: string;
  entityType: string;
  stateCode: string;
  year: string;
} {
  const upper = cin.toUpperCase();
  const listing = upper.startsWith('L') ? 'Listed (L)' : 'Unlisted (U)';
  const stateCode = upper.slice(6, 8) || '—';
  const year = upper.slice(8, 12) || '—';
  const typeCode = upper.slice(12, 15);
  const entityType =
    typeCode === 'PLC'
      ? 'Public Limited (PLC)'
      : typeCode === 'PTC'
        ? 'Private Limited (PTC)'
        : typeCode || '—';

  return { listing, entityType, stateCode, year };
}

export function getStatusBadgeClasses(status: string): string {
  switch (status) {
    case 'Active':
      return 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70';
    case 'Amalgamated':
      return 'bg-indigo-50 text-indigo-800 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/70';
    case 'Strike Off':
      return 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/70';
    case 'Under Liquidation':
      return 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';
  }
}

export function formatRelativeTime(timestamp: number): string {
  const diffSec = Math.floor((Date.now() - timestamp) / 1000);
  if (diffSec < 60) return 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  return `${diffDays}d ago`;
}
