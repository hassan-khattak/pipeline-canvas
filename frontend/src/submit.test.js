import { render, screen } from '@testing-library/react';
import { SubmitButton } from './submit';

describe('SubmitButton presentation', () => {
  it('renders the submit action without inline layout styles', () => {
    const { container } = render(<SubmitButton />);

    expect(screen.getByRole('button', { name: 'Submit' })).toHaveAttribute('type', 'submit');
    expect(container.firstChild).toHaveClass('submit-action');
    expect(container.firstChild).not.toHaveAttribute('style');
  });
});
