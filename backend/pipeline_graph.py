"""Pure directed-graph analysis for submitted pipelines."""

from collections import deque
from typing import Iterable, Tuple


DirectedEdge = Tuple[str, str]


def is_directed_acyclic(
    node_ids: Iterable[str],
    edges: Iterable[DirectedEdge],
) -> bool:
    """Return whether all nodes can be processed in topological order.

    Edge endpoints are expected to have been validated by the API boundary.
    Parallel edges are supported and do not create a cycle by themselves.
    """

    adjacency = {node_id: [] for node_id in node_ids}
    indegree = {node_id: 0 for node_id in adjacency}

    for source, target in edges:
        adjacency[source].append(target)
        indegree[target] += 1

    ready = deque(
        node_id for node_id, degree in indegree.items() if degree == 0
    )
    processed_count = 0

    while ready:
        node_id = ready.popleft()
        processed_count += 1

        for target in adjacency[node_id]:
            indegree[target] -= 1
            if indegree[target] == 0:
                ready.append(target)

    return processed_count == len(adjacency)
