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
}

export function CommentCard(props: CommentCardProps) {
  const [commentText, setCommentText] = useState(props.comment ?? '');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    textareaRef.current?.focus({ preventScroll: true });
  }, []);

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
        if (event.key === 'Escape') props.onClose();
      }}
    >
      <label className="comment-card-field">
        <span className="comment-card-title">{props.comment ? 'Edit comment' : 'Leave a comment'}</span>
        {props.showVideoTitle !== false && <span className="video-title clamped">{props.video.title}</span>}
        <textarea
          ref={textareaRef}
          className="comment-textarea"
          aria-label="Comment"
          value={commentText}
          onChange={(event) => setCommentText(event.target.value)}
          placeholder="What do you think about this video?"
        />
      </label>

      <div className="comment-card-buttons">
        <button type="button" onClick={props.onClose}>Close</button>
        <button type="button" onClick={() => setCommentText(props.comment ?? '')}>Undo</button>
        <button type="submit" className="comment-save-button">Save</button>
      </div>
    </form>
  );
}
