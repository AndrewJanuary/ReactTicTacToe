# GitHub Actions Migration Learnings

A record of Andrew's learnings whilst moving deployment of a simple React app from GitLab CI to GitHub Actions using Claude Code.

*Status: complete. GitHub Actions has deployed the latest `main` of the app to prod since 2026-12-18. Last updated 2026-12-21.*

## Background Context

Earlier in 2026 I created a simple React application based on [the classic React Tic Tac Toe tutorial](https://react.dev/learn/tutorial-tic-tac-toe) to support React upskilling prior to a client engagement. As the application grew, I implemented a basic CI/CD pipeline in GitLab. Later in 2026 I started defining a backlog of features and improvements based on user feedback and a series of UX designs built with Claude Design. 

GitLab was the client's CI platform of choice; as a result, I've mostly ignored the last year's worth of [improvements and changes to GitHub Actions](https://blog.github.com/changelog/) and forgotten lots of previously useful stuff I once knew. Then came December, and the opportunity to pick some of this back up again and try to use it as an excuse to upskill on Claude Code at the same time.

The repo itself is here: https://github.com/AndrewJanuary/ReactTicTacToe

### Objectives

- Upskill on using Claude Code for refactoring and tech debt tasks such as this
- Revise AWS topics
- Revise GitHub Actions topics
- Address known tech debt and make it easier to maintain this project in the future

### Existing Application State

The app is a simple two-player Tic Tac Toe browser game. It detects a winner, keeps a move history you can jump back through, and lets players edit their names. It's a single-page React 19 app built with Create React App, and it was already deployed and running in production at [d1i2gi3rbd2tki.cloudfront.net](https://d1i2gi3rbd2tki.cloudfront.net/).

The following test coverage was already in place:
- **Unit and component tests** with Jest and React Testing Library: rendering, alternating turns, detecting a winner, and the board and squares.
- **End-to-end tests** with Playwright on Chromium, Firefox and WebKit: the initial page state, plus an axe accessibility scan against WCAG 2.1 AA.

### Existing AWS Infrastructure

The existing application already used an S3 bucket to host the built application files and CloudFront as its CDN. The GitLab deployment job interacted with AWS services via the AWS CLI, running inside GitLab containers based on [GitLab's own aws-base image](https://docs.gitlab.com/ci/cloud_deployment/).

There were several known items of build/infra tech debt left over from the initial implementation:

- The GitLab job used long-lived fixed IAM user access key and secret credentials all stored as project variables in GitLab.
- The S3 bucket name and CloudFront distribution ID were hard-coded into the GitLab deployment job.
- Playwright only ran against production after each deploy. There was no pre-deploy Playwright gate, and MRs didn't run Playwright at all.
- Every push to GitLab `main` deployed automatically, with no way to pause deploys short of editing the pipeline.
- The build and unit tests used the `node:latest` image, so the Node version could change without notice.
- The GitHub repo was a copy of the GitLab code, synced by hand, with no CI of its own.

#### Deployment architecture before the migration

This reflects GitLab `main` at `d7d9ebb` and GitHub `main` at `e0011d8`. GitLab CI was the only pipeline, and it deployed with long-lived IAM user access keys.

```mermaid
flowchart LR
    dev(["Developer"])
    user(["Player's browser"])

    subgraph github["GitHub: AndrewJanuary/ReactTicTacToe"]
        ghrepo["Repo: copy of the app code<br/>(synced by hand, no CI)"]
    end

    subgraph gitlab["GitLab: AJanuary/GitLab-ReactTicTacToe"]
        glrepo["Repo: source of truth"]
        subgraph glci["GitLab CI (.gitlab-ci.yml, node:latest)"]
            direction TB
            build["build<br/>npm run build"]
            unit["unit-tests<br/>Jest + RTL, coverage"]
            deploy["deploy-to-production<br/>automatic on main"]
            e2e["playwright-tests<br/>against prod URL"]
            smoke["smoke-tests<br/>(placeholder)"]
            build --> unit --> deploy
            deploy --> e2e
            deploy --> smoke
        end
        vars[/"CI/CD variables:<br/>AWS access key + secret"/]
    end

    subgraph aws["AWS (eu-west-2)"]
        iamuser["IAM user<br/>(long-lived access keys)"]
        s3[("S3 bucket")]
        cf["CloudFront distribution"]
    end

    dev -- "git push" --> glrepo
    dev -. "manual copy" .-> ghrepo
    glrepo --> build
    vars --> deploy
    deploy -- "authenticates as" --> iamuser
    deploy -- "aws s3 sync --delete" --> s3
    deploy -- "create-invalidation" --> cf
    e2e -- "HTTPS" --> cf
    user -- "HTTPS d1i2gi3rbd2tki.cloudfront.net" --> cf
    cf -- "origin" --> s3
```

## The Original Plan

The plan was drafted in Claude Code's plan mode before any changes were made, then reviewed and carried out one phase at a time. Its goal was for GitHub Actions to build, test and deploy to the *existing* S3 and CloudFront infrastructure, with no changes to the hosting, test coverage or application functionality itself.

Three decisions shaped it:

| Decision | Choice | Alternative rejected |
|---|---|---|
| How GitHub logs in to AWS | **OIDC with an IAM role**, so no stored keys | Copy GitLab's IAM user keys into GitHub secrets |
| What happens to GitLab CI | **Keep building and testing; make its deploy manual** | Run both pipelines' deploys in parallel, or retire GitLab CI |
| Where Playwright runs | **Both**: against a local build before deploy (as a gate) and against prod after | Post-deploy only (as GitLab did), or pre-deploy only |

The plan's phases: clean the branch (0), housekeeping (1), make the Playwright target configurable (2), AWS OIDC setup (3), the GitHub workflow (4), and turning off GitLab deploys (5). It ended with a verification checklist: local runs, a PR run with deploy skipped, a no-op AWS login check, then the first deploy. How each phase turned out is in [Phases of Work](#phases-of-work), and where the plan had to change is in [Adjustments to the plan](#adjustments-to-the-plan).

### Why OIDC

The existing GitLab deployment used a specific IAM user's access key and secret, stored as GitLab CI/CD variables. This posed several maintainability, observability and security risks (see the table below). With OIDC, GitHub instead presents a signed, short-lived identity token for the job, and AWS exchanges it for temporary credentials on a role.

| | IAM user keys (GitLab) | OIDC role (GitHub Actions) |
|---|---|---|
| Secrets stored in CI | Access key and secret, indefinitely | None. Only the role ARN, which isn't secret |
| Credential lifetime | Until manually rotated | About an hour, issued per job |
| Who can use them | Anyone who obtains the keys, from anywhere | Only GitHub Actions jobs from `AndrewJanuary/ReactTicTacToe` in the `production` environment (the trust policy's `sub` condition) |
| What they can do | Whatever the IAM user's policies allow | Only list and write the one bucket, and create and read invalidations on the one distribution |
| Rotation | A manual chore; easy to forget | Not needed |
| Revoking access | Delete or deactivate the keys, then update CI | Edit the trust policy or delete the role; nothing to clean up in CI |
| Audit trail | Actions show as the IAM user | Actions show as `assumed-role/github-actions-reacttictactoe-deploy/GitHubActions` in CloudTrail |

The cost was a one-off setup: an identity provider and a role in IAM, plus `id-token: write` permission on the deploying jobs. Getting the setup right was also where several of the problems below came from: the wrong AWS profile, an unreplaced account ID in the policy, and the provider ARN pasted instead of the role ARN.

### Other improvements in the plan

- **Tests gate the deploy.** Unit tests and Playwright (against a locally served build) must pass before `deploy` runs, rather than finding problems in prod afterwards. Playwright post-deploy smoke tests run against prod after each deploy.
- **One set of tests for every environment.** `BASE_URL` replaced hard-coded URLs used in tests.
- **Every PR is checked.** PRs run build, unit tests and Playwright; GitLab ran only build and unit tests on MRs.
- **No hard-coded infrastructure.** The bucket, distribution, region, role and prod URL are variables in GitHub's `production` environment, not values in the workflow.
- **Safer deploys:**
  - Only one deploy can run at a time.
  - The job waits for the CloudFront invalidation to complete before the smoke tests start.
  - Deploys only run from `main`.
- **A go-live feature switch.** `DEPLOY_ENABLED` let the workflow be merged and the AWS login checked (`aws-check`) before the first real deploy. Unsetting it pauses deploys without a code change. (Added during the work, not in the original plan.)
- **A fallback.** GitLab's deploy became manual rather than being deleted as a potential fallback option.
- **Repo hygiene.** Build output and test results are ignored, and `.gitattributes` normalises line endings, which had caused false merge conflicts in the past.

## Phases of Work

| Phase | Outcome |
|---|---|
| 0. Clean the branch | Unrelated additional feature work moved to its own branch, `player-input-initial-state` |
| 1. Housekeeping | `.gitignore` additions and `.gitattributes` (LF), merged in PR #2 |
| 2. Configurable Playwright URL | `BASE_URL` plus a local `webServer`, merged in PR #2 |
| 3. AWS OIDC setup | GitHub OIDC provider and the `github-actions-reacttictactoe-deploy` role, restricted to the `production` environment |
| 4. Workflow | `.github/workflows/ci-cd.yml`, on `main` via PR #4 (PR #3 merged into the wrong branch). `aws-check` passes |
| 5. GitLab deploy to manual | Done on GitLab (`f3ddea3`): `when: manual` and `allow_failure: true`. Post-deploy checks still run |
| Go-live | `DEPLOY_ENABLED=true` set; merging PR #5 (this doc) triggered the first GitHub deploy, run 50350169770, on 2026-12-18. `deploy` and `e2e-prod` passed |

Related fix along the way: PR #1 corrected the CloudFront invalidation command in `.gitlab-ci.yml`.

### Final pipeline

**GitHub Actions** (`.github/workflows/ci-cd.yml`; Ubuntu 24.04, Node 24) is the deploying pipeline:

| Job | Runs on | Does |
|---|---|---|
| `build` | PRs, pushes to `main`, manual runs | `npm run build`, uploads `build/` |
| `unit-tests` | same | `npm run test:ci` |
| `e2e-local` | same | Playwright against the locally served build (browser install has a 10-minute timeout) |
| `aws-check` | manual runs only | Assumes the role and lists the bucket; changes nothing |
| `deploy` | pushes to `main` when `DEPLOY_ENABLED == 'true'` | Assumes `github-actions-reacttictactoe-deploy` via OIDC, `s3 sync --delete`, CloudFront invalidation, waits for it to complete. One deploy at a time |
| `e2e-prod` | after `deploy` | Playwright against `https://d1i2gi3rbd2tki.cloudfront.net` |

The first deploy took about 4 minutes from merge to `e2e-prod` passing; `deploy` itself took 30 seconds.

**GitLab CI** still builds and tests on MRs and `main`. Its `deploy-to-production` job is now a manual fallback that uses the original IAM user keys. `playwright-tests` and `smoke-tests` still run against prod on `main`.

**AWS:** the GitHub OIDC provider (created in the console) and the `github-actions-reacttictactoe-deploy` role were created in Andrew's AWS account. The role can only be assumed from this repo's `production` environment, and it can only write to the bucket and invalidate the distribution. Its policies exist only in AWS; see *Infrastructure as code* below.

#### Deployment architecture after the migration

GitHub Actions is now the deploying pipeline. It has no stored AWS credentials: each deploy job swaps a short-lived GitHub OIDC token for temporary credentials on the deploy role. GitLab still tests, and keeps a manual deploy as a fallback using the original IAM user keys.

```mermaid
flowchart LR
    dev(["Developer"])
    user(["Player's browser"])

    subgraph github["GitHub: AndrewJanuary/ReactTicTacToe"]
        ghrepo["Repo<br/>PRs into main"]
        subgraph gha["GitHub Actions (ci-cd.yml, Ubuntu 24.04, Node 24)"]
            direction TB
            build["build"]
            unit["unit-tests<br/>Jest + RTL"]
            e2elocal["e2e-local<br/>Playwright vs local build"]
            deploy["deploy<br/>push to main + DEPLOY_ENABLED"]
            e2eprod["e2e-prod<br/>Playwright vs prod"]
            awscheck["aws-check<br/>manual, read-only"]
            build --> e2elocal
            unit --> deploy
            e2elocal --> deploy
            deploy --> e2eprod
        end
        envvars[/"production environment variables:<br/>role ARN, region, bucket,<br/>distribution, prod URL"/]
    end

    subgraph gitlab["GitLab: AJanuary/GitLab-ReactTicTacToe"]
        glci["GitLab CI<br/>build, unit-tests,<br/>playwright-tests + smoke-tests vs prod"]
        gldeploy["deploy-to-production<br/>manual fallback"]
        glvars[/"CI/CD variables:<br/>AWS access key + secret"/]
    end

    subgraph aws["AWS (eu-west-2)"]
        oidc["IAM OIDC provider<br/>token.actions.githubusercontent.com"]
        role["IAM role<br/>github-actions-reacttictactoe-deploy<br/>trusts: this repo's production environment"]
        iamuser["IAM user<br/>(long-lived keys, fallback only)"]
        s3[("S3 bucket")]
        cf["CloudFront distribution"]
    end

    dev -- "git push / PR" --> ghrepo
    ghrepo --> build
    ghrepo --> unit
    envvars --> deploy
    envvars --> awscheck
    deploy -- "OIDC token" --> oidc
    awscheck -- "OIDC token" --> oidc
    oidc -- "AssumeRoleWithWebIdentity" --> role
    role -. "temporary credentials (~1h)" .-> deploy
    deploy -- "s3 sync --delete" --> s3
    deploy -- "create-invalidation + wait" --> cf
    e2eprod -- "HTTPS" --> cf

    glvars --> gldeploy
    gldeploy -. "manual only" .-> iamuser
    glci -- "HTTPS" --> cf

    user -- "HTTPS d1i2gi3rbd2tki.cloudfront.net" --> cf
    cf -- "origin" --> s3
```

**What changed from the original architecture**
- **Credentials:** no AWS keys are stored in GitHub. The role can only be assumed by this repo's `production` environment, and it can only write to the one bucket and invalidate the one distribution.
- **Test gates:** unit tests and Playwright against a local build must pass before anything deploys, and every PR runs them.
- **Deploy control:** deploys only run from `main`, one at a time, and can be paused with the `DEPLOY_ENABLED` repository variable.
- **Configuration:** the bucket, distribution, region, role and prod URL are environment variables, not hard-coded values.
- **GitLab:** keeps its test and prod-check jobs. Its deploy (the only remaining use of long-lived keys) now runs only when triggered by hand.

---

## Unanticipated problems

### The two repos had drifted apart
- GitHub `main` had a single commit, "Update app, tests and configs to match GitLab", while GitLab `main` had 55 commits since the shared base. A commit count made GitLab look far ahead, but the file contents were identical except for one file.
- **Lesson:** compare *contents* (`git diff origin/main gitlab/main`), not just history (`git rev-list --count`), when a repo has been synced by copying files.

### A latent bug in the GitLab deploy job
- The CloudFront invalidation line had `{CLOUDFRONT_DIST}--paths`: a missing `$` and a missing space. Moving the values from hard-coded strings to CI variables had introduced a bug that hadn't run yet. It was found only by diffing GitHub against GitLab. Fixed in PR #1.

### Git in WSL had no credentials or identity
- `git pull` failed because WSL git had no credential helper and couldn't prompt for a login. It works by pointing at Git for Windows' credential manager. Use the `ucrt64` path; the `mingw64` path is deprecated.
- WSL git had no `user.name` or `user.email`. It's now set to the GitHub noreply address, and the one commit made before that was amended.

### The `gh` CLI wasn't available
- PRs were opened through the GitHub REST API instead, using the token the credential manager already held.
- Downloading Actions job logs through the API needs a client that drops the `Authorization` header on redirect, such as `curl -L`. Python's `urllib` forwards it and gets a 401 from the log storage.

### AWS CLI profiles weren't what they looked like
- The initial AWS profile used looked like an SSO profile, but it was short-term keys pasted from the AWS access portal, so `aws sso login` failed with "Missing … sso_start_url".
- Two AWS accounts were configured. The new role had to be created in the account that owns the bucket, the distribution and the OIDC provider.
- The working route was `aws login --profile ReactTicTacToe`, the console-credentials sign-in, as an admin IAM user.
- The AWS CLI was installed on Windows only, not in WSL. The commands were run from Git Bash, which needs bash syntax: `\` for line continuation and `export`/`unset` for environment variables.

### Role creation failed with `MalformedPolicyDocument`
- The error read "Federated principals must be valid domain names or SAML metadata ARNs": the trust policy's provider ARN wasn't valid, almost certainly because `<ACCOUNT_ID>` was left unreplaced.
- **Fix:** generate the policy from the real provider ARN (`aws iam list-open-id-connect-providers`) rather than editing placeholders by hand.

### The stacked PR merged into the wrong branch
- PR #3 was stacked on PR #2's branch. GitHub only retargets a stacked PR when its base branch is *deleted*. The branch was kept, so PR #3 merged into `github-actions-deployment` and the workflow never reached `main`.
- Symptom: no workflow in the Actions tab, because GitHub only lists workflows on the default branch. Fixed with PR #4.
- **Lesson:** either delete head branches on merge (a repo setting), or retarget stacked PRs by hand before merging them.

### `ubuntu-latest` moved to Ubuntu 26.04
- The first CI run failed in `npx playwright install --with-deps`: "Playwright does not support chromium on ubuntu26.04-x64" with the locked Playwright 1.58.0.
- Runners are now pinned to `ubuntu-24.04`, which matches GitLab's `playwright:v1.58.0-noble` image.
- **Lesson:** `-latest` runner labels can change under you. Pin the OS, and upgrade it deliberately alongside Playwright.

### The Playwright browser install hung on 24.04
- Interestingly this is very similar to, if not the same as, an issue we encountered during the client project during 2026.
- On the first 24.04 run, `npx playwright install --with-deps` installed the system packages (about 30 seconds), then downloaded Chromium (167 MiB in about 1.5 seconds). It then hung at "100%" for 13 minutes with no further output, until we cancelled it.
- Cancelling and re-running the failed job was the immediate fix.
- GitHub doesn't serve a job's log until the job ends. To see where a still-running job is stuck, cancel the run and download that attempt's logs (`/actions/runs/{id}/attempts/{n}/logs`).
- The re-run hung in exactly the same place, so the hang wasn't transient. The suspect was `node-version: lts/*`, which now resolves to **Node 26**; Playwright 1.58 predates it, and local development (where the install works) uses Node 22. This was later confirmed: see the next section.
- **Lesson:** give slow network steps their own `timeout-minutes` so a hang fails fast. The install step now has `timeout-minutes: 10` (`e1327c1`), which caught a later Node 26 hang at about 10.5 minutes instead of 30. The pre-built Playwright container, with browsers and system packages already installed, remains a fallback option.

### Pinning Node to 22 broke `npm ci`
- On Node 22, `npm ci` failed in `build` and `unit-tests` with "Missing: yaml@2.9.1 from lock file".
- The lock file had been generated locally by **npm 11.8.0**, upgraded separately on top of Node 22.24. Node 22 on CI ships **npm 10.9.9**.
- npm 10 requires the optional peer dependency `yaml@^2` (from `tailwindcss` → `postcss-load-config`) to be in the lock file; npm 11 omits it.
- CI is now pinned to **Node 24**, which ships npm 11 and is supported by Playwright 1.58.
- **Result:** on Node 24 (npm 11.19.1), the run for `a8a4926` passed. The browser install took 51 seconds with no hang, and all 6 Playwright tests passed. That confirms the hang was specific to Node 26.
- **Lesson:** the *npm* version matters as much as the Node version for `npm ci`. Pin both locally and in CI, for example with `.nvmrc` plus the `engines` and `packageManager` fields in `package.json`.

### The GitLab "manual deploy" change landed on the wrong rules
- The first attempt (`afd5032`) added `- when: manual` and `- allow_failure: true` to `.standard-rules`, which `build` and `unit-tests` use, instead of to `deploy-to-production`'s own `rules:`.
- Each `-` starts a new rule, so these became two extra catch-all rules rather than options on the `main` rule. The deploy stayed automatic, and `build`/`unit-tests` started appearing as manual jobs on other branches.
- **Fix:** put `when: manual` and `allow_failure: true` on the deploy job's `if:` rule, indented to the same level as `if`. Without `allow_failure: true`, a manual job created through `rules:` blocks the pipeline.

### `aws-check` looked hung: the wrong ARN in `AWS_ROLE_ARN`
- The first `aws-check` run sat in `configure-aws-credentials` with no output. `AWS_ROLE_ARN` held the OIDC **provider** ARN (`…:oidc-provider/token.actions.githubusercontent.com`) instead of the **role** ARN (`…:role/github-actions-reacttictactoe-deploy`).
- When AWS rejects the role assumption, the action retries with growing delays before printing an error, so a misconfiguration looks like a hang.
- Environment variable values can be read through the API (`/environments/production/variables`), which made this quick to spot.
- With the role ARN fixed, `aws-check` assumed `assumed-role/github-actions-reacttictactoe-deploy/GitHubActions` and listed the bucket.
- **Lesson:** if `configure-aws-credentials` takes more than about 30 seconds, check the role ARN, the trust policy's `sub` and `aud`, and the region before waiting for it.

### The first deploy didn't change the bundle filename
- After the first deploy, the live page still loaded `main.e7a3086b.js`. CRA names bundles by content hash, and PR #5 was docs-only, so the build was byte-for-byte the same as what was already live.
- The proof of the deploy was the `last-modified` header (17:33:15 GMT, the time of the deploy job) and the `upload:` lines in the `deploy` log.
- **Lesson:** to verify a deploy of unchanged code, check object timestamps, not asset names.

### GitLab API access
- Git's GitLab login (from the credential manager) only covers repository access. Reading pipeline status through the API needs a token with `read_api` scope.

---

## Adjustments to the plan

| Plan said | What changed | Why |
|---|---|---|
| Check the AWS role with a manual run *before* merging | Merge first, with deploys off; run `aws-check` from `main` | A workflow can only be run manually once it's on the default branch |
| Deploy on every push to `main` | Deploy also requires repository variable `DEPLOY_ENABLED=true` | Lets the workflow land safely; `aws-check` passes before the first real deploy |
| Store AWS values as environment variables | They are, but the deploy switch is a *repository* variable | A job's `if:` can't read environment-scoped variables |
| Pass the prod URL to `e2e-prod` from the environment | Passed as a `deploy` job output | Avoids a second `production` deployment entry just to read `PROD_URL` |
| GitLab deploy job: remove or make manual | Make manual (decided) | Keep a fallback until GitHub deploys are proven |
| `ubuntu-latest` runners | `ubuntu-24.04` | See above |
| `node-version: lts/*` | `node-version: 24` (22 tried first) | `lts/*` became Node 26 (Playwright hang); Node 22's npm 10 rejected the npm 11 lock file |
| One PR for the workflow | PR #3 (stacked, merged into the wrong branch), then PR #4 | See above |
| A docs-only change as the first deploy | As planned (PR #5) | Proved the pipeline without changing the app |
| Commit the IAM policy JSON to `infra/aws/` (suggested) | Deferred; policies kept locally and in AWS | Not needed by the pipeline. Infrastructure as code (Terraform) postponed until hosted Terraform (HCP) reliability settles |

---

## Additional learnings

- **Environment-scoped OIDC trust is a good default.** A `sub` of `repo:<owner>/<repo>:environment:production` means only jobs in that environment can assume the role, not every workflow in the repo.
- **Make the test target configuration, not code.** `page.goto('/')` with `baseURL` from `BASE_URL` lets the same specs test a local build before deploy and prod after it.
  - From WSL, the Windows `npm` only sees the variable if it's listed in `WSLENV` (`WSLENV=BASE_URL`).
- **WSL runs Windows processes for some tools.** `npm start` launched from WSL was a Windows process; stopping the background task left `node.exe` listening on port 3000. Check the port and kill the process by PID.
- **Least-privilege deploy permissions are small.** `s3 sync --delete` needs only `ListBucket`, `PutObject` and `DeleteObject`. The invalidation needs `CreateInvalidation`, plus `GetInvalidation` for the wait. If the bucket used KMS encryption, KMS permissions would be needed too.
- **Verify GitHub Action versions exist** before relying on a major tag (for example, check `git/ref/tags/v5` through the API).
- **Keep unrelated work out of infrastructure PRs.** Separating the `App.js` change in Phase 0 kept PRs #2 to #4 easy to review.
- **`aws s3 ls --summarize` without `--recursive` only counts top-level objects.** `aws-check` reported 2 objects for a bucket that also holds `static/`; that's expected.
- **Deployment-focused feature switches FTW!** `DEPLOY_ENABLED` let the workflow be merged, the AWS login proven, and deploys turned on without another PR. Unsetting it is also the quickest way to pause deploys.

### Infrastructure as code
- The deploy role's trust and permissions policies exist only in AWS (and as local JSON files that weren't committed). AWS is the source of truth; read them back with `aws iam get-role` and `aws iam get-role-policy`.
- Future tech debt improvements could focus on implementing the AWS resources in CloudFormation or Terraform configs. This was intentionally avoided to reduce scope, and while the HCP Terraform outage was ongoing.

---

