# Approval card

Nothing is merged into `main` until the owner has read this card and answered yes.
One card per release pull request.

**Pull request:** #___, commit `_______`
**What changes on the live site:**
-

| Stage | Result | Details |
| --- | --- | --- |
| 1. Dev | | tests, syntax, build |
| 2. Security, automated | | Gitleaks, npm audit, approved domains |
| 2. Security, review | | reviewer who did not write the code |
| 3. Preview | | address |
| 4. Tester, E2E | | passed / skipped / failed, per profile |
| 4. Tester, review | | reviewer who did not write the code |

**Security notes** (blocking or not, each with a file and line):
-

**Tester notes** (each with the exact address):
-

**After release:** short checks on the live site and their result.
