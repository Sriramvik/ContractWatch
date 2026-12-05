
from backend.app.database.db import engine, Base
from backend.app.models.monitoring import MonitoringRecord

def initialize_database():
    Base.metadata.create_all(bind=engine)
    print("ContractWatch database initialized successfully!")

if __name__ == "__main__":
    initialize_database()
