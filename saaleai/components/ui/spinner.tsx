type SpinnerProps = {
  className?: string;
};

/** Small inline spinner. Inherits text color via border-current. */
export function Spinner({ className = "" }: SpinnerProps) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent align-middle ${className}`}
    />
  );
}
