
import unittest
from fastapi.testclient import TestClient

from sample_apis.main import app

client = TestClient(app)


class TestContractWatchAPI(unittest.TestCase):

    def test_home_endpoint(self):
        response = client.get("/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["status"], "success")

    def test_health_endpoint(self):
        response = client.get("/health")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["status"], "healthy")

    def test_products_endpoint(self):
        response = client.get("/products")
        self.assertEqual(response.status_code, 200)
        self.assertIn("products", response.json())

    def test_orders_endpoint(self):
        response = client.get("/orders")
        self.assertEqual(response.status_code, 200)
        self.assertIn("orders", response.json())

    def test_server_error_endpoint(self):
        response = client.get("/simulate/server-error")
        self.assertEqual(response.status_code, 500)

    def test_slow_endpoint(self):
        response = client.get("/simulate/slow")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["status"], "success")

    def test_invalid_response_endpoint(self):
        response = client.get("/simulate/invalid-response")
        self.assertEqual(response.status_code, 200)
        self.assertIn("unexpected_field", response.json())

    def test_unknown_endpoint(self):
        response = client.get("/unknown-endpoint")
        self.assertEqual(response.status_code, 404)


if __name__ == "__main__":
    unittest.main()
