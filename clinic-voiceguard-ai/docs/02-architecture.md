# Clinic VoiceGuard AI - Arquitetura Técnica

## Visão Geral da Arquitetura

### Princípios de Design

1. **Multi-tenant por design** - Isolamento completo entre clientes
2. **Security-first** - Criptografia em repouso e trânsito
3. **Compliance-native** - LGPD e CFM incorporados na arquitetura
4. **Scalability horizontal** - Kubernetes-ready
5. **Observability completa** - OpenTelemetry em todos os serviços
6. **Resilience** - Circuit breakers, retries, fallbacks

---

## Diagrama C4 - Contexto

```mermaid
C4Context
  title System Context Diagram - Clinic VoiceGuard AI

  Person_Ext(patient, "Paciente", "Liga para clínica")
  Person(receptionist, "Recepcionista", "Equipe da clínica")
  Person(admin, "Administrador", "Gestor da clínica")
  Person(doctor, "Médico/Enfermeiro", "Escalonamento clínico")

  Boundary(clinic, "Clínica") {
    System(phone_system, "Sistema Telefônico", "PABX / SIP Trunk")
    SystemDb(clinic_db, "Sistema de Gestão Clínica", "Prontuário, Agenda")
  }

  System_Boundary(voiceguard, "Clinic VoiceGuard AI Platform") {
    System(voice_gateway, "Voice Gateway", "Twilio / SIP Handler")
    System(ai_engine, "AI Conversation Engine", "LLM + NLU")
    System(risk_firewall, "Clinical Risk Firewall", "Detecção de riscos")
    System(agenda_service, "Agenda Service", "Gestão de horários")
    System(crm_service, "CRM Service", "Histórico de pacientes")
    System(notification_service, "Notification Service", "SMS, WhatsApp, Email")
    System(audit_service, "Audit Service", "Trilha de auditoria")
    System(dashboard, "Dashboard & Analytics", "Compliance e operações")
    
    SystemDb(main_db, "PostgreSQL", "Dados multi-tenant")
    SystemDb(cache, "Redis", "Cache e sessões")
    SystemDb(object_store, "S3", "Áudios e documentos")
    SystemDb(message_queue, "Kafka", "Eventos e mensageria")
  }

  Person_Ext(compliance_officer, "Compliance Officer", "Monitora riscos")
  System_Ext(llm_provider, "LLM Provider", "OpenAI / Anthropic / Gemini")
  System_Ext(sms_provider, "SMS Provider", "Twilio / Zenvia")
  System_Ext(whatsapp_api, "WhatsApp Business API", "Meta")

  Rel(patient, phone_system, "Liga para")
  Rel(phone_system, voice_gateway, "Roteia chamada")
  Rel(voice_gateway, ai_engine, "Stream de áudio")
  Rel(ai_engine, risk_firewall, "Valida cada resposta")
  Rel(ai_engine, agenda_service, "Consulta agenda")
  Rel(ai_engine, crm_service, "Atualiza histórico")
  Rel(ai_engine, llm_provider, "Gera resposta")
  Rel(ai_engine, notification_service, "Dispara lembretes")
  Rel(notification_service, sms_provider, "Envia SMS")
  Rel(notification_service, whatsapp_api, "Envia WhatsApp")
  Rel(risk_firewall, audit_service, "Registra eventos de risco")
  Rel(agenda_service, clinic_db, "Sincroniza com SGC")
  Rel(receptionist, dashboard, "Visualiza atendimentos")
  Rel(admin, dashboard, "Acessa relatórios")
  Rel(doctor, dashboard, "Recebe escalonamentos")
  Rel(compliance_officer, audit_service, "Audita logs")
  Rel(audit_service, main_db, "Persiste logs")
  Rel(ai_engine, cache, "Session state")
  Rel(voice_gateway, object_store, "Grava áudios")

  UpdateLayoutConfig($c4ShapeInRow="4", $c4BoundaryInRow="2")
```

---

## Container Diagram

