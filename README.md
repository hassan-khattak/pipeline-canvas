# Pipeline Canvas

A node-based pipeline editor built with React, React Flow, Zustand, FastAPI, and Python. Pipeline Canvas combines reusable node architecture, responsive interface design, dynamic Text-node behavior, and backend graph analysis.

Originally developed for the VectorShift frontend technical assessment.

See [plan.md](./plan.md) for the architecture decisions, delivery slices, testing strategy, and definition of done.

## Project Structure

```text
.
├── frontend/               # React application and pipeline editor
│   └── .env.example        # Optional frontend API configuration
├── backend/                # FastAPI application and pipeline analysis API
│   ├── requirements.txt    # Backend runtime dependencies
│   └── requirements-dev.txt # Backend runtime and test dependencies
├── plan.md                 # Implementation and validation plan
└── README.md               # Local setup and project overview
```

## Prerequisites

- Node.js and npm
- Python 3.9 or newer

The project has been validated locally with Node.js 24, npm 11, and Python 3.9.

## Frontend Setup

From the project root:

```bash
cd frontend
npm install
npm start
```

The frontend runs at [http://localhost:3000](http://localhost:3000).

The frontend sends pipeline requests to `http://localhost:8000` by default. To use another API origin, copy the example configuration before starting the development server:

```bash
cd frontend
cp .env.example .env.local
```

Then update `REACT_APP_API_BASE_URL` in `.env.local`. Restart the frontend after changing environment values.

To create a production build:

```bash
cd frontend
npm run build
```

## Backend Setup

Create and activate an isolated Python environment:

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
```

Start the API:

```bash
uvicorn main:app --reload
```

The backend runs at [http://localhost:8000](http://localhost:8000). Its current health endpoint is:

```bash
curl http://localhost:8000/
```

Expected response:

```json
{"Ping":"Pong"}
```

Pipeline analysis is available through `POST /pipelines/parse`. The interactive OpenAPI documentation is available at [http://localhost:8000/docs](http://localhost:8000/docs).

Example request:

```bash
curl -X POST http://localhost:8000/pipelines/parse \
  -H 'Content-Type: application/json' \
  -d '{"nodes":[{"id":"a"},{"id":"b"}],"edges":[{"source":"a","target":"b"}]}'
```

Expected response:

```json
{"num_nodes":2,"num_edges":1,"is_dag":true}
```

## Tests

Run the frontend unit and component tests once in non-watch mode:

```bash
cd frontend
CI=true npm test -- --watchAll=false --runInBand
```

Run the same suite with coverage:

```bash
cd frontend
CI=true npm test -- --watchAll=false --runInBand --coverage
```

Install backend development dependencies and run the graph/API suite:

```bash
cd backend
source .venv/bin/activate
python -m pip install -r requirements-dev.txt
python -m pytest
```

Run backend tests with coverage:

```bash
python -m pytest --cov=main --cov=pipeline_graph --cov-report=term-missing
```

Frontend tests mock HTTP requests, and backend tests run the FastAPI application in-process. Automated tests do not require a live frontend or backend server.

## Using the Pipeline Analyzer

1. Start the backend and frontend in separate terminals.
2. Drag nodes from the node catalog onto the canvas.
3. Edit fields and connect source Handles to target Handles.
4. Use `{{ variable }}` expressions in Text nodes to create dynamic inputs.
5. Select **Submit**.
6. Review the alert for node count, edge count, and directed acyclic graph status.

An empty pipeline and disconnected acyclic components are DAGs. Self-loops and directed cycles are not DAGs. If the backend is unavailable or rejects the request, the alert reports the failure and Submit becomes available for retry.

## Adding a Node

The node registry in `frontend/src/nodes/nodeRegistry.js` is the source of truth for React Flow rendering, toolbar entries, and initial node data.

For a configuration-driven node:

1. Define its type, title, description, category, fields, and Handles.
2. Create its component with `createConfiguredNode` from `frontend/src/nodes/configuredNode.js`.
3. Provide an `initialData(id)` factory so each instance receives independent defaults.
4. Add the definition to `nodeDefinitions` directly or through a grouped definition module such as `demonstrationNodes.js`.
5. Add tests for defaults, fields, state updates, and Handle IDs/types/positions.

The toolbar and React Flow `nodeTypes` mapping are derived automatically from the registry; they should not be edited separately.

For specialized behavior, create a focused component that composes `BaseNode` and supplies custom children or dynamic Handles. Shared shell, field, and Handle markup should remain in `BaseNode`.

## Assessment Goals

1. Create a reusable abstraction for the supplied nodes and demonstrate it with five additional node types.
2. Apply a cohesive, responsive, and accessible visual design.
3. Add dynamic Text-node sizing and variable Handles for valid `{{ variable }}` expressions.
4. Submit nodes and edges to FastAPI, calculate graph counts and DAG status, and display the result to the user.

## Development Notes

- Frontend state is managed with Zustand and rendered through React Flow.
- Editable node fields persist directly into Zustand node data.
- The interface uses CSS custom properties, responsive layouts, visible focus states, and reduced-motion support without a UI framework.
- The API contract is `POST /pipelines/parse` with a JSON body containing `nodes` and `edges`.
- Pipeline requests are validated for duplicate node IDs and edges that reference missing nodes.
- The backend uses a dependency-free topological-sort implementation for DAG analysis.
- Local environments, dependencies, builds, caches, coverage output, secrets, and archives are excluded through the root `.gitignore`.
- Do not commit secrets or generated dependency/build directories.
