
pipeline {
    agent any

    tools {
        nodejs 'NodeJS-22'
    }

    options {
        timestamps()
        disableConcurrentBuilds()
    }

    environment {
        IMAGE_NAME = 'ghcr.io/gitwithkomal/jenkins-ci-cd-api'
        CONTAINER_NAME = 'jenkins-ci-cd-api'
        HOST_PORT = '3001'
    }

    stages {

        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Install Dependencies') {
            steps {
                sh 'npm ci'
            }
        }

        stage('Syntax Check') {
            steps {
                sh 'npm run check'
            }
        }

        stage('Automated Tests') {
            steps {
                sh 'npm test'
            }
        }

        stage('Build Docker Image') {
            steps {
                sh '''
                    set -eu

                    docker build \
                        -t "$IMAGE_NAME:$BUILD_NUMBER" \
                        -t "$IMAGE_NAME:latest" .
                '''
            }
        }


        stage('Trivy Security Scan') {
            steps {
                sh '''
                    set -eu

                    echo "Scanning application image for vulnerabilities..."

                    docker run --rm \
                        -v /var/run/docker.sock:/var/run/docker.sock \
                        aquasec/trivy:0.76.2 \
                        image \
                        --scanners vuln \
                        --severity HIGH,CRITICAL \
                        --exit-code 1 \
                        --no-progress \
                        "$IMAGE_NAME:$BUILD_NUMBER"

                    echo "Trivy security scan passed."
                '''
            }
        }


        stage('Push Image to GHCR') {
            steps {
                withCredentials([
                    usernamePassword(
                        credentialsId: 'ghcr-credentials',
                        usernameVariable: 'GHCR_USER',
                        passwordVariable: 'GHCR_TOKEN'
                    )
                ]) {
                    sh '''
                        set +x
                        set -eu

                        export DOCKER_CONFIG="$(mktemp -d)"

                        trap 'docker logout ghcr.io >/dev/null 2>&1 || true; rm -rf "$DOCKER_CONFIG"' EXIT

                        printf '%s' "$GHCR_TOKEN" | docker login ghcr.io \
                            --username "$GHCR_USER" \
                            --password-stdin

                        docker push "$IMAGE_NAME:$BUILD_NUMBER"
                        docker push "$IMAGE_NAME:latest"
                    '''
                }
            }
        }

        stage('Deployment Approval') {
            steps {
                timeout(time: 10, unit: 'MINUTES') {
                    input(
                        message: "Approve deployment of ${IMAGE_NAME}:${BUILD_NUMBER} to port ${HOST_PORT}?",
                        ok: 'Approve Deployment'
                    )
                }
            }
        }

        stage('Deploy and Health Check') {
            steps {
                withCredentials([
                    usernamePassword(
                        credentialsId: 'ghcr-credentials',
                        usernameVariable: 'GHCR_USER',
                        passwordVariable: 'GHCR_TOKEN'
                    )
                ]) {
                    sh '''
                        set +x
                        set -eu

                        export DOCKER_CONFIG="$(mktemp -d)"

                        CANDIDATE="${CONTAINER_NAME}-candidate-${BUILD_NUMBER}"
                        BACKUP="${CONTAINER_NAME}-backup-${BUILD_NUMBER}"

                        OLD_EXISTS=false
                        OLD_WAS_RUNNING=false
                        OLD_RENAMED=false
                        NEW_PROMOTED=false

                        cleanup_docker_auth() {
                            docker logout ghcr.io >/dev/null 2>&1 || true
                            rm -rf "$DOCKER_CONFIG"
                        }

                        rollback() {
                            RESULT=$?

                            trap - EXIT

                            if [ "$RESULT" -ne 0 ]; then
                                echo "Deployment failed. Starting rollback..."

                                if [ "$NEW_PROMOTED" = true ]; then
                                    docker rm -f "$CONTAINER_NAME" >/dev/null 2>&1 || true
                                fi

                                if [ "$OLD_RENAMED" = true ]; then
                                    docker rename "$BACKUP" "$CONTAINER_NAME" || true
                                fi

                                docker rm -f "$CANDIDATE" >/dev/null 2>&1 || true

                                if [ "$OLD_EXISTS" = true ] && [ "$OLD_WAS_RUNNING" = true ]; then
                                    docker start "$CONTAINER_NAME" || true
                                fi

                                echo "Rollback procedure completed."
                            fi

                            cleanup_docker_auth
                            exit "$RESULT"
                        }

                        trap rollback EXIT

                        printf '%s' "$GHCR_TOKEN" | docker login ghcr.io \
                            --username "$GHCR_USER" \
                            --password-stdin

                        echo "Pulling approved application image..."

                        docker pull "$IMAGE_NAME:$BUILD_NUMBER"

                        if docker container inspect "$CONTAINER_NAME" >/dev/null 2>&1; then
                            OLD_EXISTS=true

                            OLD_WAS_RUNNING=$(docker inspect \
                                --format='{{.State.Running}}' "$CONTAINER_NAME")
                        fi

                        if [ "$OLD_WAS_RUNNING" = true ]; then
                            echo "Stopping previous application..."

                            docker stop "$CONTAINER_NAME"
                        fi

                        docker rm -f "$CANDIDATE" >/dev/null 2>&1 || true

                        echo "Starting candidate application..."

                        docker run -d \
                            --restart unless-stopped \
                            --name "$CANDIDATE" \
                            -p "$HOST_PORT:3000" \
                            "$IMAGE_NAME:$BUILD_NUMBER"

                        echo "Waiting for Docker health check..."

                        HEALTH=starting
                        ATTEMPT=1

                        while [ "$ATTEMPT" -le 60 ]; do

                            HEALTH=$(docker inspect \
                                --format='{{.State.Health.Status}}' \
                                "$CANDIDATE" 2>/dev/null || echo missing)

                            echo "Health status: $HEALTH"

                            if [ "$HEALTH" = healthy ]; then
                                break
                            fi

                            if [ "$HEALTH" = unhealthy ] || [ "$HEALTH" = missing ]; then
                                break
                            fi

                            sleep 5
                            ATTEMPT=$((ATTEMPT + 1))
                        done

                        if [ "$HEALTH" != healthy ]; then
                            echo "Candidate health check failed."

                            docker logs "$CANDIDATE" || true

                            exit 1
                        fi

                        echo "Candidate is healthy. Promoting deployment..."

                        if [ "$OLD_EXISTS" = true ]; then
                            docker rename "$CONTAINER_NAME" "$BACKUP"

                            OLD_RENAMED=true
                        fi

                        docker rename "$CANDIDATE" "$CONTAINER_NAME"

                        NEW_PROMOTED=true

                        echo "Checking promoted container health..."

                        HEALTH=$(docker inspect \
                            --format='{{.State.Health.Status}}' \
                            "$CONTAINER_NAME")

                        if [ "$HEALTH" != healthy ]; then
                            echo "Post-deployment health verification failed."

                            exit 1
                        fi

                        echo "Testing application health endpoint..."

                        docker exec "$CONTAINER_NAME" node -e '
                            fetch("http://127.0.0.1:3000/health")
                                .then(response => {
                                    if (!response.ok) process.exit(1);

                                    console.log("Application health endpoint: OK");
                                })
                                .catch(() => process.exit(1));
                        '

                        echo "Deployment successful!"

                        if [ "$OLD_RENAMED" = true ]; then
                            echo "Previous container preserved as: $BACKUP"
                        fi

                        cleanup_docker_auth

                        trap - EXIT
                    '''
                }
            }
        }
    }

    post {
        success {
            echo 'Complete CI/CD pipeline finished successfully!'
        }

        failure {
            echo 'Pipeline failed. Check the stage logs and rollback output.'
        }

        aborted {
            echo 'Pipeline aborted or deployment approval timed out.'
        }

        always {
            echo 'Pipeline execution finished.'
        }
    }
}
