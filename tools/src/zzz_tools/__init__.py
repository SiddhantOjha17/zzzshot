"""Offline tooling for The ZZZ Shot."""

from pathlib import Path

# tools/src/zzz_tools/__init__.py -> repo root is three levels above the package.
REPO_ROOT = Path(__file__).resolve().parents[3]
