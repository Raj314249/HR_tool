"""
skills_taxonomy.py — Curated list of ~200 tech and soft skills.
Used by the parser to post-process raw NLP skill tokens.
"""

SKILLS: list[str] = [
    # ── Programming Languages ──────────────────────────────
    "Python", "Java", "JavaScript", "TypeScript", "Go", "Golang",
    "Rust", "C", "C++", "C#", "Ruby", "PHP", "Swift", "Kotlin",
    "Scala", "R", "MATLAB", "Perl", "Shell", "Bash", "PowerShell",
    "Groovy", "Elixir", "Haskell", "Lua", "Dart", "Julia",

    # ── Web Frameworks ─────────────────────────────────────
    "FastAPI", "Django", "Flask", "Spring Boot", "Spring", "Node.js",
    "Express.js", "Next.js", "Nuxt.js", "React", "Vue.js", "Angular",
    "Svelte", "Laravel", "Ruby on Rails", "ASP.NET", "Gin", "Echo",
    "Fiber", "NestJS", "Fastify",

    # ── Frontend / UI ──────────────────────────────────────
    "HTML", "CSS", "SASS", "LESS", "TailwindCSS", "Bootstrap",
    "Material UI", "Chakra UI", "Redux", "Zustand", "GraphQL",
    "REST API", "WebSocket", "WebRTC",

    # ── Databases ──────────────────────────────────────────
    "PostgreSQL", "MySQL", "SQLite", "MongoDB", "Redis", "Cassandra",
    "DynamoDB", "Elasticsearch", "Neo4j", "InfluxDB", "CockroachDB",
    "MariaDB", "Oracle", "MS SQL Server", "Firestore",

    # ── Cloud Platforms ────────────────────────────────────
    "AWS", "GCP", "Azure", "Heroku", "DigitalOcean", "Vercel",
    "Netlify", "Cloudflare", "Firebase",

    # ── AWS Services ───────────────────────────────────────
    "EC2", "S3", "Lambda", "RDS", "ECS", "EKS", "SQS", "SNS",
    "CloudWatch", "CloudFormation", "IAM", "Route 53", "API Gateway",

    # ── DevOps / Infrastructure ────────────────────────────
    "Docker", "Kubernetes", "Helm", "Terraform", "Ansible", "Chef",
    "Puppet", "Jenkins", "GitHub Actions", "GitLab CI", "CircleCI",
    "Travis CI", "ArgoCD", "Prometheus", "Grafana", "Datadog",
    "New Relic", "Nginx", "Apache", "Linux", "Unix",

    # ── Version Control ────────────────────────────────────
    "Git", "GitHub", "GitLab", "Bitbucket", "SVN",

    # ── Data Engineering ───────────────────────────────────
    "Apache Spark", "Spark", "Kafka", "Airflow", "dbt", "Hadoop",
    "Hive", "Flink", "Databricks", "Snowflake", "BigQuery",
    "Redshift", "dbt", "Pandas", "NumPy",

    # ── Machine Learning / AI ──────────────────────────────
    "Machine Learning", "Deep Learning", "NLP", "Computer Vision",
    "TensorFlow", "PyTorch", "Keras", "scikit-learn", "XGBoost",
    "LightGBM", "Hugging Face", "Transformers", "BERT", "GPT",
    "OpenCV", "YOLO", "Stable Diffusion", "LangChain", "RAG",
    "Vector Search", "Embeddings", "spaCy", "NLTK",

    # ── Data Visualisation ─────────────────────────────────
    "Tableau", "Power BI", "Matplotlib", "Seaborn", "Plotly",
    "Looker", "Metabase", "D3.js",

    # ── Testing ────────────────────────────────────────────
    "Unit Testing", "Integration Testing", "Pytest", "Jest",
    "Selenium", "Cypress", "Playwright", "Postman", "k6",

    # ── Mobile ─────────────────────────────────────────────
    "React Native", "Flutter", "Android", "iOS", "Xamarin",

    # ── Security ───────────────────────────────────────────
    "OAuth", "JWT", "SSL/TLS", "OWASP", "Penetration Testing",
    "SIEM", "SOC", "Zero Trust", "IAM",

    # ── Project Management / Methodologies ────────────────
    "Agile", "Scrum", "Kanban", "SAFe", "Waterfall", "JIRA",
    "Confluence", "Trello", "Notion", "Linear",

    # ── Soft Skills ────────────────────────────────────────
    "Leadership", "Communication", "Problem Solving", "Teamwork",
    "Critical Thinking", "Mentoring", "Code Review",
    "Technical Writing", "Stakeholder Management",

    # ── Architecture / Design ─────────────────────────────
    "Microservices", "Monolith", "Event-Driven Architecture",
    "Domain-Driven Design", "System Design", "API Design",
    "SOLID Principles", "Design Patterns", "CI/CD",
]

# Lowercase set for fast O(1) lookup during matching
SKILLS_LOWER: set[str] = {s.lower() for s in SKILLS}

# Map from lowercase → canonical form
SKILLS_MAP: dict[str, str] = {s.lower(): s for s in SKILLS}


def match_skills(tokens: list[str]) -> list[str]:
    """
    Given a list of text tokens, return canonical skill names that match
    the taxonomy. Case-insensitive. Returns deduplicated list.
    """
    matched: set[str] = set()
    tokens_lower = [t.lower().strip() for t in tokens]

    for token in tokens_lower:
        if token in SKILLS_LOWER:
            matched.add(SKILLS_MAP[token])

    # Also check multi-word skills (up to 3 words)
    full_text = " ".join(tokens_lower)
    for skill_lower, skill_canonical in SKILLS_MAP.items():
        if " " in skill_lower and skill_lower in full_text:
            matched.add(skill_canonical)

    return sorted(matched)
