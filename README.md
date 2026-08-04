# VectorShift Frontend Technical Assessment

A node-based pipeline editor built with React, React Flow, Zustand, FastAPI, and Python. The assessment covers reusable node architecture, interface styling, dynamic Text-node behavior, and backend pipeline analysis.

See [plan.md](./plan.md) for the architecture decisions, delivery slices, testing strategy, and definition of done.

## Project Structure

```text
.
├── frontend/   # React application and pipeline editor
├── backend/    # FastAPI application and pipeline analysis API
├── plan.md     # Implementation and validation plan
└── README.md   # Local setup and project overview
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
python -m pip install fastapi uvicorn python-multipart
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

## Tests

The starter project does not yet contain project-specific automated tests. Unit and endpoint test suites will be added alongside each implementation slice defined in `plan.md`.

The intended commands will be documented here as those suites are introduced. The existing frontend test runner can be started with:

```bash
cd frontend
npm test
```

## Assessment Goals

1. Create a reusable abstraction for the supplied nodes and demonstrate it with five additional node types.
2. Apply a cohesive, responsive, and accessible visual design.
3. Add dynamic Text-node sizing and variable Handles for valid `{{ variable }}` expressions.
4. Submit nodes and edges to FastAPI, calculate graph counts and DAG status, and display the result to the user.

## Development Notes

- Frontend state is managed with Zustand and rendered through React Flow.
- The planned API contract is `POST /pipelines/parse` with a JSON body containing `nodes` and `edges`.
- Local environments, dependencies, builds, caches, coverage output, secrets, and ZIP archives are excluded through the root `.gitignore`.
- Do not commit secrets or generated dependency/build directories.
