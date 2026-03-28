interface CCButtonProps {
  label: string;
  tip?: string;
  active?: boolean;
  variant?: 'default' | 'danger' | 'success';
  onClick: () => void;
  className?: string;
}

const variants = {
  default: 'bg-surface-3 hover:bg-surface-4 text-white/70',
  danger:  'bg-brand-pink/20 hover:bg-brand-pink/30 text-brand-pink border border-brand-pink/40',
  success: 'bg-brand-mint/20 hover:bg-brand-mint/30 text-brand-mint border border-brand-mint/40',
};

const activeVariants = {
  default: 'bg-brand-lime text-black',
  danger:  'bg-brand-pink text-white',
  success: 'bg-brand-mint text-black',
};

export function CCButton({
  label,
  tip,
  active = false,
  variant = 'default',
  onClick,
  className = '',
}: CCButtonProps) {
  const base = active ? activeVariants[variant] : variants[variant];
  return (
    <button
      title={tip}
      onClick={onClick}
      className={`
        px-3 py-1.5 rounded text-xs font-mono uppercase tracking-wider
        transition-colors duration-100 select-none
        ${base} ${className}
      `}
    >
      {label}
    </button>
  );
}
