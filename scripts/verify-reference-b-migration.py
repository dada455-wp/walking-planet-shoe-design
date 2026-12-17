"""Validate the hand-reviewed B-group library migration without touching live data."""
from pathlib import Path
import json
import re
import sqlite3

root = Path(__file__).resolve().parents[1]
sql = (root / "drizzle/0042_v336_reference_b_38_dna.sql").read_text(encoding="utf-8")
con = sqlite3.connect(":memory:")
con.executescript(
    "CREATE TABLE design_library_entries ("
    "id TEXT PRIMARY KEY, name TEXT, category TEXT, source_type TEXT, status TEXT, "
    "summary TEXT, emotion TEXT, palette TEXT, composition TEXT, techniques TEXT, "
    "culture_elements TEXT, material_fit TEXT, creative_risk REAL, trend_score REAL, "
    "source_url TEXT, observed_at TEXT, created_at TEXT, updated_at TEXT, design_dna TEXT);"
)
con.executescript(sql.replace("--> statement-breakpoint", ""))
rows = con.execute("SELECT id, status, composition, design_dna FROM design_library_entries").fetchall()
assert len(rows) == 18, len(rows)
covered = set()
for entry_id, status, composition, raw_dna in rows:
    dna = json.loads(raw_dna)
    assert status == "active" and composition and dna["expression"]
    assert sum(color["percent"] for color in dna["colors"]) == 100
    assert all(re.fullmatch(r"#[0-9A-Fa-f]{6}", color["hex"]) for color in dna["colors"])
    covered.update(map(int, re.findall(r"#(\d+)", dna["evidence"])))
    assert "未验证" in dna["evidence"] and "网布" in dna["production"]
assert covered == set(range(1, 39)), sorted(set(range(1, 39)) - covered)
con.executescript(sql.replace("--> statement-breakpoint", ""))
assert con.execute("SELECT count(*) FROM design_library_entries").fetchone()[0] == 18
print("B-group migration valid: 38 records covered by 18 distinct, idempotent Design DNA entries.")
