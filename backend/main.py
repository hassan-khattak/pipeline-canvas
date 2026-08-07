"""FastAPI application for pipeline graph analysis."""

from typing import Any, Dict, List, Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict, Field, field_validator

from pipeline_graph import is_directed_acyclic


ALLOWED_ORIGINS = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]


class PipelineNode(BaseModel):
    """Minimal node fields required for graph validation."""

    model_config = ConfigDict(extra="ignore")

    id: str = Field(min_length=1)
    type: Optional[str] = None
    position: Optional[Dict[str, Any]] = None
    data: Optional[Dict[str, Any]] = None

    @field_validator("id")
    @classmethod
    def validate_id(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("Node ID must not be blank")
        return value


class PipelineEdge(BaseModel):
    """Minimal directed edge fields required for graph analysis."""

    model_config = ConfigDict(extra="ignore")

    source: str = Field(min_length=1)
    target: str = Field(min_length=1)

    @field_validator("source", "target")
    @classmethod
    def validate_endpoint(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("Edge endpoints must not be blank")
        return value


class PipelineRequest(BaseModel):
    nodes: List[PipelineNode]
    edges: List[PipelineEdge]


class PipelineResponse(BaseModel):
    num_nodes: int
    num_edges: int
    is_dag: bool


app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=False,
    allow_methods=["POST"],
    allow_headers=["Content-Type"],
)


@app.get("/")
def read_root():
    return {"Ping": "Pong"}


@app.post("/pipelines/parse", response_model=PipelineResponse)
def parse_pipeline(pipeline: PipelineRequest) -> PipelineResponse:
    node_ids = [node.id for node in pipeline.nodes]
    unique_node_ids = set(node_ids)

    if len(unique_node_ids) != len(node_ids):
        raise HTTPException(status_code=422, detail="Node IDs must be unique")

    directed_edges = []
    for index, edge in enumerate(pipeline.edges):
        if edge.source not in unique_node_ids:
            raise HTTPException(
                status_code=422,
                detail=f"Edge {index} references unknown source node '{edge.source}'",
            )
        if edge.target not in unique_node_ids:
            raise HTTPException(
                status_code=422,
                detail=f"Edge {index} references unknown target node '{edge.target}'",
            )
        directed_edges.append((edge.source, edge.target))

    return PipelineResponse(
        num_nodes=len(pipeline.nodes),
        num_edges=len(pipeline.edges),
        is_dag=is_directed_acyclic(node_ids, directed_edges),
    )
