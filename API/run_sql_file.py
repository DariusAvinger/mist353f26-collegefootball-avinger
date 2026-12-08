"""
Run a .sql file of stored procedures against the database in .env.

Usage (from the API folder):
    python run_sql_file.py ../Data/ProgrammingObjects.sql

Splits the file on lines that say GO and runs each batch that creates or
alters a procedure. Safe to rerun: every procedure uses CREATE OR ALTER.
"""
import re
import sys

from get_db_connection import get_db_connection


def main(path):
    with open(path, encoding="utf-8") as f:
        sql = f.read()
    batches = [b for b in re.split(r"^\s*GO\s*$", sql, flags=re.M | re.I)
               if "create or alter procedure" in b.lower()]

    conn = get_db_connection()
    try:
        cur = conn.cursor()
        for batch in batches:
            cur.execute(batch)
        conn.commit()
    finally:
        conn.close()
    print(f"Created or updated {len(batches)} procedures from {path}")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("Usage: python run_sql_file.py ../Data/ProgrammingObjects.sql")
    main(sys.argv[1])
