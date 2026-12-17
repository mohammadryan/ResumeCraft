import clsx from 'clsx';

export function Logo({ className }: { className?: string }) {
  return (
    <span className={clsx('inline-flex items-center gap-2', className)}>
      <svg viewBox="0 0 32 32" className="h-8 w-8" role="img" aria-label="ResumeCraft">
        <rect width="32" height="32" rx="8" fill="#2563EB" />
        <path
          d="M10 8h8.5L23 12.5V24a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2Z"
          fill="#FFFFFF"
          opacity="0.95"
        />
        <path d="M18.5 8 23 12.5h-4.5V8Z" fill="#BFDBFE" />
        <g stroke="#2563EB" strokeWidth="1.6" strokeLinecap="round">
          <path d="M12 16h8" />
          <path d="M12 19.5h8" />
          <path d="M12 23h5" />
        </g>
      </svg>
      <span className="text-lg font-bold tracking-tight text-navy">ResumeCraft</span>
    </span>
  );
}
