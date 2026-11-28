# Jenkins CI/CD Automation & DevSecOps Pipeline

An end-to-end CI/CD and container deployment project integrating **Jenkins, GitHub Actions, SonarQube Cloud, Trivy, Docker, GitHub Container Registry (GHCR), and Node.js**.

**Repository:** [GitHub – Jenkins CI/CD Pipeline](https://github.com/GitWithKomal/jenkins-ci-cd-pipeline)

## 1. Project Overview

This project automates application validation, Docker image creation, vulnerability scanning, image publishing, and controlled deployment using Jenkins.

It also uses GitHub Actions for repository-level validation and SonarQube Cloud for automated code quality analysis.

The objective is to demonstrate a practical CI/CD and DevSecOps workflow with repeatable validation, security checks, deployment approval, health verification, and rollback handling.

## 2. Architecture

### High-level workflow

```mermaid
flowchart TD
    A[Developer Pushes Code] --> B[GitHub Repository]
    B --> C[GitHub Actions]
    C --> D[Install Dependencies]
    D --> E[Syntax Check and Tests]

    B --> F[SonarQube Cloud]
    F --> G[Automatic Code Analysis]

    B --> H[Jenkins Pipeline]
    H --> I[Checkout and Validate]
    I --> J[Build Docker Image]
    J --> K[Trivy Security Scan]
    K --> L[Push Image to GHCR]
    L --> M[Manual Deployment Approval]
    M --> N[Deploy Candidate Container]
    N --> O[Health Verification]
    O --> P[Application Running]
```

**Important:** GitHub Actions, SonarQube Cloud, and Jenkins are separate workflows. GitHub Actions validates pushes and pull requests; SonarQube Cloud performs automatic analysis; Jenkins handles the Docker build, security gate, image publishing, and deployment.

### Deployment architecture

```mermaid
flowchart TD
    A[Jenkins] --> B[GHCR - Versioned Docker Image]
    B --> C[Local Docker Engine]
    C --> D[Candidate Container]
    D --> E{Health Check Passed?}
    E -->|Yes| F[Promote Candidate]
    E -->|No| G[Rollback]
    F --> H[Application on Host Port 3001]
    F --> I[Previous Container Retained as Backup]
```

The deployment uses a local Docker Engine. The previous container is stopped before the candidate starts because both use the same host port. This is a controlled deployment with rollback handling, not a zero-downtime deployment.

## 3. Technology Stack

| Area | Technologies |
|---|---|
| Application | Node.js, Express |
| CI/CD | Jenkins, GitHub Actions |
| Code Quality | SonarQube Cloud |
| Containerization | Docker |
| Registry | GitHub Container Registry |
| Security Scanning | Trivy |
| Testing | Node.js Test Runner, Supertest |
| Source Control | Git, GitHub |
| Infrastructure | Docker Engine, Docker Compose concepts |

## 4. Repository Structure

```text
jenkins-ci-cd-pipeline/
├── .github/
│   └── workflows/
│       └── pr-validation.yml
├── app/
│   └── src/
│       ├── app.js
│       └── server.js
├── tests/
├── Dockerfile
├── Dockerfile.jenkins
├── Jenkinsfile
├── package.json
├── package-lock.json
└── README.md
```

## 5. GitHub Actions – CI Validation

**Workflow:** [PR Validation](https://github.com/GitWithKomal/jenkins-ci-cd-pipeline/blob/main/.github/workflows/pr-validation.yml)

Triggers:
- Push to `main`
- Pull requests targeting `main`

Workflow steps:
1. Checkout repository.
2. Set up Node.js 22.
3. Install dependencies using `npm ci`.
4. Run JavaScript syntax validation.
5. Execute automated tests.

**Verified execution:** Commit `863d781` completed successfully after a push to `main`. The pull-request trigger is configured but has not yet been verified with an actual pull request.

This workflow performs validation only; it does not deploy the application.

## 6. SonarQube Cloud – Code Quality

SonarQube Cloud Automatic Analysis is configured for the GitHub repository.

It provides automated code analysis and Quality Gate evaluation.

**Verified result:** Quality Gate – PASSED after addressing the reported Dockerfile security findings.

SonarQube analysis is separate from Jenkins. Its Quality Gate is not currently configured as a blocking Jenkins pipeline stage. Automatic Analysis does not currently provide code coverage for this project.

## 7. Jenkins CI/CD Pipeline

**Pipeline definition:** [Jenkinsfile](https://github.com/GitWithKomal/jenkins-ci-cd-pipeline/blob/main/Jenkinsfile)

The Jenkins pipeline includes:

| Stage | Purpose |
|---|---|
| Checkout | Retrieve source code |
| Install Dependencies | Install npm packages |
| Syntax Check | Validate JavaScript syntax |
| Automated Tests | Execute application tests |
| Build Docker Image | Create versioned application image |
| Trivy Security Scan | Check HIGH and CRITICAL vulnerabilities |
| Push Image to GHCR | Publish image to container registry |
| Deployment Approval | Require manual approval (10-minute timeout) |
| Deploy and Health Check | Deploy candidate and verify application health |

Images are tagged using the Jenkins build number:

```text
ghcr.io/gitwithkomal/jenkins-ci-cd-api:<BUILD_NUMBER>
```

Jenkins uses a custom image defined in `Dockerfile.jenkins`, containing Jenkins LTS with JDK 21, Docker CLI, and Buildx.

## 8. Docker Security – Trivy

The application Dockerfile uses Node.js 22 Alpine and installs production dependencies only.

Security hardening includes:
- Applying available Alpine package updates.
- Disabling npm lifecycle scripts during production dependency installation.
- Cleaning npm cache and removing npm from the runtime image.
- Running Trivy vulnerability scanning before publishing the image.

The Trivy stage is configured to fail the pipeline when HIGH or CRITICAL vulnerabilities are detected.

Trivy is pinned to version `0.76.2`.

## 9. Deployment and Rollback

After image publishing, Jenkins requests manual deployment approval.

The deployment process:

1. Identifies the existing application container.
2. Stops the previous container.
3. Starts a candidate container using the approved image.
4. Waits for Docker health status to become `healthy`.
5. Renames the previous container as a build-specific backup.
6. Promotes the candidate container.
7. Verifies the promoted container's health.
8. Executes an application `/health` endpoint check.

If deployment verification fails, rollback logic attempts to remove the failed candidate and restore the previous container.

**Application endpoints:**

| Endpoint | Purpose |
|---|---|
| `http://localhost:3001/` | Application information |
| `http://localhost:3001/health` | Application health |
| `http://localhost:3001/api/v1/status` | API status |

The container listens on port `3000`, mapped to host port `3001`.

## 10. Implementation and Validation Evidence

### Jenkins

**Verified:** Jenkins Build #6 completed successfully.

The pipeline completed validation, Docker build, Trivy scan, GHCR publishing, manual approval, deployment, and health verification.

Deployed image:

```text
ghcr.io/gitwithkomal/jenkins-ci-cd-api:6
```

### Application testing

Four automated tests passed:

- Application information endpoint.
- Health endpoint.
- API status endpoint.
- Unknown route returns 404.

**Result:** 4 passed, 0 failed.

### Docker hardening verification

A separate image, `sonar-test`, was built and independently tested. Its container started successfully, reported healthy status, and returned `UP` from the health endpoint.

It was tested separately and did not replace the deployed `:6` image.

### GitHub Actions

The PR Validation workflow completed successfully on a push to `main`.

### SonarQube Cloud

The project Quality Gate reported PASSED after the Dockerfile findings were addressed.

## 11. Run Locally

### Prerequisites

- Git
- Node.js 22
- npm
- Docker
- Jenkins with Docker CLI and Docker socket access

### Install and validate

```bash
git clone https://github.com/GitWithKomal/jenkins-ci-cd-pipeline.git
cd jenkins-ci-cd-pipeline

npm ci
npm run check
npm test
```

### Build and run the application

```bash
docker build -t jenkins-ci-cd-api:local .

docker run -d \
  --name jenkins-ci-cd-api-local \
  -p 3001:3000 \
  jenkins-ci-cd-api:local
```

Check:

```bash
curl http://localhost:3001/health
```

## 12. Security Considerations and Limitations

- Registry credentials are stored in Jenkins credentials rather than committed to the repository.
- Docker registry authentication uses standard input for the token.
- Trivy checks HIGH and CRITICAL vulnerabilities before image publishing.
- npm lifecycle scripts are disabled during production dependency installation.
- SonarQube Quality Gate is not currently enforced by Jenkins.
- Docker socket access grants powerful control over the host Docker daemon.
- Deployment runs on a local Docker Engine and does not provide high availability or zero downtime.
- Production environments should use appropriately isolated agents and carefully controlled Docker access.

## 13. Future Improvements

- Verify GitHub Actions using an actual pull request.
- Integrate code coverage reporting with SonarQube.
- Add image signing and provenance verification.
- Introduce isolated build and deployment agents.
- Extend deployment to AWS or Kubernetes.
- Add deployment notifications and operational monitoring.

---

**Project Repository:** [GitWithKomal/jenkins-ci-cd-pipeline](https://github.com/GitWithKomal/jenkins-ci-cd-pipeline)

**Workflow:** [GitHub Actions](https://github.com/GitWithKomal/jenkins-ci-cd-pipeline/actions)

**Pipeline:** [Jenkinsfile](https://github.com/GitWithKomal/jenkins-ci-cd-pipeline/blob/main/Jenkinsfile)
