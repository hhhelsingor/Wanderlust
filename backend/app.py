import json
import hashlib
import math
import os
import re
from uuid import UUID
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qsl, urlencode, urlparse, urlunparse

import psycopg


DATABASE_CONFIG = {
    "dbname": os.environ["POSTGRES_DB"],
    "user": os.environ["POSTGRES_USER"],
    "password": os.environ["POSTGRES_PASSWORD"],
    "host": os.environ["DATABASE_HOST"],
}
MIGRATIONS_DIR = Path(__file__).parent / "migrations"


def connection():
    return psycopg.connect(**DATABASE_CONFIG)


def migration_files():
    files = []
    for path in sorted(MIGRATIONS_DIR.glob("*.sql")):
        try:
            version = int(path.name.split("_", 1)[0])
        except (ValueError, IndexError) as error:
            raise RuntimeError(f"Migration filename is not numbered: {path.name}") from error
        files.append((version, path))
    versions = [version for version, _ in files]
    if len(versions) != len(set(versions)) or versions != list(range(1, len(versions) + 1)):
        raise RuntimeError("Numbered migrations must be unique and contiguous from 001.")
    return files


def migration_checksum(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def validate_applied_versions(applied, expected):
    unknown = set(applied) - set(expected)
    if unknown:
        raise RuntimeError(f"Database contains unknown migration version: {min(unknown):03d}.")
    if applied and set(applied) != set(range(1, max(applied) + 1)):
        raise RuntimeError("Database migration history contains a missing version.")


def validate_migration_checksums(applied, expected):
    for version, checksum in applied.items():
        if checksum is None:
            raise RuntimeError(f"Migration {version:03d} has no integrity checksum.")
        if checksum != expected[version]:
            raise RuntimeError(f"Migration {version:03d} checksum does not match its file.")


def verify_migrations(conn, files=None):
    files = migration_files() if files is None else files
    expected = {version: migration_checksum(path) for version, path in files}
    rows = conn.execute("SELECT version, checksum FROM schema_migrations ORDER BY version").fetchall()
    applied = {version: checksum for version, checksum in rows}
    validate_applied_versions(applied, expected)
    validate_migration_checksums(applied, expected)
    return expected


def parse_uuid(value, field):
    try:
        return str(UUID(value))
    except (AttributeError, ValueError):
        raise ValueError(f"{field} must be a valid UUID.") from None


def migrate():
    with connection() as conn:
        conn.execute(
            "CREATE TABLE IF NOT EXISTS schema_migrations "
            "(version integer PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now(), checksum text)"
        )
        conn.execute("ALTER TABLE schema_migrations ADD COLUMN IF NOT EXISTS checksum text")
        files = migration_files()
        checksums = verify_migrations(conn, files)
        applied = {row[0] for row in conn.execute("SELECT version FROM schema_migrations")}
        for version, path in files:
            if version not in applied:
                conn.execute(path.read_text(encoding="utf-8"))
                conn.execute(
                    "INSERT INTO schema_migrations (version, checksum) VALUES (%s, %s)",
                    (version, checksums[version]),
                )


def validate_inspiration(payload, partial=False):
    if not isinstance(payload, dict):
        raise ValueError("Request body must be an object.")
    allowed = {"title", "description", "personal_note", "latitude", "longitude", "categories", "tags", "source_id"}
    unknown = set(payload) - allowed
    if unknown:
        raise ValueError(f"Unknown field: {sorted(unknown)[0]}.")
    if not partial or "title" in payload:
        title = payload.get("title")
        if not isinstance(title, str) or not title.strip():
            raise ValueError("Title is required.")
        if len(title.strip()) > 200:
            raise ValueError("Title must be 200 characters or fewer.")
    for field in ("description", "personal_note"):
        if field in payload and payload[field] is not None and not isinstance(payload[field], str):
            raise ValueError(f"{field} must be text or null.")
    for field in ("categories", "tags"):
        if field in payload:
            values = payload[field]
            if not isinstance(values, list) or any(not isinstance(value, str) for value in values):
                raise ValueError(f"{field} must be a list of text values.")
            cleaned = [value.strip() for value in values]
            if len(cleaned) > 50 or any(not value or len(value) > 100 for value in cleaned):
                raise ValueError(f"{field} values must be 1 to 100 characters, with at most 50 values.")
            if len(set(cleaned)) != len(cleaned):
                raise ValueError(f"{field} must not contain duplicates.")
            payload[field] = cleaned
    coordinate_fields = {"latitude", "longitude"} & payload.keys()
    if coordinate_fields and not {"latitude", "longitude"} <= payload.keys():
        raise ValueError("Latitude and longitude must be provided together.")
    if {"latitude", "longitude"} <= payload.keys():
        latitude, longitude = payload["latitude"], payload["longitude"]
        if latitude is None or longitude is None:
            if latitude is not None or longitude is not None:
                raise ValueError("Latitude and longitude must both be null or valid numbers.")
        else:
            if not isinstance(latitude, (int, float)) or isinstance(latitude, bool) or not math.isfinite(latitude) or not -90 <= latitude <= 90:
                raise ValueError("Latitude must be between -90 and 90.")
            if not isinstance(longitude, (int, float)) or isinstance(longitude, bool) or not math.isfinite(longitude) or not -180 <= longitude <= 180:
                raise ValueError("Longitude must be between -180 and 180.")
    if "source_id" in payload and payload["source_id"] is not None:
        payload["source_id"] = parse_uuid(payload["source_id"], "source_id")
    return payload


def validate_source(payload, partial=False):
    if not isinstance(payload, dict):
        raise ValueError("Request body must be an object.")
    allowed = {"url", "title", "source_type"}
    unknown = set(payload) - allowed
    if unknown:
        raise ValueError(f"Unknown field: {sorted(unknown)[0]}.")
    if not partial and not any(payload.get(field) for field in allowed):
        raise ValueError("At least one source field is required.")
    for field, limit in (("url", 2000), ("title", 200), ("source_type", 80)):
        if field in payload and payload[field] is not None:
            if not isinstance(payload[field], str):
                raise ValueError(f"{field} must be text or null.")
            payload[field] = payload[field].strip()
            if len(payload[field]) > limit:
                raise ValueError(f"{field} must be {limit} characters or fewer.")
    if "url" in payload and payload["url"]:
        parsed = urlparse(payload["url"])
        if parsed.scheme not in {"http", "https"} or not parsed.netloc:
            raise ValueError("URL must be a complete http or https URL.")
    if partial and (not payload or not any(payload.get(field) for field in allowed)):
        raise ValueError("At least one source field is required.")
    return payload


def validate_observation(payload):
    if not isinstance(payload, dict):
        raise ValueError("Request body must be an object.")
    unknown = set(payload) - {"statement", "timestamps"}
    if unknown:
        raise ValueError(f"Unknown field: {sorted(unknown)[0]}.")
    statement = payload.get("statement")
    if statement is not None and not isinstance(statement, str):
        raise ValueError("Observation text must be text or null.")
    statement = statement.strip() if statement and statement.strip() else None
    if statement and len(statement) > 5000:
        raise ValueError("Observation text must be 5000 characters or fewer.")
    timestamps = payload.get("timestamps", [])
    if not isinstance(timestamps, list):
        raise ValueError("Timestamps must be a list.")
    if len(timestamps) > 50:
        raise ValueError("An observation can have at most 50 timestamps.")
    normalized = []
    for item in timestamps:
        value = item.get("seconds") if isinstance(item, dict) else item
        normalized.append(parse_timestamp_seconds(value))
    if len(set(normalized)) != len(normalized):
        raise ValueError("Timestamp seconds must not contain duplicates.")
    return {"statement": statement, "timestamps": normalized}


def parse_timestamp_seconds(value):
    if isinstance(value, bool):
        raise ValueError("Timestamps must use seconds, mm:ss or hh:mm:ss.")
    if isinstance(value, int):
        if 0 <= value <= 2147483647:
            return value
        raise ValueError("Timestamps must be non-negative and within video range.")
    if not isinstance(value, str):
        raise ValueError("Timestamps must use seconds, mm:ss or hh:mm:ss.")
    text = value.strip()
    if not text:
        raise ValueError("Timestamps must use seconds, mm:ss or hh:mm:ss.")
    if text.isdigit():
        seconds = int(text)
        if seconds <= 2147483647:
            return seconds
        raise ValueError("Timestamps must be non-negative and within video range.")
    parts = text.split(":")
    if len(parts) not in (2, 3) or any(not part.isdigit() for part in parts):
        raise ValueError("Timestamps must use seconds, mm:ss or hh:mm:ss.")
    values = [int(part) for part in parts]
    if len(values) == 2:
        minutes, seconds = values
        if seconds > 59:
            raise ValueError("Timestamp seconds must be between 0 and 59.")
        total = minutes * 60 + seconds
    else:
        hours, minutes, seconds = values
        if minutes > 59 or seconds > 59:
            raise ValueError("Timestamp minutes and seconds must be between 0 and 59.")
        total = hours * 3600 + minutes * 60 + seconds
    if total > 2147483647:
        raise ValueError("Timestamps must be non-negative and within video range.")
    return total


def timestamp_label(seconds):
    hours, remainder = divmod(seconds, 3600)
    minutes, seconds = divmod(remainder, 60)
    return f"{hours}:{minutes:02d}:{seconds:02d}" if hours else f"{minutes}:{seconds:02d}"


def youtube_video_id(source_url):
    if not source_url:
        return None
    parsed = urlparse(source_url)
    host = (parsed.hostname or "").lower()
    if host in {"youtu.be", "www.youtu.be"}:
        video_id = parsed.path.strip("/").split("/", 1)[0]
    elif host in {"youtube.com", "www.youtube.com", "m.youtube.com"} and parsed.path == "/watch":
        video_id = dict(parse_qsl(parsed.query)).get("v")
    elif host in {"youtube.com", "www.youtube.com", "m.youtube.com"} and (parsed.path.startswith("/shorts/") or parsed.path.startswith("/embed/")):
        video_id = parsed.path.split("/", 2)[2] if len(parsed.path.split("/", 2)) == 3 else None
    else:
        return None
    if not video_id or not re.fullmatch(r"[A-Za-z0-9_-]+", video_id):
        return None
    return video_id


def youtube_timestamp_url(source_url, seconds):
    video_id = youtube_video_id(source_url)
    if not video_id:
        return None
    return f"https://www.youtube.com/watch?v={video_id}&t={seconds}s"


def serialize_timestamp(row, source_url):
    seconds = row[1]
    action_url = youtube_timestamp_url(source_url, seconds)
    return {
        "id": str(row[0]),
        "seconds": seconds,
        "label": timestamp_label(seconds),
        "action_url": action_url,
        "linkable": action_url is not None,
    }


def serialize_observation(row, timestamps, source_url):
    return {
        "id": str(row[0]),
        "statement": row[1],
        "created_at": row[2].isoformat(),
        "timestamps": [serialize_timestamp(item, source_url) for item in timestamps],
    }


def association_observations(conn, inspiration_id, source_id, source_url):
    observations = conn.execute(
        "SELECT id, statement, created_at FROM observations "
        "WHERE inspiration_id = %s AND source_id = %s ORDER BY created_at ASC",
        (inspiration_id, source_id),
    ).fetchall()
    result = []
    for observation in observations:
        timestamps = conn.execute(
            "SELECT id, seconds FROM observation_timestamps "
            "WHERE observation_id = %s ORDER BY seconds ASC, created_at ASC",
            (observation[0],),
        ).fetchall()
        result.append(serialize_observation(observation, timestamps, source_url))
    return result


def serialize(row):
    return {
        "id": str(row[0]),
        "title": row[1],
        "description": row[2],
        "personal_note": row[3],
        "latitude": float(row[4]) if row[4] is not None else None,
        "longitude": float(row[5]) if row[5] is not None else None,
        "categories": row[6],
        "tags": row[7],
        "created_at": row[8].isoformat(),
        "updated_at": row[9].isoformat(),
    }


def serialize_source(row, inspirations=None):
    result = {
        "id": str(row[0]),
        "url": row[1],
        "title": row[2],
        "source_type": row[3],
        "created_at": row[4].isoformat(),
        "updated_at": row[5].isoformat(),
    }
    if inspirations is not None:
        result["inspirations"] = inspirations
    return result


def serialize_associated_source(conn, row, inspiration_id):
    result = serialize_source(row)
    result["observations"] = association_observations(conn, inspiration_id, row[0], row[1])
    return result


SELECT_COLUMNS = "id, title, description, personal_note, latitude, longitude, categories, tags, created_at, updated_at"
SOURCE_COLUMNS = "id, url, title, source_type, created_at, updated_at"
SOURCE_COLUMNS_JOINED = "s.id, s.url, s.title, s.source_type, s.created_at, s.updated_at"


def source_inspirations(conn, source_id):
    rows = conn.execute(
        """SELECT i.id, i.title, i.description, i.personal_note, i.latitude,
        i.longitude, i.categories, i.tags, i.created_at, i.updated_at
        FROM inspirations i
        JOIN inspiration_sources link ON link.inspiration_id = i.id
        WHERE link.source_id = %s ORDER BY i.created_at DESC""", (source_id,)
    ).fetchall()
    return [serialize(row) for row in rows]


class Handler(BaseHTTPRequestHandler):
    def send_json(self, status, payload):
        body = json.dumps(payload).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def send_empty(self, status):
        self.send_response(status)
        self.send_header("Content-Length", "0")
        self.end_headers()

    def read_json(self):
        length = int(self.headers.get("Content-Length", "0"))
        return json.loads(self.rfile.read(length) or b"{}")

    def do_GET(self):
        path = urlparse(self.path).path
        if path == "/health":
            self.send_json(200, {
                "status": "ok",
                "service": "backend",
                "environment": os.environ["WANDERLUST_ENVIRONMENT"],
                "revision": os.environ["WANDERLUST_REVISION"],
                "database_host": os.environ["DATABASE_HOST"],
                "app_data_dir": os.environ["APP_DATA_DIR"],
            })
            return
        try:
            with connection() as conn:
                if path == "/api/inspirations":
                    rows = conn.execute(
                        f"SELECT {SELECT_COLUMNS} FROM inspirations ORDER BY created_at DESC, id DESC"
                    ).fetchall()
                    self.send_json(200, {"inspirations": [serialize(row) for row in rows]})
                    return
                if path == "/api/sources":
                    rows = conn.execute(f"SELECT {SOURCE_COLUMNS} FROM sources ORDER BY created_at DESC").fetchall()
                    self.send_json(200, {"sources": [serialize_source(row) for row in rows]})
                    return
                if path.startswith("/api/sources/") and path.count("/") == 3:
                    source_id = parse_uuid(path.rsplit("/", 1)[1], "source_id")
                    row = conn.execute(f"SELECT {SOURCE_COLUMNS} FROM sources WHERE id = %s", (source_id,)).fetchone()
                    if not row:
                        self.send_json(404, {"error": "Source not found."})
                    else:
                        self.send_json(200, serialize_source(row, source_inspirations(conn, source_id)))
                    return
                if path.startswith("/api/inspirations/") and path.endswith("/sources"):
                    inspiration_id = parse_uuid(path.split("/")[3], "inspiration_id")
                    exists = conn.execute("SELECT 1 FROM inspirations WHERE id = %s", (inspiration_id,)).fetchone()
                    if not exists:
                        self.send_json(404, {"error": "Inspiration not found."})
                    else:
                        rows = conn.execute(
                            """SELECT s.id, s.url, s.title, s.source_type, s.created_at, s.updated_at
                            FROM sources s
                            JOIN inspiration_sources link ON link.source_id = s.id
                                WHERE link.inspiration_id = %s ORDER BY link.created_at ASC""", (inspiration_id,)
                        ).fetchall()
                        self.send_json(200, {"sources": [serialize_associated_source(conn, row, inspiration_id) for row in rows]})
                    return
                if path.startswith("/api/inspirations/") and "/sources/" in path and path.endswith("/observations"):
                    parts = path.split("/")
                    inspiration_id, source_id = parse_uuid(parts[3], "inspiration_id"), parse_uuid(parts[5], "source_id")
                    source = conn.execute(
                        f"SELECT {SOURCE_COLUMNS_JOINED} FROM sources s JOIN inspiration_sources l ON l.source_id = s.id "
                        "WHERE l.inspiration_id = %s AND l.source_id = %s", (inspiration_id, source_id)
                    ).fetchone()
                    if not source:
                        self.send_json(404, {"error": "Source association not found."})
                    else:
                        self.send_json(200, {"observations": association_observations(conn, inspiration_id, source_id, source[1])})
                    return
                if path.startswith("/api/inspirations/"):
                    inspiration_id = parse_uuid(path.rsplit("/", 1)[1], "inspiration_id")
                    row = conn.execute(
                        f"SELECT {SELECT_COLUMNS} FROM inspirations WHERE id = %s", (inspiration_id,)
                    ).fetchone()
                    if not row:
                        self.send_json(404, {"error": "Inspiration not found."})
                    else:
                        self.send_json(200, serialize(row))
                    return
        except ValueError as error:
            self.send_json(400, {"error": str(error)})
            return
        except psycopg.Error:
            self.send_json(500, {"error": "Unable to load inspirations."})
            return
        self.send_json(404, {"error": "Not found."})

    def do_PUT(self):
        path = urlparse(self.path).path
        if not (path.startswith("/api/inspirations/") and path.endswith("/link")):
            self.send_json(404, {"error": "Not found."})
            return
        parts = path.split("/")
        try:
            inspiration_id = parse_uuid(parts[3], "inspiration_id")
            source_id = parse_uuid(parts[5], "source_id")
            payload = validate_observation(self.read_json())
            with connection() as conn:
                source = conn.execute(
                    f"SELECT {SOURCE_COLUMNS_JOINED} FROM sources s JOIN inspiration_sources l ON l.source_id = s.id "
                    "WHERE l.inspiration_id = %s AND l.source_id = %s",
                    (inspiration_id, source_id),
                ).fetchone()
                if not source:
                    self.send_json(404, {"error": "Source association not found."})
                    return
                conn.execute(
                    "DELETE FROM observations WHERE inspiration_id = %s AND source_id = %s",
                    (inspiration_id, source_id),
                )
                if payload["statement"] or payload["timestamps"]:
                    observation = conn.execute(
                        "INSERT INTO observations (inspiration_id, source_id, statement) VALUES (%s, %s, %s) "
                        "RETURNING id, statement, created_at",
                        (inspiration_id, source_id, payload["statement"]),
                    ).fetchone()
                    for seconds in payload["timestamps"]:
                        conn.execute(
                            "INSERT INTO observation_timestamps (observation_id, seconds) VALUES (%s, %s)",
                            (observation[0], seconds),
                        )
                result = serialize_associated_source(conn, source, inspiration_id)
            self.send_json(200, result)
        except ValueError as error:
            self.send_json(400, {"error": str(error)})
        except (json.JSONDecodeError, KeyError):
            self.send_json(400, {"error": "Request body must be valid JSON."})
        except psycopg.Error:
            self.send_json(500, {"error": "Unable to update source link."})

    def do_POST(self):
        path = urlparse(self.path).path
        if path.startswith("/api/inspirations/") and "/sources/" in path and path.endswith("/observations"):
            parts = path.split("/")
            try:
                inspiration_id, source_id = parse_uuid(parts[3], "inspiration_id"), parse_uuid(parts[5], "source_id")
                payload = validate_observation(self.read_json())
                if not payload["statement"] and not payload["timestamps"]:
                    raise ValueError("Observation text or at least one timestamp is required.")
                with connection() as conn:
                    source = conn.execute(
                        f"SELECT {SOURCE_COLUMNS_JOINED} FROM sources s JOIN inspiration_sources l ON l.source_id = s.id "
                        "WHERE l.inspiration_id = %s AND l.source_id = %s", (inspiration_id, source_id)
                    ).fetchone()
                    if not source:
                        self.send_json(404, {"error": "Source association not found."})
                        return
                    observation = conn.execute(
                        "INSERT INTO observations (inspiration_id, source_id, statement) VALUES (%s, %s, %s) "
                        "RETURNING id, statement, created_at",
                        (inspiration_id, source_id, payload["statement"]),
                    ).fetchone()
                    for seconds in payload["timestamps"]:
                        conn.execute(
                            "INSERT INTO observation_timestamps (observation_id, seconds) VALUES (%s, %s)",
                            (observation[0], seconds),
                        )
                    timestamps = conn.execute(
                        "SELECT id, seconds FROM observation_timestamps WHERE observation_id = %s ORDER BY seconds",
                        (observation[0],),
                    ).fetchall()
                self.send_json(201, serialize_observation(observation, timestamps, source[1]))
            except ValueError as error:
                self.send_json(400, {"error": str(error)})
            except (json.JSONDecodeError, KeyError):
                self.send_json(400, {"error": "Request body must be valid JSON."})
            except psycopg.Error:
                self.send_json(500, {"error": "Unable to save observation."})
            return
        if path == "/api/sources":
            try:
                payload = validate_source(self.read_json())
                with connection() as conn:
                    row = conn.execute(
                        f"""INSERT INTO sources (url, title, source_type) VALUES (%s, %s, %s)
                        RETURNING {SOURCE_COLUMNS}""",
                        (payload.get("url") or None, payload.get("title") or None, payload.get("source_type") or None),
                    ).fetchone()
                self.send_json(201, serialize_source(row))
            except ValueError as error:
                self.send_json(400, {"error": str(error)})
            except (json.JSONDecodeError, KeyError):
                self.send_json(400, {"error": "Request body must be valid JSON."})
            except psycopg.Error:
                self.send_json(500, {"error": "Unable to save source."})
            return
        if path.startswith("/api/inspirations/") and path.endswith("/sources"):
            try:
                inspiration_id = parse_uuid(path.split("/")[3], "inspiration_id")
                payload = self.read_json()
                if not isinstance(payload, dict) or not isinstance(payload.get("source_id"), str):
                    raise ValueError("source_id is required.")
                source_id = parse_uuid(payload["source_id"], "source_id")
                with connection() as conn:
                    if not conn.execute("SELECT 1 FROM inspirations WHERE id = %s", (inspiration_id,)).fetchone():
                        self.send_json(404, {"error": "Inspiration not found."})
                        return
                    source = conn.execute(f"SELECT {SOURCE_COLUMNS} FROM sources WHERE id = %s", (source_id,)).fetchone()
                    if not source:
                        self.send_json(404, {"error": "Source not found."})
                        return
                    conn.execute(
                        "INSERT INTO inspiration_sources (inspiration_id, source_id) VALUES (%s, %s) ON CONFLICT DO NOTHING",
                        (inspiration_id, source_id),
                    )
                self.send_json(200, serialize_source(source))
            except ValueError as error:
                self.send_json(400, {"error": str(error)})
            except (json.JSONDecodeError, KeyError):
                self.send_json(400, {"error": "Request body must be valid JSON."})
            except psycopg.Error:
                self.send_json(500, {"error": "Unable to link source."})
            return
        if path != "/api/inspirations":
            self.send_json(404, {"error": "Not found."})
            return
        try:
            payload = validate_inspiration(self.read_json())
            with connection() as conn:
                source_id = payload.get("source_id")
                if source_id and not conn.execute("SELECT 1 FROM sources WHERE id = %s", (source_id,)).fetchone():
                    self.send_json(404, {"error": "Source not found."})
                    return
                row = conn.execute(
                    f"""INSERT INTO inspirations
                    (title, description, personal_note, latitude, longitude, categories, tags)
                    VALUES (%s, %s, %s, %s, %s, %s, %s)
                    RETURNING {SELECT_COLUMNS}""",
                    (
                        payload["title"].strip(),
                        payload.get("description"),
                        payload.get("personal_note"),
                        payload.get("latitude"),
                        payload.get("longitude"),
                        payload.get("categories", []),
                        payload.get("tags", []),
                    ),
                ).fetchone()
                if source_id:
                    conn.execute(
                        "INSERT INTO inspiration_sources (inspiration_id, source_id) VALUES (%s, %s)",
                        (row[0], source_id),
                    )
            self.send_json(201, serialize(row))
        except ValueError as error:
            self.send_json(400, {"error": str(error)})
        except (json.JSONDecodeError, KeyError):
            self.send_json(400, {"error": "Request body must be valid JSON."})
        except psycopg.Error:
            self.send_json(500, {"error": "Unable to save inspiration."})

    def do_PATCH(self):
        path = urlparse(self.path).path
        if path.startswith("/api/sources/"):
            try:
                source_id = parse_uuid(path.rsplit("/", 1)[1], "source_id")
                payload = validate_source(self.read_json(), partial=True)
                assignments = ", ".join(f"{field} = %s" for field in payload)
                values = [payload[field] or None for field in payload] + [source_id]
                with connection() as conn:
                    row = conn.execute(
                        f"UPDATE sources SET {assignments}, updated_at = now() WHERE id = %s RETURNING {SOURCE_COLUMNS}",
                        values,
                    ).fetchone()
                if not row:
                    self.send_json(404, {"error": "Source not found."})
                else:
                    self.send_json(200, serialize_source(row))
            except ValueError as error:
                self.send_json(400, {"error": str(error)})
            except (json.JSONDecodeError, KeyError):
                self.send_json(400, {"error": "Request body must be valid JSON."})
            except psycopg.Error:
                self.send_json(500, {"error": "Unable to update source."})
            return
        if not path.startswith("/api/inspirations/"):
            self.send_json(404, {"error": "Not found."})
            return
        try:
            inspiration_id = parse_uuid(path.rsplit("/", 1)[1], "inspiration_id")
            payload = validate_inspiration(self.read_json(), partial=True)
            fields = ["title", "description", "personal_note", "latitude", "longitude", "categories", "tags"]
            if not payload:
                raise ValueError("At least one field is required.")
            assignments = ", ".join(f"{field} = %s" for field in fields if field in payload)
            values = [payload[field].strip() if field == "title" else payload[field] for field in fields if field in payload]
            values.append(inspiration_id)
            with connection() as conn:
                row = conn.execute(
                    f"""UPDATE inspirations SET {assignments}, updated_at = now()
                    WHERE id = %s RETURNING {SELECT_COLUMNS}""", values
                ).fetchone()
            if not row:
                self.send_json(404, {"error": "Inspiration not found."})
            else:
                self.send_json(200, serialize(row))
        except ValueError as error:
            self.send_json(400, {"error": str(error)})
        except (json.JSONDecodeError, KeyError):
            self.send_json(400, {"error": "Request body must be valid JSON."})
        except psycopg.Error:
            self.send_json(500, {"error": "Unable to update inspiration."})

    def do_DELETE(self):
        path = urlparse(self.path).path
        if path.startswith("/api/sources/") and path.count("/") == 3:
            try:
                source_id = parse_uuid(path.rsplit("/", 1)[1], "source_id")
                with connection() as conn:
                    deleted = conn.execute(
                        "DELETE FROM sources WHERE id = %s RETURNING id", (source_id,)
                    ).fetchone()
                if not deleted:
                    self.send_json(404, {"error": "Source not found."})
                else:
                    self.send_empty(204)
            except ValueError as error:
                self.send_json(400, {"error": str(error)})
            except psycopg.Error:
                self.send_json(500, {"error": "Unable to delete source."})
            return
        if path.startswith("/api/inspirations/") and "/sources/" in path and "/observations/" in path:
            parts = path.split("/")
            try:
                inspiration_id = parse_uuid(parts[3], "inspiration_id")
                source_id = parse_uuid(parts[5], "source_id")
                observation_id = parse_uuid(parts[7], "observation_id")
                with connection() as conn:
                    deleted = conn.execute(
                        "DELETE FROM observations WHERE id = %s AND inspiration_id = %s AND source_id = %s RETURNING id",
                        (observation_id, inspiration_id, source_id),
                    ).fetchone()
                if not deleted:
                    self.send_json(404, {"error": "Observation not found."})
                else:
                    self.send_empty(204)
            except ValueError as error:
                self.send_json(400, {"error": str(error)})
            except psycopg.Error:
                self.send_json(500, {"error": "Unable to remove observation."})
            return
        if path.startswith("/api/inspirations/") and "/sources/" in path:
            parts = path.split("/")
            try:
                inspiration_id = parse_uuid(parts[3], "inspiration_id")
                source_id = parse_uuid(parts[5], "source_id")
                with connection() as conn:
                    deleted = conn.execute(
                        "DELETE FROM inspiration_sources WHERE inspiration_id = %s AND source_id = %s RETURNING source_id",
                        (inspiration_id, source_id),
                    ).fetchone()
                if not deleted:
                    self.send_json(404, {"error": "Source association not found."})
                else:
                    self.send_empty(204)
            except ValueError as error:
                self.send_json(400, {"error": str(error)})
            except psycopg.Error:
                self.send_json(500, {"error": "Unable to remove source association."})
            return
        if not path.startswith("/api/inspirations/"):
            self.send_json(404, {"error": "Not found."})
            return
        try:
            inspiration_id = parse_uuid(path.rsplit("/", 1)[1], "inspiration_id")
            with connection() as conn:
                deleted = conn.execute(
                    "DELETE FROM inspirations WHERE id = %s RETURNING id", (inspiration_id,)
                ).fetchone()
            if not deleted:
                self.send_json(404, {"error": "Inspiration not found."})
            else:
                self.send_empty(204)
        except ValueError as error:
            self.send_json(400, {"error": str(error)})
        except psycopg.Error:
            self.send_json(500, {"error": "Unable to remove inspiration."})

    def log_message(self, format, *args):
        return


if __name__ == "__main__":
    migrate()
    ThreadingHTTPServer(("0.0.0.0", 8000), Handler).serve_forever()
