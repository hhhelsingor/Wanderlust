import os
import unittest

for name, value in {
    "POSTGRES_DB": "test",
    "POSTGRES_USER": "test",
    "POSTGRES_PASSWORD": "test",
    "DATABASE_HOST": "localhost",
}.items():
    os.environ.setdefault(name, value)

from app import (
    migration_files,
    validate_applied_versions,
    validate_migration_checksums,
    validate_inspiration,
    validate_observation,
    validate_source,
    timestamp_label,
    youtube_timestamp_url,
)


class InspirationValidationTests(unittest.TestCase):
    def test_metadata_is_normalized(self):
        payload = validate_inspiration({
            "title": "  Kyoto  ",
            "categories": ["  Food", "Culture"],
            "tags": ["night walk"],
            "latitude": 35.0116,
            "longitude": 135.7681,
        })
        self.assertEqual(payload["categories"], ["Food", "Culture"])
        self.assertEqual(payload["tags"], ["night walk"])

    def test_coordinates_require_a_pair(self):
        with self.assertRaisesRegex(ValueError, "provided together"):
            validate_inspiration({"latitude": 10}, partial=True)

    def test_invalid_coordinate_is_rejected(self):
        with self.assertRaisesRegex(ValueError, "Latitude"):
            validate_inspiration({"latitude": 91, "longitude": 0}, partial=True)

    def test_non_finite_coordinate_is_rejected(self):
        with self.assertRaisesRegex(ValueError, "Latitude"):
            validate_inspiration({"latitude": float("nan"), "longitude": 0}, partial=True)

    def test_metadata_must_be_a_list(self):
        with self.assertRaisesRegex(ValueError, "categories"):
            validate_inspiration({"categories": "food"}, partial=True)


class SourceValidationTests(unittest.TestCase):
    def test_incomplete_source_is_allowed(self):
        self.assertEqual(validate_source({"title": "  A travel essay  "})["title"], "A travel essay")

    def test_source_url_must_be_http_or_https(self):
        with self.assertRaisesRegex(ValueError, "complete http"):
            validate_source({"url": "not-a-url"})

    def test_source_fields_are_limited(self):
        with self.assertRaisesRegex(ValueError, "200 characters"):
            validate_source({"title": "x" * 201})

    def test_empty_source_is_rejected(self):
        with self.assertRaisesRegex(ValueError, "At least one"):
            validate_source({})


class ObservationValidationTests(unittest.TestCase):
    def test_timestamps_are_normalized_and_human_readable(self):
        payload = validate_observation({"statement": "  A detail  ", "timestamps": [{"seconds": "1:02:03"}, {"seconds": "0"}]})
        self.assertEqual(payload["statement"], "A detail")
        self.assertEqual(timestamp_label(3723), "1:02:03")

    def test_timestamp_only_observation_is_allowed(self):
        payload = validate_observation({"timestamps": [{"seconds": "4:20"}]})
        self.assertIsNone(payload["statement"])
        self.assertEqual(payload["timestamps"], [260])

    def test_invalid_timestamps_are_rejected(self):
        for value in (-1, 1.5, True, "1:60", "bad"):
            with self.subTest(value=value), self.assertRaisesRegex(ValueError, "Timestamp|Timestamps"):
                validate_observation({"statement": "detail", "timestamps": [{"seconds": value}]})

    def test_only_youtube_formats_get_actionable_links(self):
        self.assertIn("v=abc", youtube_timestamp_url("https://www.youtube.com/watch?v=abc&start=12", 90))
        self.assertIn("t=90", youtube_timestamp_url("https://www.youtube.com/watch?v=abc&start=12", 90))
        self.assertIsNone(youtube_timestamp_url("https://example.com/video", 90))
        self.assertIsNone(youtube_timestamp_url(None, 90))


class MigrationFileTests(unittest.TestCase):
    def test_current_migrations_are_numbered_contiguously(self):
        self.assertEqual([version for version, _ in migration_files()], [1, 2, 3, 4, 5, 6])

    def test_migration_history_must_be_a_contiguous_prefix(self):
        with self.assertRaisesRegex(RuntimeError, "missing version"):
            validate_applied_versions({1: "a", 3: "c"}, {1: "a", 2: "b", 3: "c"})

    def test_unknown_migration_version_is_rejected(self):
        with self.assertRaisesRegex(RuntimeError, "unknown migration"):
            validate_applied_versions({1: "a", 9: "x"}, {1: "a", 2: "b"})

    def test_missing_migration_checksum_is_rejected(self):
        with self.assertRaisesRegex(RuntimeError, "no integrity checksum"):
            validate_migration_checksums({1: None}, {1: "a"})

    def test_changed_migration_checksum_is_rejected(self):
        with self.assertRaisesRegex(RuntimeError, "does not match"):
            validate_migration_checksums({1: "changed"}, {1: "a"})


if __name__ == "__main__":
    unittest.main()
