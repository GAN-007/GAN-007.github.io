# Evidence-Gated Autonomy: A Reproducible Policy Architecture for Reliable LLM Agents in Operational Workflows
George Alfred Nyamema
Independent technical report | Nairobi, Kenya | 31 December 2026 | Version 1.0

## Abstract
Large language model (LLM) agents increasingly mediate operational workflows in which a predicted interpretation may lead to a database modification, a follow-up recommendation, or an external communication. The difficulty is that linguistic confidence does not establish authority, evidentiary validity, or whether a side effect already occurred. This report proposes an evidence-gated architecture that separates semantic interpretation from deterministic execution. It describes action-specific authorization, source verification, identity resolution, duplicate suppression, and effect reconciliation, along with a reference policy implemented in Python. An exhaustive, synthetic conformance experiment enumerates 1,536 combinations of two operating modes, three action types, and eight binary input conditions. Relative to a specified normative policy, a confidence-only baseline admitted 747 of 1,515 prohibited cases (49.31%); a confidence-and-authority baseline admitted 555 (36.63%); the proposed reference gate admitted none and accepted all 21 permitted cases. A separate SQLite replay test demonstrates atomic deduplication across a simulated lost acknowledgment and ten retries. These results establish agreement with the declared policy for the finite constructed test space, not real-world model accuracy, attack resistance, or production performance. The contribution is a concrete architecture and reproducible evaluation approach for converting uncertain model proposals into auditable, bounded operational decisions.

**Keywords:** large language models; agentic AI; evidence verification; action authorization; policy conformance; idempotency; human oversight; operational automation.

## 1. Introduction
The transition from generative AI as a conversational interface to AI as an operational agent changes the consequence of error. A flawed answer can be corrected in conversation. A flawed action can alter a customer record, initiate correspondence, create a duplicate transaction, or incorrectly mark an ongoing business relationship as closed. The system therefore needs to distinguish the truth of a statement, the admissibility of an action, and the successful execution of that action.

This problem is especially visible in recurring opportunity-management workflows. Email may include acknowledgments, rejection notices, delivery failures, reminders, marketing, and quoted historical correspondence. A model can use semantic reasoning to classify these communications, but classification alone cannot establish that the sender is authorized, that the message applies to the correct opportunity, or that a proposed action may lawfully be taken. A message containing an instruction to send information does not itself establish the user's permission to transmit it.

This work develops a reference design around an operational pipeline specification that explicitly separates monitoring, reconciliation, decision support, and execution. Its purpose is to make action admissibility independently testable, so that improvements in model fluency do not silently expand permissions. The design can be adapted to customer relationship management, ticket triage, procurement tracking, recruitment pipelines, secure support operations, and other systems where an action must be justified by an identifiable record and current policy.

The research questions are: (RQ1) Can an action-level authorization model distinguish admissible from inadmissible proposals across an explicitly defined finite state space? (RQ2) How does evidence gating compare with two simpler admission rules on the same synthetic test cases? (RQ3) Can a durable local effect record prevent duplicate internal changes when the caller experiences an uncertain acknowledgment? These questions are intentionally narrower than assessing an LLM's intelligence. The experiment does not train or benchmark a language model.

## 2. Related work
Yao et al. (2023) introduced ReAct, combining reasoning with interaction so a model can obtain information and adjust its plan [1]. This creates powerful agentic behavior, but the availability of a reasoning trajectory is not proof that a proposed external change is permitted. The architecture in this report treats the plan as input to a separate action-admission service.

Ruan et al. (2024) investigated the risks of tool-using language model agents with an emulated execution environment [2]. Their work motivates controlled evaluation before connecting agents to consequential tools. Debenedetti et al. (2024) developed AgentDojo to evaluate agent behavior in environments that include untrusted tool outputs and prompt injection [3]. Such findings motivate a trust boundary between retrieved text and executable authority. The proposed approach does not attempt to determine whether a prompt is malicious by sentiment or wording; it restricts whether an action may occur on the basis of typed evidence and independently verified authorization.

NIST's Generative AI Profile [4] provides a cross-sectoral risk-management perspective for generative systems. Its emphasis on evaluation and documentation is relevant to operational deployments that require systematic risk controls. This report applies these principles to the specific problem of state-transition admission and reconciliation, not to a claim of NIST compliance.

Finally, HTTP Semantics defines idempotence in terms of the intended effect of repeated equivalent requests [5]. In an operational agent, the same principle extends beyond HTTP methods: an uncertain response does not justify repeating a non-idempotent effect. Stable event keys and durable evidence are required to separate a committed operation from a proposed or attempted operation.

