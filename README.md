# Jenkins-Based CI/CD Automation & DevSecOps Pipeline

An end-to-end CI/CD and container deployment project integrating **Jenkins, GitHub Actions, SonarQube Cloud, Trivy, Docker, GitHub Container Registry (GHCR), and Node.js**.

The project demonstrates automated code validation, static code analysis, Docker image vulnerability scanning, secure image publishing, controlled deployment approval, application health verification, and rollback handling.

**Repository:** [GitHub – jenkins-ci-cd-pipeline](https://github.com/GitWithKomal/jenkins-ci-cd-pipeline)

---

## Table of Contents

1. [Project Overview](#project-overview)
2. [Business Requirement](#business-requirement)
3. [Architecture](#architecture)
4. [Technology Stack](#technology-stack)
5. [Repository Structure](#repository-structure)
6. [CI Workflow – GitHub Actions](#ci-workflow--github-actions)
7. [Code Quality Analysis – SonarQube Cloud](#code-quality-analysis--sonarqube-cloud)
8. [Jenkins CI/CD Pipeline](#jenkins-cicd-pipeline)
9. [Docker Image Security](#docker-image-security)
10. [Deployment SOP](#deployment-sop)
11. [Rollback and Recovery](#rollback-and-recovery)
12. [Prerequisites and Configuration](#prerequisites-and-configuration)
13. [Run Locally](#run-locally)
14. [Validation and Execution Evidence](#validation-and-execution-evidence)
15. [Troubleshooting](#troubleshooting)
16. [Cleanup](#cleanup)
17. [Security Considerations and Limitations](#security-considerations-and-limitations)
18. [Acceptance Criteria](#acceptance-criteria)
19. [Future Improvements](#future-improvements)

---

## 1. Project Overview

This project implements an automated software delivery workflow for a Node.js REST API using Jenkins Declarative Pipeline.

The objective is to reduce manual deployment steps and introduce validation and security checks before application delivery.

The implementation combines three complementary automation components:

- **GitHub Actions:** Validates application syntax and automated tests on pushes to `main` and pull requests targeting `main`.
- **SonarQube Cloud:** Performs automatic source-code analysis and reports Quality Gate results.
- **Jenkins:** Builds, scans, publishes, and deploys Docker images after manual authorization.

The application is containerized using Docker and published to GitHub Container Registry. Jenkins deploys the versioned image to a local Docker environment, verifies its health, and retains the previous container for recovery.

This is a hands-on local CI/CD implementation, not a Kubernetes or cloud production deployment.

---

## 2. Business Requirement

A development team needs a repeatable way to validate application changes and deploy updated application versions without relying on manual image creation and container replacement.

The implementation addresses the following requirements:

| Requirement | Implementation |
|---|---|
| Validate application changes | GitHub Actions |
| Perform source-code analysis | SonarQube Cloud Automatic Analysis |
| Validate JavaScript syntax | `npm run check` |
| Execute automated tests | `npm test` |
| Package the application | Docker |
| Scan container vulnerabilities | Trivy |
| Store versioned images | GitHub Container Registry |
| Control production deployment | Jenkins manual approval |
| Verify application availability | Docker health check and API endpoint |
| Recover from deployment failure | Jenkins rollback handling |

---

## 3. Architecture

### High-level workflow

```text
                    Developer
                        |
                        v
                 GitHub Repository
                        |
           +------------+-------------+
           |            |             |
           v            v             v
      GitHub Actions  SonarQube     Jenkins
       PR Validation   Cloud        Pipeline
           |            |             |
           v            v             v
       npm ci       Automatic      Checkout
       npm check    Analysis          |
       npm test        |          Dependencies
           |       Quality Gate       |
           |            |         Syntax Check
           |            |             |
           |            |        Automated Tests
           |            |             |
           |            |        Docker Build
           |            |             |
           |            |        Trivy Scan
           |            |             |
           |            |         GHCR Push
           |            |             |
           |            |       Manual Approval
           |            |             |
           |            |       Candidate Deploy
           |            |             |
           |            |       Health Verification
           |            |             |
           |            |       Promote / Rollback
           |            |             |
           |            |          Complete
```

### Deployment architecture

```text
GitHub Repository
       |
       v
Jenkins Controller
       |
       v
Docker CLI
       |
       v
Docker Engine
       |
       +---- Pull versioned image from GHCR
       |
       +---- Start candidate container
       |
       +---- Perform health verification
       |
       +---- Promote candidate
       |
       +---- Preserve previous container
       |
       +---- Rollback if deployment fails
```

Jenkins uses Docker CLI access to communicate with the Docker Engine through the mounted Docker socket.

---

## 4. Technology Stack

| Category | Technologies |
|---|---|
| Version Control | Git, GitHub |
| CI Validation | GitHub Actions |
| CI/CD Automation | Jenkins Declarative Pipeline |
| Code Quality and Security Analysis | SonarQube Cloud |
| Container Security | Trivy |
| Application Runtime | Node.js 22 |
| Backend Framework | Express.js |
| Containerization | Docker |
| Container Registry | GitHub Container Registry |
| Testing | Node.js Test Runner, Supertest |
| Jenkins Runtime | Jenkins LTS, JDK 21 |
| Build Tools | Docker CLI, Docker Buildx |
| Automation | Shell scripting |

---

## 5. Repository Structure

```text
jenkins-ci-cd-pipeline/
│
├── .github/
│   └── workflows/
│       └── pr-validation.yml
│
├── app/
│   └── src/
│       ├── app.js
│       └── server.js
│
├── Dockerfile
├── Dockerfile.jenkins
├── Jenkinsfile
├── package.json
├── package-lock.json
└── README.md
```

### Important files

| File | Responsibility |
|---|---|
| `Jenkinsfile` | Defines Jenkins CI/CD stages and deployment logic |
| `Dockerfile` | Builds the production application image |
| `Dockerfile.jenkins` | Defines the custom Jenkins image with Docker CLI and Buildx |
| `pr-validation.yml` | Defines GitHub Actions validation |
| `app/src/app.js` | Defines Express API routes |
| `app/src/server.js` | Starts the application server |
| `package.json` | Defines dependencies and application scripts |

---

## 6. CI Workflow – GitHub Actions

**Workflow:** `PR Validation`

GitHub Actions provides an independent application validation workflow.

### Triggers

- Pushes to the `main` branch.
- Pull requests targeting the `main` branch.

### Workflow stages

| Stage | Description |
|---|---|
| Checkout Repository | Retrieves source code |
| Set up Node.js | Configures Node.js 22 |
| Install Dependencies | Executes `npm ci` |
| Syntax Check | Executes `npm run check` |
| Automated Tests | Executes `npm test` |

### Workflow configuration

The workflow uses:

- `actions/checkout@v4`
- `actions/setup-node@v4`
- Node.js 22
- Read-only repository content permission

The workflow does not build Docker images, publish containers, or perform deployment. Those responsibilities remain with Jenkins.

---

## 7. Code Quality Analysis – SonarQube Cloud

SonarQube Cloud is integrated with the GitHub repository using its GitHub App integration.

### Configuration

- Organization: `GitWithKomal`
- Project: `jenkins-ci-cd-pipeline`
- Analysis mode: Automatic Analysis
- Repository: `GitWithKomal/jenkins-ci-cd-pipeline`

### Purpose

SonarQube Cloud performs automatic source-code analysis and evaluates the configured Quality Gate.

During implementation, two Dockerfile security findings were identified:

1. npm lifecycle scripts were allowed during dependency installation.
2. The Dockerfile's curl command did not explicitly restrict redirects to HTTPS.

Both findings were addressed and the updated analysis reported:

- Quality Gate: Passed
- Selected open-issue view: No results

**Important:** SonarQube Cloud Automatic Analysis is configured independently of Jenkins. It is not currently a Jenkins pipeline stage or a blocking Jenkins deployment condition.

Code coverage is not available through the current Automatic Analysis configuration.

---

## 8. Jenkins CI/CD Pipeline

Jenkins executes the main build, security scanning, image publishing, and deployment workflow using a Declarative Pipeline.

### Pipeline configuration

| Configuration | Value |
|---|---|
| Jenkins NodeJS tool | `NodeJS-22` |
| GHCR credential ID | `ghcr-credentials` |
| Docker image | `ghcr.io/gitwithkomal/jenkins-ci-cd-api` |
| Application container | `jenkins-ci-cd-api` |
| Application host port | `3001` |
| Application container port | `3000` |
| Trivy version | `0.76.2` |

### Jenkins stages

| # | Stage | Description |
|---|---|---|
| 1 | Checkout | Retrieves source code using SCM |
| 2 | Install Dependencies | Installs dependencies using `npm ci` |
| 3 | Syntax Check | Executes `npm run check` |
| 4 | Automated Tests | Executes `npm test` |
| 5 | Build Docker Image | Creates build-number and `latest` image tags |
| 6 | Trivy Security Scan | Checks the built image for HIGH and CRITICAL vulnerabilities |
| 7 | Push Image to GHCR | Authenticates and publishes both image tags |
| 8 | Deployment Approval | Waits for manual authorization |
| 9 | Deploy and Health Check | Starts the candidate, verifies health, promotes it, and preserves the previous container |

### Image versioning

Each Jenkins build produces two tags:

```text
ghcr.io/gitwithkomal/jenkins-ci-cd-api:<BUILD_NUMBER>

ghcr.io/gitwithkomal/jenkins-ci-cd-api:latest
```

The build-number tag identifies the specific image selected for deployment.

---

## 9. Docker Image Security

### Application Dockerfile

The application image uses:

```dockerfile
FROM node:22-alpine
```

The Dockerfile includes the following hardening measures:

- Applies available Alpine package updates.
- Installs production dependencies using `npm ci --omit=dev`.
- Uses `--ignore-scripts` to prevent npm lifecycle scripts from executing during dependency installation.
- Cleans the npm cache.
- Removes the global npm installation from the runtime image.
- Copies application source code into the container.
- Defines a Docker health check against `/health`.

The application starts using Node.js directly.

### Trivy image scanning

Trivy is integrated into the Jenkins pipeline after Docker image creation and before GHCR publishing.

The scan uses:

```bash
trivy image \
  --scanners vuln \
  --severity HIGH,CRITICAL \
  --exit-code 1 \
  --no-progress \
  "$IMAGE_NAME:$BUILD_NUMBER"
```

### Security gate behaviour

- HIGH and CRITICAL vulnerabilities are checked.
- `--exit-code 1` causes the stage to fail when findings at those severities are detected.
- The GHCR push stage cannot proceed if the Trivy stage fails.

The Jenkins pipeline's automated gate is specifically configured for HIGH and CRITICAL vulnerabilities; it is not a gate for every possible finding severity.

### Custom Jenkins Docker image

`Dockerfile.jenkins` uses the Jenkins LTS image with JDK 21.

It installs:

- CA certificates
- curl
- libatomic1
- Docker CLI
- Docker Buildx plugin

The image switches back to the `jenkins` user after installation.

The Docker CLI communicates with the host Docker Engine through the Docker socket mounted into the Jenkins container. A separate Docker daemon is not installed inside the Jenkins container.

---

## 10. Deployment SOP

The deployment process follows a controlled approval and verification sequence.

### Pre-deployment checks

Before deployment:

1. Application syntax validation must pass.
2. Automated tests must pass.
3. Docker image creation must succeed.
4. Trivy HIGH/CRITICAL scan must pass.
5. Image publishing to GHCR must complete.
6. Manual deployment approval must be received.

### Deployment procedure

1. Jenkins requests manual authorization.
2. Approval is limited to a 10-minute timeout.
3. Jenkins pulls the approved build-number image from GHCR.
4. The existing application container is identified.
5. The previous container is stopped.
6. A candidate container is started using the approved image.
7. Jenkins waits for the Docker health check to report `healthy`.
8. The previous container is renamed as a backup.
9. The candidate is promoted to the primary application container.
10. Jenkins verifies the promoted container's health.
11. Jenkins tests the `/health` endpoint from inside the container.
12. The previous container is retained as a backup.

### Health verification

The application Dockerfile defines a health check against:

```text
http://127.0.0.1:3000/health
```

The Jenkins deployment stage also verifies the application endpoint after promotion.

The deployment is successful only when the health checks complete successfully.

**Deployment note:** The previous container is stopped before the candidate starts because both containers use the same host port. This implementation provides controlled deployment and rollback, but does not guarantee zero-downtime deployment.

---

## 11. Rollback and Recovery

The Jenkins deployment script includes rollback handling using an exit trap.

### Failure scenarios

| Failure | Recovery behaviour |
|---|---|
| Candidate container fails to start | Candidate is removed and previous container is restarted |
| Candidate health check fails | Candidate is removed and previous container is restarted |
| Promoted container fails verification | New container is removed and previous backup is restored |
| Deployment approval times out | Deployment is aborted before deployment begins |

### Backup naming

Previous containers are retained using a build-specific name:

```text
jenkins-ci-cd-api-backup-<BUILD_NUMBER>
```

This allows the previous application container to remain available for recovery.

Successful deployment does not automatically delete the backup.

---

## 12. Prerequisites and Configuration

### Required tools

- Git
- Docker Desktop with Linux containers
- Node.js 22 and npm for local development
- Jenkins LTS with JDK 21
- Jenkins NodeJS tool configured as `NodeJS-22`
- Docker CLI and Docker Buildx available in the Jenkins image
- GitHub repository access
- GitHub Container Registry access
- SonarQube Cloud account and GitHub App integration

### Jenkins configuration

Configure the following:

**NodeJS tool**

```text
NodeJS-22
```

**Jenkins credential**

```text
ghcr-credentials
```

The credential is used for GHCR authentication through Jenkins credential binding.

Use a GitHub token with the required package permissions. Do not commit credentials or tokens to the repository.

### GitHub Actions configuration

The PR validation workflow only requires read access to repository contents. It does not require registry credentials because it does not publish images.

### SonarQube Cloud configuration

The GitHub App is installed with access to the selected repository, and Automatic Analysis is enabled for the project.

---

## 13. Run Locally

### Install dependencies

```bash
npm ci
```

### Run syntax validation

```bash
npm run check
```

### Run automated tests

```bash
npm test
```

### Build the Docker image

```bash
docker build -t jenkins-ci-cd-api:local .
```

### Run the application

```bash
docker run -d \
  --name jenkins-ci-cd-api-local \
  -p 3001:3000 \
  jenkins-ci-cd-api:local
```

If host port `3001` is already occupied, select another available host port.

### Verify the health endpoint

```bash
curl http://localhost:3001/health
```

Expected response:

```json
{
  "status": "UP",
  "timestamp": "<ISO_TIMESTAMP>"
}
```

---

## 14. Validation and Execution Evidence

The following implementation milestones were verified during the project.

### Jenkins Build #6

The complete Jenkins CI/CD pipeline finished successfully.

Verified stages included:

- Dependency installation
- JavaScript syntax validation
- Automated tests
- Docker image build
- Trivy HIGH/CRITICAL scan
- GHCR image publishing
- Manual deployment approval
- Candidate deployment
- Container health verification
- Application endpoint verification

The deployed image was:

```text
ghcr.io/gitwithkomal/jenkins-ci-cd-api:6
```

The application was verified on host port `3001`:

```json
{
  "status": "UP"
}
```

Docker reported the application container as healthy.

### Dockerfile hardening verification

After the Dockerfile security changes, a separate test image was built:

```text
ghcr.io/gitwithkomal/jenkins-ci-cd-api:sonar-test
```

The updated image was independently verified:

| Validation | Result |
|---|---|
| Docker image build | Passed |
| Container startup | Passed |
| Docker health status | Healthy |
| `/health` endpoint | UP |
| Syntax validation | Passed |
| Automated tests | 4 passed, 0 failed |
| Trivy HIGH/CRITICAL scan | Passed |

This was a separate test image, not a replacement for the deployed `:6` image.

### GitHub Actions verification

The PR Validation workflow completed successfully after a push to `main`.

```text
Commit: 863d781
Workflow: PR Validation
Trigger: Push
Status: Success
Duration: 17 seconds
```

The pull-request trigger is configured as well; the successful execution recorded above was triggered by a push.

### SonarQube Cloud verification

The project Quality Gate reported:

```text
Quality Gate: PASSED
```

The selected issue view returned no results after the Dockerfile findings were addressed.

---

## 15. Troubleshooting

| Problem | Checks |
|---|---|
| Jenkins cannot execute Docker commands | Verify Docker CLI installation and Docker socket access |
| `npm ci` fails | Check `package-lock.json` and dependency compatibility |
| Syntax check fails | Inspect the file and line reported by Node.js |
| Automated tests fail | Inspect test output and application routes |
| Docker build fails | Check Dockerfile instructions and base-image availability |
| Trivy stage fails | Inspect the reported vulnerability severity and affected package |
| GHCR push fails | Verify Jenkins credential ID, token permissions and registry authentication |
| Deployment approval expires | Re-run the Jenkins job and approve within the configured timeout |
| Candidate health check fails | Inspect candidate container logs and Docker health status |
| Application port is unavailable | Check whether another container or process is using the host port |

Useful commands:

```bash
docker ps -a
docker logs <container_name>
docker inspect <container_name>
docker image ls
docker system df
```

---

## 16. Cleanup

Temporary test resources should only be removed after verification is complete.

The project uses separate test containers:

```text
jenkins-api-trivy-test
jenkins-api-sonar-test
```

After confirming they are no longer needed, they can be removed individually:

```bash
docker stop jenkins-api-trivy-test jenkins-api-sonar-test
docker rm jenkins-api-trivy-test jenkins-api-sonar-test
```

Their corresponding local test images can then be removed if no longer required:

```bash
docker image rm ghcr.io/gitwithkomal/jenkins-ci-cd-api:trivy-test

docker image rm ghcr.io/gitwithkomal/jenkins-ci-cd-api:sonar-test
```

Do not remove the active application container, retained deployment backups, Jenkins container, or Jenkins persistent volume as part of ordinary test cleanup.

Avoid indiscriminate Docker prune commands.

---

## 17. Security Considerations and Limitations

- GHCR credentials are stored in Jenkins credentials, not in the repository.
- Docker registry authentication uses standard input for the token.
- Temporary Docker authentication configuration is removed after the relevant pipeline operation.
- Trivy is pinned to version `0.76.2`.
- The Docker image installs production dependencies only.
- npm lifecycle scripts are disabled during production dependency installation.
- Docker download redirects are restricted to HTTPS in the Jenkins Dockerfile.
- The Docker socket grants powerful access to the host Docker daemon. This configuration is suitable for a trusted local learning environment; production deployments should use appropriately isolated agents and carefully controlled Docker access.
- SonarQube Cloud Automatic Analysis currently does not provide code coverage for this project.
- SonarQube Quality Gate status is not currently enforced as a Jenkins pipeline stage.
- The deployment procedure uses a local Docker Engine and does not provide a zero-downtime or high-availability guarantee.

---

## 18. Acceptance Criteria

The implementation is considered validated when the following conditions are met:

| Check | Evidence |
|---|---|
| Application works | API health endpoint returns `UP` |
| Validation is repeatable | GitHub Actions and Jenkins workflow files are committed |
| Automated tests pass | Four application tests pass |
| Image security is checked | Trivy HIGH/CRITICAL gate passes |
| Code quality is evaluated | SonarQube Cloud Quality Gate passes |
| Images are versioned | Build-number image is published to GHCR |
| Deployment is controlled | Manual approval is required |
| Deployment is verified | Docker health and application endpoint pass |
| Recovery is available | Previous container is preserved and rollback logic is configured |
| Implementation is explainable | Architecture, pipeline, validation and recovery steps are documented |

---

## 19. Future Improvements

Potential improvements include:

- Execute and verify the GitHub Actions workflow using an actual pull request.
- Integrate code coverage reporting through a supported CI-based SonarQube analysis approach.
- Add image signing and image provenance verification.
- Introduce stronger isolation for Docker build and deployment agents.
- Extend deployment automation to a cloud or Kubernetes environment.
- Add deployment notifications and operational monitoring.

---

## Project Repository

[GitHub – GitWithKomal/jenkins-ci-cd-pipeline](https://github.com/GitWithKomal/jenkins-ci-cd-pipeline)

**Implementation focus:** Repeatable validation, secure image publishing, controlled deployment, health verification, and recovery.