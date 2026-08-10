import { render, screen } from '@testing-library/react';
import App from './App';

jest.mock('./toolbar', () => ({
  PipelineToolbar: () => <div data-testid="pipeline-toolbar">Toolbar</div>,
}));

jest.mock('./ui', () => ({
  PipelineUI: () => <div data-testid="pipeline-canvas">Canvas</div>,
}));

jest.mock('./submit', () => ({
  SubmitButton: () => <button type="button">Submit</button>,
}));

describe('App shell', () => {
  it('renders the product header and supporting copy', () => {
    render(<App />);

    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Pipeline Canvas' })).toBeInTheDocument();
    expect(screen.getByText('Visual workflow builder')).toBeInTheDocument();
    expect(screen.getByText(/Compose, connect, and validate/)).toBeInTheDocument();
  });

  it('groups the catalog and canvas in the main pipeline workspace', () => {
    render(<App />);

    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Pipeline builder' })).toBeInTheDocument();
    expect(screen.getByTestId('pipeline-toolbar')).toBeInTheDocument();
    expect(screen.getByTestId('pipeline-canvas')).toBeInTheDocument();
  });

  it('renders a labeled action area with the submit control', () => {
    render(<App />);

    expect(screen.getByRole('contentinfo', { name: 'Pipeline actions' })).toBeInTheDocument();
    expect(screen.getByText('Ready to review your pipeline structure?')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Submit' })).toBeInTheDocument();
  });
});
