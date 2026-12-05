
def diagnose_failure(
    status_code=None,
    response_time_ms=0,
    contract_valid=True,
    contract_issues=None,
    error=None
):
    diagnosis = []
    recommendations = []

    if error:
        diagnosis.append("Connection or request error detected.")
        recommendations.append(
            "Check whether the API server is running and reachable."
        )

    if status_code is not None and status_code >= 500:
        diagnosis.append("Server-side error detected.")
        recommendations.append(
            "Check server logs, database connectivity and backend exceptions."
        )

    elif status_code is not None and status_code == 404:
        diagnosis.append("API endpoint not found.")
        recommendations.append(
            "Verify the API route and request URL."
        )

    elif status_code is not None and status_code >= 400:
        diagnosis.append("Client-side HTTP error detected.")
        recommendations.append(
            "Check request parameters, authentication and API permissions."
        )

    if response_time_ms > 3000:
        diagnosis.append("High API response time detected.")
        recommendations.append(
            "Check database queries, external API calls and server workload."
        )

    if not contract_valid:
        diagnosis.append("API response contract mismatch detected.")

        for issue in contract_issues or []:
            recommendations.append(
                f"Fix contract issue: {issue}"
            )

    if not diagnosis:
        diagnosis.append("No major issue detected.")
        recommendations.append(
            "Continue monitoring API behaviour."
        )

    return {
        "diagnosis": diagnosis,
        "recommendations": recommendations
    }


if __name__ == "__main__":

    result = diagnose_failure(
        status_code=200,
        response_time_ms=5600,
        contract_valid=False,
        contract_issues=[
            "Missing required field: name",
            "Unexpected field: unexpected_field"
        ]
    )

    print("Failure Diagnosis Report:")
    print(result)