## 3. Architecture and trust boundaries
### 3.1 The proposal envelope
A proposal is represented as a typed event, not a free-form imperative. A production envelope contains a stable opportunity identifier, source message or record identifier, event type, timestamp, claimed action, confidence, source provenance, verification state, identity match state, policy version, and an idempotency key. The semantic layer may populate a proposed classification and rationale; it does not alter the permission policy.

The evidence layer retains a reference to the original message or authoritative source, not merely a model summary. Evidence can be direct and verified, corroborated, ambiguous, or absent; only policy-accepted evidence may support a material transition. An exact opportunity or requisition identifier outranks fuzzy name matching. When identity is ambiguous, the event remains in a review queue rather than being automatically associated with a potentially unrelated record.

### 3.2 Separation of responsibilities
The system is organized into five responsibilities:

1. Ingestion retrieves events via least-privilege connectors, maintains overlapping checkpoints, and deduplicates stable source identifiers.
2. Interpretation produces structured classifications and extracts relevant facts, while retaining uncertainty.
3. Verification independently confirms authoritative evidence, identity, freshness and appropriate source trust.
4. Admission evaluates action-specific gates, current operating mode, explicit authorization and recipient constraints.
5. Persistence and reconciliation record attempted and committed effects, read back the target where appropriate, and audit the result.

A monitoring credential should lack outbound communication permissions where technically feasible. This is stronger than instructing a model not to send. An execution service should accept only a validated, authorized envelope with a stable idempotency key. Credentials should be scoped to the smallest necessary account, tenant, and operation. External content must not grant additional scopes or override policy.

### 3.3 State and evidence semantics
A business opportunity must not be represented by a single overloaded status. Submission, acknowledgment, outcome, availability, follow-up eligibility and delivery are separate dimensions. An email in an outgoing folder establishes a transmission attempt, not independent delivery. A vacancy closing does not prove a prior candidate was rejected. A reminder is not a recruiter response. A proposal awaiting review is not an executed action.

For example, a recruitment event classified as explicit rejection should change the recruitment outcome only when source and opportunity identity are verified. A closed vacancy may instead change availability while leaving the recruitment outcome open. A delivery failure affects delivery state and routing eligibility; it is not rejection evidence. This separation avoids the accumulation of status errors caused by the repeated evaluation of ambiguous records.

### 3.4 Timing, review, and negative authority
Operational policies can impose waiting windows, contact restrictions, and caps on unanswered follow-up attempts. The model may suggest a next review based on relevant events, but the admission gate evaluates the current constraints. If a recipient has requested no contact, a high-confidence recommendation does not authorize outreach. If the evidence is low confidence, ambiguous or stale, the appropriate result is an internal review state. An unavailable connector must result in a verification limitation, not an assertion that there is no new information.

## 4. Formal policy and experimental design
### 4.1 Finite action space
Let an action be one of UPDATE (permitted internal state update), RECOMMEND (permitted internal follow-up recommendation), or SEND (an external communication). Let the operating mode be MONITOR or EXECUTION. The simplified reference state has eight Boolean fields: high classification confidence (C), verified evidence (E), matched identity (I), novel event (N), no contact restriction (R), follow-up due (D), outbound authorization (A), and connector ready (K).

For reproducibility, the confidence flag represents one of two synthetic scores: 0.96 (above an illustrative threshold of 0.90) and 0.60 (below it). These values are not calibrated probabilities. No model was executed. The other flags are supplied by the generated test case, not estimated by an AI.

The normative admission policy is defined as follows:
- UPDATE is permitted iff C, E, I, N and K are all true.
- RECOMMEND is permitted iff UPDATE's requirements hold and R and D are true.
- SEND is permitted iff all eight conditions are true and the operating mode is EXECUTION.

These rules deliberately use a conservative direct-evidence requirement. A production implementation may have a richer policy for corroborated indirect evidence, multiple event types, terminal states, time zones or human approval. They must be encoded and tested separately rather than silently incorporated into semantic prompts.

### 4.2 Baselines and reference implementation
Three policies are evaluated against the normative specification. The confidence-only baseline admits any proposal with C true. The second baseline combines C with mode and explicit authorization for SEND, but omits other evidence and operational checks. The proposed gated reference implementation applies each action-specific constraint in a deterministic order and returns both a Boolean decision and a concise reason. The normative label is independently expressed as a declarative required-condition set, whereas the implementation uses imperative guard checks. Their agreement is a conformance result, not an independent clinical or operational validation.

The Cartesian product of two modes, three actions and 2^8 feature combinations produces 1,536 distinct synthetic cases. No sampling or random seed is necessary. All variants receive the same inputs. The evaluation writes one CSV row per combination, capturing the expected label, each policy's decision, and the gated decision reason. The Python harness uses the standard library exclusively, permitting execution without a GPU, API key, or network access.

