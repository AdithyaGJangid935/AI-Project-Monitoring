import joblib
import pandas as pd
import matplotlib.pyplot as plt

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
# CREATE DATAFRAME
# =====================================================

importance_df = pd.DataFrame({
    "Feature": features,
    "Importance": importance
})


# =====================================================
# SORT FOR VISUALIZATION
# =====================================================

importance_df = importance_df.sort_values(
    by="Importance",
    ascending=True
)


# =====================================================
# CREATE BAR CHART
# =====================================================

plt.figure(figsize=(10, 6))

plt.barh(
    importance_df["Feature"],
    importance_df["Importance"] * 100
)

plt.xlabel("Importance (%)")
plt.ylabel("Risk Indicator")
plt.title("Random Forest Feature Importance")

plt.tight_layout()


# =====================================================
# SAVE GRAPH
# =====================================================

plt.savefig(
    "feature_importance.png",
    dpi=300,
    bbox_inches="tight"
)

plt.show()


print("========================================")
print("FEATURE IMPORTANCE GRAPH CREATED")
print("========================================")
print("Saved as: feature_importance.png")