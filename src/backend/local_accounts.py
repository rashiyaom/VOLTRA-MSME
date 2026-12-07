"""Persistent local account storage, selected explicitly with AUTH_STORAGE=sqlite.

This implements only the document operations used by the account router. MongoDB
remains the default. Credentials stay bcrypt hashes; records and sessions survive
backend restarts. The database file must remain on a persistent local disk.
"""
import json
import os
import sqlite3
import uuid
from contextlib import contextmanager
from datetime import datetime
from pathlib import Path
from types import SimpleNamespace

from pymongo.errors import DuplicateKeyError


def _encode(value):
    if isinstance(value, datetime):
        return {"__voltra_datetime__": value.isoformat()}
    raise TypeError(f"Cannot persist {type(value).__name__}")


def _decode(value):
    if set(value) == {"__voltra_datetime__"}:
        return datetime.fromisoformat(value["__voltra_datetime__"])
    return value


class LocalDatabase:
    def __init__(self, path):
        self.path = Path(path).expanduser().resolve()
        self.path.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
        # Restrict the file from its first creation, including before schema setup.
        fd = os.open(self.path, os.O_CREAT | os.O_RDWR, 0o600)
        os.close(fd)
        os.chmod(self.path, 0o600)
        with self.connection() as connection:
            connection.execute("""CREATE TABLE IF NOT EXISTS documents (
                collection TEXT NOT NULL,
                id TEXT NOT NULL,
                email TEXT,
                document TEXT NOT NULL,
                PRIMARY KEY (collection, id)
            )""")
            connection.execute("""CREATE UNIQUE INDEX IF NOT EXISTS users_email_unique
                ON documents(email) WHERE collection = 'users'""")

    @contextmanager
    def connection(self):
        connection = sqlite3.connect(self.path, timeout=10)
        try:
            with connection:
                yield connection
        finally:
            connection.close()

    def __getitem__(self, collection):
        if collection not in ("users", "sessions"):
            raise ValueError("Unknown local account collection")
        return LocalCollection(self, collection)


class LocalCollection:
    def __init__(self, database, name):
        self.database = database
        self.name = name

    def create_index(self, keys, **options):
        # The users email constraint is always created by LocalDatabase. Other
        # auth-router indexes are performance hints unnecessary for local use.
        return "users_email_unique" if self.name == "users" else "local_sessions"

    def _matching(self, connection, query):
        if any(key.startswith("$") or isinstance(value, dict) for key, value in query.items()):
            raise ValueError("Local account queries support equality only")
        clauses = ["collection = ?"]
        parameters = [self.name]
        for field, column in (("_id", "id"), ("email", "email")):
            if field in query:
                clauses.append(f"{column} = ?")
                parameters.append(str(query[field]))
        rows = connection.execute(
            "SELECT document FROM documents WHERE " + " AND ".join(clauses), parameters
        )
        for row in rows:
            document = json.loads(row[0], object_hook=_decode)
            if all(document.get(key) == value for key, value in query.items()):
                yield document

    def find_one(self, query, projection=None):
        with self.database.connection() as connection:
            document = next(self._matching(connection, query), None)
        if document is None or projection is None:
            return document
        included = {key for key, value in projection.items() if value and key != "_id"}
        if included:
            return {key: value for key, value in document.items()
                    if key in included or (key == "_id" and projection.get("_id", 1))}
        return {key: value for key, value in document.items() if projection.get(key, 1)}

    def _insert(self, connection, document):
        document = dict(document)
        document.setdefault("_id", uuid.uuid4().hex)
        try:
            connection.execute(
                "INSERT INTO documents (collection, id, email, document) VALUES (?, ?, ?, ?)",
                (self.name, str(document["_id"]), document.get("email"), json.dumps(document, default=_encode)),
            )
        except sqlite3.IntegrityError as error:
            raise DuplicateKeyError("Account already exists") from error
        return document["_id"]

    def insert_one(self, document):
        with self.database.connection() as connection:
            inserted_id = self._insert(connection, document)
        return SimpleNamespace(inserted_id=inserted_id)

    def _update(self, query, update, *, many=False, upsert=False):
        if set(update) - {"$set", "$setOnInsert"}:
            raise ValueError("Unsupported local account update operator")
        with self.database.connection() as connection:
            # Read and write under the same lock, so concurrent login/upsert
            # operations cannot lose changes or create duplicate accounts.
            connection.execute("BEGIN IMMEDIATE")
            documents = list(self._matching(connection, query))
            if not many:
                documents = documents[:1]
            if not documents and upsert:
                document = dict(query)
                document.update(update.get("$setOnInsert", {}))
                document.update(update.get("$set", {}))
                inserted_id = self._insert(connection, document)
                return SimpleNamespace(matched_count=0, modified_count=0, upserted_id=inserted_id)
            modified = 0
            for document in documents:
                previous = dict(document)
                document.update(update.get("$set", {}))
                if document["_id"] != previous["_id"]:
                    raise ValueError("Account identifiers cannot be changed")
                try:
                    connection.execute(
                        "UPDATE documents SET email = ?, document = ? WHERE collection = ? AND id = ?",
                        (document.get("email"), json.dumps(document, default=_encode), self.name, str(document["_id"])),
                    )
                except sqlite3.IntegrityError as error:
                    raise DuplicateKeyError("Account already exists") from error
                modified += document != previous
            return SimpleNamespace(matched_count=len(documents), modified_count=modified, upserted_id=None)

    def update_one(self, query, update, upsert=False):
        return self._update(query, update, upsert=upsert)

    def update_many(self, query, update):
        return self._update(query, update, many=True)
