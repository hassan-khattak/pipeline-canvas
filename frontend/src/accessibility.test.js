import { render, screen } from '@testing-library/react';
import App from './App';
import { PipelineToolbar } from './toolbar';
import { SubmitButton } from './submit';

jest.mock('./ui', () => ({
  PipelineUI: () => <div role="region" aria-label="Pipeline canvas">Canvas</div>,
}));

describe('interface accessibility contracts', () => {
  it('uses ordered landmarks and a single primary heading', () => {
    render(<App />);

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Pipeline builder' })).toBeInTheDocument();
    expect(screen.getByRole('complementary', { name: 'Build your pipeline' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Pipeline canvas' })).toBeInTheDocument();
    expect(screen.getByRole('contentinfo', { name: 'Pipeline actions' })).toBeInTheDocument();
  });

  it('gives every catalog item a unique accessible name and instruction', () => {
    render(<PipelineToolbar />);

    const items = screen.getAllByRole('listitem');
    const accessibleNames = items.map((item) => item.getAttribute('aria-label'));

    expect(items).toHaveLength(9);
    expect(new Set(accessibleNames).size).toBe(items.length);
    items.forEach((item) => {
      expect(item).toHaveAttribute('tabindex', '0');
      expect(item).toHaveAttribute('aria-describedby', 'node-catalog-instructions');
      expect(item).toHaveAttribute('draggable', 'true');
    });
  });

  it('keeps the primary action natively keyboard operable', () => {
    render(<SubmitButton />);

    const submit = screen.getByRole('button', { name: 'Submit' });
    expect(submit.tagName).toBe('BUTTON');
    expect(submit).not.toHaveAttribute('tabindex', '-1');
    expect(submit).not.toBeDisabled();
  });
});
