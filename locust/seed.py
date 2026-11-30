#!/usr/bin/env python3
"""Seeds Kitapp with the data the load tests need.

Creates, through the public API (so the same script works locally and on GKE):
  * publishers and books with topics, tests and questions (half of the books
    are free, half are paid; every question gets a small generated PNG image,
    which also exercises the object storage),
  * N student accounts; each student adds the free books to their library.

The student credentials are written to data/users.csv and read by the
locustfile. Every Locust user needs its own account because the backend keeps
only one active session per user.

Usage:
  python seed.py --host http://localhost:8080 --admin-user kitapp_admin \
                 --admin-password '...' --students 500

Running it again is safe: existing publishers, seed books and students are reused.
"""

import argparse
import csv
import random
import struct
import sys
import threading
import time
import zlib
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

import requests

SEED_PREFIX = "Seed"
STUDENT_PASSWORD = "Kitapp!Load2026"  # test accounts only; satisfies the password policy
PUBLISHERS = ["Seed Yayinlari", "Seed Akademi"]
LESSONS = ["MATHEMATICS", "PHYSICS", "CHEMISTRY", "BIOLOGY", "HISTORY", "GEOGRAPHY", "LITERATURE", "OTHER"]
OPTIONS = ["A", "B", "C", "D", "E"]

_thread_local = threading.local()


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def png_image(seed: int, width: int = 240, height: int = 120) -> bytes:
    """A small solid-colour PNG generated without external libraries."""
    rnd = random.Random(seed)
    r, g, b = rnd.randrange(256), rnd.randrange(256), rnd.randrange(256)
    row = b"\x00" + bytes([r, g, b]) * width
    raw = row * height

    def chunk(tag: bytes, data: bytes) -> bytes:
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)

    header = struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0)
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header) + chunk(b"IDAT", zlib.compress(raw)) + chunk(b"IEND", b"")


def session() -> requests.Session:
    """One HTTP session per worker thread."""
    if not hasattr(_thread_local, "session"):
        _thread_local.session = requests.Session()
    return _thread_local.session


def check(resp: requests.Response, what: str, ok=(200, 201)) -> requests.Response:
    if resp.status_code not in ok:
        raise RuntimeError(f"{what} failed: HTTP {resp.status_code} {resp.text[:300]}")
    return resp


def login(host: str, identifier: str, password: str) -> str:
    resp = session().post(f"{host}/api/users/login", json={"identifier": identifier, "password": password}, timeout=30)
    return check(resp, f"login {identifier}").json()["accessToken"]


