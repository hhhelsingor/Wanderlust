import json
import os
import unittest
import urllib.request
from urllib.error import HTTPError

import psycopg

for name, value in {
    "POSTGRES_DB": "test",
    "POSTGRES_USER": "test",
    "POSTGRES_PASSWORD": "test",
    "DATABASE_HOST": "localhost",
}.items():
    os.environ.setdefault(name, value)

from app import DATABASE_CONFIG, migration_files, migrate


BASE = os.environ.get("WANDERLUST_API_BASE")


@unittest.skipUnless(BASE, "Set WANDERLUST_API_BASE to run API integration tests.")
class SourceAssociationApiTests(unittest.TestCase):
    def request(self, method, path, payload=None):
        body = json.dumps(payload).encode() if payload is not None else None
        request = urllib.request.Request(
            f"{BASE}{path}", data=body, method=method,
            headers={"Content-Type": "application/json"},
        )
        with urllib.request.urlopen(request) as response:
            return response.status, json.loads(response.read() or b"{}")

    def request_error(self, method, path, payload=None):
        with self.assertRaises(HTTPError) as context:
            self.request(method, path, payload)
        return context.exception.code, json.loads(context.exception.read() or b"{}")

    def test_health_contract_exposes_runtime_identity(self):
        status, body = self.request("GET", "/health")
        self.assertEqual(status, 200)
        self.assertEqual(body["status"], "ok")
        self.assertEqual(body["service"], "backend")
        for field in ("environment", "revision", "database_host", "app_data_dir"):
            self.assertIsInstance(body[field], str)
            self.assertTrue(body[field])

    def test_invalid_json_and_unknown_fields_have_client_error_contract(self):
        request = urllib.request.Request(
            f"{BASE}/api/inspirations",
            data=b'{"title":',
            method="POST",
            headers={"Content-Type": "application/json"},
        )
        with self.assertRaises(HTTPError) as context:
            urllib.request.urlopen(request)
        self.assertEqual(context.exception.code, 400)
        self.assertEqual(json.loads(context.exception.read())["error"], "Request body must be valid JSON.")

        status, body = self.request_error("POST", "/api/inspirations", {"title": "valid", "unexpected": True})
        self.assertEqual(status, 400)
        self.assertIn("Unknown field", body["error"])

    def test_duplicate_links_are_idempotent_and_association_delete_preserves_rows(self):
        suffix = os.urandom(4).hex()
        _, first = self.request("POST", "/api/inspirations", {"title": f"API source test one {suffix}"})
        _, second = self.request("POST", "/api/inspirations", {"title": f"API source test two {suffix}"})
        _, source = self.request("POST", "/api/sources", {"title": f"API source {suffix}"})
        path = f"/api/inspirations/{first['id']}/sources"
        self.request("POST", path, {"source_id": source["id"]})
        _, duplicate = self.request("POST", path, {"source_id": source["id"]})
        self.assertEqual(duplicate["id"], source["id"])
        self.request("POST", f"/api/inspirations/{second['id']}/sources", {"source_id": source["id"]})
        status, _ = self.request("DELETE", f"{path}/{source['id']}")
        self.assertEqual(status, 204)
        _, remaining = self.request("GET", f"/api/inspirations/{second['id']}/sources")
        _, source_after = self.request("GET", f"/api/sources/{source['id']}")
        self.assertEqual(len(remaining["sources"]), 1)
        self.assertEqual(source_after["id"], source["id"])

    def test_observation_timestamps_persist_with_actionable_links(self):
        suffix = os.urandom(4).hex()
        _, inspiration = self.request("POST", "/api/inspirations", {"title": f"API observation test {suffix}"})
        _, source = self.request("POST", "/api/sources", {
            "url": "https://www.youtube.com/watch?v=w06test",
            "title": f"API observation source {suffix}",
        })
        link_path = f"/api/inspirations/{inspiration['id']}/sources"
        self.request("POST", link_path, {"source_id": source["id"]})
        status, observation = self.request(
            "POST",
            f"{link_path}/{source['id']}/observations",
            {"statement": "A reusable detail", "timestamps": [{"seconds": 90}, {"seconds": 3723}]},
        )
        self.assertEqual(status, 201)
        self.assertEqual([item["label"] for item in observation["timestamps"]], ["1:30", "1:02:03"])
        self.assertTrue(all(item["linkable"] for item in observation["timestamps"]))
        self.request(
            "POST",
            f"{link_path}/{source['id']}/observations",
            {"statement": "A second detail", "timestamps": [{"seconds": 0}]},
        )
        _, linked = self.request("GET", f"/api/inspirations/{inspiration['id']}/sources")
        observations = linked["sources"][0]["observations"]
        self.assertEqual(len(observations), 2)
        self.assertEqual(len(observations[0]["timestamps"]), 2)
        self.assertEqual(len(observations[1]["timestamps"]), 1)

    def test_invalid_observation_relationship_does_not_create_data(self):
        suffix = os.urandom(4).hex()
        _, inspiration = self.request("POST", "/api/inspirations", {"title": f"API invalid relationship {suffix}"})
        _, source = self.request("POST", "/api/sources", {"title": f"API invalid relationship source {suffix}"})
        path = f"/api/inspirations/{inspiration['id']}/sources/{source['id']}/observations"
        status, body = self.request_error("POST", path, {"statement": "must not persist"})
        self.assertEqual(status, 404)
        self.assertEqual(body["error"], "Source association not found.")
        _, linked = self.request("GET", f"/api/inspirations/{inspiration['id']}/sources")
        self.assertEqual(linked["sources"], [])

    def test_malformed_relationship_ids_return_client_errors(self):
        cases = [
            ("GET", "/api/inspirations/not-a-uuid/sources", None),
            ("GET", "/api/inspirations/not-a-uuid/sources/not-a-uuid/observations", None),
            ("POST", "/api/inspirations/not-a-uuid/sources", {"source_id": "not-a-uuid"}),
            ("POST", "/api/inspirations/not-a-uuid/sources/not-a-uuid/observations", {"statement": "invalid"}),
            ("PATCH", "/api/sources/not-a-uuid", {"title": "invalid"}),
            ("PATCH", "/api/inspirations/not-a-uuid", {"title": "invalid"}),
            ("DELETE", "/api/inspirations/not-a-uuid/sources/not-a-uuid", None),
            (
                "DELETE",
                "/api/inspirations/not-a-uuid/sources/not-a-uuid/observations/not-a-uuid",
                None,
            ),
        ]
        for method, path, payload in cases:
            with self.subTest(method=method, path=path):
                status, body = self.request_error(method, path, payload)
                self.assertEqual(status, 400)
                self.assertIn("valid UUID", body["error"])

    def test_failed_multi_step_observation_write_rolls_back(self):
        suffix = os.urandom(4).hex()
        _, inspiration = self.request("POST", "/api/inspirations", {"title": f"API rollback {suffix}"})
        _, source = self.request("POST", "/api/sources", {"title": f"API rollback source {suffix}"})
        link_path = f"/api/inspirations/{inspiration['id']}/sources"
        self.request("POST", link_path, {"source_id": source["id"]})
        config = DATABASE_CONFIG
        with psycopg.connect(**config) as conn:
            conn.execute(
                """CREATE OR REPLACE FUNCTION test_fail_observation_timestamp()
                RETURNS trigger LANGUAGE plpgsql AS $$
                BEGIN
                    RAISE EXCEPTION 'intentional integration test failure';
                END $$"""
            )
            conn.execute(
                """CREATE CONSTRAINT TRIGGER test_fail_observation_timestamp_trigger
                AFTER INSERT ON observation_timestamps
                DEFERRABLE INITIALLY IMMEDIATE
                FOR EACH ROW EXECUTE FUNCTION test_fail_observation_timestamp()"""
            )
        try:
            status, body = self.request_error(
                "POST",
                f"{link_path}/{source['id']}/observations",
                {"statement": "must roll back", "timestamps": [{"seconds": 12}]},
            )
            self.assertEqual(status, 500)
            self.assertEqual(body["error"], "Unable to save observation.")
            _, linked = self.request("GET", f"/api/inspirations/{inspiration['id']}/sources")
            self.assertEqual(linked["sources"][0]["observations"], [])
        finally:
            with psycopg.connect(**config) as conn:
                conn.execute("DROP TRIGGER test_fail_observation_timestamp_trigger ON observation_timestamps")
                conn.execute("DROP FUNCTION test_fail_observation_timestamp()")

    def test_migrations_replay_without_duplicate_versions(self):
        migrate()
        migrate()
        with psycopg.connect(**DATABASE_CONFIG) as conn:
            rows = conn.execute(
                "SELECT version, checksum FROM schema_migrations ORDER BY version"
            ).fetchall()
        self.assertEqual([row[0] for row in rows], [version for version, _ in migration_files()])
        self.assertTrue(all(row[1] for row in rows))
