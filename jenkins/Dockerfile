# FROM jenkins/jenkins:lts

# USER root

# # Install Docker CLI
# RUN apt-get update && \
#     apt-get install -y \
#     apt-transport-https \
#     ca-certificates \
#     curl \
#     gnupg \
#     lsb-release && \
#     curl -fsSL https://download.docker.com/linux/debian/gpg | gpg --dearmor -o /usr/share/keyrings/docker-archive-keyring.gpg && \
#     echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/docker-archive-keyring.gpg] https://download.docker.com/linux/debian $(lsb_release -cs) stable" | tee /etc/apt/sources.list.d/docker.list > /dev/null && \
#     apt-get update && \
#     apt-get install -y docker-ce-cli && \
#     rm -rf /var/lib/apt/lists/*

# # Install plugins
# RUN jenkins-plugin-cli --plugins \
#     git \
#     docker-workflow \
#     pipeline-stage-view \
#     workflow-aggregator \
#     credentials-binding

# RUN curl -Lk "https://github.com/docker/compose/releases/download/2.27.0/docker-compose-$(uname -s)-$(uname -m)" \
#     -o /usr/local/bin/docker-compose && \
#     chmod +x /usr/local/bin/docker-compose
FROM jenkins/jenkins:lts

USER root

# Install Docker CLI
RUN apt-get update && \
    apt-get install -y \
    apt-transport-https \
    ca-certificates \
    curl \
    gnupg \
    lsb-release && \
    curl -fsSL https://download.docker.com/linux/debian/gpg | \
    gpg --dearmor -o /usr/share/keyrings/docker-archive-keyring.gpg && \
    echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/docker-archive-keyring.gpg] \
    https://download.docker.com/linux/debian $(lsb_release -cs) stable" | \
    tee /etc/apt/sources.list.d/docker.list > /dev/null && \
    apt-get update && \
    apt-get install -y docker-ce-cli docker-compose-plugin && \
    rm -rf /var/lib/apt/lists/*

# Install Jenkins plugins
RUN jenkins-plugin-cli --plugins \
    git \
    docker-workflow \
    pipeline-stage-view \
    workflow-aggregator \
    credentials-binding \
    blueocean

# Create docker group and add jenkins user to it
# The GID should match your host docker group
RUN groupadd -g 999 docker || true && \
    usermod -aG docker jenkins

USER jenkins

ENV JENKINS_OPTS="--prefix=/jenkins"

ENV JAVA_OPTS="-Djenkins.model.Jenkins.crumbIssuerProxyCompatibility=true \
               -Dhudson.security.csrf.DefaultCrumbIssuer.EXCLUDE_SESSION_ID=true"
# Skip initial setup wizard (optional - remove if you want the setup wizard)
# ENV JAVA_OPTS="-Djenkins.install.runSetupWizard=false"