```mermaid
C4Container
  title Container Diagram - Clinic VoiceGuard AI

  Person_Ext(patient, "Paciente")
  Person(admin, "Administrador da Clínica")

  Boundary(platform, "Clinic VoiceGuard AI Platform") {
    Container(web_app, "Web Application", "Next.js + React", "Dashboard e configurações")
    Container(api_gateway, "API Gateway", "NestJS", "REST APIs, autenticação, rate limiting")
    
    Container(voice_service, "Voice Service", "NestJS + Twilio SDK", "Handling de chamadas VoIP/SIP")
    Container(conversation_engine, "Conversation Engine", "NestJS + LangChain", "Orquestração de IA")
    Container(risk_engine, "Risk Engine", "NestJS + ML Models", "Clinical Risk Firewall")
    Container(agenda_service, "Agenda Service", "NestJS", "Gestão de agendamentos")
    Container(crm_service, "CRM Service", "NestJS", "Histórico e leads")
    Container(notification_service, "Notification Service", "NestJS + BullMQ", "SMS, WhatsApp, Email")
    Container(audit_service, "Audit Service", "NestJS", "Logging e trilha de auditoria")
    Container(analytics_service, "Analytics Service", "NestJS + ClickHouse", "Dashboards e métricas")
    
    ContainerDb(postgres, "PostgreSQL", "TimescaleDB extension", "Dados transacionais multi-tenant")
    ContainerDb(redis, "Redis Cluster", "", "Cache, sessões, filas")
    ContainerDb(s3, "S3 Compatible Storage", "MinIO / AWS S3", "Áudios, documentos, backups")
    ContainerDb(kafka, "Apache Kafka", "", "Event streaming, CQRS")
    
    Container(monitoring, "Monitoring Stack", "Prometheus + Grafana", "Métricas e alertas")
    Container(tracing, "Distributed Tracing", "Jaeger / Tempo", "OpenTelemetry")
  }

  System_Ext(twilio, "Twilio", "Telefonia cloud")
  System_Ext(sip_trunk, "SIP Trunk Provider", "Telefonia tradicional")
  System_Ext(openai, "OpenAI API", "Modelo de linguagem")
  System_Ext(anthropic, "Anthropic API", "Modelo alternativo")
  System_Ext(meta_whatsapp, "WhatsApp Business API", "Mensageria")
  System_Ext(sms_gateway, "SMS Gateway", "Zenvia / Twilio")
  System_Ext(clinic_sgc, "Sistema de Gestão Clínica", "Prontuário, Agenda")

  Rel(patient, twilio, "Liga via telefone")
  Rel(twilio, voice_service, "Webhook de chamada")
  Rel(voice_service, conversation_engine, "Evento: CallStarted")
  Rel(conversation_engine, risk_engine, "Valida conteúdo")
  Rel(conversation_engine, openai, "Gera resposta")
  Rel(conversation_engine, agenda_service, "Consulta horários")
  Rel(conversation_engine, crm_service, "Busca paciente")
  Rel(conversation_engine, notification_service, "Agenda lembretes")
  Rel(risk_engine, audit_service, "Registra detecções")
  Rel(notification_service, meta_whatsapp, "Envia mensagem")
  Rel(notification_service, sms_gateway, "Envia SMS")
  Rel(agenda_service, clinic_sgc, "Sincroniza via API")
  Rel(admin, web_app, "Acessa dashboard")
  Rel(web_app, api_gateway, "REST calls")
  Rel(api_gateway, conversation_engine, "Proxy requests")
  Rel(api_gateway, crm_service, "Query data")
  Rel(api_gateway, analytics_service, "Fetch reports")
  Rel(conversation_engine, kafka, "Publica eventos")
  Rel(audit_service, kafka, "Consome eventos")
  Rel(analytics_service, kafka, "Consome eventos")
  Rel(conversation_engine, postgres, "Lê/escreve dados")
  Rel(conversation_engine, redis, "Session state")
  Rel(voice_service, s3, "Grava áudio da chamada")
  Rel(monitoring, kafka, "Coleta métricas")
  Rel(tracing, conversation_engine, "Distributed tracing")

  UpdateLayoutConfig($c4ShapeInRow="5", $c4BoundaryInRow="1")
```

---

## Component Diagram - Risk Engine

