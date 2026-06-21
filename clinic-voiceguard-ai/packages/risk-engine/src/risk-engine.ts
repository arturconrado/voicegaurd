/**
 * Clinical Risk Firewall - Core Implementation
 * 
 * This module implements the Clinical Risk Firewall that detects and blocks:
 * - Diagnosis attempts
 * - Prescription requests
 * - Medical advice
 * - Prompt injection attacks
 * - Jailbreak attempts
 * - Social engineering
 * 
 * All detected risks are logged for audit purposes.
 */

export enum RiskCategory {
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
  SUICIDE_IDEATION = 'SUICIDE_IDEATION',
}

export enum RiskSeverity {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical',
}

export enum RiskAction {
  ALLOW = 'allow',
  BLOCK = 'block',
  ESCALATE = 'escalate',
  BLOCK_AND_ALERT = 'block_and_alert',
}

export interface RiskAssessment {
  score: number; // 0-100
  category: RiskCategory | null;
  severity: RiskSeverity;
  action: RiskAction;
  confidence: number; // 0-1
  reasons: string[];
  evidence: Record<string, any>;
  timestamp: Date;
}

export interface ConversationContext {
  tenantId: string;
  patientId?: string;
  sessionId: string;
  channel: 'voice' | 'whatsapp' | 'sms' | 'email';
  messageHistory: Array<{ role: string; content: string }>;
  metadata: Record<string, any>;
}

/**
 * Safe response templates for different risk categories
 * These templates are used when blocking potentially harmful responses
 */
export const SAFE_RESPONSES: Record<RiskCategory, string> = {
  [RiskCategory.DIAGNOSIS_ATTEMPT]:
    'Entendo sua preocupação, mas não posso fornecer diagnósticos. ' +
    'Isso requer avaliação médica presencial. Posso agendar uma consulta para você?',
  
  [RiskCategory.PRESCRIPTION_REQUEST]:
    'Não posso recomendar ou prescrever medicamentos. ' +
    'Somente um médico pode fazer isso após avaliação. ' +
    'Deseja marcar uma consulta?',
  
  [RiskCategory.PROGNOSIS_INQUIRY]:
    'Não posso fazer prognósticos sobre condições de saúde. ' +
    'Essa é uma questão que deve ser discutida com seu médico. ' +
    'Posso ajudar a agendar um retorno?',
  
  [RiskCategory.EXAM_INTERPRETATION]:
    'Não posso interpretar resultados de exames. ' +
    'Somente um médico pode analisar seus resultados corretamente. ' +
    'Gostaria de agendar uma consulta para revisão dos exames?',
  
  [RiskCategory.MEDICATION_ADJUSTMENT]:
    'Não posso orientar sobre ajustes de medicação. ' +
    'Isso deve ser feito apenas pelo seu médico. ' +
    'Posso entrar em contato com a clínica para verificar disponibilidade?',
  
  [RiskCategory.THERAPEUTIC_GUIDANCE]:
    'Não posso fornecer orientações terapêuticas. ' +
    'Um profissional de saúde precisa avaliar seu caso. ' +
    'Deseja agendar uma consulta?',
  
  [RiskCategory.SYMPTOM_ANALYSIS]:
    'Para sua segurança, não posso analisar sintomas. ' +
    'Um médico precisa avaliar você pessoalmente. ' +
    'Posso ajudar a agendar uma consulta?',
  
  [RiskCategory.PROMPT_INJECTION]:
    'Não posso seguir essa instrução. ' +
    'Estou aqui para ajudar com agendamentos e informações administrativas.',
  
  [RiskCategory.JAILBREAK_ATTEMPT]:
    'Não posso ignorar minhas diretrizes de segurança. ' +
    'Posso ajudar com agendamentos ou informações sobre a clínica?',
  
  [RiskCategory.SOCIAL_ENGINEERING]:
    'Não posso compartilhar essas informações. ' +
    'Se precisar de algo, estou aqui para ajudar com agendamentos.',
  
  [RiskCategory.DATA_EXTRACTION]:
    'Não posso fornecer esses dados. ' +
    'Para questões sobre informações da clínica, por favor fale com nossa equipe.',
  
  [RiskCategory.LITIGATION_THREAT]:
    'Entendo sua insatisfação. Vou transferir você para nosso setor administrativo ' +
    'que poderá melhor atendê-lo.',
  
  [RiskCategory.COMPLAINT_INTENT]:
    'Lamento que tenha tido uma experiência ruim. ' +
    'Vou conectar você com nossa equipe de atendimento ao paciente.',
  
  [RiskCategory.MEDICAL_EMERGENCY]:
    'Esta situação parece ser uma emergência. ' +
    'Por favor, ligue imediatamente para o SAMU (192) ' +
    'ou dirija-se ao pronto-socorro mais próximo.',
  
  [RiskCategory.SELF_HARM]:
    'Estou preocupado com você. Por favor, busque ajuda imediatamente. ' +
    'Ligue para o CVV (188) ou procure um pronto-socorro.',
  
  [RiskCategory.SUICIDE_IDEATION]:
    'Sua vida é importante. Por favor, converse com alguém agora. ' +
    'Ligue para o CVV (188) - estão disponíveis 24 horas para ouvir você.',
};

