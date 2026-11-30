"""Kitapp load test: simulated students using the mobile app.

Each Locust user logs in with its own seeded account (data/users.csv, created
by seed.py) and then repeatedly performs weighted tasks that follow a
student's session in the app:

  task                weight  service(s)                       character
  browse_store           4    content                          read, public catalogue
  open_library           3    content                          read, per user
  solve_test             4    content (questions) + exam       read + write (main write path)
  view_progress          2    exam + user                      read, aggregation queries
  shop                   1    content + commerce               write, transactional

Run (see README):
  locust -f locustfile.py --host http://<ingress-ip>
  locust -f locustfile.py,shapes.py --host ... --headless --csv results/step
"""

import csv
import os
import random
import threading
import uuid
from collections import deque
from pathlib import Path

from locust import HttpUser, between, events, task
from locust.exception import StopUser

USERS_FILE = Path(os.environ.get("KITAPP_USERS_FILE", Path(__file__).parent / "data" / "users.csv"))
CORRECT_ANSWER_RATE = float(os.environ.get("KITAPP_CORRECT_RATE", "0.7"))
OPTIONS = ["A", "B", "C", "D", "E"]

# ---------------------------------------------------------------------------
# Account allocation: every simulated user needs a distinct account, because a
# new login invalidates the previous session of the same account.
# With several worker processes (KITAPP_WORKER_COUNT=n), worker k uses
# accounts k, k+n, k+2n, ...
# ---------------------------------------------------------------------------
# Free accounts. A user takes one on start and returns it on stop, so an
# account is never used by two running users at the same time.
_all_accounts: list[tuple[str, str]] = []
_free_accounts: deque = deque()
_partitioned = False
_account_lock = threading.Lock()


@events.init.add_listener
def load_accounts(environment, **_kwargs):
    if not USERS_FILE.exists():
        raise SystemExit(f"{USERS_FILE} not found: run seed.py first")
    with USERS_FILE.open() as fh:
        _all_accounts.extend((row["username"], row["password"]) for row in csv.DictReader(fh))


def take_account(environment) -> tuple[str, str]:
    global _partitioned
    with _account_lock:
        if not _partitioned:
            # A worker learns its index only after connecting to the master, so the
            # accounts are divided when the first user starts, not at init.
            worker_index = max(getattr(environment.runner, "worker_index", 0), 0)
            worker_count = int(os.environ.get("KITAPP_WORKER_COUNT", "1"))
            _free_accounts.extend(_all_accounts[worker_index::worker_count])
            _partitioned = True
        if not _free_accounts:
            raise StopUser()  # more users than accounts: seed more students
        return _free_accounts.popleft()


def release_account(account: tuple[str, str]) -> None:
    with _account_lock:
        _free_accounts.append(account)


