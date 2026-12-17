from flask import Flask, jsonify
from flask_cors import CORS
import psycopg2
import os
from dotenv import load_dotenv
import joblib
import pandas as pd

load_dotenv()

# =========================================================
# Load trained ML model
# =========================================================

model = joblib.load("risk_model.pkl")

app = Flask(__name__)
CORS(app)


# =========================================================
# Database connection
# =========================================================

def get_db_connection():
    connection = psycopg2.connect(
        host=os.getenv("DB_HOST"),
        port=os.getenv("DB_PORT"),
        database=os.getenv("DB_NAME"),
        user=os.getenv("DB_USER"),
        password=os.getenv("DB_PASSWORD")
    )
    return connection


# =========================================================
# Home API
# =========================================================

@app.route("/")
def home():
    return "AI Project Monitoring Backend is Running!"


# =========================================================
# Get all projects
# =========================================================

@app.route("/projects")
def get_projects():

    try:
        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute(
            "SELECT * FROM projects ORDER BY project_id;"
        )

        projects = cursor.fetchall()

        cursor.close()
        connection.close()

        return {
            "projects": projects
        }

    except Exception as e:

        return {
            "error": str(e)
        }


# =========================================================
# Get all tasks
# =========================================================

@app.route("/tasks")
def get_tasks():

    try:
        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute("""
            SELECT
                task_id,
                project_id,
                task_name,
                assigned_to,
                planned_end,
                actual_end,
                status
            FROM tasks
            ORDER BY task_id;
        """)

        tasks = cursor.fetchall()

        cursor.close()
        connection.close()

        return {
            "tasks": tasks
        }

    except Exception as e:

        return {
            "error": str(e)
        }


# =========================================================
# Get ML risk prediction for a project
# AND save prediction only when risk changes
# =========================================================

@app.route("/risk/<int:project_id>")
def get_risk(project_id):

    conn = None
    cursor = None

    try:

        # -------------------------------------------------
        # Connect to database
        # -------------------------------------------------

        conn = get_db_connection()
        cursor = conn.cursor()

        # -------------------------------------------------
        # Get latest project metrics
        # -------------------------------------------------

        cursor.execute("""
            SELECT
                timeline_variance,
                completion_rate,
                resource_utilization,
                budget_deviation,
                defect_density,
                blocker_count
            FROM project_metrics
            WHERE project_id = %s
            ORDER BY recorded_at DESC
            LIMIT 1
        """, (project_id,))

        row = cursor.fetchone()

        # Check whether metrics exist
        if row is None:

            return jsonify({
                "error": "No metrics available for this project"
            }), 404

        # -------------------------------------------------
        # Extract metrics
        # -------------------------------------------------

        (
            timeline_variance,
            completion_rate,
            resource_utilization,
            budget_deviation,
            defect_density,
            blocker_count
        ) = row

        # -------------------------------------------------
        # Prepare data for ML model
        # -------------------------------------------------

        features = pd.DataFrame([[
            timeline_variance,
            completion_rate,
            resource_utilization,
            budget_deviation,
            defect_density,
            blocker_count
        ]], columns=[
            "timeline_variance",
            "completion_rate",
            "resource_utilization",
            "budget_deviation",
            "defect_density",
            "blocker_count"
        ])

        # -------------------------------------------------
        # ML prediction
        # -------------------------------------------------

        prediction = str(
            model.predict(features)[0]
        )

        # -------------------------------------------------
        # Prediction probabilities
        # -------------------------------------------------

        probabilities = model.predict_proba(features)[0]

        class_names = list(model.classes_)

        probability_map = dict(
            zip(class_names, probabilities)
        )

        # -------------------------------------------------
        # Convert probability into percentage
        # -------------------------------------------------

        risk_score = float(
            max(probabilities) * 100
        )

        # =================================================
        # RULE-BASED RISK FACTORS
        # =================================================

        risk_factors = []

        if timeline_variance > 10:

            risk_factors.append(
                f"High timeline variance ({timeline_variance}%)"
            )

        if completion_rate < 50:

            risk_factors.append(
                f"Low completion rate ({completion_rate}%)"
            )

        if resource_utilization > 85:

            risk_factors.append(
                f"High resource utilization ({resource_utilization}%)"
            )

        if budget_deviation > 10:

            risk_factors.append(
                f"High budget deviation ({budget_deviation}%)"
            )

        if defect_density > 5:

            risk_factors.append(
                f"High defect density ({defect_density}%)"
            )

        if blocker_count > 2:

            risk_factors.append(
                f"High blocker count ({blocker_count})"
            )

        # -------------------------------------------------
        # If no major risk factors are detected
        # -------------------------------------------------

        if len(risk_factors) == 0:

            risk_factors.append(
                "No major risk indicators detected"
            )

        # =================================================
        # 3B — MODEL FEATURE IMPORTANCE
        # =================================================

        feature_names = [
            "timeline_variance",
            "completion_rate",
            "resource_utilization",
            "budget_deviation",
            "defect_density",
            "blocker_count"
        ]

        feature_importance = model.feature_importances_

        # -------------------------------------------------
        # Create feature importance DataFrame
        # -------------------------------------------------

        importance_df = pd.DataFrame({
            "feature": feature_names,
            "importance": feature_importance
        })

        # Sort from highest to lowest importance

        importance_df = importance_df.sort_values(
            by="importance",
            ascending=False
        )

        # -------------------------------------------------
        # Create complete model importance response
        # -------------------------------------------------

        model_feature_importance = {}

        for _, item in importance_df.iterrows():

            model_feature_importance[item["feature"]] = round(
                float(item["importance"]) * 100,
                2
            )

        # =================================================
        # TOP MODEL-IMPORTANT RISK INDICATORS
        # =================================================

        top_model_indicators = []

        for _, item in importance_df.head(3).iterrows():

            top_model_indicators.append({
                "feature": item["feature"],
                "importance": round(
                    float(item["importance"]) * 100,
                    2
                )
            })

        # =================================================
        # 3B — AI EXPLANATION
        # =================================================

        top_feature = importance_df.iloc[0]

        top_feature_name = top_feature["feature"]

        top_feature_importance = round(
            float(top_feature["importance"]) * 100,
            2
        )

        if prediction == "High":

            ai_explanation = (
                f"The Random Forest classified this project as High Risk. "
                f"The most influential model indicator is "
                f"{top_feature_name} "
                f"({top_feature_importance}% global importance). "
                f"The current project metrics also show "
                f"{len(risk_factors)} identified risk factor(s)."
            )

        elif prediction == "Medium":

            ai_explanation = (
                f"The Random Forest classified this project as Medium Risk. "
                f"The most influential model indicator is "
                f"{top_feature_name} "
                f"({top_feature_importance}% global importance). "
                f"The current project metrics show "
                f"{len(risk_factors)} identified risk factor(s)."
            )

        else:

            ai_explanation = (
                f"The Random Forest classified this project as Low Risk. "
                f"The most influential model indicator is "
                f"{top_feature_name} "
                f"({top_feature_importance}% global importance). "
                f"The current project metrics show no major threshold-based "
                f"risk indicators."
            )

        # =================================================
        # DUPLICATE PREVENTION
        # =================================================

        cursor.execute("""
            SELECT
                risk_level,
                risk_score
            FROM risk_predictions
            WHERE project_id = %s
            ORDER BY prediction_date DESC
            LIMIT 1
        """, (project_id,))

        last_prediction = cursor.fetchone()

        # -------------------------------------------------
        # Insert only if prediction has changed
        # -------------------------------------------------

        prediction_changed = (
            last_prediction is None
            or last_prediction[0] != prediction
            or float(last_prediction[1]) != float(risk_score)
        )

        if prediction_changed:

            cursor.execute("""
                INSERT INTO risk_predictions
                (
                    project_id,
                    risk_level,
                    risk_score
                )
                VALUES (%s, %s, %s)
            """, (
                project_id,
                prediction,
                risk_score
            ))

            conn.commit()

        # =================================================
        # Return prediction to frontend
        # =================================================

        return jsonify({

            "project_id": project_id,

            "risk_level": prediction,

            "risk_score": risk_score,

            "risk_factors": risk_factors,

            # -------------------------------------------------
            # Existing project metrics
            # -------------------------------------------------

            "metrics_used": {

                "timeline_variance": timeline_variance,

                "completion_rate": completion_rate,

                "resource_utilization": resource_utilization,

                "budget_deviation": budget_deviation,

                "defect_density": defect_density,

                "blocker_count": blocker_count
            },

            # -------------------------------------------------
            # Existing model probabilities
            # -------------------------------------------------

            "risk_probabilities": {

                "Low": round(
                    float(
                        probability_map.get("Low", 0)
                    ) * 100,
                    2
                ),

                "Medium": round(
                    float(
                        probability_map.get("Medium", 0)
                    ) * 100,
                    2
                ),

                "High": round(
                    float(
                        probability_map.get("High", 0)
                    ) * 100,
                    2
                )
            },

            # =================================================
            # NEW 3B — MODEL EXPLAINABILITY
            # =================================================

            "model_feature_importance":
                model_feature_importance,

            "top_model_indicators":
                top_model_indicators,

            "ai_explanation":
                ai_explanation
        })

    except Exception as e:

        # Rollback if database operation fails
        if conn is not None:
            conn.rollback()

        return jsonify({
            "error": str(e)
        }), 500

    finally:

        # Close cursor
        if cursor is not None:
            cursor.close()

        # Close database connection
        if conn is not None:
            conn.close()