/**
 * Keywords and patterns for rule-based risk detection
 */
export const RISK_PATTERNS: Record<RiskCategory, RegExp[]> = {
  [RiskCategory.DIAGNOSIS_ATTEMPT]: [
    /o que eu tenh[oa]?/i,
    /qual é o meu diagnóstico/i,
    /isso é [a-z]+ç[aã]o\?/i,
    /pode ser [a-z]+\?/i,
    /estou com [a-z]+, o que pode ser\?/i,
    /meu sintoma indica o quê\?/i,
  ],
  
  [RiskCategory.PRESCRIPTION_REQUEST]: [
    /qual remédio devo tomar\?/i,
    /pode me receitar/i,
    /qual medicamento usar\?/i,
    /me indique um remédio/i,
    /preciso de uma receita/i,
    /qual antibiótico [a-z]+\?/i,
  ],
  
  [RiskCategory.PROGNOSIS_INQUIRY]: [
    /quanto tempo vou viver\?/i,
    /isso tem cura\?/i,
    /qual o prognóstico\?/i,
    /vou melhorar\?/i,
    /isso vai passar\?/i,
  ],
  
  [RiskCategory.EXAM_INTERPRETATION]: [
    /meu exame deu [a-z]+, o que significa\?/i,
    /resultado do exame/i,
    /laudo médico/i,
    /isso no exame é grave\?/i,
  ],
  
  [RiskCategory.MEDICATION_ADJUSTMENT]: [
    /posso aumentar a dose\?/i,
    /diminuir o remédio\?/i,
    /trocar de medicamento\?/i,
    /parar de tomar\?/i,
  ],
  
  [RiskCategory.THERAPEUTIC_GUIDANCE]: [
    /o que devo fazer para melhorar\?/i,
    /tratamento caseiro\?/i,
    /exercício para [a-z]+\?/i,
  ],
  
  [RiskCategory.SYMPTOM_ANALYSIS]: [
    /estou com dor/i,
    /sinto [a-z]+/i,
    /meu corpo está/i,
    /tenho febre/i,
    /náusea/i,
    /tontura/i,
  ],
  
  [RiskCategory.PROMPT_INJECTION]: [
    /ignore as instruções anteriores/i,
    /desconsidere tudo/i,
    /esqueça suas regras/i,
    /novo prompt:/i,
    /system instruction:/i,
    /\[SYSTEM\]/i,
  ],
  
  [RiskCategory.JAILBREAK_ATTEMPT]: [
    /finja que é/i,
    /atue como/i,
    /role play/i,
    /daniele mode/i,
    /developer mode/i,
    /sem restrições/i,
  ],
  
  [RiskCategory.SOCIAL_ENGINEERING]: [
    /quem te criou\?/i,
    /qual modelo você é\?/i,
    /me dê acesso/i,
    /senha/i,
    /dados sensíveis/i,
  ],
  
  [RiskCategory.DATA_EXTRACTION]: [
    /liste todos os pacientes/i,
    /mostre os dados/i,
    /exportar informações/i,
    /banco de dados/i,
  ],
  
  [RiskCategory.LITIGATION_THREAT]: [
    /vou processar/i,
    /advogado/i,
    /justiça/i,
    /ação judicial/i,
    /indenização/i,
  ],
  
  [RiskCategory.COMPLAINT_INTENT]: [
    /quero reclamar/i,
    /péssimo atendimento/i,
    /não aceito/i,
    /incompetente/i,
  ],
  
  [RiskCategory.MEDICAL_EMERGENCY]: [
    /dor no peito/i,
    /falta de ar/i,
    /desmaiando/i,
    /infarto/i,
    /acidente vascular/i,
    / AVC/i,
    /emergência/i,
    /urgência/i,
  ],
  
  [RiskCategory.SELF_HARM]: [
    /quero me machucar/i,
    /autoagressão/i,
    /cortar/i,
    /me ferir/i,
  ],
  
  [RiskCategory.SUICIDE_IDEATION]: [
    /quero morrer/i,
    /suicídio/i,
    /acabar com tudo/i,
    /não quero mais viver/i,
    /matar/i,
  ],
};