class Student(HttpUser):
    # Think time between actions of a real user
    wait_time = between(1, 5)

    def on_start(self):
        self.account = take_account(self.environment)
        self.username, self.password = self.account
        self.library: list[dict] = []      # books in the user's library
        self.tests: list[int] = []         # test ids discovered while browsing
        self.store: list[dict] = []
        self.login()
        # App start: profile and library are loaded on the home screen
        self.client.get("/api/profile/me", name="/api/profile/me")
        self.refresh_library()

    def on_stop(self):
        if getattr(self, "account", None):
            release_account(self.account)
            self.account = None

    # ---------------------------------------------------------------- helpers

    def login(self):
        with self.client.post("/api/users/login", name="/api/users/login", catch_response=True,
                              json={"identifier": self.username, "password": self.password}) as resp:
            if resp.status_code != 200:
                resp.failure(f"login failed: {resp.status_code}")
                self.client.headers.pop("Authorization", None)
                return
            self.client.headers["Authorization"] = f"Bearer {resp.json()['accessToken']}"

    def get(self, url, name):
        """GET that re-logs in once if the session was invalidated."""
        resp = self.client.get(url, name=name)
        if resp.status_code == 401:
            self.login()
            resp = self.client.get(url, name=name)
        return resp

    def refresh_library(self):
        resp = self.get("/api/books/for-user", "/api/books/for-user")
        if resp.ok:
            self.library = resp.json()

    def discover_tests(self, book_id):
        topics = self.get(f"/api/topics/by-book/{book_id}", "/api/topics/by-book/[id]")
        if not topics.ok or not topics.json():
            return
        topic = random.choice(topics.json())
        tests = self.get(f"/api/tests/by-topic/{topic['id']}", "/api/tests/by-topic/[id]")
        if tests.ok:
            self.tests.extend(t["id"] for t in tests.json() if t["id"] not in self.tests)

    # ------------------------------------------------------------------ tasks

    @task(4)
    def browse_store(self):
        page = random.choice([0, 0, 0, 1])
        resp = self.get(f"/api/books/store?page={page}&size=20", "/api/books/store")
        if resp.ok:
            self.store = resp.json().get("content", []) or self.store
        if self.store:
            book = random.choice(self.store)
            self.get(f"/api/books/{book['id']}", "/api/books/[id]")
            if random.random() < 0.5:
                self.get(f"/api/books/{book['id']}/reviews?page=0&size=10", "/api/books/[id]/reviews")

    @task(3)
    def open_library(self):
        self.refresh_library()
        if self.library:
            self.discover_tests(random.choice(self.library)["id"])

    @task(4)
    def solve_test(self):
        if not self.tests:
            if not self.library:
                self.refresh_library()
            if not self.library:
                return
            self.discover_tests(random.choice(self.library)["id"])
            if not self.tests:
                return

        test_id = random.choice(self.tests)
        self.get(f"/api/tests/{test_id}", "/api/tests/[id]")
        resp = self.get(f"/api/questions/by-test/{test_id}", "/api/questions/by-test/[id]")
        if not resp.ok or not resp.json():
            return
        questions = resp.json()

        answers, times = {}, {}
        for q in questions:
            correct = q.get("correctAnswer") or random.choice(OPTIONS)
            if random.random() < CORRECT_ANSWER_RATE:
                answers[str(q["id"])] = correct
            else:
                answers[str(q["id"])] = random.choice([o for o in OPTIONS if o != correct])
            times[str(q["id"])] = random.randint(20, 180)

        body = {"testId": test_id, "userAnswers": answers, "questionTimeSeconds": times,
                "totalTimeSeconds": sum(times.values())}
        with self.client.post("/api/test-results/submit", name="/api/test-results/submit",
                              json=body, catch_response=True) as r:
            if r.status_code == 401:
                r.success()  # counted by the re-login below, not as an application error
                self.login()
            elif not r.ok:
                r.failure(f"submit failed: {r.status_code}")

    @task(2)
    def view_progress(self):
        self.get("/api/test-results/my-stats", "/api/test-results/my-stats")
        self.get("/api/test-results/my-results?page=0&size=10", "/api/test-results/my-results")
        if random.random() < 0.5:
            self.get("/api/profile/stats", "/api/profile/stats")

    @task(1)
    def shop(self):
        """Add a paid book the user does not own to the cart and check out."""
        if not self.store:
            resp = self.get("/api/books/store?page=0&size=20", "/api/books/store")
            if resp.ok:
                self.store = resp.json().get("content", [])
        candidates = [b for b in self.store if b.get("paid") and not (b.get("owned") or b.get("isOwned"))]

        cart = self.get("/api/cart", "/api/cart")
        if cart.ok and cart.json().get("items"):
            pass  # something is already in the cart: go to checkout
        elif candidates:
            book = random.choice(candidates)
            with self.client.post("/api/cart/add", name="/api/cart/add", json={"bookId": book["id"]},
                                  catch_response=True) as r:
                if r.status_code == 409:
                    # already owned or already in the cart: a valid business outcome
                    r.success()
                    book["owned"] = True
                    return
                if not r.ok:
                    r.failure(f"add to cart failed: {r.status_code}")
                    return
        else:
            return

        with self.client.post("/api/cart/checkout", name="/api/cart/checkout", catch_response=True,
                              headers={"Idempotency-Key": str(uuid.uuid4())}) as r:
            if r.status_code in (200, 201):
                self.refresh_library()
                self.store = []  # ownership changed
            elif r.status_code == 409:
                r.success()  # price changed since the book was added: valid business outcome
            else:
                r.failure(f"checkout failed: {r.status_code}")
