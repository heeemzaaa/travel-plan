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
    }
}
