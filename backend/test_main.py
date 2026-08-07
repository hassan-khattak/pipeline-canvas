import pytest
from fastapi.testclient import TestClient

from main import app


client = TestClient(app)


def node(node_id, **extra):
    return {"id": node_id, **extra}


def edge(source, target, **extra):
    return {"source": source, "target": target, **extra}


def test_health_endpoint_remains_available():
    response = client.get("/")

    assert response.status_code == 200
    assert response.json() == {"Ping": "Pong"}


@pytest.mark.parametrize(
    ("payload", "expected"),
    [
        ({"nodes": [], "edges": []}, {"num_nodes": 0, "num_edges": 0, "is_dag": True}),
        (
            {"nodes": [node("only")], "edges": []},
            {"num_nodes": 1, "num_edges": 0, "is_dag": True},
        ),
        (
            {
                "nodes": [node("a"), node("b"), node("c")],
                "edges": [edge("a", "b"), edge("b", "c")],
            },
            {"num_nodes": 3, "num_edges": 2, "is_dag": True},
        ),
        (
            {
                "nodes": [node("a"), node("b"), node("c"), node("d"), node("isolated")],
                "edges": [
                    edge("a", "b"),
                    edge("a", "c"),
                    edge("b", "d"),
                    edge("c", "d"),
                ],
            },
            {"num_nodes": 5, "num_edges": 4, "is_dag": True},
        ),
        (
            {
                "nodes": [node("a"), node("b")],
                "edges": [edge("a", "b"), edge("b", "a")],
            },
            {"num_nodes": 2, "num_edges": 2, "is_dag": False},
        ),
        (
            {
                "nodes": [node("self")],
                "edges": [edge("self", "self")],
            },
            {"num_nodes": 1, "num_edges": 1, "is_dag": False},
        ),
    ],
)
def test_parses_supported_graph_shapes(payload, expected):
    response = client.post("/pipelines/parse", json=payload)

    assert response.status_code == 200
    assert response.json() == expected
    assert set(response.json()) == {"num_nodes", "num_edges", "is_dag"}
    assert type(response.json()["num_nodes"]) is int
    assert type(response.json()["num_edges"]) is int
    assert type(response.json()["is_dag"]) is bool


def test_accepts_react_flow_fields_and_ignores_unneeded_metadata():
    payload = {
        "nodes": [
            node(
                "input-1",
                type="customInput",
                position={"x": 10.5, "y": 20},
                data={"inputName": "Documents", "inputType": "File"},
                selected=True,
                measured={"width": 240, "height": 120},
            ),
            node(
                "text-1",
                type="text",
                position={"x": 320, "y": 20},
                data={"text": "{{input}}"},
            ),
        ],
        "edges": [
            edge(
                "input-1",
                "text-1",
                id="edge-1",
                sourceHandle="input-1-value",
                targetHandle="text-1-variable-input",
                type="smoothstep",
                animated=True,
            )
        ],
        "frontendOnly": "ignored",
    }

    response = client.post("/pipelines/parse", json=payload)

    assert response.status_code == 200
    assert response.json() == {"num_nodes": 2, "num_edges": 1, "is_dag": True}


@pytest.mark.parametrize(
    "payload",
    [
        {},
        {"nodes": []},
        {"edges": []},
        {"nodes": None, "edges": []},
        {"nodes": [], "edges": None},
        {"nodes": "not-a-list", "edges": []},
        {"nodes": [], "edges": "not-a-list"},
        {"nodes": [{}], "edges": []},
        {"nodes": [{"id": ""}], "edges": []},
        {"nodes": [{"id": "   "}], "edges": []},
        {"nodes": [], "edges": [{}]},
        {"nodes": [], "edges": [{"source": "a"}]},
        {"nodes": [], "edges": [{"target": "b"}]},
        {"nodes": [], "edges": [{"source": " ", "target": "b"}]},
        {"nodes": [], "edges": [{"source": "a", "target": " "}]},
    ],
)
def test_rejects_structurally_invalid_payloads(payload):
    response = client.post("/pipelines/parse", json=payload)

    assert response.status_code == 422


def test_rejects_malformed_json_and_null_body():
    malformed = client.post(
        "/pipelines/parse",
        content="{not-json",
        headers={"Content-Type": "application/json"},
    )
    null_body = client.post("/pipelines/parse", json=None)

    assert malformed.status_code == 422
    assert null_body.status_code == 422


def test_rejects_duplicate_node_ids_with_readable_detail():
    response = client.post(
        "/pipelines/parse",
        json={"nodes": [node("same"), node("same")], "edges": []},
    )

    assert response.status_code == 422
    assert response.json() == {"detail": "Node IDs must be unique"}


@pytest.mark.parametrize(
    ("invalid_edge", "expected_detail"),
    [
        (
            edge("missing", "known"),
            "Edge 0 references unknown source node 'missing'",
        ),
        (
            edge("known", "missing"),
            "Edge 0 references unknown target node 'missing'",
        ),
    ],
)
def test_rejects_dangling_edge_references(invalid_edge, expected_detail):
    response = client.post(
        "/pipelines/parse",
        json={"nodes": [node("known")], "edges": [invalid_edge]},
    )

    assert response.status_code == 422
    assert response.json() == {"detail": expected_detail}


def test_accepts_and_counts_parallel_edges():
    response = client.post(
        "/pipelines/parse",
        json={
            "nodes": [node("source"), node("target")],
            "edges": [edge("source", "target"), edge("source", "target")],
        },
    )

    assert response.status_code == 200
    assert response.json() == {"num_nodes": 2, "num_edges": 2, "is_dag": True}


def test_old_get_parse_route_is_not_available():
    response = client.get("/pipelines/parse")

    assert response.status_code == 405


@pytest.mark.parametrize(
    "origin",
    ["http://localhost:3000", "http://127.0.0.1:3000"],
)
def test_allows_cors_preflight_from_documented_frontend_origins(origin):
    response = client.options(
        "/pipelines/parse",
        headers={
            "Origin": origin,
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "content-type",
        },
    )

    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == origin
    assert "POST" in response.headers["access-control-allow-methods"]
    assert "content-type" in response.headers["access-control-allow-headers"].lower()


def test_does_not_allow_an_unconfigured_cors_origin():
    response = client.options(
        "/pipelines/parse",
        headers={
            "Origin": "https://untrusted.example",
            "Access-Control-Request-Method": "POST",
        },
    )

    assert response.status_code == 400
    assert "access-control-allow-origin" not in response.headers


def test_openapi_documents_json_post_and_exact_success_model():
    schema = client.get("/openapi.json").json()
    operation = schema["paths"]["/pipelines/parse"]
    response_schema = operation["post"]["responses"]["200"]["content"][
        "application/json"
    ]["schema"]
    pipeline_response = schema["components"]["schemas"]["PipelineResponse"]

    assert set(operation) == {"post"}
    assert response_schema == {"$ref": "#/components/schemas/PipelineResponse"}
    assert pipeline_response["required"] == ["num_nodes", "num_edges", "is_dag"]
    assert set(pipeline_response["properties"]) == {
        "num_nodes",
        "num_edges",
        "is_dag",
    }
