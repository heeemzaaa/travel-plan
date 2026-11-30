# Jenkins with Java 17 (same Java version as our Spring Boot services)
FROM jenkins/jenkins:lts-jdk17

# Install the plugins from plugins.txt
COPY plugins.txt /usr/share/jenkins/ref/plugins.txt
RUN jenkins-plugin-cli --plugin-file /usr/share/jenkins/ref/plugins.txt
