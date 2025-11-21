"""
Batch inference helper for the scikit-learn model.

Usage:
  python ml/batch_infer.py --input ml/data/sample_batch.csv --output ml/artifacts/preds.csv
Falls back to an internal synthetic sample if no input is supplied.
"""

from __future__ import annotations

import argparse
import os
from pathlib import Path
from typing import Iterable, Tuple

import joblib
import numpy as np
import pandas as pd
from sklearn.datasets import load_diabetes


def load_model(model_path: Path):
    bundle = joblib.load(model_path)
    feature_names = bundle.get("feature_names") or load_diabetes().feature_names
    return bundle["model"], list(feature_names)


def build_sample_dataframe(feature_names: Iterable[str]) -> pd.DataFrame:
    dataset = load_diabetes()
    sample_matrix = dataset.data[:8]  # small batch for sanity checks
    return pd.DataFrame(sample_matrix, columns=feature_names)


def load_features(input_path: Path | None, feature_names: Iterable[str]) -> pd.DataFrame:
    if input_path and input_path.exists():
        df = pd.read_csv(input_path)
        missing = [f for f in feature_names if f not in df.columns]
        if missing:
            raise ValueError(f"Missing expected features: {', '.join(missing)}")
        return df[feature_names]

    return build_sample_dataframe(feature_names)


def run_batch_inference(
    model_path: Path, input_path: Path | None, output_path: Path | None
) -> Tuple[pd.DataFrame, pd.Series]:
    model, feature_names = load_model(model_path)
    features = load_features(input_path, feature_names)
    preds = model.predict(features)

    output_df = features.copy()
    output_df["prediction"] = preds

    if output_path:
        output_path.parent.mkdir(parents=True, exist_ok=True)
        output_df.to_csv(output_path, index=False)

    return output_df, pd.Series(preds)


def main() -> None:
    parser = argparse.ArgumentParser(description="Run batch inference with the trained scikit-learn model.")
    default_model = Path(os.environ.get("ML_MODEL_PATH", "ml/artifacts/model.joblib"))
    parser.add_argument("--model-path", type=Path, default=default_model, help="Path to the joblib artifact.")
    parser.add_argument("--input", type=Path, help="CSV file with feature columns. If omitted, uses a built-in sample.")
    parser.add_argument(
        "--output",
        type=Path,
        default=Path("ml/artifacts/batch_predictions.csv"),
        help="Where to write predictions CSV.",
    )
    args = parser.parse_args()

    output_df, preds = run_batch_inference(args.model_path, args.input, args.output)
    print(f"Ran inference on {len(output_df)} rows. Sample predictions: {preds.head().tolist()}")
    if args.output:
        print(f"Saved predictions to {args.output}")


if __name__ == "__main__":
    main()
