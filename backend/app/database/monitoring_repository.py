
import json

from backend.app.database.db import SessionLocal
from backend.app.models.monitoring import MonitoringRecord


def save_monitoring_result(result):

    db = SessionLocal()

    try:
        record = MonitoringRecord(
            endpoint=result["endpoint"],
            status_code=result["status_code"],
            response_time_ms=result["response_time_ms"],
            http_status=result["http_status"],
            contract_valid=result["contract_valid"],
            anomaly=result["anomaly"],
            anomaly_score=result["anomaly_score"],
            diagnosis=json.dumps(result["diagnosis"]),
            recommendations=json.dumps(result["recommendations"]),
            checked_at=result["checked_at"],
            error=result["error"]
        )

        db.add(record)
        db.commit()
        db.refresh(record)

        return record.id

    except Exception:
        db.rollback()
        raise

    finally:
        db.close()

