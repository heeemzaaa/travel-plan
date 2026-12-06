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
                                sh 'mvn -B test'
                            }
                        } else {
                            echo "Skip ${service}: no pom.xml yet"
                        }
                    }
                }
            }
        }
    }
}
