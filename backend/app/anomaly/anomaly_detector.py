
class APIAnomalyDetector:

    def __init__(self):
        self.baselines = {
            "/health": 3000,
            "/products": 3000,
            "/orders": 3000,
            "/simulate/server-error": 3000,
            "/simulate/slow": 3000,
            "/simulate/invalid-response": 3000
        }

    def train(self, historical_data=None):
        return self.baselines

    def detect(self, endpoint, response_time_ms, status_code):

        threshold = self.baselines.get(endpoint, 3000)

        is_http_failure = (
            status_code is not None and status_code >= 400
        )

        is_slow_response = (
            response_time_ms is not None
            and response_time_ms > threshold
        )

        is_anomaly = is_http_failure or is_slow_response

        if is_http_failure:
            message = "HTTP failure detected"
        elif is_slow_response:
            message = "Abnormally high API response time detected"
        else:
            message = "Normal API behaviour"

        score = None

        if response_time_ms is not None:
            score = round(response_time_ms / threshold, 2)

        return {
            "anomaly": bool(is_anomaly),
            "anomaly_score": score,
            "message": message
        }
