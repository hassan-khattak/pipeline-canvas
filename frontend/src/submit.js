import { useRef, useState } from 'react';
import {
  formatPipelineError,
  formatPipelineSuccess,
  submitPipeline,
} from './pipelineApi';
import { useStore } from './store';

export const SubmitButton = ({
  submitRequest = submitPipeline,
  alertUser = window.alert,
}) => {
  const nodes = useStore((state) => state.nodes);
  const edges = useStore((state) => state.edges);
  const submissionLock = useRef(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (submissionLock.current) {
      return;
    }

    submissionLock.current = true;
    setIsSubmitting(true);

    try {
      const result = await submitRequest(nodes, edges);
      alertUser(formatPipelineSuccess(result));
    } catch (error) {
      alertUser(formatPipelineError(error));
    } finally {
      submissionLock.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <div className="submit-action">
      <button
        className={`submit-action__button${isSubmitting ? ' submit-action__button--loading' : ''}`}
        type="button"
        onClick={handleSubmit}
        disabled={isSubmitting}
        aria-busy={isSubmitting}
      >
        {isSubmitting ? 'Analyzing…' : 'Submit'}
      </button>
    </div>
  );
};
