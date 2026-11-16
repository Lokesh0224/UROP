import React, { forwardRef, useRef, useEffect, useId } from 'react';
import { Check, Loader2, ThumbsUp } from 'lucide-react';
import { useConfirmedAction } from '../hooks/useConfirmedAction';

interface UpvoteButtonProps {
  issueId: string;
  count: number;
  voted: boolean;
  readOnly?: boolean;
  quotaExhausted?: boolean;
  disabled?: boolean;
  disabledReason?: string;
  onUpvote: (id: string) => Promise<void>;
}

export const UpvoteButton = forwardRef<HTMLButtonElement, UpvoteButtonProps>(function UpvoteButton(
  { issueId, count, voted, readOnly, quotaExhausted, disabled, disabledReason, onUpvote }, ref,
) {
  const reasonId = useId();
  const button = useRef<HTMLButtonElement | null>(null);
  const requestedWithFocus = useRef(false);
  const { state, run } = useConfirmedAction<void>(issueId);
  useEffect(() => {
    if (state.phase === 'error' && requestedWithFocus.current && document.activeElement === document.body) button.current?.focus();
  }, [state.phase]);
  const pending = state.phase === 'pending';
  const confirmed = state.phase === 'success';
  const selected = voted || confirmed;
  const unavailable = !!(readOnly || disabled || disabledReason || quotaExhausted || selected || pending);
  const label = readOnly ? 'Sample · read only' : selected ? 'Upvoted' : pending ? 'Adding…' : quotaExhausted ? 'Limit reached' : 'Upvote';
  return (
    <div className="vote-control">
      <button ref={(element) => { button.current = element; if (typeof ref === 'function') ref(element); else if (ref) ref.current = element; }} type="button" className="vote-button" aria-pressed={selected} aria-busy={pending}
        data-feedback={confirmed ? 'success' : state.phase} disabled={unavailable} aria-disabled={unavailable} aria-describedby={disabledReason ? reasonId : undefined}
        onClick={(event) => {
          event.stopPropagation();
          if (!unavailable) {
            requestedWithFocus.current = document.activeElement === button.current;
            void run(() => onUpvote(issueId));
          }
        }}>
        <span className="vote-icon-slot" aria-hidden="true">
          {pending ? <Loader2 className="motion-spinner" size={17} /> : selected ? <Check className="vote-glyph" size={17} /> : <ThumbsUp className="vote-glyph" size={17} />}
          {confirmed && <span className="vote-ripple" />}
        </span>
        <span>{label}</span>
        <span key={count} className="vote-count">{count}</span>
      </button>
      <span role="status" className="sr-only">{confirmed ? 'Your support was added to this report.' : pending ? 'Adding your support.' : ''}</span>
      {disabledReason && <p id={reasonId} role={state.phase === 'error' && state.message === disabledReason ? 'alert' : undefined} className="mt-2 max-w-xs text-xs text-[#4B4B45]">{disabledReason}</p>}
      {state.phase === 'error' && state.message !== disabledReason && <p role="alert" className="vote-error">{state.message}</p>}
    </div>
  );
});
