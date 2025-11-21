"""
Lightweight training entrypoint for scikit-learn.

By default, it trains a random forest regressor on the built-in diabetes dataset.
Artifacts are written to ml/artifacts/model.joblib (configurable via --model-path or ML_MODEL_PATH).
"""

from __future__ import annotations

import argparse
import os
from pathlib import Path
from typing import Iterable, Tuple

import joblib
import numpy as np
from sklearn.datasets import load_diabetes
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_squared_error
from sklearn.model_selection import train_test_split


def load_training_data() -> Tuple[np.ndarray, np.ndarray, Iterable[str]]:
    """Return features, targets, and feature names."""
    dataset = load_diabetes()
    return dataset.data, dataset.target, dataset.feature_names


def train(model_path: Path, trees: int, max_depth: int | None) -> None:
    X, y, feature_names = load_training_data()
    X_train, X_val, y_train, y_val = train_test_split(X, y, test_size=0.2, random_state=42)

    model = RandomForestRegressor(
        n_estimators=trees,
        max_depth=max_depth,
        random_state=42,
        n_jobs=-1,
    )
    model.fit(X_train, y_train)

    val_preds = model.predict(X_val)
    rmse = mean_squared_error(y_val, val_preds, squared=False)

    model_path.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump({"model": model, "feature_names": feature_names}, model_path)
    print(f"Saved model to {model_path} (val RMSE={rmse:.3f})")


def main() -> None:
    parser = argparse.ArgumentParser(description="Train a scikit-learn model for digital twin signals.")
    default_model = Path(os.environ.get("ML_MODEL_PATH", "ml/artifacts/model.joblib"))
    parser.add_argument(
        "--model-path",
        type=Path,
        default=default_model,
        help="Where to save the model (defaults to ML_MODEL_PATH env or ml/artifacts/model.joblib).",
    )
    parser.add_argument("--trees", type=int, default=150, help="Number of trees in the random forest.")
    parser.add_argument("--max-depth", type=int, default=None, help="Optional max depth for the forest.")
    args = parser.parse_args()

    train(args.model_path, args.trees, args.max_depth)


if __name__ == "__main__":
    main()
