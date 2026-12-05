
import { useEffect, useMemo, useState } from "react";
import axios from "axios";

import {
  Activity, AlertTriangle, CheckCircle2, Clock3,
  Database, RefreshCw, Server, ShieldCheck,
  XCircle, Zap, Play, X, Search, Bug,
  FileSearch, Lightbulb, ShieldAlert, History,
  Stethoscope, FileCheck
} from "lucide-react";

import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer,
  Tooltip, XAxis, YAxis
} from "recharts";

import "./App.css";

const API_URL = "http://127.0.0.1:8000";

const pages = [
  { id: "overview", label: "Overview", icon: Activity },
  { id: "monitoring", label: "API Monitoring", icon: Server },
  { id: "anomalies", label: "Anomaly Detection", icon: AlertTriangle },
  { id: "history", label: "Monitoring History", icon: History },
  { id: "diagnosis", label: "Auto Diagnosis", icon: Stethoscope },
  { id: "contracts", label: "Contract Validation", icon: FileCheck }
];

function calculateRisk(record) {
  let score = 0;

  if (record.http_status === "TIMEOUT" || record.http_status === "ERROR") {
    score += 45;
  } else if (record.status_code >= 500) {
    score += 40;
  } else if (record.status_code >= 400) {
    score += 25;
  }

  if (record.contract_valid === false) score += 25;
  if (record.anomaly === true) score += 20;

  if (record.response_time_ms != null && record.response_time_ms > 3000) {
    score += 10;
  }

  return Math.min(score, 100);
}

function getRiskLevel(score) {
  if (score >= 70) return "HIGH";
  if (score >= 35) return "MEDIUM";
  return "LOW";
}

function getStatusClass(status) {
  if (status === "SUCCESS") return "status-success";
  if (status === "FAILED") return "status-failed";
  return "status-warning";
}

function getRiskClass(score) {
  if (score >= 70) return "risk-high";
  if (score >= 35) return "risk-medium";
  return "risk-low";
}

