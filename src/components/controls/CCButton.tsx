interface CCButtonProps {
  label: string;
  tip?: string;
  active?: boolean;
  variant?: 'default' | 'danger' | 'success';
  onClick: () => void;
  className?: string;
}

const variants = {
  default: 'bg-surface-3 hover:bg-surface-4 text-black/85',
  danger:  'bg-brand-pink/10 hover:bg-brand-pink/20 text-brand-pink border border-brand-pink/40',
  success: 'bg-brand-mint/10 hover:bg-brand-mint/20 text-brand-mint border border-brand-mint/40',
};

const activeVariants = {
  default: 'bg-brand-blue text-white',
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
        cc-button px-3 py-1.5 rounded text-xs font-mono uppercase tracking-wider
        transition-colors duration-100 select-none
        ${base} ${className}
      `}
    >
      {label}
    </button>
  );
}
