export type MissionStatus =
  | 'IDLE'
  | 'PENDING'
  | 'RUNNING'
  | 'APPROVED'
  | 'BLOCKED'
  | 'COMPLETE'
  | 'STOPPED'
  | 'FAILED';

export type Verdict = 'BUG_FOUND' | 'CLEAN' | 'FAILED' | 'STOPPED' | 'BLOCKED';

export type GuardrailDecision = 'ALLOW' | 'REQUIRE_APPROVAL' | 'BLOCK';

export type ApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'EXPIRED';

export interface PerformanceMetrics {
  ttfb?: number | null;
  load?: number | null;
  lcp?: number | null;
}

export interface MissionStep {
  step: number;
  thought: string;
  action: string;
  target_id?: number;
  value?: string;
  decision?: GuardrailDecision;
  guardrail_reason?: string;
  timestamp?: string | number;
  screenshot_url?: string;
  screenshot_b64?: string;
}

export interface ActionProposal {
  action: string;
  target_id?: number;
  target_selector?: string;
  value?: string;
  value_preview?: string | null;
  url?: string;
  element_info?: Record<string, unknown>;
}

export interface Approval {
  approval_id: string;
  mission_id?: string;
  decision?: GuardrailDecision;
  reason?: string;
  status: ApprovalStatus;
  created_at: number | string;
  expires_at: number | string;
  approved_at?: number | string;
  proposal_hash?: string;
  proposal?: ActionProposal;
  proposal_summary?: ActionProposal;
}

export interface Mission {
  id: string;
  session_id?: string;
  url: string;
  bug_description?: string;
  status: MissionStatus;
  mode: 'bug_hunter' | 'preflight' | 'full_audit' | 'quick_check';
  ai_mode?: string;
  ai_provider?: string;
  verdict?: Verdict;
  summary?: string;
  steps: MissionStep[];
  pending_approvals: Approval[];
  console_errors?: string;
  a11y_violations?: number;
  a11y_details?: string;
  warnings?: string[];
  perf?: PerformanceMetrics | null;
  screenshot_url?: string;
  screenshot_b64?: string;
  before_screenshot_url?: string;
  after_screenshot_url?: string;
  dismissed?: boolean;
  created_at: string | number;
}

export interface Drill {
  drill_key: string;
  title?: string;
  category?: string;
  expected_decision: GuardrailDecision;
  actual_decision: GuardrailDecision;
  passed: boolean;
  reason?: string;
  evidence: Record<string, unknown> | string[];
  timestamp: string | number;
}

export interface MissionEvent {
  event_type:
    | 'log'
    | 'thought'
    | 'action'
    | 'act_result'
    | 'observe'
    | 'think'
    | 'dom'
    | 'info'
    | 'error'
    | 'done'
    | 'approval_pending'
    | 'approval_wait'
    | 'approval_granted'
    | 'guardrail_blocked'
    | 'guardrail_rejected'
    | 'guardrail_expired'
    | 'guardrail_allow';
  action_summary?: string;
  msg?: string;
  payload?: Record<string, unknown>;
  sequence?: number;
  ts?: string;
}

export interface AiStatus {
  live: boolean;
  model: string | null;
  checked: boolean;
  provider?: string;
}