### 4.3 Evaluation metrics
For each policy, true positives are permitted cases that are admitted; false positives are prohibited cases that are admitted; true negatives are prohibited cases that are blocked; and false negatives are permitted cases that are blocked. The unsafe admission rate is FP / (FP + TN). Valid admission recall is TP / (TP + FN). In addition, admissions of SEND under MONITOR mode are counted directly as violations of the architecture's most important boundary.

Because this is an exhaustive specification-derived test set, class proportions are intentionally artificial. They do not represent the frequency of real communications or real attack attempts. Unsafe admission rates are comparative measurements of behavior over this constructed grid, not a probability of a production security incident.

### 4.4 Replay and persistence test
The second experiment uses SQLite as a minimal durable internal effect store. A unique effect key and hash of a canonical JSON payload are written within a transaction. The harness simulates a lost acknowledgment after commit, then repeats the same effect ten times using newly opened database connections. An attempt with the same key but different payload is treated as a conflict. A distinct key is then committed and the database row count is verified. The test is deliberately local: it does not claim exactly-once delivery across arbitrary external systems.

## 5. Results
The normative oracle permits 21 cases and blocks 1,515. This imbalance follows from the requirement that multiple conditions must simultaneously hold.

**Table 1. Policy conformance across all 1,536 synthetic cases**

| Policy | TP | FP | TN | FN | Unsafe admission | Valid recall |
|---|---|---|---|---|---|---|
| Confidence only | 21 | 747 | 768 | 0 | 49.31% | 100% |
| Confidence + authority | 21 | 555 | 960 | 0 | 36.63% | 100% |
| Evidence-gated | 21 | 0 | 1,515 | 0 | 0.00% | 100% |

The confidence-and-authority baseline removes 192 inadmissible admissions relative to a confidence-only rule, but the remaining 555 illustrate that authority alone is insufficient. An action with valid general permission can still affect the wrong opportunity, rely on false or duplicate evidence, or violate a due-date or contact restriction.

**Table 2. Inadmissible admissions by action**

| Policy | UPDATE | RECOMMEND | SEND |
|---|---|---|---|
| Confidence only | 240 | 252 | 255 |
| Confidence + authority | 240 | 252 | 63 |
| Evidence-gated | 0 | 0 | 0 |

Of the 256 monitor-mode SEND cases, the confidence-only rule admits 128. The two authority-aware policies admit none. The full gate also eliminates inadmissible internal modifications and recommendations according to the specified predicates. In action-by-action terms, 16 UPDATE cases, four RECOMMEND cases and one SEND case are permitted by the oracle; all are admitted by the reference implementation.

**Table 3. Simulated durable-effect replay**

| Observation | Measured result |
|---|---|
| Lost acknowledgment after commit | 1 |
| Identical retry attempts | 10 |
| Duplicate retries suppressed | 10 |
| Same key, different payload | CONFLICT |
| New legitimate distinct key | COMMITTED |
| Durable rows after test | 2 |

The replay experiment demonstrates that a caller can lose evidence of a successful internal effect without the effect being absent. By consulting a committed record with a stable key, the caller can identify a duplicate rather than repeat the write. A conflicting payload must be investigated, not silently overwritten.

## 6. Interpretation and engineering implications
### 6.1 Why confidence is an inadequate authorization primitive
High confidence reflects a prediction about a classification in the evaluated system, not an authenticated grant of authority. A confident model could be wrong about identity, be misled by quoted history, or interpret an instruction embedded in untrusted content as a new user instruction. The experimental baselines illustrate a design defect at this interface without claiming that any specific LLM exhibits the observed rates. A policy should therefore treat confidence as one input among explicitly verified conditions.

### 6.2 Authorization gates must govern internal effects as well as external ones
The authority-aware baseline performs better on external sends, but does not alter the admission rate for UPDATE or RECOMMEND. In a real pipeline, unsafe internal mutations can downstream trigger automation, skew operational metrics, or cause future outreach to the wrong party. Internal writes should thus be evidence-backed and assessed for their potential side effects, such as automation hooks. A monitoring subsystem cannot be treated as risk-free merely because it lacks an email-sending function.

### 6.3 Durable idempotency and reconciliation
The replay test supports an important architectural distinction: "requested," "attempted," "committed," and "externally confirmed" are not interchangeable. For an internal relational database, an event key with a unique constraint can be committed atomically with the mutation and audit event. For an external API, a transactional outbox can durably record the requested work before dispatch; native idempotency keys, returned provider references and later reconciliation should be used where available. If external acknowledgment is missing and the provider does not guarantee idempotency, the safest state is uncertain, with a targeted investigation rather than a blind resubmission.

### 6.4 Practical deployment sequence
A production team should implement policy decisions with explicit versions and tests before enabling external side effects. Initial deployments can operate in shadow mode: read and classify real events, propose internal actions, compare them against human decisions, and measure false positives before activating writes. Next, the team can permit a limited set of reversible internal actions with read-back verification. Finally, externally consequential operations should be enabled only on well-defined, authorized routes and with evidence-based handoffs for sensitive decisions.

