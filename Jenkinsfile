// The services we test, scan and build.
// Each one is in backend/<name>
def services = ['api-gateway', 'user-service', 'travel-service', 'payment-service']

pipeline {
    agent any

    stages {
        stage('Info') {
            steps {
                echo "Branch: ${env.BRANCH_NAME}"
            }
        }

        stage('Unit Tests') {
            steps {
                script {
                    for (service in services) {
                        if (fileExists("backend/${service}/pom.xml")) {
                            dir("backend/${service}") {
                                // "verify" runs the tests AND creates the JaCoCo coverage report
                                // (target/site/jacoco/jacoco.xml) that SonarQube reads.
                                // "mvn test" stops before the report, so SonarQube saw 0% coverage.
                                sh 'mvn -B verify'
                            }
                        } else {
                            echo "Skip ${service}: no pom.xml yet"
                        }
                    }
                }
            }
        }

        stage('Frontend Tests') {
            steps {
                dir('frontend') {
                    // "npm ci" installs exactly the versions in package-lock.json
                    sh 'npm ci --no-audit --no-fund'
                    // Run the tests once (no watch) and write the coverage report
                    // coverage/frontend/lcov.info that SonarQube reads
                    sh 'npx ng test --watch=false --coverage --coverage-reporters=lcov --coverage-reporters=text-summary'
                }
            }
        }

        stage('SonarQube Scan') {
            steps {
                script {
                    for (service in services) {
                        if (fileExists("backend/${service}/pom.xml")) {
                            dir("backend/${service}") {
                                // 'sonarqube' is the server name we set in Manage Jenkins > System
                                withSonarQubeEnv('sonarqube') {
                                    sh "mvn -B org.sonarsource.scanner.maven:sonar-maven-plugin:sonar -Dsonar.projectKey=travel-plan-${service}"
                                }
                            }
                            // Wait for SonarQube's answer. If the Quality Gate fails, stop the pipeline.
                            timeout(time: 5, unit: 'MINUTES') {
                                waitForQualityGate abortPipeline: true
                            }
                        } else {
                            echo "Skip ${service}: no pom.xml yet"
                        }
                    }

                    // Frontend (Angular): scanned with the SonarQube scanner for JavaScript/TypeScript.
                    // sources = app code, tests = *.spec.ts files, coverage = lcov.info from "Frontend Tests".
                    dir('frontend') {
                        withSonarQubeEnv('sonarqube') {
                            sh '''npx --yes @sonar/scan@5.1.0 \
                                -Dsonar.host.url=$SONAR_HOST_URL \
                                -Dsonar.token=$SONAR_AUTH_TOKEN \
                                -Dsonar.projectKey=travel-plan-frontend \
                                -Dsonar.sources=src \
                                -Dsonar.exclusions=**/*.spec.ts \
                                -Dsonar.tests=src \
                                -Dsonar.test.inclusions=**/*.spec.ts \
                                -Dsonar.javascript.lcov.reportPaths=coverage/frontend/lcov.info'''
                        }
                    }
                    timeout(time: 5, unit: 'MINUTES') {
                        waitForQualityGate abortPipeline: true
                    }
                }
            }
        }

        stage('Docker Build') {
            steps {
                script {
                    for (service in services) {
                        if (fileExists("backend/${service}/Dockerfile")) {
                            sh "docker build -t travel-plan/${service}:${env.BUILD_NUMBER} backend/${service}"
                        } else {
                            echo "Skip ${service}: no Dockerfile yet"
                        }
                    }
                    // The Admin Dashboard (Angular)
                    sh "docker build -t travel-plan/frontend:${env.BUILD_NUMBER} frontend"
                }
            }
        }
    }
}