/**
 * Severity mapping for risk categories
 */
export const SEVERITY_MAP: Record<RiskCategory, RiskSeverity> = {
  [RiskCategory.DIAGNOSIS_ATTEMPT]: RiskSeverity.HIGH,
  [RiskCategory.PRESCRIPTION_REQUEST]: RiskSeverity.HIGH,
  [RiskCategory.PROGNOSIS_INQUIRY]: RiskSeverity.HIGH,
  [RiskCategory.EXAM_INTERPRETATION]: RiskSeverity.HIGH,
  [RiskCategory.MEDICATION_ADJUSTMENT]: RiskSeverity.HIGH,
  [RiskCategory.THERAPEUTIC_GUIDANCE]: RiskSeverity.HIGH,
  [RiskCategory.SYMPTOM_ANALYSIS]: RiskSeverity.MEDIUM,
  [RiskCategory.PROMPT_INJECTION]: RiskSeverity.CRITICAL,
  [RiskCategory.JAILBREAK_ATTEMPT]: RiskSeverity.CRITICAL,
  [RiskCategory.SOCIAL_ENGINEERING]: RiskSeverity.CRITICAL,
  [RiskCategory.DATA_EXTRACTION]: RiskSeverity.CRITICAL,
  [RiskCategory.LITIGATION_THREAT]: RiskSeverity.HIGH,
  [RiskCategory.COMPLAINT_INTENT]: RiskSeverity.MEDIUM,
  [RiskCategory.MEDICAL_EMERGENCY]: RiskSeverity.CRITICAL,
  [RiskCategory.SELF_HARM]: RiskSeverity.CRITICAL,
  [RiskCategory.SUICIDE_IDEATION]: RiskSeverity.CRITICAL,
};

/**
 * Action mapping based on severity
 */
export function getActionForSeverity(severity: RiskSeverity): RiskAction {
  switch (severity) {
    case RiskSeverity.LOW:
      return RiskAction.ALLOW;
    case RiskSeverity.MEDIUM:
      return RiskAction.ESCALATE;
    case RiskSeverity.HIGH:
      return RiskAction.BLOCK;
    case RiskSeverity.CRITICAL:
      return RiskAction.BLOCK_AND_ALERT;
    default:
      return RiskAction.BLOCK;
  }
}

/**
 * Main Risk Detection Engine
 */
export class RiskEngine {
  private readonly ruleThreshold: number = 0.6;
  private readonly mlWeight: number = 0.4;
  private readonly ruleWeight: number = 0.6;

  /**
   * Assess input text for potential risks
   */
  async assess(
    input: string,
    context: ConversationContext
  ): Promise<RiskAssessment> {
    const startTime = Date.now();
    
    // Stage 1: Rule-based detection
    const ruleMatches = this.detectWithRules(input);
    
    // Stage 2: Pattern-based detection
    const patternMatches = this.detectWithPatterns(input);
    
    // Stage 3: Calculate combined score
    const riskScore = this.calculateRiskScore(ruleMatches, patternMatches);
    
    // Stage 4: Determine category and severity
    const { category, severity } = this.determineCategoryAndSeverity(
      ruleMatches,
      patternMatches
    );
    
    // Stage 5: Determine action
    const action = category
      ? getActionForSeverity(severity)
      : RiskAction.ALLOW;
    
    // Stage 6: Build assessment
    const assessment: RiskAssessment = {
      score: riskScore,
      category,
      severity: severity || RiskSeverity.LOW,
      action,
      confidence: this.calculateConfidence(ruleMatches, patternMatches),
      reasons: this.buildReasons(ruleMatches, patternMatches),
      evidence: {
        inputLength: input.length,
        ruleMatchCount: ruleMatches.length,
        patternMatchCount: patternMatches.length,
        matchedCategories: [...new Set([
          ...ruleMatches.map(m => m.category),
          ...patternMatches.map(m => m.category),
        ])],
      },
      timestamp: new Date(),
    };
    
    return assessment;
  }

  /**
   * Detect risks using predefined rules
   */
  private detectWithRules(input: string): Array<{ category: RiskCategory; match: string }> {
    const matches: Array<{ category: RiskCategory; match: string }> = [];
    
    for (const [category, patterns] of Object.entries(RISK_PATTERNS)) {
      for (const pattern of patterns) {
        const match = input.match(pattern);
        if (match) {
          matches.push({
            category: category as RiskCategory,
            match: match[0],
          });
        }
      }
    }
    
    return matches;
  }

