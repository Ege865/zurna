export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`font-brand leading-none tracking-[-0.01em] ${className}`} style={{ fontSize: "1.65rem" }}>
      Looply
    </span>
  );
}
