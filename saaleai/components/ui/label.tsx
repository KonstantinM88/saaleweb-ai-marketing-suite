import type { LabelHTMLAttributes } from "react";

type LabelProps = LabelHTMLAttributes<HTMLLabelElement>;

export function Label({ className = "", ...props }: LabelProps) {
  return (
    <label
      className={`mb-1.5 block text-xs font-medium uppercase tracking-wide text-ink-600 ${className}`}
      {...props}
    />
  );
}
