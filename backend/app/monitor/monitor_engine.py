
import time
import httpx
from datetime import datetime

from backend.app.validator.contract_validator import validate_response
from backend.app.anomaly.anomaly_detector import APIAnomalyDetector
from backend.app.diagnosis.failure_diagnosis import diagnose_failure
from backend.app.database.monitoring_repository import save_monitoring_result


BASE_URL = "http://127.0.0.1:8000"

ENDPOINTS = [
    "/health",
    "/products",
    "/orders",
    "/simulate/server-error",
    "/simulate/slow",
    "/simulate/invalid-response"
]


# Prototype baseline values for each endpoint (milliseconds).
# These will later be replaced with actual database history.
HISTORICAL_DATA = {
    "/health": [850, 1000, 1200],
    "/products": [600, 650, 700],
    "/orders": [600, 650, 700],
    "/simulate/server-error": [600, 650, 700],
    "/simulate/slow": [5500, 5600, 5700],
    "/simulate/invalid-response": [650, 700, 750]
}


detector = APIAnomalyDetector()
detector.train(HISTORICAL_DATA)


def monitor_endpoint(endpoint):

    url = BASE_URL + endpoint
    start_time = time.perf_counter()

    try:
        response = httpx.get(url, timeout=10)

        response_time = round(
            (time.perf_counter() - start_time) * 1000, 2
        )

        try:
            response_data = response.json()
        except ValueError:
            response_data = None

        status_code = response.status_code

        # Validate only successful HTTP responses.
        if response.is_success:
            contract_result = validate_response(
                endpoint, response_data
            )
        else:
            contract_result = {
                "valid": None,
                "issues": []
            }

        # Endpoint-specific anomaly detection.
        anomaly_result = detector.detect(
            endpoint,
            response_time,
            status_code
        )

        # Contract mismatch is also an anomaly.
        if contract_result["valid"] is False:
            anomaly_result["anomaly"] = True
            anomaly_result["message"] = (
                "API contract mismatch detected"
            )

        diagnosis_result = diagnose_failure(
            status_code=status_code,
            response_time_ms=response_time,
            contract_valid=contract_result["valid"] is not False,
            contract_issues=contract_result["issues"]
        )

        return {
            "endpoint": endpoint,
            "status_code": status_code,
            "response_time_ms": response_time,
            "http_status": (
                "SUCCESS" if response.is_success else "FAILED"
            ),
            "contract_valid": contract_result["valid"],
            "contract_issues": contract_result["issues"],
            "anomaly": bool(anomaly_result["anomaly"]),
            "anomaly_score": anomaly_result["anomaly_score"],
            "anomaly_message": anomaly_result["message"],
            "diagnosis": diagnosis_result["diagnosis"],
            "recommendations": diagnosis_result["recommendations"],
            "checked_at": datetime.now().isoformat(),
            "error": None
        }

    except httpx.TimeoutException:

        response_time = round(
            (time.perf_counter() - start_time) * 1000, 2
        )

        diagnosis_result = diagnose_failure(
            response_time_ms=response_time,
            error="Request timed out"
        )

        return {
            "endpoint": endpoint,
            "status_code": None,
            "response_time_ms": response_time,
            "http_status": "TIMEOUT",
            "contract_valid": None,
            "contract_issues": [],
            "anomaly": True,
            "anomaly_score": None,
            "anomaly_message": "API request timed out",
            "diagnosis": diagnosis_result["diagnosis"],
            "recommendations": diagnosis_result["recommendations"],
            "checked_at": datetime.now().isoformat(),
            "error": "Request timed out"
        }

    except httpx.RequestError as error:

        diagnosis_result = diagnose_failure(
            error=str(error)
        )

        return {
            "endpoint": endpoint,
            "status_code": None,
            "response_time_ms": None,
            "http_status": "ERROR",
            "contract_valid": None,
            "contract_issues": [],
            "anomaly": True,
            "anomaly_score": None,
            "anomaly_message": "API connection error",
            "diagnosis": diagnosis_result["diagnosis"],
            "recommendations": diagnosis_result["recommendations"],
            "checked_at": datetime.now().isoformat(),
            "error": str(error)
        }


def run_monitoring():

    results = []

    print("\n========== CONTRACTWATCH INTELLIGENCE REPORT ==========\n")

    for endpoint in ENDPOINTS:

        result = monitor_endpoint(endpoint)
        results.append(result)

        # Save each monitoring result in SQLite.
        record_id = save_monitoring_result(result)

        print(
            f"\nDatabase: Result saved successfully "
            f"(ID: {record_id})"
        )

        print(f"API: {result['endpoint']}")
        print(
            f"HTTP Status: {result['http_status']} "
            f"({result['status_code']})"
        )
        print(
            f"Response Time: {result['response_time_ms']} ms"
        )
        print(f"Contract Valid: {result['contract_valid']}")
        print(f"Anomaly: {result['anomaly']}")
        print(f"Anomaly Details: {result['anomaly_message']}")

        for issue in result["contract_issues"]:
            print(f"Contract Issue: {issue}")

        for item in result["diagnosis"]:
            print(f"Diagnosis: {item}")

        for item in result["recommendations"]:
            print(f"Recommendation: {item}")

        print("-" * 55)

    print("\nMonitoring completed.")

    return results


if __name__ == "__main__":
    run_monitoring()
