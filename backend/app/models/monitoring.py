
from sqlalchemy import Column, Integer, String, Float, Boolean, Text

from backend.app.database.db import Base


class MonitoringRecord(Base):

    __tablename__ = "monitoring_records"

    id = Column(Integer, primary_key=True, index=True)

    endpoint = Column(String, nullable=False)

    status_code = Column(Integer, nullable=True)

    response_time_ms = Column(Float, nullable=True)

    http_status = Column(String, nullable=False)

    contract_valid = Column(Boolean, nullable=True)

    anomaly = Column(Boolean, nullable=True)

    anomaly_score = Column(Float, nullable=True)

    diagnosis = Column(Text, nullable=True)

    recommendations = Column(Text, nullable=True)

    checked_at = Column(String, nullable=False)

    error = Column(Text, nullable=True)