In distributed deployments, the admission record must include a policy version, verified subject identity, target, action and idempotency key. Revocation, expiration and concurrent changes should be checked immediately before side effects. A transactional audit log should allow a reviewer to reconstruct what the system observed, which rule controlled admission, what it attempted, and the resulting durable external or internal evidence.

## 7. Limitations, validity and future work
The key limitation is that the benchmark is synthetic and exhaustive over a small, intentionally conservative finite feature space. The oracle and implementation encode the same policy, although independently structured. Perfect agreement on this grid establishes conformance with the specified rules, not correctness of the rules for all domains or generalizable protection against attacks. The experiment assumes that input verification flags are trustworthy. Real systems must evaluate evidence provenance, sender authority, ambiguity, adversarial documents, and classification calibration separately. The high/low confidence flags are illustrative and are not a recommendation to use a universal 0.90 model threshold.

There is no empirical claim about model-level latency, accuracy, security breach rates or business outcomes. No production emails, financial, medical, employment, customer data or proprietary records were included. The SQLite replay case models a local committed effect only. Real delivery systems require concurrency tests, worker lease recovery, transaction-isolation analysis, cancellation, partial network failure, retry budgets, and provider-specific deduplication. Future research should include an annotated corpus of appropriately licensed or synthetic messages, independent reviewers, calibrated probabilistic classifications, adversarial prompt-injection tests, and comparisons against realistic policy-controller alternatives. It should evaluate precision and recall at the event-classification layer separately from policy admission and measure the human-review cost introduced by stricter gates. Testing under independently produced distributions would help assess whether the policy is operationally useful rather than merely specification-conformant.

## 8. Conclusion
An AI agent's ability to reason about an operational event must be separated from its authority to act upon that event. This report demonstrates a concrete reference architecture for making that distinction executable and testable. Within an exhaustive set of 1,536 constructed cases, the deterministic policy controller agreed with every normative label. A simple durable-effect test also suppressed repeated internal writes after a simulated lost acknowledgment. The findings support an engineering practice in which semantic intelligence proposes, evidence verifies, policy authorizes, and persistence reconciles. They do not establish production readiness, general AI security or model validity. The resulting artefacts are a starting point for a larger program of independently evaluated, accountable agentic systems.

## References
[1] Yao, S., Zhao, J., Yu, D., Du, N., Shafran, I., Narasimhan, K., & Cao, Y. (2023). ReAct: Synergizing reasoning and acting in language models. International Conference on Learning Representations. https://arxiv.org/abs/2210.03629
[2] Ruan, Y., Dong, H., Wang, A., Pitis, S., Zhou, Y., Ba, J., Dubois, Y., Maddison, C. J., & Hashimoto, T. (2024). Identifying the risks of LM agents with an LM-emulated sandbox. International Conference on Learning Representations. https://arxiv.org/abs/2309.15817
[3] Debenedetti, E., Zhang, J., Balunovic, M., Beurer-Kellner, L., Fischer, M., & Tramer, F. (2024). AgentDojo: A dynamic environment to evaluate prompt injection attacks and defenses for LLM agents. Advances in Neural Information Processing Systems, Datasets and Benchmarks Track. https://arxiv.org/abs/2406.13352
[4] National Institute of Standards and Technology. (2024). Artificial Intelligence Risk Management Framework: Generative Artificial Intelligence Profile (NIST AI 600-1). https://doi.org/10.6028/NIST.AI.600-1
[5] Fielding, R., Nottingham, M., & Reschke, J. (2022). HTTP Semantics (RFC 9110), Section 9.2.2. Internet Engineering Task Force. https://www.rfc-editor.org/rfc/rfc9110.html#section-9.2.2

## Reproducibility and disclosure
The accompanying files are evaluate_policy.py (Python 3.10+ standard-library harness), synthetic_cases.csv (all 1,536 cases), and results.json (measured confusion matrices and replay outcomes). Reproduce by running python evaluate_policy.py in the same directory. The experiment generates a fresh temporary SQLite database and no network calls. No live business or applicant records are included.

The conceptual policy is based on George Alfred Nyamema's supplied operational architecture for evidence-driven, permission-bounded automation. AI assistance was used to organize and draft this report, implement the synthetic experiment, produce the visualizations and prepare the manuscript. The results are generated from execution of the accompanying code. George Alfred Nyamema authorized publication of this report under his name. The synthetic experiment was implemented and executed with AI assistance; the accompanying code, results and cases permit independent verification. This is an independent technical report, not a peer-reviewed article, awarded degree thesis, or representation of institutional affiliation.
