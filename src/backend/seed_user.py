"""Seed the requested household account without replacing its password or hardware secrets.

Run: .venv/bin/python src/backend/seed_user.py
Existing accounts are updated in place. Creating an account requires VOLTRA_SEED_PASSWORD.
"""
import calendar
import os
from datetime import datetime, timezone, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

from dotenv import load_dotenv

load_dotenv(Path(__file__).parent / '.env')


def build_workspace(now=None):
    now = now or (datetime.fromisoformat(os.environ['VOLTRA_SEED_DATE']).replace(tzinfo=ZoneInfo('Asia/Kolkata')) if os.getenv('VOLTRA_SEED_DATE') else datetime.now(ZoneInfo('Asia/Kolkata')))
    month_start = now.date().replace(day=1)
    previous = (month_start.replace(day=1) - timedelta(days=1)).replace(day=1)
    return {
        'version': 'household-v1',
        'title': 'Three-device household example',
        'seededAt': now.isoformat(),
        'historyStart': previous.isoformat(),
        'historyEnd': (now.date() - timedelta(days=1)).isoformat(),
        'cycleStart': month_start.isoformat(),
        'cycleEnd': month_start.replace(day=calendar.monthrange(now.year, now.month)[1]).isoformat(),
        'tariffRate': 9,
        'target': 2500,
        'notes': 'Gujarat: user-provided flat rate ₹9/kWh. Fixed charges, duties, fuel adjustments and taxes are not supplied and are excluded. Example history is simulated, never meter evidence.',
        'devices': [
            {'id': 'c1', 'name': 'Kitchen refrigerator', 'category': 'refrigerator', 'watts': 150, 'standbyWatts': 2, 'hours': 8, 'essential': True, 'startHour': 0, 'endHour': 0, 'description': '150 W compressor for 20 minutes each hour: 8 compressor-hours and 1.20 kWh/day. The live demo adds an illustrative 2 W electronics standby draw during compressor-off periods (0.032 kWh/day); the bill plan excludes standby. Keep powered continuously; runtime is compressor duty, not an off schedule.'},
            {'id': 'c2', 'name': 'Bedroom air conditioner', 'category': 'air_conditioner', 'watts': 1200, 'hours': 6, 'essential': False, 'startHour': 22, 'endHour': 4, 'description': '1.2 kW effective average draw, 22:00–04:00: 7.20 kWh/day. Actual inverter draw and weather vary.'},
            {'id': 'c3', 'name': 'Living room LED lighting', 'category': 'lighting', 'watts': 60, 'hours': 6, 'essential': False, 'startHour': 18, 'endHour': 0, 'description': 'Six 10 W LEDs, 18:00–00:00: 0.36 kWh/day. Manual estimate in hardware mode; default firmware has only two CT channels.'},
        ],
        'scenarios': [
            {'name': 'Usual routine', 'description': '8.76 kWh/day; ₹78.84/day energy charge. A 30-day month is 262.8 kWh and ₹2,365.20 before extra charges.'},
            {'name': 'One less AC hour', 'description': 'Save 1.2 kWh and ₹10.80 per future day. For 30 days: 36 kWh and ₹324; refrigerator remains powered.'},
            {'name': 'Two extra AC hours', 'description': 'Add 2.4 kWh and ₹21.60 per day. For 30 days: 72 kWh and ₹648.'},
            {'name': 'Away from home', 'description': 'Refrigerator only: 1.2 kWh and ₹10.80/day, excluding standby and unlisted household loads.'},
            {'name': 'Offline sensor', 'description': 'Missing readings stay missing. The app never fills hardware history using the example data.'},
        ],
    }


def seed():
    import bcrypt
    import certifi
    from pymongo import MongoClient
    uri = os.getenv('MONGODB_URI', '')
    local = os.getenv('AUTH_STORAGE', 'mongodb') == 'sqlite'
    if not local and (not uri or 'cluster.mongodb.net' in uri):
        raise SystemExit('Configure a real MONGODB_URI in src/backend/.env; the example URI cannot store this account.')
    from contextlib import nullcontext
    from local_accounts import LocalDatabase
    with (nullcontext(None) if local else MongoClient(uri, tlsCAFile=certifi.where(), serverSelectionTimeoutMS=10000)) as client:
        col = LocalDatabase(os.getenv('AUTH_SQLITE_PATH', str(Path(__file__).parent / '.local' / 'accounts.sqlite3')))['users'] if local else client['voltra']['users']
        email = 'rashiyaom@gmail.com'
        existing = col.find_one({'email': email})
        workspace = build_workspace()
        if existing:
            # Preserve the original seed dates and edits on a repeat run.
            workspace = existing.get('workspace') or workspace
            col.update_one({'_id': existing['_id']}, {'$set': {'workspace': workspace}})
        else:
            password = os.getenv('VOLTRA_SEED_PASSWORD', '')
            if len(password) < 8:
                raise SystemExit('Creating this account requires VOLTRA_SEED_PASSWORD (8+ characters).')
            now = datetime.now(timezone.utc)
            col.insert_one({'email': email, 'name': 'Om Rashiya', 'role': 'Homeowner & Panel Admin', 'zone': 'Gujarat household', 'designation': 'Panel Administrator', 'provider': 'credentials', 'image': None, 'passwordHash': bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode(), 'createdAt': now, 'lastLoginAt': now, 'workspace': workspace})
        saved = col.find_one({'email': email}, {'workspace': 1})['workspace']
        print(f"Seeded {email}: {len(saved['devices'])} devices; example history {saved['historyStart']} to {saved['historyEnd']}; ₹{saved['tariffRate']}/kWh. Hardware credentials preserved.")


if __name__ == '__main__':
    seed()
