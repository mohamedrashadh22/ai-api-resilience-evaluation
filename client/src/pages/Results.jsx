import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { getExperiments } from "../services/api";

import {
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip
} from "recharts";


function findMatchedExperiments(experiments, settingKey) {
    const enabledExperiments = experiments.filter(
        (experiment) => experiment.configuration?.[settingKey] === true
    );

    const disabledExperiments = experiments.filter(
        (experiment) => experiment.configuration?.[settingKey] === false
    );

    const usedDisabledIds = new Set();
    const matchedPairs = [];

    enabledExperiments.forEach((enabledExperiment) => {
        const matchingExperiment = disabledExperiments.find(
            (disabledExperiment) => {
                if (usedDisabledIds.has(disabledExperiment.id)) {
                    return false;
                }

                const sameExperimentConditions =
                    enabledExperiment.scenario === disabledExperiment.scenario &&
                    enabledExperiment.prompt === disabledExperiment.prompt &&
                    enabledExperiment.delayMs === disabledExperiment.delayMs &&
                    enabledExperiment.requestCount === disabledExperiment.requestCount;

                const enabledConfig = enabledExperiment.configuration;
                const disabledConfig = disabledExperiment.configuration;

                const sameOtherSettings = Object.keys(enabledConfig)
                    .filter((key) => key !== settingKey)
                    .every(
                        (key) => enabledConfig[key] === disabledConfig[key]
                    );

                return sameExperimentConditions && sameOtherSettings;
            }
        );

        if (matchingExperiment) {
            usedDisabledIds.add(matchingExperiment.id);

            matchedPairs.push({
                enabled: enabledExperiment,
                disabled: matchingExperiment
            });
        }
    });

    return matchedPairs;
}


