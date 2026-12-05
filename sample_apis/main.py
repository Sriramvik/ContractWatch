
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import time

from backend.app.api.monitoring_api import router as monitoring_router


app = FastAPI(
    title="ContractWatch API",
    description="API monitoring, anomaly detection and debugging platform",
    version="1.0.0"
)


# Allow React frontend to communicate with FastAPI.
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


app.include_router(monitoring_router)


@app.get("/")
def home():
    return {
        "message": "ContractWatch Sample API is running",
        "status": "success"
    }


@app.get("/health")
def health():
    return {
        "service": "Sample API",
        "status": "healthy"
    }


@app.get("/products")
def get_products():
    return {
        "products": [
            {"id": 1, "name": "Laptop", "price": 55000},
            {"id": 2, "name": "Mobile", "price": 25000}
        ]
    }


@app.get("/orders")
def get_orders():
    return {
        "orders": [
            {"order_id": 101, "status": "delivered"},
            {"order_id": 102, "status": "pending"}
        ]
    }


@app.get("/simulate/server-error")
def simulate_server_error():
    raise HTTPException(
        status_code=500,
        detail="Simulated internal server error"
    )


@app.get("/simulate/slow")
def simulate_slow_api():
    time.sleep(5)
    return {
        "status": "success",
        "message": "Slow API response"
    }


@app.get("/simulate/invalid-response")
def simulate_invalid_response():
    return {
        "id": 101,
        "unexpected_field": "Contract mismatch"
    }