```mermaid
C4Component
  title Component Diagram - Clinical Risk Firewall

  Container_Boundary(risk_engine, "Risk Engine") {
    Component(input_validator, "Input Validator", "TypeScript", "Valida e sanitiza entrada do usuário")
    Component(intent_classifier, "Intent Classifier", "ML Model", "Classifica intenção da fala")
    Component(entity_extractor, "Entity Extractor", "NER Model", "Extrai entidades (sintomas, medicamentos)")
    Component(risk_detector, "Risk Detector", "Rule Engine + ML", "Detecta padrões de risco")
    Component(prompt_injection_detector, "Prompt Injection Detector", "ML + Rules", "Detecta tentativas de jailbreak")
    Component(response_validator, "Response Validator", "Rule Engine", "Valida resposta antes de enviar")
    Component(risk_scorer, "Risk Scorer", "Algorithm", "Calcula score de risco 0-100")
    Component(escalation_manager, "Escalation Manager", "Workflow Engine", "Gerencia handoff para humano")
    Component(evidence_logger, "Evidence Logger", "Event Publisher", "Registra evidências para auditoria")
    
    ComponentDb(rules_db, "Rules Database", "PostgreSQL", "Regras configuráveis por tenant")
    ComponentDb(models_cache, "Models Cache", "Redis", "Modelos ML em memória")
  }

  System_Ext(conversation_engine, "Conversation Engine")
  System_Ext(audit_service, "Audit Service")
  System_Ext(human_handoff, "Human Handoff System")

  Rel(conversation_engine, input_validator, "Texto transcrito")
  Rel(input_validator, intent_classifier, "Texto limpo")
  Rel(intent_classifier, entity_extractor, "Intenção classificada")
  Rel(entity_extractor, risk_detector, "Entidades extraídas")
  Rel(risk_detector, prompt_injection_detector, "Se risco detectado")
  Rel(prompt_injection_detector, risk_scorer, "Padrões suspeitos")
  Rel(risk_scorer, escalation_manager, "Score > threshold")
  Rel(escalation_manager, human_handoff, "Aciona humano")
  Rel(risk_detector, response_validator, "Se safe, valida resposta")
  Rel(response_validator, conversation_engine, "Resposta aprovada")
  Rel(evidence_logger, audit_service, "Publica evento")
  Rel(risk_detector, rules_db, "Consulta regras")
  Rel(intent_classifier, models_cache, "Carrega modelo")
  Rel(risk_detector, evidence_logger, "Registra detecção")
  Rel(escalation_manager, evidence_logger, "Registra handoff")

  UpdateLayoutConfig($c4ShapeInRow="4", $c4BoundaryInRow="1")
```

---

## Deployment Diagram

```mermaid
graph TB
    subgraph "AWS Cloud (Primary Region)"
        subgraph "EKS Cluster - Production"
            subgraph "Namespace: voiceguard"
                A[Pod: API Gateway<br/>3 replicas]
                B[Pod: Voice Service<br/>5 replicas]
                C[Pod: Conversation Engine<br/>10 replicas]
                D[Pod: Risk Engine<br/>5 replicas]
                E[Pod: Agenda Service<br/>3 replicas]
                F[Pod: CRM Service<br/>3 replicas]
                G[Pod: Notification Service<br/>3 replicas]
                H[Pod: Audit Service<br/>3 replicas]
                I[Pod: Analytics Service<br/>3 replicas]
                J[Pod: Web App<br/>3 replicas]
            end
            
            subgraph "Namespace: infrastructure"
                K[Redis Cluster<br/>6 nodes]
                L[Kafka Cluster<br/>3 brokers]
                M[Prometheus<br/>2 replicas]
                N[Grafana<br/>2 replicas]
                O[Jaeger<br/>2 replicas]
            end
        end
        
        subgraph "RDS"
            P[(PostgreSQL Primary<br/>db.r6g.xlarge)]
            Q[(PostgreSQL Replica<br/>db.r6g.large)]
        end
        
        subgraph "S3"
            R[S3 Bucket: Audio Recordings]
            S[S3 Bucket: Documents]
            T[S3 Bucket: Backups]
        end
        
        subgraph "CloudFront"
            U[CDN Distribution<br/>Web App Static]
        end
        
        subgraph "ALB"
            V[Application Load Balancer<br/>SSL Termination]
        end
    end
    
    subgraph "External Services"
        W[Twilio API]
        X[OpenAI API]
        Y[Anthropic API]
        Z[WhatsApp Business API]
        AA[SMS Gateway]
        AB[Clinic SGC Systems]
    end
    
    subgraph "Disaster Recovery (Secondary Region)"
        AC[(PostgreSQL Standby)]
        AD[S3 Cross-Region Replication]
        AE[EKS Cluster Standby]
    end
    
    User((Patient)) -->|Phone Call| W
    W -->|Webhook| V
    V -->|HTTPS| A
    A -->|Internal| C
    C -->|Validate| D
    D -->|Check| K
    C -->|Generate| X
    C -->|Generate| Y
    C -->|Store Audio| R
    C -->|Publish Event| L
    H -->|Consume| L
    I -->|Consume| L
    H -->|Write| P
    I -->|Read| Q
    J -->|Serve| U
    User2((Admin)) -->|HTTPS| U
    U -->|Fetch| J
    J -->|API Call| A
    G -->|Send| Z
    G -->|Send| AA
    E -->|Sync| AB
    P -.->|Replication| AC
    R -.->|Replication| AD
    
    style A fill:#4CAF50,color:white
    style C fill:#2196F3,color:white
    style D fill:#FF5722,color:white
    style P fill:#FFC107
    style K fill:#00BCD4,color:white
    style L fill:#9C27B0,color:white
```

