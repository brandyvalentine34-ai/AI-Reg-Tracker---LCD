import type { Development, Owner, Theme, UseCaseId } from '../types';

export interface UseCaseControl {
  text: string;
  owner: Owner;
}

export interface UseCaseProfile {
  id: UseCaseId;
  title: string;
  shortTitle: string;
  scrutinyLabel: string;
  scrutinyTone: 'rose' | 'amber' | 'indigo';
  tagline: string;
  examples: string[];
  regulatoryPosture: string;
  redLines: string[];
  controls: UseCaseControl[];
  /** Primary taxonomy themes used when drilling into the Developments view. */
  primaryThemes: Theme[];
  /** Flagship developments curated specifically for this buy-side workflow. */
  spotlightIds: string[];
}

export const USE_CASES: UseCaseProfile[] = [
  {
    id: 'research_alpha',
    title: 'Investment Research & Alpha Signals',
    shortTitle: 'Research & Alpha',
    scrutinyLabel: 'Fiduciary & model-risk focus',
    scrutinyTone: 'indigo',
    tagline:
      'LLMs, NLP sentiment engines, and ML models used to synthesise filings, score alternative data, and assist portfolio construction.',
    examples: [
      'Earnings-call & regulatory-filing synthesis',
      'Alternative-data & NLP sentiment scoring',
      'Quantitative alpha & portfolio-construction models',
      'Drafting investment-committee (IC) research memos',
    ],
    regulatoryPosture:
      'Pure investment-research and portfolio-optimisation models are generally outside EU AI Act Annex III high-risk categories, but securities supervisors (ESMA, SEC, MAS, SFC, CSRC/AMAC) treat AI-assisted investment decisions as core regulated activity under MiFID II/UCITS/AIFMD, Advisers Act fiduciary duty, MAS AI Risk Management Guidelines, and SFC high-risk GenAI expectations.',
    redLines: [
      'Allowing autonomous or unverified LLM outputs to drive portfolio allocations without documented human-in-the-loop oversight and explainability.',
      'Ingesting material non-public information (MNPI), scraped web data in breach of terms/privacy law, or unvetted personal data into research prompts or model training.',
      'Deploying opaque "black-box" third-party research signals without independent validation, back-testing, drift monitoring, and fallback procedures.',
    ],
    controls: [
      {
        text: 'Classify investment-facing models in the firm AI inventory and require human portfolio-manager sign-off before execution',
        owner: 'Investment',
      },
      {
        text: 'Perform independent model validation, hallucination/benchmark testing, and ongoing drift monitoring proportional to materiality',
        owner: 'Risk',
      },
      {
        text: 'Verify alternative-data and prompt-ingestion pipelines for MNPI, copyright, and personal-data restrictions',
        owner: 'Compliance',
      },
      {
        text: 'Retain versioned model documentation, prompt/output logs, and research rationale for supervisory inspection',
        owner: 'Technology',
      },
    ],
    primaryThemes: ['investment_process', 'model_risk'],
    spotlightIds: [
      'eu-esma-ai-investment-services-statement',
      'eu-esma-ussp-digital-innovation-ai',
      'sg-mas-ai-risk-management-guidelines',
      'hk-sfc-genai-language-models-circular',
      'cn-amac-llm-application-standard',
      'cn-csrc-ai-securities-futures-opinions',
      'us-sec-exam-priorities-fy2026',
      'uk-pra-ss1-23-model-risk',
      'eu-ai-act-high-risk-classification-guidelines',
    ],
  },
  {
    id: 'algo_trading',
    title: 'Algo Trading, Execution & Market Integrity',
    shortTitle: 'Algo Trading',
    scrutinyLabel: 'Market-abuse & systemic focus',
    scrutinyTone: 'rose',
    tagline:
      'Reinforcement-learning execution algorithms, smart order routing, liquidity forecasting, and automated derivatives/securities trading.',
    examples: [
      'Adaptive ML execution & slippage minimisation',
      'Automated order sizing & smart order routing',
      'Intraday liquidity, volatility & spread prediction',
      'Cross-venue derivatives & FX execution strategies',
    ],
    regulatoryPosture:
      'Financial stability bodies (FSB, IOSCO) and market regulators (SEC, CFTC, ESMA, FCA, CSRC) focus heavily on correlated "herding" behaviour, emergent spoofing/collusion from self-learning algorithms, pre-trade kill-switches, and strict algorithmic-trading governance (e.g. MiFID II RTS 6, SEC Exam Priorities, CFTC AI Advisory).',
    redLines: [
      'Deploying adaptive or self-learning execution algorithms into live markets without pre-deployment stress testing, hard risk limits, and an immediate kill-switch.',
      'Inability to reconstruct why an ML execution model generated abnormal order flow during volatile market episodes.',
      'Relying on shared third-party execution models or signals without assessing concentration and correlated liquidation risks.',
    ],
    controls: [
      {
        text: 'Enforce pre-trade risk limits, circuit breakers, and tested manual kill-switches around all AI-driven execution strategies',
        owner: 'Risk',
      },
      {
        text: 'Test adaptive trading models in sandboxed/simulated adversarial market conditions before production release or re-calibration',
        owner: 'Investment',
      },
      {
        text: 'Calibrate trade-surveillance alerts to detect spoofing, layering, or correlated herding triggered by ML execution logic',
        owner: 'Compliance',
      },
      {
        text: 'Maintain immutable audit logs of model weights, parameter changes, and execution triggers for regulator reconstruction',
        owner: 'Technology',
      },
    ],
    primaryThemes: ['trading_markets', 'model_risk'],
    spotlightIds: [
      'us-cftc-ai-staff-advisory',
      'us-sec-exam-priorities-fy2026',
      'global-fsb-ai-sound-practices',
      'global-fsb-ai-monitoring-frontier-cyber',
      'global-iosco-ai-supervisory-toolkit',
      'cn-csrc-ai-securities-futures-opinions',
      'cn-nfra-ai-guiding-opinions',
      'sg-mas-ai-risk-management-guidelines',
    ],
  },
  {
    id: 'marketing_distribution',
    title: 'Client Marketing, Distribution & AI-Washing',
    shortTitle: 'Marketing & AI-Washing',
    scrutinyLabel: 'Active enforcement priority',
    scrutinyTone: 'rose',
    tagline:
      'AI claims in pitchbooks, DDQs and prospectuses, generative-AI marketing copy, client chatbots, and personalised distribution.',
    examples: [
      'Describing funds or strategies as "AI-driven" in pitchbooks/DDQs',
      'Investor-relations & client-portal Q&A chatbots',
      'LLM-drafted factsheets, commentary & RFP responses',
      'AI-assisted client suitability or next-best-product targeting',
    ],
    regulatoryPosture:
      'Unsubstantiated or exaggerated AI capability claims ("AI-washing") are the #1 active enforcement vector against asset managers globally, led by SEC Advisers Act Marketing Rule cases and echoed by ESMA, FCA Consumer Duty, ASIC, and IOSCO. Concurrently, EU AI Act Art. 50, Korea AI Basic Act, and China content-labelling rules mandate explicit transparency when clients interact with AI or synthetic media.',
    redLines: [
      'Claiming proprietary AI/ML drives investment returns in pitchbooks, websites, Form ADV, or RFPs when usage is aspirational, generic, or purely third-party.',
      'Operating client-facing chatbots or publishing AI-generated market commentary without clear AI-interaction disclosure or synthetic-content labelling where required.',
      'Using generative tools to personalise retail/wealth communications without fair-treatment, suitability, and financial-promotion sign-off.',
    ],
    controls: [
      {
        text: 'Substantiate every AI claim in pitchbooks, prospectuses, DDQs, and Form ADV against documented production model evidence',
        owner: 'Distribution',
      },
      {
        text: 'Require Compliance pre-clearance and factual verification for AI-referenced marketing materials and RFP templates',
        owner: 'Compliance',
      },
      {
        text: 'Display explicit AI-interaction notices on client chatbots and apply synthetic-content labelling (EU Art. 50, KR, CN)',
        owner: 'Legal',
      },
      {
        text: 'Archive approved AI-assisted client communications and chatbot transcripts in books-and-records systems',
        owner: 'Operations',
      },
    ],
    primaryThemes: ['disclosure_marketing', 'conduct'],
    spotlightIds: [
      'us-sec-ai-washing-enforcement',
      'eu-ai-act-article-50-transparency',
      'eu-ai-act',
      'eu-esma-ai-investment-services-statement',
      'us-finra-genai-guidance',
      'cn-ai-content-labelling-measures',
      'kr-ai-basic-act',
      'uk-fca-ai-approach',
      'au-asic-rep-798-ai-governance',
      'global-iosco-ai-supervisory-toolkit',
    ],
  },
  {
    id: 'genai_copilots',
    title: 'Internal GenAI Copilots & Agentic Workflows',
    shortTitle: 'GenAI Copilots',
    scrutinyLabel: 'Data-leakage & agentic governance',
    scrutinyTone: 'amber',
    tagline:
      'Enterprise LLM assistants, meeting transcription, coding/ops copilots, internal RAG knowledge bases, and multi-step AI agents.',
    examples: [
      'Enterprise chat copilots & internal policy/research RAG',
      'Automated meeting transcription & call-note summarisation',
      'Multi-step agentic workflows executing tool calls',
      'Software engineering, SQL & compliance-review assistants',
    ],
    regulatoryPosture:
      'Supervisors (SFC, HKMA, PCPD, MAS/IMDA, FINRA, PDPC, PIPC, Japan METI) have shifted from general LLM cautions to targeted expectations on employee GenAI acceptable use, data loss prevention (preventing client PII/MNPI leakage to public models), staff AI literacy (EU AI Act Art. 4), and bounded human authorisation for autonomous "agentic" AI.',
    redLines: [
      'Staff pasting confidential client PII, portfolio holdings, or MNPI into unapproved consumer LLM endpoints ("shadow AI") that train on user inputs.',
      'Granting agentic AI tools write-access to production systems, external communications, or trade tickets without bounded permissions and human approval gates.',
      'Retaining or auto-generating AI meeting transcripts without client consent, privacy notices, or books-and-records retention controls.',
    ],
    controls: [
      {
        text: 'Enforce an enterprise GenAI acceptable-use policy backed by DLP technical blocks on unapproved consumer AI sites',
        owner: 'Technology',
      },
      {
        text: 'Deliver and record role-based staff AI literacy training covering hallucinations, confidentiality, and human verification (EU Art. 4)',
        owner: 'Compliance',
      },
      {
        text: 'Restrict agentic AI workflows with least-privilege tool scopes, action sandboxes, and human-in-the-loop checkpoints',
        owner: 'Risk',
      },
      {
        text: 'Assess privacy lawful basis and cross-border data routing before enabling AI transcription or RAG over personal data',
        owner: 'Legal',
      },
    ],
    primaryThemes: ['genai', 'data_privacy'],
    spotlightIds: [
      'hk-sfc-genai-language-models-circular',
      'hk-pcpd-agentic-ai-and-ai-privacy-guidance',
      'sg-imda-agentic-ai-governance-framework',
      'sg-pdpc-genai-personal-data-guidelines',
      'us-finra-genai-guidance',
      'eu-ai-act',
      'eu-edpb-opinion-ai-models',
      'kr-pipc-genai-guidelines',
      'jp-ai-guidelines-for-business',
      'cn-amac-llm-application-standard',
    ],
  },
  {
    id: 'vendor_cloud_gpai',
    title: 'Third-Party Vendors, Cloud & GPAI Models',
    shortTitle: 'Vendor & Cloud AI',
    scrutinyLabel: 'Operational-resilience priority',
    scrutinyTone: 'amber',
    tagline:
      'Onboarding foundation-model APIs, AI-embedded SaaS platforms (OMS/EMS, CRM, data providers), cloud infrastructure, and cyber defence.',
    examples: [
      'Foundation-model API providers (OpenAI, Anthropic, Google, Bedrock/Azure)',
      'AI features embedded inside OMS/EMS, CRM, or research terminals',
      'Cloud GPU/inference hosting & critical ICT third parties',
      'Defending against AI-enabled phishing, deepfake voice & cyberattacks',
    ],
    regulatoryPosture:
      'Because most buy-side managers are deployers rather than frontier-model builders, supervisory scrutiny centres on third-party risk management, ICT concentration, and cyber resilience: EU DORA & ESAs/ESRB frontier-AI warnings, UK Critical Third Parties & BoE/FCA cyber statement, US SEC Reg S-P incident rules, EU GPAI Code of Practice, and SFC/FSA/FSC AI-cyber circulars.',
    redLines: [
      'Enabling silent "opt-out" AI upgrades inside existing SaaS/OMS/CRM vendors without triggering third-party risk, privacy, and contractual review.',
      'Lacking contractual incident-notification SLAs (e.g. SEC Reg S-P 72-hour notice, DORA registers), zero-data-retention terms, or exit/fallback plans for critical AI APIs.',
      'Failing to update executive payment/instruction verification against deepfake voice/video impersonation and AI-scaled cyberattacks.',
    ],
    controls: [
      {
        text: 'Update vendor due-diligence questionnaires and contracts for zero-training commitments, GPAI documentation, and breach notification SLAs',
        owner: 'Legal',
      },
      {
        text: 'Map AI API and cloud dependencies in DORA / CPS 230 / operational-resilience registers and test fallback continuity',
        owner: 'Operations',
      },
      {
        text: 'Harden treasury, investor-redemption, and helpdesk authentication against deepfake voice/video and AI phishing attacks',
        owner: 'Technology',
      },
      {
        text: 'Track concentration risk across foundation-model providers and sub-processors in Risk Committee reporting',
        owner: 'Risk',
      },
    ],
    primaryThemes: ['third_party', 'cyber_resilience'],
    spotlightIds: [
      'eu-dora-ict-third-party-ai',
      'eu-esas-esrb-frontier-ai-ict-risk',
      'eu-gpai-code-of-practice',
      'uk-frontier-ai-cyber-joint-statement',
      'uk-critical-third-parties-regime',
      'us-sec-reg-sp-amendments',
      'hk-sfc-ai-enabled-cyberattacks-circular',
      'kr-network-separation-ai-saas-easing',
      'kr-fsc-ai-era-financial-security-overhaul',
      'au-apra-ai-letter-cps230',
    ],
  },
  {
    id: 'hr_kyc_ops',
    title: 'HR, KYC/AML, Onboarding & Recordkeeping',
    shortTitle: 'HR, KYC & Ops',
    scrutinyLabel: 'Statutory high-risk trigger',
    scrutinyTone: 'rose',
    tagline:
      'Automated CV screening and workplace evaluation, automated client onboarding/KYC/AML screening, and regulatory books-and-records.',
    examples: [
      'Automated candidate CV ranking, video-interview & HR evaluation tools',
      'AI-assisted investor KYC/AML screening & adverse-media triage',
      'Automated consumer/investor eligibility or creditworthiness scoring',
      'Compliance communications surveillance & recordkeeping archives',
    ],
    regulatoryPosture:
      'Unlike internal investment research, HR recruitment/evaluation and individual eligibility/credit scoring trigger binding statutory "high-risk" / Automated Decision-Making (ADMT) obligations across multiple jurisdictions: EU AI Act Annex III (deployer duties from Dec 2027), US state AI/employment laws (Colorado SB 26-189, California CPPA ADMT & SB 947, Illinois HB 3773, Connecticut SB 5), UK DUAA, and Australia Privacy Act ADM transparency.',
    redLines: [
      'Using third-party HR recruiting, ranking, or productivity-monitoring AI without bias audits, candidate/worker notices, and human review (EU Annex III, US state laws).',
      'Making solely automated adverse onboarding or retail eligibility decisions without statutory transparency notices and human contestability pathways.',
      'Deploying AI communication or workflow tools that bypass SEC/FINRA/MiFID/SFC books-and-records retention and audit-trail rules.',
    ],
    controls: [
      {
        text: 'Audit all HR recruitment and performance SaaS tools for hidden AI scoring; implement candidate notices, bias reviews, and human sign-off',
        owner: 'Operations',
      },
      {
        text: 'Update privacy policies and investor onboarding notices for automated decision-making transparency (AU APP 1.7, UK DUAA, CA CPPA, CO)',
        owner: 'Legal',
      },
      {
        text: 'Capture AI prompts, outputs, and exception overrides in immutable compliance recordkeeping and e-comms archives',
        owner: 'Compliance',
      },
      {
        text: 'Maintain deployer logs, instructions-for-use files, and worker notifications ahead of the 2 Dec 2027 EU AI Act Annex III deadline',
        owner: 'Compliance',
      },
    ],
    primaryThemes: ['recordkeeping', 'data_privacy', 'conduct'],
    spotlightIds: [
      'eu-ai-act',
      'eu-ai-act-digital-omnibus',
      'us-co-admt-act-sb26-189',
      'us-ca-cppa-admt-regulations',
      'us-ca-crd-employment-ads-regs',
      'us-ca-sb947-no-robo-bosses',
      'us-il-hb3773-ai-employment',
      'us-ct-sb5-ai-responsibility-act',
      'uk-duaa-automated-decision-making',
      'au-privacy-act-adm-transparency',
    ],
  },
];

