import joblib
import pandas as pd

# =====================================================
# LOAD MODEL
# =====================================================

model = joblib.load("risk_model.pkl")


# =====================================================
# FEATURE NAMES
# =====================================================

features = [
    "timeline_variance",
    "completion_rate",
    "resource_utilization",
    "budget_deviation",
    "defect_density",
    "blocker_count"
]


# =====================================================
# FEATURE IMPORTANCE
# =====================================================

importance = model.feature_importances_

importance_df = pd.DataFrame({
    "feature": features,
    "importance": importance
})


# =====================================================
# EXAMPLE PROJECT METRICS
# =====================================================

project_metrics = {
    "timeline_variance": 20,
    "completion_rate": 35,
    "resource_utilization": 94,
    "budget_deviation": 14,
    "defect_density": 7,
    "blocker_count": 5
}


# =====================================================
# CREATE EXPLANATION DATA
# =====================================================

explanation = []

for feature in features:

    value = project_metrics[feature]
    importance_value = importance_df.loc[
        importance_df["feature"] == feature,
        "importance"
    ].iloc[0]

    explanation.append({
        "feature": feature,
        "value": value,
        "importance": importance_value
    })


# =====================================================
# SORT BY MODEL IMPORTANCE
# =====================================================

explanation_df = pd.DataFrame(explanation)

explanation_df = explanation_df.sort_values(
    by="importance",
    ascending=False
)


# =====================================================
# DISPLAY
# =====================================================

print("========================================")
print("PROJECT RISK EXPLANATION")
print("========================================")

print("\nProject metrics:")

for _, row in explanation_df.iterrows():

    print(
        f"{row['feature']:<25} "
        f"Value: {row['value']:<5} "
        f"Importance: {row['importance'] * 100:.2f}%"
    )


# =====================================================
# TOP THREE FACTORS
# =====================================================

print("\n========================================")
print("TOP CONTRIBUTING RISK INDICATORS")
print("========================================")

top_factors = explanation_df.head(3)

for _, row in top_factors.iterrows():

    print(
        f"- {row['feature']} "
        f"({row['importance'] * 100:.2f}% importance)"
    )