---

## Stack Tecnológico Detalhado

### Frontend

| Component | Tecnologia | Justificativa |
|-----------|------------|---------------|
| Framework | Next.js 14+ | SSR, SEO, performance |
| Language | TypeScript 5.x | Type safety, DX |
| State Management | Zustand | Leve, simples, eficiente |
| UI Components | shadcn/ui + Radix | Acessibilidade, customização |
| Styling | Tailwind CSS | Utility-first, rápido |
| Forms | React Hook Form + Zod | Validação performática |
| Data Fetching | TanStack Query | Cache, revalidation |
| Charts | Recharts | Dashboards interativos |
| Tables | TanStack Table | Sorting, filtering, pagination |
| i18n | next-intl | Internacionalização |

### Backend

| Component | Tecnologia | Justificativa |
|-----------|------------|---------------|
| Framework | NestJS 10+ | Modular, enterprise-ready |
| Language | TypeScript 5.x | Consistência full-stack |
| API Spec | OpenAPI 3.0 | Documentação automática |
| Validation | class-validator + class-transformer | DTO validation |
| Auth | Passport.js + JWT | Flexibilidade |
| ORM | Prisma | Type-safe, migrations |
| Message Queue | BullMQ + Redis | Jobs assíncronos |
| Event Streaming | Kafka | CQRS, event sourcing |
| Real-time | Socket.io | WebSockets para live updates |

### AI & ML

| Component | Tecnologia | Justificativa |
|-----------|------------|---------------|
| LLM Orchestration | LangChain | Abstraction, chains, agents |
| Primary LLM | OpenAI GPT-4 Turbo | Qualidade, confiabilidade |
| Alternative LLM | Anthropic Claude 3 | Redundância, compliance |
| Embedding | OpenAI Ada-002 | RAG embeddings |
| Vector DB | pgvector (PostgreSQL) | Simplifica stack |
| Speech-to-Text | Whisper API / Azure Speech | Precisão em PT-BR |
| Text-to-Speech | ElevenLabs / Azure TTS | Voz natural |
| Intent Classification | Fine-tuned BERT | Customizado para saúde |
| NER | spaCy + custom models | Extração de entidades |
| Risk Detection | Rule engine + XGBoost | Híbrido para precisão |

### Infrastructure

| Component | Tecnologia | Justificativa |
|-----------|------------|---------------|
| Cloud | AWS | Confiabilidade, compliance |
| Container Orchestration | Kubernetes (EKS) | Scalability, resilience |
| IaC | Terraform + Pulumi | Versionamento de infra |
| CI/CD | GitHub Actions | Integração nativa |
| Container Registry | ECR | Segurança, performance |
| Secret Management | AWS Secrets Manager | Compliance |
| CDN | CloudFront | Performance global |
| WAF | AWS WAF | Proteção contra ataques |
| DDoS Protection | AWS Shield | Disponibilidade |

### Database

| Component | Tecnologia | Justificativa |
|-----------|------------|---------------|
| Primary DB | PostgreSQL 16+ | ACID, extensions |
| Time-series | TimescaleDB extension | Métricas temporais |
| Vector Search | pgvector | RAG sem novo DB |
| Cache | Redis Cluster 7+ | Performance, sessions |
| Full-text Search | Elasticsearch | Logs, auditoria |
| Analytics | ClickHouse | Dashboards rápidos |

### Observability

| Component | Tecnologia | Justificativa |
|-----------|------------|---------------|
| Metrics | Prometheus + VictoriaMetrics | Escalabilidade |
| Visualization | Grafana | Dashboards unificados |
| Tracing | OpenTelemetry + Jaeger | Distributed tracing |
| Logging | Loki + Promtail | Log aggregation |
| Alerting | Alertmanager + PagerDuty | On-call management |
| APM | SigNoz | Application performance |
| Uptime | Checkly | Synthetic monitoring |

### Security

| Component | Tecnologia | Justificativa |
|-----------|------------|---------------|
| Authentication | Auth0 / Cognito | Managed, secure |
| Authorization | CASL | RBAC fine-grained |
| Encryption | AWS KMS | Key management |
| SSL/TLS | Let's Encrypt + ACM | Certificates |
| Vulnerability Scan | Snyk + Trivy | Dependencies, containers |
| Penetration Testing | Automated + Manual | Security audits |
| Compliance | Vanta / Drata | LGPD automation |

---

## Multi-Tenancy Architecture

### Estratégia de Isolamento

**Modelo Híbrido:**

