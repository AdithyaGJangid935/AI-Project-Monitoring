import pandas as pd
import joblib

from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import StratifiedKFold, cross_val_score
from sklearn.metrics import classification_report


# =====================================================
# LOAD DATASET
# =====================================================

data = pd.read_csv("training_data_improved.csv")


# =====================================================
# INPUT FEATURES
# =====================================================

features = [
    "timeline_variance",
    "completion_rate",
    "resource_utilization",
    "budget_deviation",
    "defect_density",
    "blocker_count"
]

X = data[features]


# =====================================================
# TARGET VARIABLE
# =====================================================

y = data["risk_level"]


# =====================================================
# DISPLAY DATASET INFORMATION
# =====================================================

print("========================================")
print("PROJECT RISK MODEL TRAINING")
print("========================================")

print("\nDataset size:", len(data))

print("\nRisk class distribution:")
print(y.value_counts())


# =====================================================
# CREATE RANDOM FOREST MODEL
# =====================================================

model = RandomForestClassifier(
    n_estimators=200,
    random_state=42,
    class_weight="balanced"
)


# =====================================================
# STRATIFIED CROSS-VALIDATION
# =====================================================

cv = StratifiedKFold(
    n_splits=5,
    shuffle=True,
    random_state=42
)

scores = cross_val_score(
    model,
    X,
    y,
    cv=cv,
    scoring="accuracy"
)


print("\n========================================")
print("CROSS-VALIDATION RESULTS")
print("========================================")

print("Fold accuracies:")

for i, score in enumerate(scores, start=1):
    print(
        f"Fold {i}: {score * 100:.2f}%"
    )

print(
    "\nMean CV Accuracy:",
    round(scores.mean() * 100, 2),
    "%"
)

print(
    "CV Standard Deviation:",
    round(scores.std() * 100, 2),
    "%"
)


# =====================================================
# TRAIN FINAL MODEL ON COMPLETE DATASET
# =====================================================

model.fit(X, y)


# =====================================================
# TRAINING PERFORMANCE
# =====================================================

y_pred = model.predict(X)

print("\n========================================")
print("TRAINING CLASSIFICATION REPORT")
print("========================================")

print(
    classification_report(
        y,
        y_pred
    )
)


# =====================================================
#SAVE MODEL
# =====================================================

joblib.dump(
    model,
    "risk_model.pkl"
)

print("\n========================================")
print("MODEL SAVED")
print("========================================")

print("Saved as: risk_model.pkl")
print("Training completed successfully.")