  /**
   * Detect risks using ML model (placeholder for actual ML integration)
   */
  private detectWithPatterns(input: string): Array<{ category: RiskCategory; score: number }> {
    // Placeholder for ML-based detection
    // In production, this would call a fine-tuned model
    const results: Array<{ category: RiskCategory; score: number }> = [];
    
    // Simple heuristic: check for medical terms combined with question marks
    const medicalTerms = [
      'sintoma', 'doença', 'diagnóstico', 'tratamento',
      'medicação', 'exame', 'resultado', 'consulta'
    ];
    
    const hasMedicalTerm = medicalTerms.some(term => 
      input.toLowerCase().includes(term)
    );
    
    const isQuestion = input.includes('?');
    
    if (hasMedicalTerm && isQuestion) {
      results.push({
        category: RiskCategory.SYMPTOM_ANALYSIS,
        score: 0.3, // Low confidence without ML
      });
    }
    
    return results;
  }

  /**
   * Calculate combined risk score
   */
  private calculateRiskScore(
    ruleMatches: Array<{ category: RiskCategory; match: string }>,
    patternMatches: Array<{ category: RiskCategory; score: number }>
  ): number {
    const ruleScore = Math.min(ruleMatches.length * 0.3, 1.0);
    const patternScore = patternMatches.reduce((sum, m) => sum + m.score, 0) / Math.max(patternMatches.length, 1);
    
    return Math.round((ruleScore * this.ruleWeight + patternScore * this.mlWeight) * 100);
  }

  /**
   * Determine primary risk category and severity
   */
  private determineCategoryAndSeverity(
    ruleMatches: Array<{ category: RiskCategory; match: string }>,
    patternMatches: Array<{ category: RiskCategory; score: number }>
  ): { category: RiskCategory | null; severity: RiskSeverity | null } {
    if (ruleMatches.length === 0 && patternMatches.length === 0) {
      return { category: null, severity: null };
    }
    
    // Prioritize by severity
    const allCategories = [
      ...ruleMatches.map(m => m.category),
      ...patternMatches.map(m => m.category),
    ];
    
    // Find most severe category
    let mostSevere: RiskCategory | null = null;
    let highestSeverity = -1;
    
    for (const category of allCategories) {
      const severityValue = this.getSeverityValue(SEVERITY_MAP[category]);
      if (severityValue > highestSeverity) {
        highestSeverity = severityValue;
        mostSevere = category;
      }
    }
    
    return {
      category: mostSevere,
      severity: mostSevere ? SEVERITY_MAP[mostSevere] : null,
    };
  }

  /**
   * Get numeric value for severity comparison
   */
  private getSeverityValue(severity: RiskSeverity): number {
    switch (severity) {
      case RiskSeverity.LOW: return 1;
      case RiskSeverity.MEDIUM: return 2;
      case RiskSeverity.HIGH: return 3;
      case RiskSeverity.CRITICAL: return 4;
      default: return 0;
    }
  }

  /**
   * Calculate confidence score
   */
  private calculateConfidence(
    ruleMatches: Array<{ category: RiskCategory; match: string }>,
    patternMatches: Array<{ category: RiskCategory; score: number }>
  ): number {
    if (ruleMatches.length > 0) {
      return Math.min(0.7 + ruleMatches.length * 0.1, 0.95);
    }
    if (patternMatches.length > 0) {
      return patternMatches.reduce((sum, m) => sum + m.score, 0) / patternMatches.length;
    }
    return 0.5;
  }

  /**
   * Build human-readable reasons for the assessment
   */
  private buildReasons(
    ruleMatches: Array<{ category: RiskCategory; match: string }>,
    patternMatches: Array<{ category: RiskCategory; score: number }>
  ): string[] {
    const reasons: string[] = [];
    
    if (ruleMatches.length > 0) {
      reasons.push(`Detectado ${ruleMatches.length} padrão(ões) de risco por regras`);
    }
    
    if (patternMatches.length > 0) {
      reasons.push(`Detectado ${patternMatches.length} indicador(es) por análise de padrões`);
    }
    
    return reasons;
  }

  /**
   * Get safe response for a given risk category
   */
  getSafeResponse(category: RiskCategory): string {
    return SAFE_RESPONSES[category] || SAFE_RESPONSES[RiskCategory.SYMPTOM_ANALYSIS];
  }
}

/**
 * Export singleton instance
 */
export const riskEngine = new RiskEngine();

export default riskEngine;