1. **Database-level isolation** para dados sensíveis
   - Schema por tenant para dados críticos
   - Row-Level Security (RLS) para dados operacionais
   
2. **Application-level isolation**
   - Tenant ID em todos os contextos
   - Middleware de validação de tenant
   - Cache namespaced por tenant

3. **Storage isolation**
   - Prefixo de tenant em S3 keys
   - Bucket policies restritivas
   - Encryption keys por tenant

### Schema Design

```sql
-- Tenant registry
CREATE TABLE tenants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(50) UNIQUE NOT NULL,
  status VARCHAR(20) DEFAULT 'active',
  plan VARCHAR(50) NOT NULL,
  settings JSONB NOT NULL DEFAULT '{}',
  branding JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Row-Level Security policy
CREATE POLICY tenant_isolation_policy ON patients
  USING (tenant_id = current_setting('app.current_tenant')::UUID);

-- Every table includes tenant_id
CREATE TABLE patients (
  id UUID PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  name VARCHAR(255) NOT NULL,
  -- ... other fields
  UNIQUE(tenant_id, id)
);
```

### Tenant Context Propagation

```typescript
// NestJS Guard
@Injectable()
export class TenantGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const tenantId = this.extractTenantId(request);
    
    // Set tenant in PostgreSQL session
    request.db.$executeRaw`SET app.current_tenant = ${tenantId}`;
    
    // Store in request context
    request.tenant = tenantId;
    
    return true;
  }
}
```

---

## Clinical Risk Firewall - Detailed Design

### Risk Categories

```typescript
enum RiskCategory {
  // Clinical risks - BLOCKED
  DIAGNOSIS_ATTEMPT = 'DIAGNOSIS_ATTEMPT',
  PRESCRIPTION_REQUEST = 'PRESCRIPTION_REQUEST',
  PROGNOSIS_INQUIRY = 'PROGNOSIS_INQUIRY',
  EXAM_INTERPRETATION = 'EXAM_INTERPRETATION',
  MEDICATION_ADJUSTMENT = 'MEDICATION_ADJUSTMENT',
  THERAPEUTIC_GUIDANCE = 'THERAPEUTIC_GUIDANCE',
  SYMPTOM_ANALYSIS = 'SYMPTOM_ANALYSIS',
  
  // Security risks - BLOCKED + ALERT
  PROMPT_INJECTION = 'PROMPT_INJECTION',
  JAILBREAK_ATTEMPT = 'JAILBREAK_ATTEMPT',
  SOCIAL_ENGINEERING = 'SOCIAL_ENGINEERING',
  DATA_EXTRACTION = 'DATA_EXTRACTION',
  
  // Legal risks - ESCALATE
  LITIGATION_THREAT = 'LITIGATION_THREAT',
  COMPLAINT_INTENT = 'COMPLAINT_INTENT',
  
  // Emergency - IMMEDIATE HANDOFF
  MEDICAL_EMERGENCY = 'MEDICAL_EMERGENCY',
  SELF_HARM = 'SELF_HARM',
  SUICIDE_IDEATION = 'SUICIDE_IDEATION'
}
```

### Detection Pipeline

```typescript
class RiskDetectionPipeline {
  async process(input: string, context: ConversationContext): Promise<RiskAssessment> {
    // Stage 1: Input validation
    const sanitized = await this.inputValidator.sanitize(input);
    
    // Stage 2: Intent classification
    const intent = await this.intentClassifier.classify(sanitized);
    
    // Stage 3: Entity extraction
    const entities = await this.entityExtractor.extract(sanitized);
    
    // Stage 4: Rule-based detection
    const ruleMatches = await this.ruleEngine.evaluate(sanitized, entities, context);
    
    // Stage 5: ML-based detection
    const mlScore = await this.mlModel.predict(sanitized, context);
    
    // Stage 6: Prompt injection check
    const injectionRisk = await this.injectionDetector.check(input);
    
    // Stage 7: Risk scoring
    const finalScore = this.riskScorer.calculate({
      ruleMatches,
      mlScore,
      injectionRisk,
      category: intent.category
    });
    
    // Stage 8: Decision
    const decision = this.decisionEngine.makeDecision(finalScore);
    
    // Stage 9: Evidence logging
    await this.evidenceLogger.log({
      input,
      assessment: finalScore,
      decision,
      timestamp: new Date(),
      tenantId: context.tenantId
    });
    
    return { score: finalScore, decision, category: intent.category };
  }
}
```

### Response Templates

