
import json

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc

from backend.app.database.db import get_db
from backend.app.models.monitoring import MonitoringRecord
from backend.app.monitor.monitor_engine import run_monitoring


router = APIRouter(
    prefix="/monitoring",
    tags=["Monitoring History"]
)


def format_record(record):
    try:
        diagnosis = json.loads(record.diagnosis or "[]")
    except (ValueError, TypeError):
        diagnosis = []

    try:
        recommendations = json.loads(record.recommendations or "[]")
    except (ValueError, TypeError):
        recommendations = []

    return {
        "id": record.id,
        "endpoint": record.endpoint,
        "status_code": record.status_code,
        "response_time_ms": record.response_time_ms,
        "http_status": record.http_status,
        "contract_valid": record.contract_valid,
        "anomaly": record.anomaly,
        "anomaly_score": record.anomaly_score,
        "diagnosis": diagnosis,
        "recommendations": recommendations,
        "checked_at": record.checked_at,
        "error": record.error
    }


@router.get("/history")
def get_monitoring_history(
    limit: int = Query(default=50, ge=1, le=500),
    db: Session = Depends(get_db)
):
    records = (
        db.query(MonitoringRecord)
        .order_by(desc(MonitoringRecord.id))
        .limit(limit)
        .all()
    )

    return {
        "total_records": len(records),
        "records": [
            format_record(record)
            for record in records
        ]
    }


@router.get("/history/{record_id}")
def get_monitoring_record(
    record_id: int,
    db: Session = Depends(get_db)
):
    record = (
        db.query(MonitoringRecord)
        .filter(MonitoringRecord.id == record_id)
        .first()
    )

    if record is None:
        raise HTTPException(
            status_code=404,
            detail="Monitoring record not found"
        )

    return format_record(record)


@router.get("/history/{record_id}/diagnosis")
def get_diagnosis_details(
    record_id: int,
    db: Session = Depends(get_db)
):
    record = (
        db.query(MonitoringRecord)
        .filter(MonitoringRecord.id == record_id)
        .first()
    )

    if record is None:
        raise HTTPException(
            status_code=404,
            detail="Monitoring record not found"
        )

    data = format_record(record)

    return {
        "record_id": data["id"],
        "endpoint": data["endpoint"],
        "status_code": data["status_code"],
        "http_status": data["http_status"],
        "response_time_ms": data["response_time_ms"],
        "contract_valid": data["contract_valid"],
        "anomaly": data["anomaly"],
        "anomaly_score": data["anomaly_score"],
        "failure_reason": data["diagnosis"],
        "debugging_recommendations": data["recommendations"],
        "error": data["error"],
        "checked_at": data["checked_at"]
    }


@router.post("/run")
def trigger_monitoring():
    try:
        results = run_monitoring()

        return {
            "message": "Monitoring completed successfully",
            "total_checked": len(results),
            "results": results
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Monitoring failed: {str(error)}"
        )