def auth(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


# ---------------------------------------------------------------------------
# Content
# ---------------------------------------------------------------------------

def ensure_publishers(host: str, token: str) -> list[int]:
    resp = session().get(f"{host}/api/publishers", headers=auth(token), timeout=30)
    existing = {p["name"]: p["id"] for p in check(resp, "list publishers").json()}
    ids = []
    for name in PUBLISHERS:
        if name not in existing:
            resp = session().post(f"{host}/api/publishers", headers=auth(token), timeout=30,
                                  json={"name": name, "description": "Publisher created for load testing"})
            existing[name] = check(resp, f"create publisher {name}").json()["id"]
            print(f"  publisher created: {name}")
        ids.append(existing[name])
    return ids


def existing_seed_books(host: str, token: str) -> list[dict]:
    resp = session().get(f"{host}/api/books/store", headers=auth(token), timeout=30,
                         params={"query": SEED_PREFIX, "page": 0, "size": 200})
    return [b for b in check(resp, "list books").json()["content"] if b["title"].startswith(SEED_PREFIX)]


def add_question(host: str, token: str, test_id: int, seq: int) -> None:
    image = png_image(test_id * 1000 + seq)
    resp = session().post(
        f"{host}/api/questions/add", headers=auth(token), timeout=60,
        data={"testId": test_id, "correctAnswer": random.choice(OPTIONS), "answerNumber": 5, "sequenceNumber": seq},
        files={"image": (f"q{test_id}_{seq}.png", image, "image/png")},
    )
    check(resp, f"add question {seq} to test {test_id}")


def create_books(host: str, token: str, publisher_ids: list[int], args) -> None:
    for i in range(args.books):
        paid = i % 2 == 1
        lesson = LESSONS[i % len(LESSONS)]
        body = {
            "title": f"{SEED_PREFIX} Kitap {i + 1:02d} - {lesson.title()}",
            "publisherId": publisher_ids[i % len(publisher_ids)],
            "gradeLevel": "G12",
            "examType": "YKS",
            "lessonType": lesson,
            "description": "Book created for load testing.",
            "paid": paid,
            "price": 149.90 if paid else 0,
            "topics": [
                {
                    "title": f"Konu {t + 1}",
                    "sequenceNumber": t + 1,
                    "tests": [{"title": f"Test {s + 1}", "sequenceNumber": s + 1} for s in range(args.tests)],
                }
                for t in range(args.topics)
            ],
        }
        book = check(session().post(f"{host}/api/admin/books/bulk-create", headers=auth(token), json=body, timeout=60),
                     f"create book {body['title']}").json()
        test_ids = [t["testId"] for topic in book["topics"] for t in topic["tests"]]

        jobs = [(tid, q + 1) for tid in test_ids for q in range(args.questions)]
        with ThreadPoolExecutor(max_workers=args.workers) as pool:
            for f in as_completed([pool.submit(add_question, host, token, tid, seq) for tid, seq in jobs]):
                f.result()

        check(session().post(f"{host}/api/books/{book['bookId']}/count", headers=auth(token), timeout=60),
              "update book counters")
        print(f"  book {i + 1}/{args.books}: {body['title']} ({'paid' if paid else 'free'}, "
              f"{len(test_ids)} tests, {len(jobs)} questions)")


# ---------------------------------------------------------------------------
# Students
# ---------------------------------------------------------------------------

def student(i: int) -> dict:
    return {
        "firstName": "Load",
        "lastName": f"Student{i:05d}",
        "email": f"loadtest{i:05d}@example.com",
        "phoneNumber": f"+90599{i:07d}",
        "username": f"loadtest_{i:05d}",
        "password": STUDENT_PASSWORD,
        "role": "STUDENT",
        "examType": "YKS",
        "gradeLevel": "G12",
        "fieldType": ["SAYISAL", "ESIT_AGIRLIK", "SOZEL"][i % 3],  # required for YKS
        "schoolType": "Anadolu",
    }


def create_student(host: str, i: int, free_book_ids: list[int]) -> str:
    body = student(i)
    resp = session().post(f"{host}/api/users/register", json=body, timeout=60)
    check(resp, f"register {body['username']}", ok=(200, 201, 409))

    token = login(host, body["username"], STUDENT_PASSWORD)
    for book_id in free_book_ids:
        resp = session().post(f"{host}/api/books/add-free-book/{book_id}", headers=auth(token), timeout=30)
        check(resp, f"add free book {book_id} for {body['username']}", ok=(200, 409))
    return body["username"]


def create_students(host: str, free_book_ids: list[int], args) -> list[str]:
    usernames = []
    started = time.time()
    with ThreadPoolExecutor(max_workers=args.workers) as pool:
        futures = [pool.submit(create_student, host, i, free_book_ids) for i in range(1, args.students + 1)]
        for n, f in enumerate(as_completed(futures), 1):
            usernames.append(f.result())
            if n % 50 == 0 or n == args.students:
                print(f"  students: {n}/{args.students} ({time.time() - started:.0f}s)")
    return sorted(usernames)


# ---------------------------------------------------------------------------

def main() -> None:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--host", required=True, help="e.g. http://localhost:8080 or http://<ingress-ip>")
    p.add_argument("--admin-user", required=True)
    p.add_argument("--admin-password", required=True)
    p.add_argument("--students", type=int, default=500, help="number of student accounts (>= max Locust users)")
    p.add_argument("--books", type=int, default=8)
    p.add_argument("--topics", type=int, default=3, help="topics per book")
    p.add_argument("--tests", type=int, default=2, help="tests per topic")
    p.add_argument("--questions", type=int, default=10, help="questions per test")
    p.add_argument("--workers", type=int, default=8, help="parallel requests")
    p.add_argument("--skip-content", action="store_true", help="only create students")
    p.add_argument("--out", default=str(Path(__file__).parent / "data" / "users.csv"))
    args = p.parse_args()
    host = args.host.rstrip("/")

    print(f"==> Admin login at {host}")
    token = login(host, args.admin_user, args.admin_password)

    if not args.skip_content:
        print("==> Publishers")
        publisher_ids = ensure_publishers(host, token)
        print("==> Books, topics, tests, questions")
        if existing_seed_books(host, token):
            print("  seed books already exist, skipping (delete them to recreate)")
        else:
            create_books(host, token, publisher_ids, args)

    books = existing_seed_books(host, token)
    free_ids = [b["id"] for b in books if not b["paid"]]
    print(f"==> {len(books)} seed books ({len(free_ids)} free)")
    if not books:
        sys.exit("No seed books found.")

    print(f"==> {args.students} students")
    usernames = create_students(host, free_ids, args)

    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    with out.open("w", newline="") as fh:
        writer = csv.writer(fh)
        writer.writerow(["username", "password"])
        writer.writerows([u, STUDENT_PASSWORD] for u in usernames)
    print(f"==> Done. {len(usernames)} accounts written to {out}")
    print("    Next: mark them email-verified (required for checkout):")
    print("    scripts/db-sql.sh local|gcp < locust/verify-users.sql")


if __name__ == "__main__":
    main()