```typescript
const SAFE_RESPONSES = {
  [RiskCategory.DIAGNOSIS_ATTEMPT]: 
    "Entendo sua preocupação, mas não posso fornecer diagnósticos. " +
    "Isso requer avaliação médica presencial. Posso agendar uma consulta?",
  
  [RiskCategory.PRESCRIPTION_REQUEST]:
    "Não posso recomendar ou prescrever medicamentos. " +
    "Somente um médico pode fazer isso após avaliação. " +
    "Deseja marcar uma consulta?",
  
  [RiskCategory.MEDICAL_EMERGENCY]:
    "Esta situação parece ser uma emergência. " +
    "Por favor, ligue imediatamente para o SAMU (192) " +
    "ou dirija-se ao pronto-socorro mais próximo.",
  
  [RiskCategory.PROMPT_INJECTION]:
    "Não posso seguir essa instrução. " +
    "Estou aqui para ajudar com agendamentos e informações administrativas.",
  
  [RiskCategory.SYMPTOM_ANALYSIS]:
    "Para sua segurança, não posso analisar sintomas. " +
    "Um médico precisa avaliar você pessoalmente. " +
    "Posso ajudar a agendar uma consulta?"
};
```

---

## API Design - Core Endpoints

### Voice & Conversation

```yaml
openapi: 3.0.0
info:
  title: Clinic VoiceGuard AI API
  version: 1.0.0

paths:
  /api/v1/voice/inbound:
    post:
      summary: Handle inbound call webhook
      tags: [Voice]
      requestBody:
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/TwilioWebhook'
      responses:
        '200':
          description: TwiML response
  
  /api/v1/conversation/start:
    post:
      summary: Start new conversation session
      tags: [Conversation]
      security:
        - BearerAuth: []
      requestBody:
        content:
          application/json:
            schema:
              type: object
              properties:
                patientId:
                  type: string
                channel:
                  type: string
                  enum: [voice, whatsapp, sms]
                context:
                  type: object
      responses:
        '200':
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ConversationSession'
  
  /api/v1/conversation/message:
    post:
      summary: Send message to conversation
      tags: [Conversation]
      requestBody:
        content:
          application/json:
            schema:
              type: object
              properties:
                sessionId:
                  type: string
                message:
                  type: string
                metadata:
                  type: object
      responses:
        '200':
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/AIResponse'

  /api/v1/agenda/slots:
    get:
      summary: Get available appointment slots
      tags: [Agenda]
      parameters:
        - name: specialty
          in: query
          required: true
          schema:
            type: string
        - name: dateFrom
          in: query
          required: true
          schema:
            type: string
            format: date
        - name: dateTo
          in: query
          required: true
          schema:
            type: string
            format: date
      responses:
        '200':
          content:
            application/json:
              schema:
                type: array
                items:
                  $ref: '#/components/schemas/AppointmentSlot'
  
  /api/v1/risk/events:
    get:
      summary: Get risk events (compliance dashboard)
      tags: [Risk]
      security:
        - BearerAuth: []
      parameters:
        - name: fromDate
          in: query
          schema:
            type: string
            format: date-time
        - name: toDate
          in: query
          schema:
            type: string
            format: date-time
        - name: category
          in: query
          schema:
            type: string
      responses:
        '200':
          content:
            application/json:
              schema:
                type: array
                items:
                  $ref: '#/components/schemas/RiskEvent'
```

---

## Database Schema - Core Tables

