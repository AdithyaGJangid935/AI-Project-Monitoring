import { useEffect, useState, useRef } from "react";

import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from "recharts";

import "./App.css";


function App() {

  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [error, setError] = useState("");

  const [risk, setRisk] = useState(null);
  const [metrics, setMetrics] = useState(null);

  const [selectedProjectId, setSelectedProjectId] = useState(1);

  const [projectRisks, setProjectRisks] = useState([]);
  const [riskHistory, setRiskHistory] = useState([]);


  // =========================================================
  // STEP 2F - Automatic Risk Monitoring
  // =========================================================

  const refreshIntervalRef = useRef(null);


  // =========================================================
  // Fetch Projects and Tasks
  // =========================================================

  useEffect(() => {

    fetch("http://127.0.0.1:5000/projects")

      .then((response) => {

        if (!response.ok) {
          throw new Error("Failed to fetch projects");
        }

        return response.json();

      })

      .then((data) => {

        setProjects(data.projects);

        if (data.projects.length > 0) {
          setSelectedProjectId(data.projects[0][0]);
        }

      })

      .catch(() => {

        setError("Failed to fetch projects");

      });


    fetch("http://127.0.0.1:5000/tasks")

      .then((response) => {

        if (!response.ok) {
          throw new Error("Failed to fetch tasks");
        }

        return response.json();

      })

      .then((data) => {

        setTasks(data.tasks);

      })

      .catch(() => {

        setError("Failed to fetch tasks");

      });

  }, []);


  // =========================================================
  // STEP 2F - Refresh Risk for All Projects
  // =========================================================

  useEffect(() => {

    if (projects.length === 0) {
      return;
    }


    const fetchAllProjectRisks = () => {

      Promise.all(

        projects.map((project) =>

          fetch(
            `http://127.0.0.1:5000/risk/${project[0]}`
          )

            .then((response) => {

              if (!response.ok) {

                throw new Error(
                  "Failed to fetch project risk"
                );

              }

              return response.json();

            })

        )

      )

        .then((data) => {

          setProjectRisks(data);

        })

        .catch(() => {

          setError("Failed to fetch project risks");

        });

    };


    fetchAllProjectRisks();


    const intervalId = setInterval(() => {

      fetchAllProjectRisks();

    }, 10000);


    return () => {

      clearInterval(intervalId);

    };

  }, [projects]);


  // =========================================================
  // STEP 2F
  // Fetch and Automatically Refresh Selected Project
  // =========================================================

  useEffect(() => {

    if (!selectedProjectId) {
      return;
    }


    if (refreshIntervalRef.current) {

      clearInterval(
        refreshIntervalRef.current
      );

    }


    const refreshSelectedProject = async () => {

      try {

        // ---------------------------------------------------
        // Fetch Risk Prediction
        // ---------------------------------------------------

        const riskResponse = await fetch(
          `http://127.0.0.1:5000/risk/${selectedProjectId}`
        );


        if (!riskResponse.ok) {

          throw new Error(
            "Failed to fetch risk data"
          );

        }


        const riskData =
          await riskResponse.json();


        setRisk(riskData);


        // ---------------------------------------------------
        // Fetch Project Metrics
        // ---------------------------------------------------

        const metricsResponse = await fetch(
          `http://127.0.0.1:5000/metrics/${selectedProjectId}`
        );


        if (!metricsResponse.ok) {

          throw new Error(
            "Failed to fetch metrics"
          );

        }


        const metricsData =
          await metricsResponse.json();


        setMetrics(metricsData);


        // ---------------------------------------------------
        // Fetch Risk Prediction History
        // ---------------------------------------------------

        const historyResponse = await fetch(
          `http://127.0.0.1:5000/risk-history/${selectedProjectId}`
        );


        if (!historyResponse.ok) {

          throw new Error(
            "Failed to fetch risk history"
          );

        }


        const historyData =
          await historyResponse.json();


        setRiskHistory(
          historyData.history || []
        );

      }

      catch (err) {

        console.error(
          "Automatic refresh failed:",
          err
        );

      }

    };


    // -------------------------------------------------------
    // Initial Data Load
    // -------------------------------------------------------

    setRisk(null);
    setMetrics(null);
    setRiskHistory([]);


    refreshSelectedProject();


    // -------------------------------------------------------
    // Automatic Refresh Every 10 Seconds
    // -------------------------------------------------------

    refreshIntervalRef.current =
      setInterval(() => {

        refreshSelectedProject();

      }, 10000);


    // -------------------------------------------------------
    // Cleanup
    // -------------------------------------------------------

    return () => {

      if (refreshIntervalRef.current) {

        clearInterval(
          refreshIntervalRef.current
        );

        refreshIntervalRef.current = null;

      }

    };

  }, [selectedProjectId]);


  // =========================================================
  // Get Selected Project
  // =========================================================

  const selectedProject =
    projects.find(
      (project) =>
        project[0] === selectedProjectId
    );


  // =========================================================
  // Get Tasks Belonging to Selected Project
  // =========================================================

  const selectedTasks =
    tasks.filter(
      (task) =>
        task[1] === selectedProjectId
    );


  // =========================================================
  // Calculate Selected Project Task Statistics
  // =========================================================

  const selectedCompletedTasks =
    selectedTasks.filter(
      (task) =>
        task[6] === "Completed"
    ).length;


  const selectedInProgressTasks =
    selectedTasks.filter(
      (task) =>
        task[6] === "In Progress"
    ).length;


  const selectedPendingTasks =
    selectedTasks.filter(
      (task) =>
        task[6] === "Pending"
    ).length;


  // =========================================================
  // STEP 2C - Prepare Risk Trend Data
  // =========================================================

  const riskTrendData =
    riskHistory.map((item) => ({

      date:
        new Date(
          item.prediction_date
        ).toLocaleDateString(
          "en-IN",
          {
            day: "2-digit",
            month: "short"
          }
        ),

      riskScore:
        Number(item.risk_score),

      riskLevel:
        item.risk_level

    }));


  // =========================================================
  // Prepare Metrics Data for Project Performance Analysis
  // =========================================================

  const chartData =
    risk?.metrics_used
      ? [

          {
            name: "Timeline",
            value:
              Number(
                risk.metrics_used.timeline_variance
              )
          },

          {
            name: "Completion",
            value:
              Number(
                risk.metrics_used.completion_rate
              )
          },

          {
            name: "Resources",
            value:
              Number(
                risk.metrics_used.resource_utilization
              )
          },

          {
            name: "Budget",
            value:
              Number(
                risk.metrics_used.budget_deviation
              )
          },

          {
            name: "Defects",
            value:
              Number(
                risk.metrics_used.defect_density
              )
          },

          {
            name: "Blockers",
            value:
              Number(
                risk.metrics_used.blocker_count
              )
          }

        ]
      : [];


  // =========================================================
  // Prepare Normalized Risk Indicator Data
  // =========================================================

  const riskIndicatorData =
    risk?.metrics_used
      ? [

          {
            name: "Timeline",

            value:
              Math.min(
                (
                  risk.metrics_used.timeline_variance /
                  10
                ) * 100,

                100
              )
          },

          {
            name: "Completion",

            value:
              Math.min(
                (
                  (
                    100 -
                    risk.metrics_used.completion_rate
                  ) / 50
                ) * 100,

                100
              )
          },

          {
            name: "Resources",

            value:
              Math.min(
                (
                  risk.metrics_used.resource_utilization /
                  85
                ) * 100,

                100
              )
          },

          {
            name: "Budget",

            value:
              Math.min(
                (
                  risk.metrics_used.budget_deviation /
                  10
                ) * 100,

                100
              )
          },

          {
            name: "Defects",

            value:
              Math.min(
                (
                  risk.metrics_used.defect_density /
                  5
                ) * 100,

                100
              )
          },

          {
            name: "Blockers",

            value:
              Math.min(
                (
                  risk.metrics_used.blocker_count /
                  2
                ) * 100,

                100
              )
          }

        ]
      : [];


  // =========================================================
  // STEP 3B.5 - AI MODEL FEATURE IMPORTANCE
  // =========================================================

  const modelFeatureImportance =
    risk?.feature_importance ||
    risk?.model_feature_importance ||
    {};


  // =========================================================
  // Convert Feature Importance into UI Data
  // =========================================================

  const featureImportanceData =
    Object.keys(modelFeatureImportance).length > 0

      ? [

          {
            name: "Timeline Variance",

            value:
              Number(
                modelFeatureImportance.timeline_variance || 0
              )
          },

          {
            name: "Budget Deviation",

            value:
              Number(
                modelFeatureImportance.budget_deviation || 0
              )
          },

          {
            name: "Completion Rate",

            value:
              Number(
                modelFeatureImportance.completion_rate || 0
              )
          },

          {
            name: "Defect Density",

            value:
              Number(
                modelFeatureImportance.defect_density || 0
              )
          },

          {
            name: "Resource Utilization",

            value:
              Number(
                modelFeatureImportance.resource_utilization || 0
              )
          },

          {
            name: "Blocker Count",

            value:
              Number(
                modelFeatureImportance.blocker_count || 0
              )
          }

        ].sort(
          (a, b) =>
            b.value - a.value
        )

      : [];


  // =========================================================
  // STEP 3B.5 - Maximum Feature Importance
  // =========================================================

  const maxFeatureImportance =
    featureImportanceData.length > 0

      ? Math.max(
          ...featureImportanceData.map(
            (item) =>
              item.value
          )
        )

      : 1;


  // =========================================================
  // STEP 3B.5 - Most Important Model Indicator
  // =========================================================

  const topModelIndicator =
    risk?.most_important_indicator

      ? {

          feature:
            risk.most_important_indicator.name,

          importance:
            risk.most_important_indicator.importance

        }

      : risk?.top_model_indicators &&
        risk.top_model_indicators.length > 0

        ? {

            feature:
              risk.top_model_indicators[0].feature,

            importance:
              risk.top_model_indicators[0].importance

          }

        : null;


  // =========================================================
  // STEP 3B.6 - Top Three Model Indicators
  // =========================================================

  const topThreeIndicators =
    featureImportanceData.slice(0, 3);


  // =========================================================
  // STEP 3B.6 - Explainability Summary
  // =========================================================

  const explainabilitySummary =
    topModelIndicator

      ? `The Random Forest model gives the highest relative importance to ${
          String(
            topModelIndicator.feature
          ).replaceAll("_", " ")
        } at ${
          Number(
            topModelIndicator.importance
          ).toFixed(2)
        }%. The top three influential indicators are used to understand which project metrics have the greatest influence on the model's prediction.`

      : "Feature importance information is currently unavailable.";


  // =========================================================
  // Calculate Selected Project Progress
  // =========================================================

  const selectedProgress =
    selectedTasks.length > 0

      ? Math.round(
          (
            selectedCompletedTasks /
            selectedTasks.length
          ) * 100
        )

      : 0;


  // =========================================================
  // RETURN
  // =========================================================

  return (

    <div className="dashboard">


      {/* =====================================================
          HEADER
          ===================================================== */}

      <header className="header">

        <h1>
          AI Project Monitoring Platform
        </h1>

        <p>
          Project Monitoring & Risk Prediction Dashboard
        </p>

      </header>


      <main className="content">


        {/* =====================================================
            PROJECT SELECTION
            ===================================================== */}

        <section className="project-selection">

          <label htmlFor="project-select">
            Select Project
          </label>


          <select
            id="project-select"

            value={selectedProjectId}

            onChange={(e) => {

              setSelectedProjectId(
                Number(e.target.value)
              );

            }}
          >

            {projects.length === 0 ? (

              <option value="">
                No projects available
              </option>

            ) : (

              projects.map((project) => (

                <option
                  key={project[0]}
                  value={project[0]}
                >
                  {project[1]}
                </option>

              ))

            )}

          </select>

        </section>


        {/* =====================================================
            PROJECT RISK OVERVIEW
            ===================================================== */}

        <section className="project-risk-overview">

          <h2>
            Project Risk Overview
          </h2>

          <p className="project-risk-intro">
            AI-predicted risk status across all projects.
          </p>


          <div className="project-risk-grid">

            {projects.map((project) => {

              const projectRisk =
                projectRisks.find(
                  (item) =>
                    item.project_id === project[0]
                );


              return (

                <div
                  className="project-risk-card"
                  key={project[0]}
                >

                  <div className="project-risk-card-header">

                    <h3>
                      {project[1]}
                    </h3>


                    {projectRisk ? (

                      <span
                        className={
                          `overview-risk-badge ${
                            projectRisk.risk_level.toLowerCase()
                          }`
                        }
                      >
                        {projectRisk.risk_level}
                      </span>

                    ) : (

                      <span className="overview-risk-badge loading">
                        Loading
                      </span>

                    )}

                  </div>


                  {projectRisk ? (

                    <div className="project-risk-score">

                      <span>
                        Risk Score
                      </span>

                      <strong>
                        {projectRisk.risk_score}%
                      </strong>

                    </div>

                  ) : (

                    <p>
                      Loading risk prediction...
                    </p>

                  )}

                </div>

              );

            })}

          </div>

        </section>


        {/* =====================================================
            OVERALL RISK SUMMARY
            ===================================================== */}

        <section className="overall-risk-summary">

          <h2>
            Overall Risk Summary
          </h2>

          <p className="overall-risk-intro">
            Summary of AI-predicted risk levels across all projects.
          </p>


          <div className="overall-risk-grid">


            <div className="overall-risk-card total">

              <span>
                Total Projects
              </span>

              <strong>
                {projects.length}
              </strong>

            </div>


            <div className="overall-risk-card high">

              <span>
                High Risk
              </span>

              <strong>

                {
                  projectRisks.filter(
                    (item) =>
                      item.risk_level.toLowerCase() ===
                      "high"
                  ).length
                }

              </strong>

            </div>


            <div className="overall-risk-card medium">

              <span>
                Medium Risk
              </span>

              <strong>

                {
                  projectRisks.filter(
                    (item) =>
                      item.risk_level.toLowerCase() ===
                      "medium"
                  ).length
                }

              </strong>

            </div>


            <div className="overall-risk-card low">

              <span>
                Low Risk
              </span>

              <strong>

                {
                  projectRisks.filter(
                    (item) =>
                      item.risk_level.toLowerCase() ===
                      "low"
                  ).length
                }

              </strong>

            </div>


          </div>

        </section>


        {/* =====================================================
            PROJECT RISK COMPARISON
            ===================================================== */}

        <section className="project-risk-comparison">

          <h2>
            Project Risk Comparison
          </h2>

          <p className="project-risk-comparison-intro">
            Comparison of AI-predicted risk scores across all projects.
          </p>


          <div className="risk-comparison-list">

            {projects.map((project) => {

              const projectRisk =
                projectRisks.find(
                  (item) =>
                    item.project_id === project[0]
                );


              const riskScore =
                projectRisk
                  ? Number(
                      projectRisk.risk_score
                    )
                  : 0;


              const riskLevel =
                projectRisk
                  ? projectRisk.risk_level
                  : "Loading";


              return (

                <div
                  className="risk-comparison-item"
                  key={project[0]}
                >

                  <div className="risk-comparison-header">

                    <h3>
                      {project[1]}
                    </h3>


                    <span
                      className={
                        `comparison-risk-badge ${
                          riskLevel.toLowerCase()
                        }`
                      }
                    >
                      {riskLevel}
                    </span>

                  </div>


                  <div className="risk-comparison-score">

                    <span>
                      Risk Score
                    </span>

                    <strong>

                      {projectRisk
                        ? `${riskScore}%`
                        : "Loading..."}

                    </strong>

                  </div>


                  <div className="risk-comparison-bar">

                    <div
                      className={
                        `risk-comparison-fill ${
                          riskLevel.toLowerCase()
                        }`
                      }

                      style={{
                        width:
                          `${Math.min(
                            riskScore,
                            100
                          )}%`
                      }}
                    ></div>

                  </div>

                </div>

              );

            })}

          </div>

        </section>


        {/* =====================================================
            RISK DISTRIBUTION
            ===================================================== */}

        <section className="risk-distribution-section">

          <h2>
            Risk Distribution
          </h2>

          <p className="risk-distribution-intro">
            Distribution of projects across AI-predicted risk categories.
          </p>


          <div className="risk-distribution-card">

            <ResponsiveContainer
              width="100%"
              height={280}
            >

              <BarChart
                data={[

                  {
                    riskLevel: "High",

                    count:
                      projectRisks.filter(
                        (item) =>
                          item.risk_level.toLowerCase() ===
                          "high"
                      ).length
                  },

                  {
                    riskLevel: "Medium",

                    count:
                      projectRisks.filter(
                        (item) =>
                          item.risk_level.toLowerCase() ===
                          "medium"
                      ).length
                  },

                  {
                    riskLevel: "Low",

                    count:
                      projectRisks.filter(
                        (item) =>
                          item.risk_level.toLowerCase() ===
                          "low"
                      ).length
                  }

                ]}

                margin={{
                  top: 20,
                  right: 30,
                  left: 10,
                  bottom: 10
                }}
              >

                <CartesianGrid
                  strokeDasharray="3 3"
                />

                <XAxis
                  dataKey="riskLevel"
                />

                <YAxis
                  allowDecimals={false}
                  domain={[
                    0,
                    "dataMax + 1"
                  ]}
                />

                <Tooltip />

                <Bar
                  dataKey="count"
                  name="Number of Projects"
                  radius={[
                    8,
                    8,
                    0,
                    0
                  ]}
                />

              </BarChart>

            </ResponsiveContainer>

          </div>

        </section>


        {/* =====================================================
            SELECTED PROJECT OVERVIEW
            ===================================================== */}

        {selectedProject && (

          <section className="project-overview">

            <h2>
              Selected Project
            </h2>


            <div className="overview-card">

              <div>

                <h3>
                  {selectedProject[1]}
                </h3>

                <p>
                  {selectedProject[2]}
                </p>

              </div>


              <div className="overview-status">

                <span>
                  Status
                </span>

                <strong>
                  {selectedProject[5]}
                </strong>

              </div>

            </div>

          </section>

        )}


        {/* =====================================================
            SUMMARY CARDS
            ===================================================== */}

        <div className="summary-container">


          <div className="summary-card">

            <h2>
              Total Projects
            </h2>

            <p>
              {projects.length}
            </p>

          </div>


          <div className="summary-card">

            <h2>
              Project Progress
            </h2>

            <p>
              {selectedProgress}%
            </p>

          </div>


          <div className="summary-card">

            <h2>
              Completed Tasks
            </h2>

            <p>
              {selectedCompletedTasks} /{" "}
              {selectedTasks.length}
            </p>

          </div>


          <div className="summary-card">

            <h2>
              In Progress
            </h2>

            <p>
              {selectedInProgressTasks}
            </p>

          </div>


          <div className="summary-card">

            <h2>
              Pending Tasks
            </h2>

            <p>
              {selectedPendingTasks}
            </p>

          </div>


        </div>


        {/* =====================================================
            PROJECT PROGRESS
            ===================================================== */}

        <section className="progress-section">

          <h2>
            Project Progress
          </h2>


          <div className="progress-card">

            <div className="progress-header">

              <span>
                Overall Completion
              </span>

              <strong>
                {selectedProgress}%
              </strong>

            </div>


            <div className="progress-bar">

              <div
                className="progress-fill"

                style={{
                  width:
                    `${selectedProgress}%`
                }}

              ></div>

            </div>


            <p>

              {selectedCompletedTasks} of{" "}
              {selectedTasks.length} tasks completed

            </p>

          </div>

        </section>


        {/* =====================================================
            AI RISK PREDICTION
            ===================================================== */}

        <section className="risk-section">

          <h2>
            AI Risk Prediction
          </h2>


          {risk === null ? (

            <p>
              Loading risk prediction...
            </p>

          ) : risk.error ? (

            <p className="error">
              {risk.error}
            </p>

          ) : (

            <>


              {/* =================================================
                  MAIN RISK RESULT
                  ================================================= */}

              <div className="risk-card">


                <div>

                  <h3>
                    Risk Level
                  </h3>

                  <p
                    className={
                      `risk-badge ${
                        risk.risk_level.toLowerCase()
                      }`
                    }
                  >
                    {risk.risk_level}
                  </p>

                </div>


                <div>

                  <h3>
                    Risk Score
                  </h3>

                  <p>
                    {risk.risk_score}%
                  </p>

                </div>


                <div>

                  <h3>
                    Risk Factors
                  </h3>


                  {risk.risk_factors &&
                  risk.risk_factors.length > 0 ? (

                    risk.risk_factors.map(
                      (factor, index) => (

                        <p key={index}>
                          {factor}
                        </p>

                      )
                    )

                  ) : (

                    <p>
                      No major risk indicators detected
                    </p>

                  )}

                </div>


              </div>


              {/* =================================================
                  AI EXPLANATION
                  ================================================= */}

              {risk.ai_explanation && (

                <div className="risk-explanation">

                  <h3>
                    Why did the ML model predict this risk?
                  </h3>


                  <p className="explanation-intro">
                    {risk.ai_explanation}
                  </p>


                  <div className="risk-factor-list">


                    {risk.risk_factors &&
                    risk.risk_factors.length > 0 ? (

                      risk.risk_factors.map(
                        (factor, index) => (

                          <div
                            className="risk-factor"
                            key={index}
                          >

                            <span className="risk-icon">
                              ⚠
                            </span>

                            <span>
                              {factor}
                            </span>

                          </div>

                        )
                      )

                    ) : (

                      <div className="risk-factor normal">

                        <span className="risk-icon">
                          ✓
                        </span>

                        <span>
                          No major risk indicators detected
                        </span>

                      </div>

                    )}

                  </div>

                </div>

              )}


              {/* =================================================
                  ML PREDICTION PROBABILITY
                  ================================================= */}

              {risk.risk_probabilities && (

                <div className="probability-section">

                  <h3>
                    ML Prediction Probability
                  </h3>


                  <div className="probability-grid">


                    <div className="probability-card">

                      <span>
                        Low Risk
                      </span>

                      <strong>
                        {risk.risk_probabilities.Low}%
                      </strong>

                    </div>


                    <div className="probability-card">

                      <span>
                        Medium Risk
                      </span>

                      <strong>
                        {risk.risk_probabilities.Medium}%
                      </strong>

                    </div>


                    <div className="probability-card">

                      <span>
                        High Risk
                      </span>

                      <strong>
                        {risk.risk_probabilities.High}%
                      </strong>

                    </div>


                  </div>

                </div>

              )}


              {/* =================================================
                  METRICS USED BY ML MODEL
                  ================================================= */}

              {risk.metrics_used && (

                <div className="model-inputs">

                  <h3>
                    Metrics Used for Prediction
                  </h3>


                  <div className="model-input-grid">


                    <div>

                      <span>
                        Timeline Variance
                      </span>

                      <strong>
                        {risk.metrics_used.timeline_variance}%
                      </strong>

                    </div>


                    <div>

                      <span>
                        Completion Rate
                      </span>

                      <strong>
                        {risk.metrics_used.completion_rate}%
                      </strong>

                    </div>


                    <div>

                      <span>
                        Resource Utilization
                      </span>

                      <strong>
                        {risk.metrics_used.resource_utilization}%
                      </strong>

                    </div>


                    <div>

                      <span>
                        Budget Deviation
                      </span>

                      <strong>
                        {risk.metrics_used.budget_deviation}%
                      </strong>

                    </div>


                    <div>

                      <span>
                        Defect Density
                      </span>

                      <strong>
                        {risk.metrics_used.defect_density}%
                      </strong>

                    </div>


                    <div>

                      <span>
                        Blocker Count
                      </span>

                      <strong>
                        {risk.metrics_used.blocker_count}
                      </strong>

                    </div>


                  </div>

                </div>

              )}

            </>

          )}

        </section>


        {/* =====================================================
            STEP 3B.5 + 3B.6
            AI MODEL EXPLAINABILITY
            ===================================================== */}

        {risk &&
        featureImportanceData.length > 0 && (

          <section className="feature-importance-section">


            <h2>
              AI Model Explainability
            </h2>


            <p className="feature-importance-intro">

              The Random Forest model uses these project
              indicators to determine the predicted risk.
              Higher importance indicates greater influence
              on the model's decision.

            </p>


            {/* =================================================
                MOST IMPORTANT INDICATOR
                ================================================= */}

            {topModelIndicator && (

              <div className="most-important-indicator">


                <div className="most-important-label">

                  Most Important Risk Indicator

                </div>


                <div className="most-important-content">


                  <strong>

                    {String(
                      topModelIndicator.feature
                    ).replaceAll(
                      "_",
                      " "
                    )}

                  </strong>


                  <span>

                    {Number(
                      topModelIndicator.importance
                    ).toFixed(2)}%

                  </span>


                </div>


              </div>

            )}


            {/* =================================================
                STEP 3B.6 - AI INTERPRETATION SUMMARY
                ================================================= */}

            <div className="risk-explanation">

              <h3>
                AI Interpretation Summary
              </h3>


              <p className="explanation-intro">
                {explainabilitySummary}
              </p>

            </div>


            {/* =================================================
                STEP 3B.6 - TOP THREE INDICATORS
                ================================================= */}

            {topThreeIndicators.length > 0 && (

              <div className="risk-factor-list">

                {topThreeIndicators.map(
                  (item, index) => (

                    <div
                      className="risk-factor"
                      key={item.name}
                    >

                      <span className="risk-icon">

                        {index + 1}

                      </span>


                      <span>

                        <strong>
                          {item.name}
                        </strong>

                        {" — "}

                        {item.value.toFixed(2)}%
                        relative importance

                      </span>

                    </div>

                  )
                )}

              </div>

            )}


            {/* =================================================
                FEATURE IMPORTANCE LIST
                ================================================= */}

            <div className="feature-importance-list">


              {featureImportanceData.map(
                (item) => (

                  <div
                    className="feature-importance-item"
                    key={item.name}
                  >


                    <div className="feature-importance-header">


                      <span>
                        {item.name}
                      </span>


                      <strong>
                        {item.value.toFixed(2)}%
                      </strong>


                    </div>


                    <div className="feature-importance-bar">


                      <div

                        className="feature-importance-fill"

                        style={{
                          width:
                            `${
                              maxFeatureImportance > 0
                                ? (
                                    item.value /
                                    maxFeatureImportance
                                  ) * 100
                                : 0
                            }%`
                        }}

                      ></div>


                    </div>


                  </div>

                )
              )}


            </div>


            {/* =================================================
                EXPLAINABILITY NOTE
                ================================================= */}

            <p className="feature-importance-note">

              Feature importance represents the relative
              contribution of each input to the Random Forest
              model's decision process. It does not indicate
              that the feature directly causes project risk.

            </p>


          </section>

        )}


        {/* =====================================================
            STEP 2C - RISK TREND
            ===================================================== */}

        <section className="risk-trend-section">

          <h2>
            Risk Trend
          </h2>


          <p className="risk-trend-intro">

            Historical AI risk scores for the selected project.

          </p>


          {riskTrendData.length === 0 ? (

            <div className="empty-chart-message">

              No risk history available for this project.

            </div>

          ) : (

            <div className="risk-trend-chart-card">


              <ResponsiveContainer
                width="100%"
                height={350}
              >

                <LineChart

                  data={riskTrendData}

                  margin={{
                    top: 20,
                    right: 30,
                    left: 10,
                    bottom: 10
                  }}

                >

                  <CartesianGrid
                    strokeDasharray="3 3"
                  />


                  <XAxis
                    dataKey="date"
                  />


                  <YAxis

                    domain={[
                      0,
                      100
                    ]}

                    tickFormatter={(value) =>
                      `${value}%`
                    }

                  />


                  <Tooltip

                    formatter={(value) => [
                      `${value}%`,
                      "Risk Score"
                    ]}

                    labelFormatter={(label) =>
                      `Date: ${label}`
                    }

                  />


                  <Line

                    type="monotone"

                    dataKey="riskScore"

                    name="Risk Score"

                    strokeWidth={3}

                    dot={{
                      r: 5
                    }}

                    activeDot={{
                      r: 7
                    }}

                  />

                </LineChart>

              </ResponsiveContainer>


            </div>

          )}

        </section>


        {/* =====================================================
            STEP 2B - RISK PREDICTION HISTORY
            ===================================================== */}

        <section className="risk-history-section">

          <h2>
            Risk Prediction History
          </h2>


          <p className="risk-history-intro">

            Historical AI risk predictions recorded for
            the selected project.

          </p>


          {riskHistory.length === 0 ? (

            <p>
              No risk history available for this project.
            </p>

          ) : (

            <div className="risk-history-table-wrapper">


              <table className="risk-history-table">


                <thead>

                  <tr>

                    <th>
                      Date &amp; Time
                    </th>

                    <th>
                      Risk Level
                    </th>

                    <th>
                      Risk Score
                    </th>

                  </tr>

                </thead>


                <tbody>


                  {riskHistory.map(
                    (item) => (

                      <tr
                        key={item.prediction_id}
                      >

                        <td>

                          {new Date(
                            item.prediction_date
                          ).toLocaleString()}

                        </td>


                        <td>

                          <span

                            className={
                              `history-risk-badge ${
                                item.risk_level.toLowerCase()
                              }`
                            }

                          >

                            {item.risk_level}

                          </span>

                        </td>


                        <td>
                          {item.risk_score}%
                        </td>


                      </tr>

                    )
                  )}


                </tbody>


              </table>


            </div>

          )}

        </section>


        {/* =====================================================
            RISK INDICATOR ANALYSIS
            ===================================================== */}

        {risk &&
        risk.metrics_used && (

          <section className="risk-indicator-section">


            <h2>
              Risk Indicator Analysis
            </h2>


            <p className="risk-indicator-intro">

              The following indicators are analyzed to identify
              project conditions that may contribute to project risk.

            </p>


            <div className="risk-indicator-grid">


              {/* TIMELINE VARIANCE */}

              <div className="indicator-card">


                <div className="indicator-header">

                  <h3>
                    Timeline Variance
                  </h3>


                  <span

                    className={
                      risk.metrics_used.timeline_variance > 10
                        ? "indicator-status warning"
                        : "indicator-status normal"
                    }

                  >

                    {
                      risk.metrics_used.timeline_variance > 10
                        ? "Warning"
                        : "Normal"
                    }

                  </span>

                </div>


                <div className="indicator-value">

                  {risk.metrics_used.timeline_variance}%

                </div>


                <p>
                  Threshold: Above 10%
                </p>


                <div className="indicator-bar">

                  <div

                    className={
                      risk.metrics_used.timeline_variance > 10
                        ? "indicator-fill warning-fill"
                        : "indicator-fill normal-fill"
                    }

                    style={{
                      width:
                        `${Math.min(
                          risk.metrics_used.timeline_variance * 3,
                          100
                        )}%`
                    }}

                  ></div>

                </div>


              </div>


              {/* COMPLETION RATE */}

              <div className="indicator-card">


                <div className="indicator-header">

                  <h3>
                    Completion Rate
                  </h3>


                  <span

                    className={
                      risk.metrics_used.completion_rate < 50
                        ? "indicator-status warning"
                        : "indicator-status normal"
                    }

                  >

                    {
                      risk.metrics_used.completion_rate < 50
                        ? "Warning"
                        : "Normal"
                    }

                  </span>

                </div>


                <div className="indicator-value">

                  {risk.metrics_used.completion_rate}%

                </div>


                <p>
                  Threshold: Below 50%
                </p>


                <div className="indicator-bar">

                  <div

                    className={
                      risk.metrics_used.completion_rate < 50
                        ? "indicator-fill warning-fill"
                        : "indicator-fill normal-fill"
                    }

                    style={{
                      width:
                        `${Math.min(
                          risk.metrics_used.completion_rate,
                          100
                        )}%`
                    }}

                  ></div>

                </div>


              </div>


              {/* RESOURCE UTILIZATION */}

              <div className="indicator-card">


                <div className="indicator-header">

                  <h3>
                    Resource Utilization
                  </h3>


                  <span

                    className={
                      risk.metrics_used.resource_utilization > 85
                        ? "indicator-status warning"
                        : "indicator-status normal"
                    }

                  >

                    {
                      risk.metrics_used.resource_utilization > 85
                        ? "Warning"
                        : "Normal"
                    }

                  </span>

                </div>


                <div className="indicator-value">

                  {risk.metrics_used.resource_utilization}%

                </div>


                <p>
                  Threshold: Above 85%
                </p>


                <div className="indicator-bar">

                  <div

                    className={
                      risk.metrics_used.resource_utilization > 85
                        ? "indicator-fill warning-fill"
                        : "indicator-fill normal-fill"
                    }

                    style={{
                      width:
                        `${Math.min(
                          risk.metrics_used.resource_utilization,
                          100
                        )}%`
                    }}

                  ></div>

                </div>


              </div>


              {/* BUDGET DEVIATION */}

              <div className="indicator-card">


                <div className="indicator-header">

                  <h3>
                    Budget Deviation
                  </h3>


                  <span

                    className={
                      risk.metrics_used.budget_deviation > 10
                        ? "indicator-status warning"
                        : "indicator-status normal"
                    }

                  >

                    {
                      risk.metrics_used.budget_deviation > 10
                        ? "Warning"
                        : "Normal"
                    }

                  </span>

                </div>


                <div className="indicator-value">

                  {risk.metrics_used.budget_deviation}%

                </div>


                <p>
                  Threshold: Above 10%
                </p>


                <div className="indicator-bar">

                  <div

                    className={
                      risk.metrics_used.budget_deviation > 10
                        ? "indicator-fill warning-fill"
                        : "indicator-fill normal-fill"
                    }

                    style={{
                      width:
                        `${Math.min(
                          risk.metrics_used.budget_deviation * 5,
                          100
                        )}%`
                    }}

                  ></div>

                </div>


              </div>


              {/* DEFECT DENSITY */}

              <div className="indicator-card">


                <div className="indicator-header">

                  <h3>
                    Defect Density
                  </h3>


                  <span

                    className={
                      risk.metrics_used.defect_density > 5
                        ? "indicator-status warning"
                        : "indicator-status normal"
                    }

                  >

                    {
                      risk.metrics_used.defect_density > 5
                        ? "Warning"
                        : "Normal"
                    }

                  </span>

                </div>


                <div className="indicator-value">

                  {risk.metrics_used.defect_density}%

                </div>


                <p>
                  Threshold: Above 5%
                </p>


                <div className="indicator-bar">

                  <div

                    className={
                      risk.metrics_used.defect_density > 5
                        ? "indicator-fill warning-fill"
                        : "indicator-fill normal-fill"
                    }

                    style={{
                      width:
                        `${Math.min(
                          risk.metrics_used.defect_density * 10,
                          100
                        )}%`
                    }}

                  ></div>

                </div>


              </div>


              {/* BLOCKER COUNT */}

              <div className="indicator-card">


                <div className="indicator-header">

                  <h3>
                    Blocker Count
                  </h3>


                  <span

                    className={
                      risk.metrics_used.blocker_count > 2
                        ? "indicator-status warning"
                        : "indicator-status normal"
                    }

                  >

                    {
                      risk.metrics_used.blocker_count > 2
                        ? "Warning"
                        : "Normal"
                    }

                  </span>

                </div>


                <div className="indicator-value">

                  {risk.metrics_used.blocker_count}

                </div>


                <p>
                  Threshold: Above 2
                </p>


                <div className="indicator-bar">

                  <div

                    className={
                      risk.metrics_used.blocker_count > 2
                        ? "indicator-fill warning-fill"
                        : "indicator-fill normal-fill"
                    }

                    style={{
                      width:
                        `${Math.min(
                          risk.metrics_used.blocker_count * 20,
                          100
                        )}%`
                    }}

                  ></div>

                </div>


              </div>


            </div>

          </section>

        )}


        {/* =====================================================
            PROJECT PERFORMANCE ANALYSIS
            ===================================================== */}

        {risk &&
        risk.metrics_used && (

          <section className="chart-section">


            <h2>
              Project Performance Analysis
            </h2>


            <div className="chart-card">


              <ResponsiveContainer
                width="100%"
                height={350}
              >

                <BarChart
                  data={chartData}
                >

                  <CartesianGrid
                    strokeDasharray="3 3"
                  />

                  <XAxis
                    dataKey="name"
                  />

                  <YAxis />

                  <Tooltip />

                  <Bar
                    dataKey="value"
                    name="Metric Value"
                  />

                </BarChart>

              </ResponsiveContainer>


            </div>

          </section>

        )}


        {/* =====================================================
            NORMALIZED RISK INDICATOR CHART
            ===================================================== */}

        {risk &&
        risk.metrics_used && (

          <section className="chart-section">


            <h2>
              Risk Indicator Severity
            </h2>


            <p className="chart-description">

              Indicators are normalized to a 0–100 scale based on
              their configured risk thresholds.

            </p>


            <div className="chart-card">


              <ResponsiveContainer
                width="100%"
                height={350}
              >

                <BarChart
                  data={riskIndicatorData}
                >

                  <CartesianGrid
                    strokeDasharray="3 3"
                  />


                  <XAxis
                    dataKey="name"
                  />


                  <YAxis

                    domain={[
                      0,
                      100
                    ]}

                    label={{
                      value: "Severity (%)",
                      angle: -90,
                      position: "insideLeft"
                    }}

                  />


                  <Tooltip

                    formatter={(value) => [
                      `${Math.round(value)}%`,
                      "Severity"
                    ]}

                  />


                  <Bar
                    dataKey="value"
                    name="Risk Indicator Severity"
                  />


                </BarChart>

              </ResponsiveContainer>


            </div>

          </section>

        )}


        {/* =====================================================
            PROJECT METRICS
            ===================================================== */}

        <section className="metrics-section">


          <h2>
            Project Metrics
          </h2>


          {metrics === null ? (

            <p>
              Loading project metrics...
            </p>

          ) : metrics.error ? (

            <p className="error">
              {metrics.error}
            </p>

          ) : (

            <div className="metrics-grid">


              <div className="metric-card">

                <h3>
                  Timeline Variance
                </h3>

                <p>
                  {metrics.timeline_variance}%
                </p>

              </div>


              <div className="metric-card">

                <h3>
                  Completion Rate
                </h3>

                <p>
                  {metrics.completion_rate}%
                </p>

              </div>


              <div className="metric-card">

                <h3>
                  Resource Utilization
                </h3>

                <p>
                  {metrics.resource_utilization}%
                </p>

              </div>


              <div className="metric-card">

                <h3>
                  Budget Deviation
                </h3>

                <p>
                  {metrics.budget_deviation}%
                </p>

              </div>


              <div className="metric-card">

                <h3>
                  Defect Density
                </h3>

                <p>
                  {metrics.defect_density}%
                </p>

              </div>


              <div className="metric-card">

                <h3>
                  Blocker Count
                </h3>

                <p>
                  {metrics.blocker_count}
                </p>

              </div>


            </div>

          )}

        </section>


        {/* =====================================================
            ERROR MESSAGE
            ===================================================== */}

        {error && (

          <p className="error">
            {error}
          </p>

        )}


        {/* =====================================================
            SELECTED PROJECT DETAILS
            ===================================================== */}

        <section className="projects-section">


          <h2>
            Project Details
          </h2>


          {!selectedProject ? (

            <p>
              No project selected.
            </p>

          ) : (

            <div
              className="project-card"
              key={selectedProject[0]}
            >


              <h3>
                {selectedProject[1]}
              </h3>


              <p>
                {selectedProject[2]}
              </p>


              <p>

                <strong>
                  Status:
                </strong>{" "}

                {selectedProject[5]}

              </p>


              <p>

                <strong>
                  Start Date:
                </strong>{" "}

                {selectedProject[3]}

              </p>


              <p>

                <strong>
                  End Date:
                </strong>{" "}

                {selectedProject[4]}

              </p>


            </div>

          )}

        </section>


        {/* =====================================================
            SELECTED PROJECT TASKS
            ===================================================== */}

        <section className="tasks-section">


          <h2>
            Project Tasks
          </h2>


          {selectedTasks.length === 0 ? (

            <p>
              No tasks available for this project.
            </p>

          ) : (

            <div className="task-list">


              {selectedTasks.map(
                (task) => (

                  <div
                    className="task-card"
                    key={task[0]}
                  >


                    <h3>
                      {task[2]}
                    </h3>


                    <p>

                      <strong>
                        Assigned To:
                      </strong>{" "}

                      {task[3]}

                    </p>


                    <p>

                      <strong>
                        Planned End:
                      </strong>{" "}

                      {task[4]}

                    </p>


                    <p>

                      <strong>
                        Actual End:
                      </strong>{" "}

                      {task[5] ||
                        "Not completed"}

                    </p>


                    <p>

                      <strong>
                        Status:
                      </strong>{" "}

                      {task[6]}

                    </p>


                  </div>

                )
              )}


            </div>

          )}

        </section>


      </main>

    </div>

  );

}


export default App;