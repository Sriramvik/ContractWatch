
EXPECTED_CONTRACTS = {
    "/health": {
        "required": ["service", "status"],
        "allowed": ["service", "status"]
    },
    "/products": {
        "required": ["products"],
        "allowed": ["products"]
    },
    "/orders": {
        "required": ["orders"],
        "allowed": ["orders"]
    },
    "/simulate/invalid-response": {
        "required": ["id", "name"],
        "allowed": ["id", "name"]
    }
}


def validate_response(endpoint, response_data):
    contract = EXPECTED_CONTRACTS.get(endpoint)

    if contract is None:
        return {
            "valid": True,
            "issues": []
        }

    if not isinstance(response_data, dict):
        return {
            "valid": False,
            "issues": ["Response must be a JSON object"]
        }

    issues = []

    required_fields = contract["required"]
    allowed_fields = contract["allowed"]

    for field in required_fields:
        if field not in response_data:
            issues.append(f"Missing required field: {field}")

    for field in response_data:
        if field not in allowed_fields:
            issues.append(f"Unexpected field: {field}")

    return {
        "valid": len(issues) == 0,
        "issues": issues
    }
