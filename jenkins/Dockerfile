# Jenkins with Java 17 (same Java version as our Spring Boot services)
FROM jenkins/jenkins:lts-jdk17

# Install the plugins from plugins.txt
COPY plugins.txt /usr/share/jenkins/ref/plugins.txt
RUN jenkins-plugin-cli --plugin-file /usr/share/jenkins/ref/plugins.txt

# Install Maven to run "mvn test" (we need root to use apt-get)
USER root
RUN apt-get update && apt-get install -y maven && rm -rf /var/lib/apt/lists/*

# Copy only the "docker" command from the official docker image.
# Jenkins will use the Docker of your computer (through docker.sock).
COPY --from=docker:cli /usr/local/bin/docker /usr/local/bin/docker

# Go back to the normal jenkins user (safer than root)
USER jenkins
