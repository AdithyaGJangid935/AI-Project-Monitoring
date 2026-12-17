import joblib
import pandas as pd

# =====================================================
# LOAD TRAINED MODEL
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
# GET FEATURE IMPORTANCE
# =====================================================

importance = model.feature_importances_


# =====================================================
# CREATE RESULT TABLE
# =====================================================

importance_df = pd.DataFrame({
    "Feature": features,
    "Importance": importance
})


# =====================================================
# SORT BY IMPORTANCE
# =====================================================

importance_df = importance_df.sort_values(
    by="Importance",
    ascending=False
)


# =====================================================
# DISPLAY RESULTS
# =====================================================

print("========================================")
print("AI RISK MODEL - FEATURE IMPORTANCE")
print("========================================")

print()

for _, row in importance_df.iterrows():

    print(
        f"{row['Feature']:<25} "
        f"{row['Importance'] * 100:.2f}%"
    )

print()

print("========================================")
print("MOST IMPORTANT RISK INDICATOR")
print("========================================")

top_feature = importance_df.iloc[0]

print(
    f"{top_feature['Feature']} "
    f"({top_feature['Importance'] * 100:.2f}%)"
)