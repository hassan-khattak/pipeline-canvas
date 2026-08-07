import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useStore } from './store';
import { SubmitButton } from './submit';

const successfulResult = { num_nodes: 2, num_edges: 1, is_dag: true };

const deferredRequest = () => {
  let resolve;
  let reject;
  const promise = new Promise((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });

  return { promise, resolve, reject };
};

describe('SubmitButton', () => {
  beforeEach(() => {
    useStore.setState({ nodeIDs: {}, nodes: [], edges: [] });
  });

  it('renders an accessible button without inline layout styles', () => {
    const { container } = render(<SubmitButton />);
    const button = screen.getByRole('button', { name: 'Submit' });

    expect(button).toHaveAttribute('type', 'button');
    expect(button).toHaveClass('submit-action__button');
    expect(button).toHaveAttribute('aria-busy', 'false');
    expect(container.firstChild).toHaveClass('submit-action');
    expect(container.firstChild).not.toHaveAttribute('style');
  });

  it('submits the latest Zustand nodes and edges and alerts every result value', async () => {
    const submitRequest = jest.fn().mockResolvedValue(successfulResult);
    const alertUser = jest.fn();
    render(<SubmitButton submitRequest={submitRequest} alertUser={alertUser} />);

    const latestNodes = [{
      id: 'text-1',
      type: 'text',
      position: { x: 100, y: 80 },
      data: { text: '{{input}} updated after render' },
    }];
    const latestEdges = [{
      id: 'edge-1',
      source: 'input-1',
      target: 'text-1',
      targetHandle: 'text-1-variable-input',
    }];
    act(() => useStore.setState({ nodes: latestNodes, edges: latestEdges }));

    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));

    await waitFor(() => {
      expect(submitRequest).toHaveBeenCalledWith(latestNodes, latestEdges);
      expect(alertUser).toHaveBeenCalledWith([
        'Pipeline analysis complete.',
        'Nodes: 2',
        'Edges: 1',
        'Directed acyclic graph: Yes',
      ].join('\n'));
    });
  });

  it('submits an empty pipeline successfully', async () => {
    const submitRequest = jest.fn().mockResolvedValue({
      num_nodes: 0,
      num_edges: 0,
      is_dag: true,
    });
    const alertUser = jest.fn();
    render(<SubmitButton submitRequest={submitRequest} alertUser={alertUser} />);

    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));

    await waitFor(() => {
      expect(submitRequest).toHaveBeenCalledWith([], []);
      expect(alertUser).toHaveBeenCalledWith(expect.stringContaining('Nodes: 0'));
      expect(alertUser).toHaveBeenCalledWith(expect.stringContaining('Edges: 0'));
    });
  });

  it('communicates pending state and blocks rapid concurrent submissions', async () => {
    const pending = deferredRequest();
    const submitRequest = jest.fn().mockReturnValue(pending.promise);
    const alertUser = jest.fn();
    render(<SubmitButton submitRequest={submitRequest} alertUser={alertUser} />);

    const submitButton = screen.getByRole('button', { name: 'Submit' });
    act(() => {
      submitButton.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      submitButton.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    const loadingButton = screen.getByRole('button', { name: 'Analyzing…' });
    expect(loadingButton).toBeDisabled();
    expect(loadingButton).toHaveAttribute('aria-busy', 'true');
    expect(loadingButton).toHaveClass('submit-action__button--loading');
    expect(submitRequest).toHaveBeenCalledTimes(1);

    await act(async () => pending.resolve(successfulResult));

    expect(screen.getByRole('button', { name: 'Submit' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Submit' })).toHaveAttribute('aria-busy', 'false');
    expect(alertUser).toHaveBeenCalledTimes(1);
  });

  it('shows friendly cyclic results', async () => {
    const submitRequest = jest.fn().mockResolvedValue({
      num_nodes: 2,
      num_edges: 2,
      is_dag: false,
    });
    const alertUser = jest.fn();
    render(<SubmitButton submitRequest={submitRequest} alertUser={alertUser} />);

    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));

    await waitFor(() => expect(alertUser).toHaveBeenCalledWith(
      expect.stringContaining('Directed acyclic graph: No')
    ));
  });

  it('alerts failures, restores the button, and permits a successful retry', async () => {
    const submitRequest = jest.fn()
      .mockRejectedValueOnce(new Error('Unable to reach the pipeline service.'))
      .mockResolvedValueOnce(successfulResult);
    const alertUser = jest.fn();
    render(<SubmitButton submitRequest={submitRequest} alertUser={alertUser} />);

    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));

    await waitFor(() => expect(alertUser).toHaveBeenCalledWith([
      'Unable to analyze pipeline.',
      'Unable to reach the pipeline service.',
    ].join('\n')));
    expect(screen.getByRole('button', { name: 'Submit' })).toBeEnabled();

    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));

    await waitFor(() => {
      expect(submitRequest).toHaveBeenCalledTimes(2);
      expect(alertUser).toHaveBeenLastCalledWith(expect.stringContaining('Nodes: 2'));
    });
    expect(screen.getByRole('button', { name: 'Submit' })).toBeEnabled();
  });

  it('releases the immediate guard after a rejected pending request', async () => {
    const pending = deferredRequest();
    const submitRequest = jest.fn().mockReturnValue(pending.promise);
    const alertUser = jest.fn();
    render(<SubmitButton submitRequest={submitRequest} alertUser={alertUser} />);

    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    await act(async () => pending.reject(new Error('Server error')));

    expect(alertUser).toHaveBeenCalledWith('Unable to analyze pipeline.\nServer error');
    expect(screen.getByRole('button', { name: 'Submit' })).toBeEnabled();
  });
});