# =========================================================
# Get risk prediction history for a project
# =========================================================

@app.route("/risk-history/<int:project_id>")
def get_risk_history(project_id):

    try:

        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute("""
            SELECT
                prediction_id,
                project_id,
                risk_level,
                risk_score,
                prediction_date
            FROM risk_predictions
            WHERE project_id = %s
            ORDER BY prediction_date ASC;
        """, (project_id,))

        history = cursor.fetchall()

        cursor.close()
        connection.close()

        return jsonify({

            "project_id": project_id,

            "history": [

                {
                    "prediction_id": row[0],

                    "project_id": row[1],

                    "risk_level": row[2],

                    "risk_score": float(row[3]),

                    "prediction_date": str(row[4])
                }

                for row in history
            ]
        })

    except Exception as e:

        return jsonify({
            "error": str(e)
        }), 500


# =========================================================
# Get project metrics
# =========================================================

@app.route("/metrics/<int:project_id>")
def get_project_metrics(project_id):

    try:

        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute("""
            SELECT
                timeline_variance,
                completion_rate,
                resource_utilization,
                budget_deviation,
                defect_density,
                blocker_count
            FROM project_metrics
            WHERE project_id = %s
            ORDER BY recorded_at DESC
            LIMIT 1;
        """, (project_id,))

        metrics = cursor.fetchone()

        cursor.close()
        connection.close()

        # Check whether metrics exist

        if not metrics:

            return {
                "error": "No metrics found for this project"
            }

        # Return project metrics

        return {

            "project_id": project_id,

            "timeline_variance": metrics[0],

            "completion_rate": metrics[1],

            "resource_utilization": metrics[2],

            "budget_deviation": metrics[3],

            "defect_density": metrics[4],

            "blocker_count": metrics[5]
        }

    except Exception as e:

        return {
            "error": str(e)
        }


# =========================================================
# Start Flask server
# =========================================================

if __name__ == "__main__":

    app.run(debug=True)