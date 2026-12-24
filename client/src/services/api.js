const API_BASE_URL = "/api";

// Reusable HTTP request header
async function apiRequest(endpoint, options = {}) {

    const response = await fetch(`${API_BASE_URL}${endpoint}`, options);

    const responseText = await response.text();

    let body;

    try {
        body = responseText ? JSON.parse(responseText) : null;
    } catch {
        body = responseText;
    }

    return {
        status: response.status,
        ok: response.ok,
        body
    }

}

// Helper for JSON requests
function jsonRequest(method, data) {
    return {
        method,
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(data)
    };
}

// Generation
export function generateResponse(data) {
    return apiRequest("/generate", jsonRequest("POST", data));
}

// Configuration
export function getConfig() {
    return apiRequest("/config");
}

export function updateConfig(config) {
    return apiRequest("/config", jsonRequest("PUT", config));
}

// Experiments
export function getExperiments() {
    return apiRequest("/experiments");
}

export function runExperiment(experimentData) {
    return apiRequest("/experiments/run", jsonRequest("POST", experimentData));
}

export function getCircuitBreakerStatus() {
    return apiRequest("/circuit-breaker");
}