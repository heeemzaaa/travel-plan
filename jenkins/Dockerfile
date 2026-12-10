# Jenkins LTS with Java 21.
# (The "lts-jdk17" images stopped getting updates at 2.541.3.)
# Our services still target Java 17: Maven compiles them with "release 17", and Java 21 can do that.
FROM jenkins/jenkins:2.580.3-lts-jdk21

# Install the plugins from plugins.txt
COPY plugins.txt /usr/share/jenkins/ref/plugins.txt
RUN jenkins-plugin-cli --plugin-file /usr/share/jenkins/ref/plugins.txt

# Install Maven (backend tests) and Node.js + npm (frontend tests).
# We need root to use apt-get. Debian gives Node 20.19, enough for Angular 21.
USER root
RUN apt-get update && apt-get install -y maven nodejs npm python3-venv openssh-client && rm -rf /var/lib/apt/lists/*

# Ansible, for the Deploy stage (same version as on the laptop, see docs/vm-setup.md).
# The collection goes to /usr/share/ansible: /var/jenkins_home is a volume and would hide it.
RUN python3 -m venv /opt/ansible \
    && /opt/ansible/bin/pip install --no-cache-dir "ansible==9.2.0" \
    && /opt/ansible/bin/ansible-galaxy collection install "community.docker:4.8.10" -p /usr/share/ansible/collections
ENV PATH="/opt/ansible/bin:${PATH}"

# Copy only the "docker" command from the official docker image.
# Jenkins will use the Docker of your computer (through docker.sock).
COPY --from=docker:29.10.1-cli /usr/local/bin/docker /usr/local/bin/docker

# Go back to the normal jenkins user (safer than root)
USER jenkins
