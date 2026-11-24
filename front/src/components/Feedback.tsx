type FeedbackProps = {
  error?: string | null;
  message?: string | null;
};

export function Feedback({ error, message }: FeedbackProps) {
  if (!error && !message) return null;

  return (
    <div className="feedback-stack" role="status" aria-live="polite">
      {error ? <p className="feedback feedback--error">{error}</p> : null}
      {message ? <p className="feedback feedback--ok">{message}</p> : null}
    </div>
  );
}