function RecordsTable({ records, onInspect, emptyMessage }) {
  if (records.length === 0) {
    return <div className="empty-state">{emptyMessage}</div>;
  }

  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>Endpoint</th>
            <th>HTTP Status</th>
            <th>Response Time</th>
            <th>Contract</th>
            <th>Anomaly</th>
            <th>Risk Score</th>
            <th>Checked At</th>
            <th>Details</th>
          </tr>
        </thead>

        <tbody>
          {records.map(record => {
            const riskScore = calculateRisk(record);

            return (
              <tr key={record.id} className="clickable-row">
                <td className="endpoint-cell">{record.endpoint}</td>

                <td>
                  <span className={`status-badge ${getStatusClass(record.http_status)}`}>
                    {record.http_status}
                  </span>
                </td>

                <td>
                  {record.response_time_ms != null
                    ? `${record.response_time_ms.toFixed(2)} ms`
                    : "N/A"}
                </td>

                <td>
                  {record.contract_valid === true ? (
                    <span className="contract-valid">
                      <CheckCircle2 size={14} /> Valid
                    </span>
                  ) : record.contract_valid === false ? (
                    <span className="contract-invalid">
                      <XCircle size={14} /> Invalid
                    </span>
                  ) : (
                    <span className="muted-text">N/A</span>
                  )}
                </td>

                <td>
                  {record.anomaly === true ? (
                    <span className="anomaly-yes">
                      <AlertTriangle size={14} /> Detected
                    </span>
                  ) : record.anomaly === false ? (
                    <span className="contract-valid">
                      <CheckCircle2 size={14} /> Normal
                    </span>
                  ) : (
                    <span className="muted-text">N/A</span>
                  )}
                </td>

                <td>
                  <span className={`risk-badge ${getRiskClass(riskScore)}`}>
                    {riskScore}/100
                    <small>{getRiskLevel(riskScore)}</small>
                  </span>
                </td>

                <td className="time-cell">
                  {new Date(record.checked_at).toLocaleString()}
                </td>

                <td>
                  <button
                    className="diagnosis-open-label"
                    onClick={() => onInspect(record.id)}
                  >
                    <Search size={14} /> Inspect
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function App() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  const [selectedDiagnosis, setSelectedDiagnosis] = useState(null);
  const [diagnosisLoading, setDiagnosisLoading] = useState(false);
  const [diagnosisError, setDiagnosisError] = useState("");

  const [activePage, setActivePage] = useState("overview");
  const [activeFilter, setActiveFilter] = useState("ALL");

  const currentPage = pages.find(page => page.id === activePage);

  // Manual refresh can show loading; automatic refresh stays in background.
  const fetchHistory = async (showLoading = false) => {
    try {
      if (showLoading) {
        setLoading(true);
      }

      const response = await axios.get(
        `${API_URL}/monitoring/history?limit=100`
      );

      setRecords(response.data.records || []);
      setLastUpdated(new Date());
      setError("");
    } catch {
      setError(
        "Unable to connect to ContractWatch backend. Check whether FastAPI is running."
      );
    } finally {
      setLoading(false);
    }
  };

  const openDiagnosis = async (recordId) => {
    setDiagnosisLoading(true);
    setDiagnosisError("");
    setSelectedDiagnosis(null);

    try {
      const response = await axios.get(
        `${API_URL}/monitoring/history/${recordId}/diagnosis`
      );
      setSelectedDiagnosis(response.data);
    } catch (err) {
      setDiagnosisError(
        err.response?.data?.detail || "Unable to load diagnosis details."
      );
    } finally {
      setDiagnosisLoading(false);
    }
  };

  const runMonitoring = async () => {
    if (running) return;

    setRunning(true);
    setMessage("");
    setError("");

    try {
      const response = await axios.post(
        `${API_URL}/monitoring/run`,
        {},
        { timeout: 60000 }
      );

      setMessage(
        `Monitoring completed! ${response.data.total_checked} endpoints checked successfully.`
      );

      await fetchHistory();
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Monitoring failed. Check the backend terminal."
      );
    } finally {
      setRunning(false);
    }
  };

  useEffect(() => {
    fetchHistory();

    const interval = setInterval(fetchHistory, 5000);
    return () => clearInterval(interval);
  }, []);

  const stats = useMemo(() => {
    const total = records.length;

    const failed = records.filter(
      item => ["FAILED", "TIMEOUT", "ERROR"].includes(item.http_status)
    ).length;

    const anomalies = records.filter(item => item.anomaly === true).length;

    const validContracts = records.filter(
      item => item.contract_valid === true
    ).length;

    const averageResponse = total
      ? records.reduce(
          (sum, item) => sum + (item.response_time_ms || 0),
          0
        ) / total
      : 0;

    const highRisk = records.filter(
      item => calculateRisk(item) >= 70
    ).length;

    return {
      total,
      failed,
      anomalies,
      validContracts,
      averageResponse,
      highRisk
    };
  }, [records]);

  const filteredRecords = useMemo(() => {
    switch (activeFilter) {
      case "FAILED":
        return records.filter(item =>
          ["FAILED", "TIMEOUT", "ERROR"].includes(item.http_status)
        );
      case "SUCCESS":
        return records.filter(item => item.http_status === "SUCCESS");
      case "ANOMALIES":
        return records.filter(item => item.anomaly === true);
      default:
        return records;
    }
  }, [records, activeFilter]);

  const chartData = useMemo(() => {
    return [...records].reverse().map(item => ({
      time: new Date(item.checked_at).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit"
      }),
      responseTime: item.response_time_ms || 0,
      endpoint: item.endpoint
    }));
  }, [records]);

  const anomalyRecords = records.filter(item => item.anomaly === true);

  const contractRecords = records.filter(
    item => item.contract_valid === true || item.contract_valid === false
  );

  const invalidContracts = records.filter(
    item => item.contract_valid === false
  );

  const pageDescription = {
    overview: "Monitor API health, performance and contract anomalies.",
    monitoring: "Run checks and monitor the status of your API endpoints.",
    anomalies: "Review unusual response behaviour detected during monitoring.",
    history: "Explore previously stored API monitoring records.",
    diagnosis: "Inspect API failures and view debugging recommendations.",
    contracts: "Review API response contract validation results."
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">
            <ShieldCheck size={25} />
          </div>
          <div>
            <h2>ContractWatch</h2>
            <span>API INTELLIGENCE</span>
          </div>
        </div>

        <div className="sidebar-label">WORKSPACE</div>

        {pages.map(page => {
          const Icon = page.icon;

          return (
            <button
              key={page.id}
              className={`nav-item ${activePage === page.id ? "active" : ""}`}
              onClick={() => {
                setActivePage(page.id);
                setMessage("");
                setDiagnosisError("");
              }}
            >
              <Icon size={18} />
              <span>{page.label}</span>
            </button>
          );
        })}

        <div className="sidebar-bottom">
          <div className="system-status">
            <span className="online-dot"></span>
            Backend connection
            <strong>{error ? "Check connection" : "Connected"}</strong>
          </div>
          <p>ContractWatch v1.0.0</p>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <div className="breadcrumb">
              Workspace / {currentPage?.label}
            </div>
            <h1>{currentPage?.label}</h1>
            <p className="page-description">
              {pageDescription[activePage]}
            </p>
          </div>

          <div className="header-actions">
            <button
              className="refresh-button"
              onClick={() => fetchHistory(true)}
              disabled={loading || running}
            >
              <RefreshCw
                size={16}
                className={loading ? "diagnosis-spinner" : ""}
              />
              {loading ? "Refreshing..." : "Refresh"}
            </button>

            <button
              className="run-button"
              onClick={runMonitoring}
              disabled={running}
            >
              <Play size={16} />
              {running ? "Monitoring..." : "Run Monitoring"}
            </button>
          </div>
        </header>

        {error && (
          <div className="error-banner">
            <XCircle size={18} />
            {error}
          </div>
        )}

        {message && (
          <div className="success-banner">
            <CheckCircle2 size={18} />
            {message}
          </div>
        )}

        {activePage === "overview" && (
          <>
            <section className="overview-heading">
              <div>
                <h2>System Overview</h2>
                <p>Latest monitoring information from your database</p>
              </div>
              <div className="live-indicator">
                <span className="online-dot"></span>
                AUTO REFRESH · 5 SEC
              </div>
            </section>

            <section className="stats-grid">
              <div className="stat-card">
                <div className="stat-top">
                  <span>Total API Checks</span>
                  <div className="stat-icon blue"><Activity size={19} /></div>
                </div>
                <h2>{stats.total}</h2>
                <p>Stored monitoring records</p>
              </div>

              <div className="stat-card">
                <div className="stat-top">
                  <span>Failed Requests</span>
                  <div className="stat-icon red"><XCircle size={19} /></div>
                </div>
                <h2>{stats.failed}</h2>
                <p>HTTP failures and timeouts</p>
              </div>

              <div className="stat-card">
                <div className="stat-top">
                  <span>Detected Anomalies</span>
                  <div className="stat-icon orange"><AlertTriangle size={19} /></div>
                </div>
                <h2>{stats.anomalies}</h2>
                <p>Unusual API behaviour</p>
              </div>

              <div className="stat-card">
                <div className="stat-top">
                  <span>Average Response</span>
                  <div className="stat-icon purple"><Zap size={19} /></div>
                </div>
                <h2>{stats.averageResponse.toFixed(0)}<small> ms</small></h2>
                <p>Across displayed records</p>
              </div>

              <div className="stat-card">
                <div className="stat-top">
                  <span>High Risk APIs</span>
                  <div className="stat-icon red"><ShieldAlert size={19} /></div>
                </div>
                <h2>{stats.highRisk}</h2>
                <p>Risk score 70 and above</p>
              </div>
            </section>

            <section className="content-grid">
              <div className="panel chart-panel">
                <div className="panel-heading">
                  <div>
                    <h3>API Response Performance</h3>
                    <p>Response time across monitoring checks</p>
                  </div>
                  <span className="chart-label">
                    <span className="chart-dot"></span>
                    Response time
                  </span>
                </div>

                {chartData.length > 0 ? (
                  <div className="chart-container">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={chartData}>
                        <defs>
                          <linearGradient
                            id="responseGradient"
                            x1="0" y1="0" x2="0" y2="1"
                          >
                            <stop offset="0%" stopColor="#6688ff" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="#6688ff" stopOpacity={0} />
                          </linearGradient>
                        </defs>

                        <CartesianGrid strokeDasharray="3 3" stroke="#273044" />
                        <XAxis dataKey="time" stroke="#8792a8" tick={{ fontSize: 11 }} />
                        <YAxis stroke="#8792a8" tick={{ fontSize: 11 }} />

                        <Tooltip
                          contentStyle={{
                            background: "#151d2e",
                            border: "1px solid #34405a",
                            borderRadius: "10px",
                            color: "#ffffff"
                          }}
                        />

                        <Area
                          type="monotone"
                          dataKey="responseTime"
                          stroke="#6688ff"
                          strokeWidth={2}
                          fill="url(#responseGradient)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="empty-state">
                    No monitoring history available yet.
                  </div>
                )}
              </div>

              <div className="panel health-panel">
                <div className="panel-heading">
                  <div>
                    <h3>Monitoring Summary</h3>
                    <p>Database statistics</p>
                  </div>
                  <Database size={19} />
                </div>

                <div className="health-row">
                  <span>Database records</span>
                  <strong>{stats.total}</strong>
                </div>
                <div className="health-row">
                  <span>Valid contracts</span>
                  <strong className="green-text">{stats.validContracts}</strong>
                </div>
                <div className="health-row">
                  <span>Failed requests</span>
                  <strong className="red-text">{stats.failed}</strong>
                </div>
                <div className="health-row">
                  <span>Anomalies</span>
                  <strong className="orange-text">{stats.anomalies}</strong>
                </div>
                <div className="health-row">
                  <span>High risk APIs</span>
                  <strong className="red-text">{stats.highRisk}</strong>
                </div>

                <div className="last-updated">
                  <Clock3 size={14} />
                  Last updated: {lastUpdated ? lastUpdated.toLocaleTimeString() : "Waiting..."}
                </div>
              </div>
            </section>

            <section className="panel table-panel">
              <div className="panel-heading">
                <div>
                  <h3>Recent API Monitoring Activity</h3>
                  <p>Latest records from your monitoring database</p>
                </div>
                <span className="record-count">
                  {records.length} RECORDS
                </span>
              </div>

              {loading ? (
                <div className="empty-state">Loading monitoring records...</div>
              ) : (
                <RecordsTable
                  records={records.slice(0, 10)}
                  onInspect={openDiagnosis}
                  emptyMessage="No monitoring history available yet."
                />
              )}
            </section>
          </>
        )}

        {activePage === "monitoring" && (
          <section className="panel table-panel">
            <div className="panel-heading">
              <div>
                <h3>API Monitoring</h3>
                <p>Run a monitoring check to collect the latest API results.</p>
              </div>
              <span className="record-count">{records.length} RECORDS</span>
            </div>

            <div className="health-row">
              <span>Total checks</span><strong>{stats.total}</strong>
            </div>
            <div className="health-row">
              <span>Successful checks</span>
              <strong className="green-text">{records.filter(r => r.http_status === "SUCCESS").length}</strong>
            </div>
            <div className="health-row">
              <span>Failed checks</span>
              <strong className="red-text">{stats.failed}</strong>
            </div>

            <div className="header-actions" style={{ margin: "20px 0" }}>
              <button className="run-button" onClick={runMonitoring} disabled={running}>
                <Play size={16} />
                {running ? "Monitoring..." : "Start API Check"}
              </button>
            </div>

            {loading ? (
              <div className="empty-state">Loading monitoring records...</div>
            ) : (
              <RecordsTable
                records={records}
                onInspect={openDiagnosis}
                emptyMessage="No API monitoring records found."
              />
            )}
          </section>
        )}

        {activePage === "anomalies" && (
          <section className="panel table-panel">
            <div className="panel-heading">
              <div>
                <h3>Detected Anomalies</h3>
                <p>API records marked as unusual by the monitoring checks.</p>
              </div>
              <span className="record-count">
                {anomalyRecords.length} DETECTED
              </span>
            </div>

            <div className="health-row">
              <span>Total anomalies</span>
              <strong className="orange-text">{anomalyRecords.length}</strong>
            </div>

            {loading ? (
              <div className="empty-state">Loading anomaly records...</div>
            ) : (
              <RecordsTable
                records={anomalyRecords}
                onInspect={openDiagnosis}
                emptyMessage="No anomalies detected in the available records."
              />
            )}
          </section>
        )}

        {activePage === "history" && (
          <section className="panel table-panel">
            <div className="panel-heading">
              <div>
                <h3>Monitoring History</h3>
                <p>Filter and inspect saved API monitoring records.</p>
              </div>
              <span className="record-count">
                {filteredRecords.length} / {records.length} RECORDS
              </span>
            </div>

            <div className="history-filters">
              {[
                { label: "All", value: "ALL" },
                { label: "Failed", value: "FAILED" },
                { label: "Successful", value: "SUCCESS" },
                { label: "Anomalies", value: "ANOMALIES" }
              ].map(filter => (
                <button
                  key={filter.value}
                  className={`history-filter-button ${
                    activeFilter === filter.value ? "active" : ""
                  }`}
                  onClick={() => setActiveFilter(filter.value)}
                >
                  {filter.label}
                </button>
              ))}
            </div>

            {loading ? (
              <div className="empty-state">Loading history...</div>
            ) : (
              <RecordsTable
                records={filteredRecords}
                onInspect={openDiagnosis}
                emptyMessage="No records match this filter."
              />
            )}
          </section>
        )}

        {activePage === "diagnosis" && (
          <section className="panel table-panel">
            <div className="panel-heading">
              <div>
                <h3>Auto Diagnosis</h3>
                <p>Select an API record to inspect its failure analysis and recommendations.</p>
              </div>
              <span className="record-count">{records.length} RECORDS</span>
            </div>

            <div className="health-row">
              <span>Failed requests</span>
              <strong className="red-text">{stats.failed}</strong>
            </div>
            <div className="health-row">
              <span>High risk APIs</span>
              <strong className="red-text">{stats.highRisk}</strong>
            </div>

            {loading ? (
              <div className="empty-state">Loading diagnosis records...</div>
            ) : (
              <RecordsTable
                records={records}
                onInspect={openDiagnosis}
                emptyMessage="No records available for diagnosis."
              />
            )}
          </section>
        )}

        {activePage === "contracts" && (
          <section className="panel table-panel">
            <div className="panel-heading">
              <div>
                <h3>Contract Validation</h3>
                <p>Review whether API responses match the expected response structure.</p>
              </div>
              <span className="record-count">
                {contractRecords.length} CHECKED
              </span>
            </div>

            <div className="health-row">
              <span>Valid contracts</span>
              <strong className="green-text">{stats.validContracts}</strong>
            </div>
            <div className="health-row">
              <span>Invalid contracts</span>
              <strong className="red-text">{invalidContracts.length}</strong>
            </div>

            <div className="panel-heading" style={{ marginTop: "24px" }}>
              <div>
                <h3>Contract Check Results</h3>
                <p>Inspect the records with their contract validation status.</p>
              </div>
            </div>

            {loading ? (
              <div className="empty-state">Loading contract results...</div>
            ) : (
              <RecordsTable
                records={contractRecords}
                onInspect={openDiagnosis}
                emptyMessage="No contract validation results available."
              />
            )}
          </section>
        )}

        {diagnosisLoading && (
          <div className="diagnosis-overlay">
            <div className="diagnosis-modal">
              <RefreshCw className="diagnosis-spinner" size={24} />
              <p>Loading diagnosis details...</p>
            </div>
          </div>
        )}

        {diagnosisError && (
          <div className="error-banner">
            <XCircle size={18} />
            {diagnosisError}
            <button onClick={() => setDiagnosisError("")}>Close</button>
          </div>
        )}

        {selectedDiagnosis && (
          <div
            className="diagnosis-overlay"
            onClick={() => setSelectedDiagnosis(null)}
          >
            <div
              className="diagnosis-modal"
              onClick={event => event.stopPropagation()}
            >
              <div className="diagnosis-header">
                <div>
                  <span className="diagnosis-eyebrow">
                    CONTRACTWATCH INTELLIGENCE
                  </span>
                  <h2>API Diagnosis Details</h2>
                  <p>{selectedDiagnosis.endpoint}</p>
                </div>

                <button
                  className="diagnosis-close"
                  onClick={() => setSelectedDiagnosis(null)}
                  aria-label="Close diagnosis"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="diagnosis-metrics">
                <div>
                  <span>HTTP Status</span>
                  <strong>{selectedDiagnosis.status_code ?? "N/A"}</strong>
                </div>
                <div>
                  <span>Response Time</span>
                  <strong>
                    {selectedDiagnosis.response_time_ms != null
                      ? `${selectedDiagnosis.response_time_ms.toFixed(2)} ms`
                      : "N/A"}
                  </strong>
                </div>
                <div>
                  <span>Anomaly</span>
                  <strong className={selectedDiagnosis.anomaly ? "red-text" : "green-text"}>
                    {selectedDiagnosis.anomaly ? "Detected" : "Normal"}
                  </strong>
                </div>
                <div>
                  <span>Risk Score</span>
                  <strong>{calculateRisk(selectedDiagnosis)}/100</strong>
                </div>
              </div>

              <div className="diagnosis-section">
                <h3><Bug size={18} /> Failure Analysis</h3>

                {selectedDiagnosis.failure_reason?.length > 0 ? (
                  selectedDiagnosis.failure_reason.map((reason, index) => (
                    <div className="diagnosis-item" key={index}>
                      <AlertTriangle size={16} />
                      <span>{reason}</span>
                    </div>
                  ))
                ) : (
                  <div className="diagnosis-item">
                    <CheckCircle2 size={16} />
                    <span>No major issue detected.</span>
                  </div>
                )}

                {selectedDiagnosis.error && (
                  <div className="diagnosis-item">
                    <XCircle size={16} />
                    <span>{selectedDiagnosis.error}</span>
                  </div>
                )}
              </div>

              <div className="diagnosis-section">
                <h3><Lightbulb size={18} /> Debugging Recommendations</h3>

                {selectedDiagnosis.debugging_recommendations?.length > 0 ? (
                  selectedDiagnosis.debugging_recommendations.map((item, index) => (
                    <div className="recommendation-item" key={index}>
                      <span className="recommendation-number">{index + 1}</span>
                      <span>{item}</span>
                    </div>
                  ))
                ) : (
                  <p className="muted-text">No recommendations available.</p>
                )}
              </div>

              <div className="diagnosis-section diagnosis-contract">
                <h3><FileSearch size={18} /> Contract Validation</h3>
                <div className="diagnosis-item">
                  {selectedDiagnosis.contract_valid === true ? (
                    <>
                      <CheckCircle2 size={16} />
                      <span>API response contract is valid.</span>
                    </>
                  ) : selectedDiagnosis.contract_valid === false ? (
                    <>
                      <XCircle size={16} />
                      <span>API response contract mismatch detected.</span>
                    </>
                  ) : (
                    <>
                      <AlertTriangle size={16} />
                      <span>Contract validation not available.</span>
                    </>
                  )}
                </div>
              </div>

              <div className="diagnosis-footer">
                <span>Record ID: #{selectedDiagnosis.record_id}</span>
                <span>
                  Checked: {new Date(selectedDiagnosis.checked_at).toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        )}

        <footer className="footer">
          <span>ContractWatch · API Intelligence Platform</span>
          <span>
            <span className="online-dot"></span>
            Monitoring dashboard
          </span>
        </footer>
      </main>
    </div>
  );
}

export default App;
