from copy import deepcopy

import pytest

from pipeline_graph import is_directed_acyclic


@pytest.mark.parametrize(
    ("node_ids", "edges"),
    [
        ([], []),
        (["only"], []),
        (["one", "two", "three"], []),
        (["a", "b", "c", "d"], [("a", "b"), ("b", "c"), ("c", "d")]),
        (
            ["source", "left", "right", "sink"],
            [
                ("source", "left"),
                ("source", "right"),
                ("left", "sink"),
                ("right", "sink"),
            ],
        ),
        (
            ["a", "b", "c", "d", "isolated"],
            [("a", "b"), ("a", "c"), ("b", "d"), ("c", "d")],
        ),
        (
            ["a", "b", "c", "d"],
            [("a", "b"), ("c", "d")],
        ),
        (
            ["source", "target"],
            [("source", "target"), ("source", "target")],
        ),
    ],
)
def test_accepts_acyclic_graph_shapes(node_ids, edges):
    assert is_directed_acyclic(node_ids, edges) is True


@pytest.mark.parametrize(
    ("node_ids", "edges"),
    [
        (["self"], [("self", "self")]),
        (["a", "b"], [("a", "b"), ("b", "a")]),
        (
            ["a", "b", "c", "d"],
            [("a", "b"), ("b", "c"), ("c", "a"), ("c", "d")],
        ),
        (
            ["acyclic-a", "acyclic-b", "cycle-a", "cycle-b", "isolated"],
            [
                ("acyclic-a", "acyclic-b"),
                ("cycle-a", "cycle-b"),
                ("cycle-b", "cycle-a"),
            ],
        ),
    ],
)
def test_rejects_cyclic_graph_shapes(node_ids, edges):
    assert is_directed_acyclic(node_ids, edges) is False


def test_does_not_mutate_inputs_and_is_deterministic():
    node_ids = ["a", "b", "c", "d"]
    edges = [("a", "b"), ("a", "c"), ("b", "d"), ("c", "d")]
    original_node_ids = deepcopy(node_ids)
    original_edges = deepcopy(edges)

    assert is_directed_acyclic(node_ids, edges) is True
    assert is_directed_acyclic(node_ids, edges) is True
    assert node_ids == original_node_ids
    assert edges == original_edges


def test_accepts_single_use_iterables():
    node_ids = (node_id for node_id in ["a", "b", "c"])
    edges = (edge for edge in [("a", "b"), ("b", "c")])

    assert is_directed_acyclic(node_ids, edges) is True
