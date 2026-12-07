import sys
import tempfile
import unittest
from datetime import datetime, timezone
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fastapi import FastAPI
from fastapi.testclient import TestClient
import auth_router
from local_accounts import LocalDatabase
from seed_user import build_workspace


class LocalAccountTests(unittest.TestCase):
    def test_register_login_restart_and_duplicate_email(self):
        with tempfile.TemporaryDirectory() as directory:
            path = str(Path(directory) / 'accounts.sqlite3')
            with patch.object(auth_router, 'AUTH_STORAGE', 'sqlite'), patch.object(auth_router, 'AUTH_SQLITE_PATH', path):
                app = FastAPI()
                app.include_router(auth_router.router)
                client = TestClient(app)
                body = {'name': 'Example', 'email': 'test@example.com', 'password': 'test-password-only'}
                self.assertEqual(client.post('/api/auth/register', json=body).status_code, 201)
                self.assertEqual(client.post('/api/auth/register', json=body).status_code, 409)
                db = LocalDatabase(path)
                user = db['users'].find_one({'email': body['email']})
                self.assertNotEqual(user['passwordHash'], body['password'])
                seed = build_workspace(datetime(2026, 12, 7, tzinfo=timezone.utc))
                db['users'].update_one({'email': body['email']}, {'$set': {'workspace': seed}})
                response = client.post('/api/auth/login', json=body)
                self.assertEqual(response.status_code, 200)
                data = response.json()
                self.assertEqual(len(data['profile']['workspace']['devices']), 3)
                self.assertEqual(data['profile']['workspace']['historyStart'], '2026-11-01')
                self.assertNotIn('passwordHash', data['profile'])
                me = client.get('/api/auth/me', headers={'Authorization': 'Bearer ' + data['token']})
                self.assertEqual(me.status_code, 200)
                self.assertEqual(client.post('/api/auth/login', json={**body, 'password': 'wrong'}).status_code, 401)
                self.assertIsInstance(LocalDatabase(path)['users'].find_one({'email': body['email']})['createdAt'], datetime)