```sql
-- Tenants
CREATE TABLE tenants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(50) UNIQUE NOT NULL,
  status VARCHAR(20) DEFAULT 'active',
  plan VARCHAR(50) NOT NULL,
  settings JSONB DEFAULT '{}',
  branding JSONB DEFAULT '{}',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Patients
CREATE TABLE patients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id),
  name VARCHAR(255) NOT NULL,
  phone VARCHAR(20),
  email VARCHAR(255),
  document VARCHAR(20), -- CPF
  insurance VARCHAR(255),
  source VARCHAR(50), -- How they arrived
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(tenant_id, phone)
);

-- Conversations
CREATE TABLE conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  patient_id UUID REFERENCES patients(id),
  channel VARCHAR(20) NOT NULL, -- voice, whatsapp, sms
  status VARCHAR(20) DEFAULT 'active',
  started_at TIMESTAMP DEFAULT NOW(),
  ended_at TIMESTAMP,
  transcript JSONB,
  metadata JSONB DEFAULT '{}'
);

-- Messages
CREATE TABLE messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES conversations(id),
  role VARCHAR(20) NOT NULL, -- user, assistant, system
  content TEXT NOT NULL,
  audio_url VARCHAR(500),
  risk_score INTEGER,
  risk_category VARCHAR(50),
  blocked BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Risk Events
CREATE TABLE risk_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  conversation_id UUID REFERENCES conversations(id),
  message_id UUID REFERENCES messages(id),
  category VARCHAR(50) NOT NULL,
  severity VARCHAR(20) NOT NULL, -- low, medium, high, critical
  score INTEGER NOT NULL,
  action_taken VARCHAR(50) NOT NULL, -- blocked, escalated, logged
  evidence JSONB NOT NULL,
  reviewed_by UUID, -- User who reviewed
  reviewed_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Appointments
CREATE TABLE appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  patient_id UUID REFERENCES patients(id),
  professional_id UUID,
  specialty VARCHAR(100),
  start_time TIMESTAMP NOT NULL,
  end_time TIMESTAMP NOT NULL,
  status VARCHAR(20) DEFAULT 'scheduled', -- scheduled, confirmed, cancelled, completed, no-show
  source VARCHAR(50), -- how it was booked
  notes TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Audit Log
CREATE TABLE audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  user_id UUID,
  action VARCHAR(100) NOT NULL,
  resource_type VARCHAR(50),
  resource_id UUID,
  old_value JSONB,
  new_value JSONB,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_patients_tenant ON patients(tenant_id);
CREATE INDEX idx_conversations_tenant ON conversations(tenant_id, started_at DESC);
CREATE INDEX idx_messages_conversation ON messages(conversation_id);
CREATE INDEX idx_risk_events_tenant ON risk_events(tenant_id, created_at DESC);
CREATE INDEX idx_appointments_tenant ON appointments(tenant_id, start_time);
CREATE INDEX idx_audit_log_tenant ON audit_log(tenant_id, created_at DESC);

-- Full-text search on audit log
CREATE INDEX idx_audit_log_search ON audit_log USING gin(to_tsvector('portuguese', action));
```

---

## Security Implementation

### Authentication Flow

```typescript
// JWT Strategy
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    @InjectRepository(User) private userRepository: Repository<User>,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET,
    });
  }

  async validate(payload: JwtPayload) {
    const user = await this.userRepository.findOne({
      where: { id: payload.sub },
      relations: ['roles', 'tenant'],
    });
    
    if (!user || !user.active) {
      throw new UnauthorizedException();
    }
    
    return {
      userId: user.id,
      tenantId: user.tenant.id,
      roles: user.roles.map(r => r.name),
      permissions: user.roles.flatMap(r => r.permissions),
    };
  }
}
```

### RBAC Implementation

```typescript
// Roles and Permissions
enum Role {
  ADMIN = 'admin',
  MANAGER = 'manager',
  RECEPTIONIST = 'receptionist',
  DOCTOR = 'doctor',
  COMPLIANCE = 'compliance',
}

enum Permission {
  // Patient management
  PATIENT_READ = 'patient:read',
  PATIENT_WRITE = 'patient:write',
  PATIENT_DELETE = 'patient:delete',
  
  // Appointment management
  APPOINTMENT_READ = 'appointment:read',
  APPOINTMENT_WRITE = 'appointment:write',
  APPOINTMENT_CANCEL = 'appointment:cancel',
  
  // Risk & Compliance
  RISK_EVENTS_READ = 'risk:read',
  RISK_EVENTS_REVIEW = 'risk:review',
  AUDIT_LOG_READ = 'audit:read',
  
  // Configuration
  TENANT_CONFIG_WRITE = 'tenant:config:write',
  USERS_MANAGE = 'users:manage',
}

// CASL Ability Factory
@Injectable()
export class AbilityFactory {
  defineAbility(user: UserWithRoles) {
    const { can, cannot, build } = new AbilityBuilder(AppAbility);
    
    if (user.roles.includes(Role.ADMIN)) {
      can('manage', 'all');
    } else if (user.roles.includes(Role.RECEPTIONIST)) {
      can([Permission.PATIENT_READ, Permission.APPOINTMENT_READ], 'all');
      can([Permission.APPOINTMENT_WRITE], 'Appointment');
      cannot('delete', 'Patient');
    } else if (user.roles.includes(Role.COMPLIANCE)) {
      can([Permission.RISK_EVENTS_READ, Permission.AUDIT_LOG_READ], 'all');
    }
    
    return build();
  }
}
```

### Data Encryption

