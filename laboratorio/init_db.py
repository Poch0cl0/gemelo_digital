"""Initialize the PostgreSQL tables for the lab."""
from pathlib import Path

from laboratorio.api import database


def main():
    with database() as conn:
        conn.execute("SELECT pg_advisory_xact_lock(875621)")
        conn.execute(Path(__file__).with_name("schema.sql").read_text(encoding="utf-8"))


if __name__ == "__main__":
    main()