export const USE_CASES_BY_ID: Record<UseCaseId, UseCaseProfile> = Object.fromEntries(
  USE_CASES.map((u) => [u.id, u]),
) as Record<UseCaseId, UseCaseProfile>;

/**
 * Returns developments relevant to a buy-side workflow, prioritising curated spotlight
 * instruments first (sorted by high impact then latest update), followed by additional
 * developments matching the workflow's primary themes.
 */
export function getUseCaseDevelopments(uc: UseCaseProfile, pool: Development[]): {
  spotlight: Development[];
  additional: Development[];
  all: Development[];
} {
  const spotlightSet = new Set(uc.spotlightIds);
  const spotlightOrder = new Map(uc.spotlightIds.map((id, idx) => [id, idx]));

  const spotlight = pool
    .filter((d) => spotlightSet.has(d.id))
    .sort((a, b) => (spotlightOrder.get(a.id) ?? 999) - (spotlightOrder.get(b.id) ?? 999));

  const additional = pool
    .filter((d) => !spotlightSet.has(d.id) && uc.primaryThemes.some((t) => d.themes.includes(t)))
    .sort((a, b) => b.lastUpdated.localeCompare(a.lastUpdated));

  return {
    spotlight,
    additional,
    all: [...spotlight, ...additional],
  };
}