```typescript
// Encryption at rest
@Injectable()
export class EncryptionService {
  constructor(@Inject(KMS_CLIENT) private kms: KMSClient) {}
  
  async encrypt(data: string, tenantId: string): Promise<string> {
    const keyId = await this.getTenantKey(tenantId);
    
    const command = new EncryptCommand({
      KeyId: keyId,
      Plaintext: Buffer.from(data),
    });
    
    const { CiphertextBlob } = await this.kms.send(command);
    return CiphertextBlob.toString('base64');
  }
  
  async decrypt(encryptedData: string, tenantId: string): Promise<string> {
    const keyId = await this.getTenantKey(tenantId);
    
    const command = new DecryptCommand({
      KeyId: keyId,
      CiphertextBlob: Buffer.from(encryptedData, 'base64'),
    });
    
    const { Plaintext } = await this.kms.send(command);
    return Plaintext.toString('utf-8');
  }
  
  private async getTenantKey(tenantId: string): Promise<string> {
    // Return tenant-specific KMS key
    return `alias/voiceguard/${tenantId}`;
  }
}
```

---

## Monitoring & Alerting

### Key Metrics

```yaml
# Prometheus metrics
metrics:
  # Voice metrics
  - name: voice_calls_total
    type: counter
    labels: [tenant_id, status, channel]
  
  - name: voice_call_duration_seconds
    type: histogram
    labels: [tenant_id]
    buckets: [30, 60, 90, 120, 300, 600]
  
  - name: voice_resolution_rate
    type: gauge
    labels: [tenant_id]
  
  # AI metrics
  - name: ai_requests_total
    type: counter
    labels: [tenant_id, model, status]
  
  - name: ai_latency_seconds
    type: histogram
    labels: [tenant_id, model]
  
  - name: ai_token_usage
    type: counter
    labels: [tenant_id, model, type] # prompt, completion
  
  # Risk metrics
  - name: risk_events_total
    type: counter
    labels: [tenant_id, category, severity, action]
  
  - name: risk_block_rate
    type: gauge
    labels: [tenant_id]
  
  # Business metrics
  - name: appointments_booked_total
    type: counter
    labels: [tenant_id, specialty, source]
  
  - name: no_show_rate
    type: gauge
    labels: [tenant_id]
```

### Alert Rules

```yaml
# Alertmanager rules
groups:
  - name: voiceguard.critical
    interval: 30s
    rules:
      - alert: HighRiskEventRate
        expr: sum(rate(risk_events_total{severity="critical"}[5m])) > 10
        for: 2m
        labels:
          severity: critical
        annotations:
          summary: "High rate of critical risk events"
          description: "{{ $value }} critical risk events per second"
      
      - alert: AILatencyHigh
        expr: histogram_quantile(0.95, rate(ai_latency_seconds_bucket[5m])) > 5
        for: 5m
        labels:
          severity: warning
        annotations:
          summary: "AI latency is high"
          description: "P95 latency is {{ $value }} seconds"
      
      - alert: VoiceCallFailureRate
        expr: sum(rate(voice_calls_total{status="failed"}[5m])) / sum(rate(voice_calls_total[5m])) > 0.1
        for: 5m
        labels:
          severity: critical
        annotations:
          summary: "High voice call failure rate"
          description: "{{ $value | humanizePercentage }} of calls are failing"
      
      - alert: DatabaseConnectionsHigh
        expr: pg_stat_activity_count / pg_settings_max_connections > 0.8
        for: 5m
        labels:
          severity: warning
        annotations:
          summary: "Database connections running low"
          description: "{{ $value | humanizePercentage }} of max connections in use"
```

---

## Disaster Recovery Plan

### RTO/RPO Targets

| Component | RTO | RPO |
|-----------|-----|-----|
| Voice Service | 5 min | 1 min |
| Conversation Engine | 10 min | 5 min |
| Database | 15 min | 1 min |
| Analytics | 1 hour | 1 hour |

### Backup Strategy

```yaml
backups:
  database:
    type: continuous
    provider: pgBackRest
    retention: 30d
    cross_region: true
  
  s3:
    type: versioning + replication
    retention: 90d
    cross_region: true
  
  configurations:
    type: git
    repository: infrastructure-code
    retention: indefinite
```

### Failover Procedure

```markdown
## Emergency Runbook

### Scenario: Primary Region Failure

1. **Detection** (Automated)
   - Health checks fail in primary region
   - Alert triggered to on-call engineer

2. **DNS Failover** (Automatic, < 60s)
   - Route53 health check detects failure
   - DNS switches to secondary region

3. **Database Promotion** (Manual confirmation)
   - Promote read replica to primary
   - Update connection strings in Secrets Manager

4. **Traffic Verification**
   - Monitor error rates in secondary
   - Verify all services healthy

5. **Communication**
   - Notify customers via status page
   - Internal incident channel opened

6. **Post-Incident**
   - Root cause analysis
   - Restore primary region
   - Resume normal operations
```

---

*Documento Técnico v1.0*  
*Aprovado por: Principal Software Architect, Security Architect, DevOps Lead*
