import pandas as pd
import numpy as np

np.random.seed(42)

# =====================================================
# FILE SETTINGS
# =====================================================

INPUT_FILE = "training_data.csv"
OUTPUT_FILE = "training_data_improved.csv"

# =====================================================
# LOAD ORIGINAL DATA
# =====================================================

original_data = pd.read_csv(INPUT_FILE)

synthetic_rows = []

# =====================================================
# LOW-RISK DATA
# =====================================================

for _ in range(30):

    timeline_variance = np.random.randint(1, 10)
    completion_rate = np.random.randint(65, 96)
    resource_utilization = np.random.randint(50, 81)
    budget_deviation = np.random.randint(0, 8)
    defect_density = np.random.randint(0, 4)
    blocker_count = np.random.randint(0, 3)

    synthetic_rows.append([
        timeline_variance,
        completion_rate,
        resource_utilization,
        budget_deviation,
        defect_density,
        blocker_count,
        "Low"
    ])


# =====================================================
# MEDIUM-RISK DATA
# =====================================================

for _ in range(30):

    timeline_variance = np.random.randint(7, 17)
    completion_rate = np.random.randint(45, 76)
    resource_utilization = np.random.randint(70, 91)
    budget_deviation = np.random.randint(5, 13)
    defect_density = np.random.randint(3, 7)
    blocker_count = np.random.randint(1, 5)

    synthetic_rows.append([
        timeline_variance,
        completion_rate,
        resource_utilization,
        budget_deviation,
        defect_density,
        blocker_count,
        "Medium"
    ])


# =====================================================
# HIGH-RISK DATA
# =====================================================

for _ in range(30):

    timeline_variance = np.random.randint(13, 27)
    completion_rate = np.random.randint(20, 56)
    resource_utilization = np.random.randint(85, 101)
    budget_deviation = np.random.randint(10, 22)
    defect_density = np.random.randint(5, 11)
    blocker_count = np.random.randint(3, 9)

    synthetic_rows.append([
        timeline_variance,
        completion_rate,
        resource_utilization,
        budget_deviation,
        defect_density,
        blocker_count,
        "High"
    ])


# =====================================================
# CREATE DATAFRAME
# =====================================================

columns = [
    "timeline_variance",
    "completion_rate",
    "resource_utilization",
    "budget_deviation",
    "defect_density",
    "blocker_count",
    "risk_level"
]

synthetic_data = pd.DataFrame(
    synthetic_rows,
    columns=columns
)


# =====================================================
# COMBINE ORIGINAL + SYNTHETIC DATA
# =====================================================

improved_data = pd.concat(
    [original_data, synthetic_data],
    ignore_index=True
)


# =====================================================
# SAVE IMPROVED DATASET
# =====================================================

improved_data.to_csv(
    OUTPUT_FILE,
    index=False
)


# =====================================================
# DISPLAY RESULTS
# =====================================================

print("========================================")
print("IMPROVED DATASET CREATED")
print("========================================")

print("\nOriginal records:", len(original_data))

print("Synthetic records:", len(synthetic_data))

print("Total records:", len(improved_data))

print("\nRisk class distribution:")
print(improved_data["risk_level"].value_counts())

print("\nSaved as:")
print(OUTPUT_FILE)

print("\nSynthetic data has been added only")
print("for prototype/demo model development.")