function Results() {
    const { addToast } = useOutletContext();
    const [experiments, setExperiments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [selectedScenario, setSelectedScenario] = useState("all");
    const [selectedExperiment, setSelectedExperiment] = useState(null);

    useEffect(() => {
        async function fetchExperiments() {
            try {
                const result = await getExperiments();

                if (!result.ok || !result.body?.success) {
                    throw new Error("Failed to retrieve experiment results.");
                }

                setExperiments(result.body.experiments || []);
            } catch (error) {
                console.error("Results loading failed:", error);
                setError("Unable to load experiment results.");
                addToast("error", "Results unavailable", "Unable to load experiment results.");
            } finally {
                setLoading(false);
            }
        }

        fetchExperiments();
    }, []);

    const filteredExperiments = selectedScenario === "all"
        ? experiments
        : experiments.filter(
            (experiment) => experiment.scenario === selectedScenario
    );

    const timeoutComparison = findMatchedExperiments(
        filteredExperiments,
        "ENABLE_TIMEOUT"
    );

    const timeoutMetrics = timeoutComparison.length
        ? {
            enabledSuccessRate:
                timeoutComparison.reduce(
                    (total, pair) => total + pair.enabled.metrics.successRate,
                    0
                ) / timeoutComparison.length,

            disabledSuccessRate:
                timeoutComparison.reduce(
                    (total, pair) => total + pair.disabled.metrics.successRate,
                    0
                ) / timeoutComparison.length,

            enabledResponseTime:
                timeoutComparison.reduce(
                    (total, pair) =>
                        total + pair.enabled.metrics.averageResponseTimeMs,
                    0
                ) / timeoutComparison.length,

            disabledResponseTime:
                timeoutComparison.reduce(
                    (total, pair) =>
                        total + pair.disabled.metrics.averageResponseTimeMs,
                    0
                ) / timeoutComparison.length
        }
        : null;

    
    const retryComparison = findMatchedExperiments(
        filteredExperiments,
        "ENABLE_RETRIES"
    );

    const retryMetrics = retryComparison.length
        ? {
            enabledSuccessRate:
                retryComparison.reduce(
                    (total, pair) => total + pair.enabled.metrics.successRate,
                    0
                ) / retryComparison.length,

            disabledSuccessRate:
                retryComparison.reduce(
                    (total, pair) => total + pair.disabled.metrics.successRate,
                    0
                ) / retryComparison.length,

            enabledFailureRate:
                retryComparison.reduce(
                    (total, pair) => total + pair.enabled.metrics.failureRate,
                    0
                ) / retryComparison.length,

            disabledFailureRate:
                retryComparison.reduce(
                    (total, pair) => total + pair.disabled.metrics.failureRate,
                    0
                ) / retryComparison.length,

            enabledResponseTime:
                retryComparison.reduce(
                    (total, pair) =>
                        total + pair.enabled.metrics.averageResponseTimeMs,
                    0
                ) / retryComparison.length,

            disabledResponseTime:
                retryComparison.reduce(
                    (total, pair) =>
                        total + pair.disabled.metrics.averageResponseTimeMs,
                    0
                ) / retryComparison.length,

            enabledAttempts:
                retryComparison.reduce(
                    (total, pair) =>
                        total + pair.enabled.metrics.averageAttemptsPerRequest,
                    0
                ) / retryComparison.length,

            disabledAttempts:
                retryComparison.reduce(
                    (total, pair) =>
                        total + pair.disabled.metrics.averageAttemptsPerRequest,
                    0
                ) / retryComparison.length
        }
        : null;


    if (loading) {
        return <p>Loading experiment results...</p>;
    }

    if (error) {
        return <p>{error}</p>;
    }

    // Calculate overall performance metrics.
    const totalExperiments = filteredExperiments.length;

    const totalRequests = filteredExperiments.reduce(
        (total, experiment) =>
            total + experiment.metrics.totalRequests,
        0
    );

    const averageSuccessRate = totalExperiments
        ? filteredExperiments.reduce(
            (total, experiment) =>
                total + experiment.metrics.successRate,
            0
        ) / totalExperiments
        : 0;

    const averageResponseTime = totalExperiments
        ? filteredExperiments.reduce(
            (total, experiment) =>
                total + experiment.metrics.averageResponseTimeMs,
            0
        ) / totalExperiments
        : 0;

    // Group experiments by scenario.
    const scenarioGroups = filteredExperiments.reduce((groups, experiment) => {
        const scenario = experiment.scenario;

        if (!groups[scenario]) {
            groups[scenario] = {
                scenario,
                experimentCount: 0,
                successRateTotal: 0,
                responseTimeTotal: 0
            };
        }

        groups[scenario].experimentCount++;

        groups[scenario].successRateTotal +=
            experiment.metrics.successRate;

        groups[scenario].responseTimeTotal +=
            experiment.metrics.averageResponseTimeMs;

        return groups;
    }, {});

    // Calculate average metrics for each scenario.
    const scenarioData = Object.values(scenarioGroups).map((group) => ({
        scenario: group.scenario,
        successRate: Number(
            (group.successRateTotal / group.experimentCount).toFixed(2)
        ),
        averageResponseTime: Number(
            (group.responseTimeTotal / group.experimentCount).toFixed(2)
        ),
        experimentCount: group.experimentCount
    }));

    const selectedRequests = selectedExperiment?.requests || [];

    const circuitStateHistory = selectedExperiment?.circuitStateHistory || [];

    const successfulRequests = selectedRequests.filter(
        (request) => request.success
    ).length;

    const failedRequests = selectedRequests.filter(
        (request) => !request.success
    ).length;

    const averageRequestResponseTime = selectedRequests.length
        ? selectedRequests.reduce(
            (total, request) => total + request.durationMs,
            0
        ) / selectedRequests.length
        : 0;
    
    const requestSuccessRate = selectedRequests.length
        ? (successfulRequests / selectedRequests.length) * 100
        : 0;

    const metrics = [
        {
            title: "Total Experiments",
            value: totalExperiments,
            unit: ""
        },
        {
            title: "Total Requests",
            value: totalRequests,
            unit: ""
        },
        {
            title: "Average Success Rate",
            value: averageSuccessRate.toFixed(2),
            unit: "%"
        },
        {
            title: "Average Response Time",
            value: averageResponseTime.toFixed(2),
            unit: " ms"
        }
    ];

    return (
        <div className="results-page container">
            <h1>Results & Analysis</h1>

            <p>
                Analyse experimental results and compare resilience
                performance.
            </p>

            <div className="scenario-filter">
            <label htmlFor="scenario-filter">Filter by scenario:</label>

            <select
                id="scenario-filter"
                value={selectedScenario}
                onChange={(event) => setSelectedScenario(event.target.value)}
            >
                <option value="all">All Scenarios</option>
                <option value="normal">Normal</option>
                <option value="error">Error</option>
                <option value="delay">Delay</option>
            </select>
        </div>

            {/* Performance Overview */}
            <section className="results-overview">
                <h2>Performance Overview</h2>

                <div className="results-metrics-grid">
                    {metrics.map((metric) => (
                        <div className="results-metric-card" key={metric.title}>
                            <h3>{metric.title}</h3>
                            <p>
                                {metric.value}{metric.unit}
                            </p>
                        </div>
                    ))}
                </div>
            </section>

            {/* Scenario Comparison */}
            <section className="scenario-analysis">
                <h2>Scenario Comparison</h2>

                {scenarioData.length === 0 ? (
                    <p>Run experiments to generate comparison charts.</p>
                ) : (
                    <div className="results-charts-grid">

                        {/* Success Rate Chart */}
                        <div className="results-chart-card">
                            <h3>Success Rate by Scenario</h3>

                            <ResponsiveContainer width="100%" height={300}>
                                <BarChart data={scenarioData}>
                                    <CartesianGrid strokeDasharray="3 3" />

                                    <XAxis dataKey="scenario" />

                                    <YAxis
                                        domain={[0, 100]}
                                        tickFormatter={(value) => `${value}%`}
                                    />

                                    <Tooltip
                                        formatter={(value) => [
                                            `${value}%`,
                                            "Success Rate"
                                        ]}
                                    />

                                    <Bar
                                        dataKey="successRate"
                                        name="Success Rate"
                                        fill="#3b82f6"
                                        radius={[5, 5, 0, 0]}
                                    />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>

                        {/* Response Time Chart */}
                        <div className="results-chart-card">
                            <h3>Average Response Time by Scenario</h3>

                            <ResponsiveContainer width="100%" height={300}>
                                <BarChart data={scenarioData}>
                                    <CartesianGrid strokeDasharray="3 3" />

                                    <XAxis dataKey="scenario" />

                                    <YAxis
                                        tickFormatter={(value) => `${value} ms`}
                                    />

                                    <Tooltip
                                        formatter={(value) => [
                                            `${value} ms`,
                                            "Average Response Time"
                                        ]}
                                    />

                                    <Bar
                                        dataKey="averageResponseTime"
                                        name="Average Response Time"
                                        fill="#10b981"
                                        radius={[5, 5, 0, 0]}
                                    />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                )}
            </section>

            {/* Resilience Strategy Analysis */}
            <section className="resilience-analysis">
                <h2>Resilience Strategy Analysis</h2>

                <p>
                    Compare experiment performance across different
                    resilience configurations.
                </p>

                <div className="resilience-analysis-content">
                    <h3>Timeout Strategy Comparison</h3>

                    {timeoutComparison.length === 0 ? (
                        <p>
                            No comparable experiments found. Run two experiments
                            with the same scenario, prompt, delay, request count
                            and other settings, changing only timeout enabled
                            or disabled.
                        </p>
                    ) : (
                        <>
                            <p>
                                Matched experiment pairs: {timeoutComparison.length}
                            </p>

                            <div className="results-metrics-grid">
                                <div className="results-metric-card">
                                    <h3>Success Rate (Enabled)</h3>
                                    <p>{timeoutMetrics.enabledSuccessRate.toFixed(2)}%</p>
                                </div>

                                <div className="results-metric-card">
                                    <h3>Success Rate (Disabled)</h3>
                                    <p>{timeoutMetrics.disabledSuccessRate.toFixed(2)}%</p>
                                </div>

                                <div className="results-metric-card">
                                    <h3>Avg. Response (Enabled)</h3>
                                    <p>{timeoutMetrics.enabledResponseTime.toFixed(2)} ms</p>
                                </div>

                                <div className="results-metric-card">
                                    <h3>Avg. Response (Disabled)</h3>
                                    <p>{timeoutMetrics.disabledResponseTime.toFixed(2)} ms</p>
                                </div>
                            </div>
                        </>
                    )}
                </div>

                <div className="resilience-analysis-content">
                    <h3>Retry Strategy Comparison</h3>

                    {retryComparison.length === 0 ? (
                        <p>
                            No comparable experiments found. Run two experiments
                            with the same scenario, prompt, delay, request count
                            and other settings, changing only retries enabled
                            or disabled.
                        </p>
                    ) : (
                        <>
                            <p>
                                Matched experiment pairs: {retryComparison.length}
                            </p>

                            <div className="results-metrics-grid">
                                <div className="results-metric-card">
                                    <h3>Success Rate (Enabled)</h3>
                                    <p>{retryMetrics.enabledSuccessRate.toFixed(2)}%</p>
                                </div>

                                <div className="results-metric-card">
                                    <h3>Success Rate (Disabled)</h3>
                                    <p>{retryMetrics.disabledSuccessRate.toFixed(2)}%</p>
                                </div>

                                <div className="results-metric-card">
                                    <h3>Failure Rate (Enabled)</h3>
                                    <p>{retryMetrics.enabledFailureRate.toFixed(2)}%</p>
                                </div>

                                <div className="results-metric-card">
                                    <h3>Failure Rate (Disabled)</h3>
                                    <p>{retryMetrics.disabledFailureRate.toFixed(2)}%</p>
                                </div>

                                <div className="results-metric-card">
                                    <h3>Avg. Response (Enabled)</h3>
                                    <p>{retryMetrics.enabledResponseTime.toFixed(2)} ms</p>
                                </div>

                                <div className="results-metric-card">
                                    <h3>Avg. Response (Disabled)</h3>
                                    <p>{retryMetrics.disabledResponseTime.toFixed(2)} ms</p>
                                </div>

                                <div className="results-metric-card">
                                    <h3>Avg. Attempts (Enabled)</h3>
                                    <p>{retryMetrics.enabledAttempts.toFixed(2)}</p>
                                </div>

                                <div className="results-metric-card">
                                    <h3>Avg. Attempts (Disabled)</h3>
                                    <p>{retryMetrics.disabledAttempts.toFixed(2)}</p>
                                </div>
                            </div>
                        </>
                    )}
                </div>

            </section>


            {/* Experiment Records */}
            <section className="experiment-records">
                <h2>Experiment Records</h2>

                {filteredExperiments.length === 0 ? (
                    <p>No experiment results available yet.</p>
                ) : (
                    <div className="experiment-table-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>Scenario</th>
                                    <th>Requests</th>
                                    <th>Timeout</th>
                                    <th>Retries</th>
                                    <th>Circuit Breaker</th>
                                    <th>Timeout (ms)</th>
                                    <th>Max Retries</th>
                                    <th>Retry Delay (ms)</th>
                                    <th>Circuit Failure Threshold</th>
                                    <th>Success Rate</th>
                                    <th>Failure Rate</th>
                                    <th>Avg. Response</th>
                                    <th>Min. Response</th>
                                    <th>Max. Response</th>
                                    <th>Avg. Attempts</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>

                            <tbody>
                                {filteredExperiments.map((experiment) => (
                                    <tr key={experiment.id}>
                                        <td>{experiment.scenario}</td>

                                        <td>{experiment.metrics.totalRequests}</td>

                                        <td>
                                            {experiment.configuration.ENABLE_TIMEOUT
                                                ? "Enabled"
                                                : "Disabled"}
                                        </td>

                                        <td>
                                            {experiment.configuration.ENABLE_RETRIES
                                                ? "Enabled"
                                                : "Disabled"}
                                        </td>

                                        <td>
                                            {experiment.configuration.ENABLE_CIRCUIT_BREAKER
                                                ? "Enabled"
                                                : "Disabled"}
                                        </td>

                                        <td>{experiment.configuration.MODEL_SERVICE_TIMEOUT_MS} ms</td>

                                        <td>{experiment.configuration.MAX_MODEL_RETRIES}</td>

                                        <td>{experiment.configuration.RETRY_DELAY_MS} ms</td>

                                        <td>{experiment.configuration.CIRCUIT_FAILURE_THRESHOLD}</td>

                                        <td>{experiment.metrics.successRate}%</td>

                                        <td>{experiment.metrics.failureRate}%</td>

                                        <td>
                                            {experiment.metrics.averageResponseTimeMs} ms
                                        </td>

                                        <td>
                                            {experiment.metrics.minimumResponseTimeMs} ms
                                        </td>

                                        <td>
                                            {experiment.metrics.maximumResponseTimeMs} ms
                                        </td>

                                        <td>
                                            {experiment.metrics.averageAttemptsPerRequest}
                                        </td>

                                        <td>
                                            <button
                                                type="button"
                                                className="button-1"
                                                onClick={() => setSelectedExperiment(experiment)}
                                            >
                                                View Requests
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>

            {/* Request-Level Analysis */}
            {selectedExperiment && (
                <div
                    className="modal-overlay"
                    onClick={() => setSelectedExperiment(null)}
                >
                    <div
                        className="request-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="request-modal-title"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="request-modal-header">
                            <div>
                                <h2 id="request-modal-title">
                                    Request-Level Analysis
                                </h2>
                                <p>
                                    Scenario: {selectedExperiment.scenario}
                                </p>
                            </div>

                            <button
                                type="button"
                                className="modal-close-button"
                                onClick={() => setSelectedExperiment(null)}
                                aria-label="Close modal"
                            >
                                &times;
                            </button>
                        </div>

                        <div className="request-modal-info">
                            <p>
                                <strong>Experiment ID:</strong>{" "}
                                {selectedExperiment.id}
                            </p>

                            <p>
                                <strong>Total Requests:</strong>{" "}
                                {selectedExperiment.metrics.totalRequests}
                            </p>

                            <p>
                                <strong>Total Experiment Duration:</strong>{" "}
                                {selectedExperiment.metrics.totalDurationMs ?? "N/A"} ms
                            </p>
                        </div>

                        <div className="request-summary-grid">
                            <div className="request-summary-card">
                                <h3>Total Requests</h3>
                                <p>{selectedRequests.length}</p>
                            </div>

                            <div className="request-summary-card">
                                <h3>Successful Requests</h3>
                                <p className="success-text">{successfulRequests}</p>
                            </div>

                            <div className="request-summary-card">
                                <h3>Failed Requests</h3>
                                <p className="failure-text">{failedRequests}</p>
                            </div>

                            <div className="request-summary-card">
                                <h3>Average Response Time</h3>
                                <p>{averageRequestResponseTime.toFixed(2)} ms</p>
                            </div>

                            <div className="request-summary-card">
                                <h3>Success Rate</h3>
                                <p>{requestSuccessRate.toFixed(2)}%</p>
                            </div>
                        </div>

                        {selectedRequests.length > 0 && (
                            <div className="circuit-timeline-section">
                                <h3>Circuit Breaker State Timeline</h3>

                                <p className="timeline-description">
                                    Circuit breaker state recorded for each request.
                                </p>

                                <div className="circuit-timeline">
                                    {selectedRequests.flatMap((request) => {
                                        const timelineEntries = [];

                                        // Insert the HALF_OPEN event immediately before
                                        // the final recovery probe.
                                        if (
                                            request.requestNumber === selectedRequests.length
                                        ) {
                                            circuitStateHistory
                                                .filter((event) => event.to === "HALF_OPEN")
                                                .forEach((event, index) => {
                                                    timelineEntries.push(
                                                        <div
                                                            key={`recovery-event-${index}`}
                                                            className="timeline-item"
                                                        >
                                                            <span className="timeline-request">
                                                                Recovery Event
                                                            </span>

                                                            <span className="timeline-dot half_open" />

                                                            <span className="circuit-badge half_open">
                                                                {event.to}
                                                            </span>

                                                            <span className="timeline-status">
                                                                Recovery probe ready
                                                            </span>
                                                        </div>
                                                    );
                                                });
                                        }

                                        // Add the individual request.
                                        timelineEntries.push(
                                            <div
                                                key={`request-${request.requestNumber}`}
                                                className="timeline-item"
                                            >
                                                <span className="timeline-request">
                                                    Request {request.requestNumber}
                                                </span>

                                                <span
                                                    className={`timeline-dot ${
                                                        (request.circuitStateAfter || "unknown").toLowerCase()
                                                    }`}
                                                />

                                                <span
                                                    className={`circuit-badge ${
                                                        (request.circuitStateBefore || "N/A").toLowerCase()
                                                    }`}
                                                >
                                                    {request.circuitStateBefore || "N/A"}
                                                </span>

                                                <span className="transition-arrow">
                                                    →
                                                </span>

                                                <span
                                                    className={`circuit-badge ${
                                                        (request.circuitStateAfter || "unknown").toLowerCase()
                                                    }`}
                                                >
                                                    {request.circuitStateAfter || "unknown"}
                                                </span>

                                                <span className="timeline-status">
                                                    HTTP {request.statusCode}
                                                </span>
                                            </div>
                                        );

                                        return timelineEntries;
                                    })}
                                </div>
                            </div>
                        )}

                        <div className="request-modal-body">
                            {!selectedExperiment.requests ||
                            selectedExperiment.requests.length === 0 ? (
                                <p>No individual request records available.</p>
                            ) : (
                                <div className="experiment-table-container">
                                    <table>
                                        <thead>
                                            <tr>
                                                <th>Request #</th>
                                                <th>Status Code</th>
                                                <th>Result</th>
                                                <th>Response Time</th>
                                                <th>Attempts</th>
                                                <th>Circuit State</th>
                                            </tr>
                                        </thead>

                                        <tbody>
                                            {selectedExperiment.requests.map((request) => (
                                                <tr key={request.id}>
                                                    <td>{request.requestNumber}</td>
                                                    <td>{request.statusCode}</td>
                                                    <td>
                                                        <span className={`status-badge ${request.success ? "success" : "failed"}`}>
                                                            {request.success ? "Success" : "Failed"}
                                                        </span>
                                                    </td>
                                                    <td>{request.durationMs} ms</td>
                                                    <td>{request.attempts}</td>
                                                    <td>
                                                        <span className={`circuit-badge ${(request.circuitState || "N/A").toLowerCase()}`}>
                                                            {request.circuitState || "N/A"}
                                                        </span>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>

                        <div className="request-modal-footer">
                            <button
                                type="button"
                                onClick={() => setSelectedExperiment(null)}
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Results;