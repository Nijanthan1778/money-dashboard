type Props = { text: string; onRetry?: () => void };

export function ErrorMessage({ text, onRetry }: Props) {
  return (
    <div role="alert" className="error">
      <p>{text}</p>
      {onRetry && <button className="button light small" onClick={onRetry}>Try again</button>}
    </div>
  );
}
