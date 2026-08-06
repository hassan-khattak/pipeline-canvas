import { PipelineToolbar } from './toolbar';
import { PipelineUI } from './ui';
import { SubmitButton } from './submit';

function App() {
  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-brand-mark" aria-hidden="true">VS</div>
        <div className="app-header__content">
          <p className="app-eyebrow">Visual workflow builder</p>
          <h1 className="app-title">Pipeline Studio</h1>
          <p className="app-subtitle">
            Compose, connect, and validate intelligent workflows on one canvas.
          </p>
        </div>
      </header>

      <main className="app-main">
        <section className="app-workspace" aria-label="Pipeline builder">
          <PipelineToolbar />
          <PipelineUI />
        </section>
      </main>

      <footer className="app-actions" aria-label="Pipeline actions">
        <p className="app-actions__hint">Ready to review your pipeline structure?</p>
        <SubmitButton />
      </footer>
    </div>
  );
}

export default App;
