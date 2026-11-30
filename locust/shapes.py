"""Step load profile for the autoscaling experiments.

The number of users rises in steps and then drops, so that both the scale-up
(HPA, cluster autoscaler) and the delayed scale-down can be observed.
Use together with the locustfile:

  locust -f locustfile.py,shapes.py --host http://<ip> --headless --csv results/step

Configuration through environment variables:
  KITAPP_STEPS        users of each step            (default "50,100,200,300,400")
  KITAPP_STEP_SECONDS duration of each step         (default 300)
  KITAPP_SPAWN_RATE   users started per second      (default 10)
  KITAPP_COOLDOWN     seconds at KITAPP_COOLDOWN_USERS after the last step (default 600)
  KITAPP_COOLDOWN_USERS users during the cool-down  (default 20)
"""

import os

from locust import LoadTestShape


class StepLoadShape(LoadTestShape):
    steps = [int(s) for s in os.environ.get("KITAPP_STEPS", "50,100,200,300,400").split(",")]
    step_seconds = int(os.environ.get("KITAPP_STEP_SECONDS", "300"))
    spawn_rate = float(os.environ.get("KITAPP_SPAWN_RATE", "10"))
    cooldown = int(os.environ.get("KITAPP_COOLDOWN", "600"))
    cooldown_users = int(os.environ.get("KITAPP_COOLDOWN_USERS", "20"))

    def tick(self):
        t = self.get_run_time()
        step = int(t // self.step_seconds)
        if step < len(self.steps):
            return self.steps[step], self.spawn_rate
        if t < len(self.steps) * self.step_seconds + self.cooldown:
            return self.cooldown_users, self.spawn_rate
        return None  # stop the test
