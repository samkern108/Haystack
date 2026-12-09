import { useEffect, useRef, useState } from 'react';
import type { Action } from '../../state/state';
import type { Video } from '../../state/types';
import './CommentCard.css';

interface CommentCardProps {
  onClose: () => void;
  creatorId: string;
  video: Video;
  dispatch: React.ActionDispatch<[action: Action]>;
  comment?: string;
  showVideoTitle?: boolean;
  inline?: boolean;
  autoFocus?: boolean;
}

export function CommentCard(props: CommentCardProps) {
  const { autoFocus = true } = props;
  const [commentText, setCommentText] = useState(props.comment ?? '');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (autoFocus) textareaRef.current?.focus({ preventScroll: true });
  }, [autoFocus]);

  function discardComment() {
    setCommentText(props.comment ?? '');
    props.onClose();
  }

  function saveComment() {
    props.dispatch({
      type: 'SET_COMMENT',
      creatorId: props.creatorId,
      videoId: props.video.video_id,
      comment: commentText,
    });
    props.onClose();
  }

  return (
    <form
      className="comment-card"
      onSubmit={(event) => {
        event.preventDefault();
        saveComment();
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') discardComment();
      }}
    >
      <label className="comment-card-field">
        {!props.inline && <span className="comment-card-title">{props.comment ? 'Edit comment' : 'Leave a comment'}</span>}
        {props.showVideoTitle !== false && <span className="video-title clamped">{props.video.title}</span>}
        <textarea
          ref={textareaRef}
          className="comment-textarea"
          aria-label="Comment"
          rows={props.inline ? 1 : undefined}
          value={commentText}
          onChange={(event) => setCommentText(event.target.value)}
          placeholder={props.inline ? "Add a comment" : "What do you think about this video?"}
        />
      </label>

      <div className="comment-card-buttons">
        {props.inline ? (
          <button type="button" onClick={discardComment}>Discard</button>
        ) : (
          <>
            <button type="button" onClick={props.onClose}>Close</button>
            <button type="button" onClick={() => setCommentText(props.comment ?? '')}>Undo</button>
          </>
        )}
        <button type="submit" className="comment-save-button">Save</button>
      </div>
    </form>
  );
}
