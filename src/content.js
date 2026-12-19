export const email = 'aboubakertounli@gmail.com'
export const github = 'https://github.com/aboubakertounli'
export const linkedin = 'https://www.linkedin.com/in/aboubaker-tounli/'
export const cv = './CV_Aboubaker_TOUNLI_FR.pdf'
// Flip to true when you want the CV downloadable from the UI.
export const cvEnabled = false
export const portrait = './portrait.svg'

export const hasGithub = /^https?:\/\/(www\.)?github\.com\/[^/?#]+/i.test(github)

export const projects = [
  {
    image: 'k8s-healing',
    title: 'Kubernetes Self-Healing Agent',
    year: '2026',
    field: 'Kubernetes · GitOps · AIOps',
    summary:
      'GitOps delivery with ArgoCD plus an AI agent that watches metrics, logs and traces to predict saturation and restart failing containers.',
    body:
      'Built a GitOps CI/CD path with ArgoCD to deploy application services into Kubernetes, with monitoring through Prometheus, Loki and Jaeger. Designed an AI agent that supervises pods from metrics, logs and traces via MCP servers to predict resource saturation and restart failing containers.',
    cover: './k8s-healing.svg',
    stack: [
      'Kubernetes',
      'GitLab CI',
      'ArgoCD',
      'Helm',
      'Prometheus',
      'Loki',
      'Jaeger',
      'Grafana',
      'Python',
      'Spring AI',
      'Angular',
    ],
  },
  {
    image: 'azure-cicd',
    title: 'Azure DevOps CI/CD on AKS',
    year: '2026',
    field: 'Azure · DevOps · Kubernetes',
    summary:
      'Containerized a web app, pushed versioned images to ACR, and automated build, security scans and staged promotions to AKS.',
    body:
      'Containerized a web application with Docker and deployed it on AKS with versioned images in ACR. Automated CI/CD with Azure Pipelines: build, tests, security scan, image push, staging deploy, then production promotion after manual approval. Secrets managed through Azure Key Vault.',
    cover: './azure-cicd.svg',
    stack: [
      'Azure DevOps',
      'Azure Pipelines',
      'AKS',
      'ACR',
      'Azure Key Vault',
      'SonarQube',
      'Trivy',
      'Docker',
    ],
  },
  {
    image: 'aws-microservices',
    title: 'AWS Microservices & CI/CD',
    year: '2026',
    field: 'AWS · Microservices · CI/CD',
    summary:
      'Split a monolith into containerized microservices on ECS Fargate with Blue/Green deploys through CodePipeline and CodeDeploy.',
    body:
      'Broke a monolithic application into containerized microservices on Amazon ECS Fargate, with images in ECR and traffic routed through an Application Load Balancer. Automated CI/CD with CodePipeline and CodeDeploy, including Blue/Green deployments to avoid downtime.',
    cover: './aws-microservices.svg',
    stack: [
      'ECS Fargate',
      'ECR',
      'ALB',
      'CodeCommit',
      'CodePipeline',
      'CodeDeploy',
      'Docker',
      'Node.js',
    ],
  },
]

export const experience = [
  [
    'Cloud/DevOps Engineer — PFA Internship',
    'Clever Cloud Morocco · Casablanca',
    'Jul 2026 – Aug 2026',
    'Took part in designing a FinOps agent for Clever Cloud: automatic inventory of applications and add-ons, deterministic cost estimation, and recommendations (rightsizing, idle instances, orphaned resources). Containerized the agent with Docker and deployed it on Clever Kubernetes Engine (CKE) via a weekly CronJob, with reproducible in-cluster state provisioned by Terraform. Rolled out on the internal organization; the first test established around 10% cost savings. Ran two internal workshops (Terraform, Kubernetes / CKE) for the technical team.',
  ],
  [
    'Cloud/DevOps Engineer — International Competition',
    'Huawei · Shenzhen, China',
    'Mar 2026 – Jun 2026',
    'Excellence track: 3rd prize worldwide after 1st place nationally (Morocco) and 2nd place regionally (Northern Africa) in the Cloud Track; selected among more than 100,000 participants from over 80 countries to represent Morocco at the global final in Shenzhen. Technical work: full on-premise infrastructure migration (server and database) to the cloud over VPN, with Infrastructure as Code provisioning; high availability and elasticity (load balancer, auto-scaling, primary/secondary database with read replica); microservices on Kubernetes with autoscaling; monitoring and centralized logging.',
  ],
]

export const background = {
  Skills: [
    ['Cloud Computing', 'AWS, Azure, Huawei Cloud, Clever Cloud (PaaS), OpenStack (Private Cloud)'],
    [
      'DevOps',
      'Version Control (Git, GitHub), CI/CD (Jenkins, GitLab CI, GitHub Actions), Infrastructure as Code (Terraform, Ansible), containerization & orchestration (Docker, Kubernetes), GitOps (ArgoCD), Observability (Prometheus, Loki, Jaeger, Grafana), DevSecOps (SonarQube, Trivy)',
    ],
    ['Programming languages', 'Python, Bash Scripting (Linux), JavaScript, Java (OOP)'],
    ['System Design', 'Microservices, high availability, scalability, load balancing, cache, message queues'],
    ['Security & Networking', 'TCP/IP, HTTP/HTTPS, DNS, TLS, VPN, VPC, IAM, RBAC, secrets management'],
    ['Software Development', 'Express.js, React, Angular JS, Spring AI, databases (MySQL, PostgreSQL, MongoDB)'],
  ],
  Languages: [
    ['French', 'Fluent'],
    ['English', 'Fluent'],
    ['Arabic', 'Native'],
    ['Spanish', 'Beginner'],
  ],
  Education: [
    [
      'Engineering cycle — Ubiquitous and Distributed Systems Engineering · Cloud and IoT',
      'Institut national des postes et télécommunications (INPT) · Rabat · 2024 – 2027',
    ],
    [
      'Classes Préparatoires aux Grandes Écoles (CPGE) — Technologie et Sciences Industrielles (TSI)',
      'Mohammedia · 2022 – 2024',
    ],
  ],
  Certificates: [
    ['AWS Cloud Practitioner (CLF-C02)', 'Amazon Web Services'],
    ['AWS Solutions Architect Associate (SAA-C03)', 'In progress'],
    ['Azure Administrator Associate (AZ-104)', 'In progress'],
  ],
  Events: [
    ['Huawei ICT Competition — Global Final', '3rd worldwide · Shenzhen, 2026'],
    ['Huawei ICT — Northern Africa', '2nd place · Cloud Track'],
    ['Huawei ICT — Morocco', '1st place · National phase'],
  ],
}
