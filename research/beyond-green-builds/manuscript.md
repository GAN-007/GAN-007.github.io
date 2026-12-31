# Beyond Green Builds: Deterministic Acceptance Harnesses and Mutation-Based Evaluation for AI-Assisted Software Engineering

George Alfred Nyamema

Independent technical report | Nairobi, Kenya | 31 December 2026 | Version 1.0

Article type: Independent technical report with a reproducible synthetic experiment; not a peer-reviewed publication or a completed academic thesis.

## Abstract

Automated code-generation capabilities can reduce implementation effort, but a generated patch is not necessarily correct merely because it compiles or satisfies a narrow test suite. This report proposes a deterministic acceptance harness for AI-assisted software engineering, combining an explicit behavioral contract, independently expressed expected outcomes, boundary and invalid-input testing, and controlled mutation analysis. A reproducible synthetic experiment assesses three nested acceptance suites on a small pricing function. The candidate set comprises 18 intentionally defective source variants, each with a verified counterexample, and two behavior-preserving controls. The four-input smoke suite detects six defects (33.33%); an 89-input boundary and input-validation suite detects 16 (88.89%); and an expanded 2,266-input suite detects the same 16. Both controls pass every suite. Two isolated input-specific regressions survive even the largest suite, demonstrating that increased test volume is not equivalent to substantially improved defect detection. The experiment evaluates the acceptance mechanism rather than the competence of a particular large language model. It supports a practical workflow in which AI may propose changes, while deterministic checks supply independently reproducible evidence and accountable human reviewers retain release authority.

**Keywords:** AI-assisted software engineering; software quality; deterministic acceptance criteria; mutation analysis; test adequacy; software supply chain; regression validation; reproducibility.

## 1. Introduction

An engineering team evaluating a proposed code change faces two separate questions: Does the change implement the intended behavior, and did it introduce unintended behavior? For AI-assisted development these questions cannot reliably be answered by linguistic plausibility or a model's confidence. An AI agent may generate a convincing explanation for code that mishandles an exact threshold, accepts malformed input, silently changes a result type, or introduces a regression outside the requested change.

The central thesis of this technical report is that AI-assisted software engineering should make evidence of behavioral acceptance an independent architectural component. A model can assist with analysis, implementation and test suggestions, but the release decision should depend on a versioned behavioral contract and a controlled execution environment. Tests should challenge independently specified outcomes, and their effectiveness should itself be assessed.

This separation has direct implications for organizational engineering governance: a green build is an observation under a particular set of tests, not a mathematical proof of correctness. Consequently, the quality of the acceptance harness matters as much as the apparent quality of generated code.

The contribution of this work is deliberately modest and reproducible: a prototype harness, a fixed synthetic benchmark, measured mutation scores, a documented failure analysis, and a proposed deployment workflow. No proprietary system, employer data or production workload is involved.

## 2. Related work and conceptual foundation

### 2.1 Repository-level evaluation of language models

The authors of SWE-bench assembled 2,294 software engineering problems associated with real GitHub issues across 12 Python repositories [1]. Their benchmark illustrates the difficulty of evaluating software changes in realistic contexts: code generation is not merely the production of an isolated answer, but the modification of an existing project that must continue behaving as expected.

The experiment in this report is not a reproduction of SWE-bench. It isolates a smaller problem: how effective is the acceptance suite when presented with intentionally defective versions of the same narrowly specified function? These approaches are complementary. Repository benchmarks evaluate model-generated changes against issue-level expectations; the present harness evaluates the discriminating power of a fixed set of checks.

### 2.2 Mutation analysis and test effectiveness

Mutation analysis introduces controlled defects and measures whether tests expose them. Just and colleagues investigated whether mutation detection relates to real-fault detection using 357 real faults in five open-source applications [2]. Their findings support a positive relationship, while recognizing limitations in the ability of artificial faults to represent all real defects.

The present experiment follows that distinction. Every mutant in the denominator has a verified counterexample, but its frequency is not a forecast of production defect frequency. An acceptance suite can distinguish all selected mutants while still overlooking a different class of regression. Equally, a test suite that detects more mutants is not necessarily sufficient to establish security, accessibility, performance, or correctness in a distributed system.

### 2.3 Secure software development

The National Institute of Standards and Technology's Secure Software Development Framework (SSDF) provides practices intended for incorporation into software development lifecycles to reduce vulnerabilities and address their underlying causes [3]. A controlled, evidence-based acceptance workflow is consistent with that objective. The framework proposed here is an engineering recommendation, not a NIST certification or a demonstration of comprehensive SSDF compliance.

## 3. Research questions

The synthetic experiment asks:

1. How many specified defects are detected by a small smoke suite compared with a suite that includes contract boundaries and invalid inputs?
2. Does adding substantially more regularly sampled cases produce additional detections for the same selected mutants?
3. Can the suites accept both a reference implementation and a valid alternative implementation without relying on source-code similarity?
4. What concrete failure modes remain undetected, and what do they imply about acceptance claims?

## 4. Proposed acceptance architecture

The proposed system separates three dimensions: generation, verification and authorization.

| Layer | Responsibility | Evidence artifact |
|---|---|---|
| Intent | Define scope, constraints, non-goals and behavioral contract before editing | Versioned specification |
| Candidate | Model or developer proposes a patch | Patch identity and diff |
| Verification | Isolated execution of independently specified checks | Test logs, counterexamples, environment and artifact hashes |
| Adequacy | Evaluate the test suite against representative known faults | Mutation outcomes and known survivors |
| Authorization | Review risk, remaining uncertainty and operational readiness | Recorded release decision |
| Operations | Observe deployed behavior and support safe rollback | Versioned telemetry, incident and rollback records |

An AI agent must not be permitted to change acceptance expectations merely to make its own candidate pass. This can be supported through protected test paths, independent reviewer approval for test modifications, immutable execution logs, isolated credentials and constrained execution. A necessary correction to the acceptance oracle should be reviewed separately because it changes the meaning of success.

The harness should evaluate at least input validation, exact output semantics and expected failure categories. Real systems additionally need non-functional tests, including authorization controls, concurrency, database migrations, timeouts and rollback rehearsals. The synthetic prototype focuses exclusively on deterministic functional behavior.

## 5. Experiment methodology

### 5.1 Experimental subject and domain contract

The synthetic subject is a deterministic purchase-total function:

`total(subtotal, member) -> integer cents`

This artificial domain avoids floating-point ambiguity and has explicit boundary conditions. It represents no actual company or financial product.

- Subtotal must be exactly an integer from 0 through 1,000,000 cents, inclusive. A Boolean value is not an integer for this contract.
- Membership must be exactly Boolean.
- Invalid input raises ValueError.
- A member with subtotal of at least 10,000 cents receives a 10% discount, rounded down to whole cents and limited to 5,000 cents.
- Non-members and members below the threshold receive no discount.
- A fee of 500 cents applies only when the net subtotal is positive and strictly less than 5,000 cents.
- The result is exactly the integer sum of net subtotal and fee.

Formally, for a valid subtotal s and membership flag m:

- D(s,m) = min(floor(s/10), 5000) if m and s ≥ 10000; otherwise 0.
- N(s,m) = s − D(s,m).
- F(N) = 500 if 0 < N < 5000; otherwise 0.
- T(s,m) = N + F(N).

The implementation calculates integer division; the oracle instead uses exact rational arithmetic for the discount and explicit interval membership for validation and fees. The oracle evaluates outcome value, type and exception class. An equal-looking floating-point value does not satisfy the integer-value contract.

### 5.2 Candidate selection

The benchmark contains 20 complete candidate implementations. C01 is the reference. C02 is a refactor that expresses input validation, discount arithmetic and fee logic differently without intentionally changing contract behavior. M01–M18 are manually specified, single-source-substitution defective variants, including off-by-one comparisons, wrong arithmetic, invalid-input acceptance and isolated conditional regressions.

Each of the 18 mutants is independently checked against the oracle with a designated counterexample. The runner raises an assertion error if the counterexample does not distinguish the candidate from the oracle. This establishes that every included mutant is non-equivalent to the specified behavior; it does not establish that the chosen set represents all likely defects. The designated witnesses are not automatically inserted into the acceptance suites.

The full candidate source is preserved in candidate_sources.json so that the exact modifications can be inspected. No external model or API is called during the evaluation.

### 5.3 Acceptance suites

Three nested suites are compared:

- **Smoke:** Four hand-selected valid inputs, reflecting very limited initial regression coverage.
- **Boundary:** The smoke suite plus selected ranges surrounding fee, eligibility and discount-cap thresholds, paired with membership states and invalid-input fixtures.
- **Bounded grid:** All boundary cases plus a dense grid of small subtotals and regularly spaced samples throughout the admissible range. Despite its larger size, it is not exhaustive over the full domain.

Test inputs are deduplicated by their type-preserving string representations. This is important because Python treats Boolean and integer values as equal in some comparisons, even though the application contract deliberately distinguishes them.

The suites are applied to every candidate under the same oracle. A candidate fails when any test has a mismatching result, type or exception category. Evaluation retains the first counterexample and the total number of mismatching inputs. Each case is executed once per candidate per suite during acceptance testing.

### 5.4 Metrics

Let M be the set of verified non-equivalent mutants and K(S) be the number rejected by suite S. The mutation score is defined as:

**Mutation score(S) = 100 × K(S) / |M|.**

The control pass count is reported separately, so a suite that rejects correct implementations cannot appear successful solely by rejecting many mutants. The two control implementations are intentionally non-faulty, but their passing is evidence under these suites rather than a proof of full-domain equivalence.

The suite sizes, pass decisions, per-candidate mismatches, first counterexamples and separately verified witness cases are included in the machine-readable evidence. Timings are deliberately excluded from the conclusions because no controlled performance benchmarking was undertaken.

### 5.5 Reproduction and data provenance

The Python standard-library script was executed with Python 3.12.16. All fixtures and variants are synthetic. No random sampling, networking, external service, production record, or dependency installation is required. A repeat execution reproduced the same SHA-256 hashes for the evaluator, complete results, candidate sources and console summary.

Run from the companion artifact directory:

```bash
python evaluate.py
sha256sum -c checksums.sha256
```

A different Python version changes the version metadata recorded in results.json and can therefore change its checksum while preserving the test decisions. The code requires Python 3.10 or newer.

Generated artifacts include results.json (full structured record), results.csv (60 candidate-suite decision rows), candidate_sources.json (20 candidate source texts), run-summary.json and checksums.sha256. There are 47,180 candidate-input acceptance evaluations across the three independent suite runs, plus separate witness checks.

## 6. Results

### 6.1 Aggregate detection

The observed results are:

| Acceptance suite | Unique inputs | Defects detected | Mutation score | Known defects surviving | Valid controls passing |
|---|---:|---:|---:|---:|---:|
| Smoke | 4 | 6/18 | 33.33% | 12 | 2/2 |
| Boundary | 89 | 16/18 | 88.89% | 2 | 2/2 |
| Bounded grid | 2,266 | 16/18 | 88.89% | 2 | 2/2 |

The boundary suite improves the observed score by 55.56 percentage points relative to the smoke suite (using exact fractions before rounding). It detects ten additional defects without rejecting either control. Increasing the size from 89 to 2,266 cases adds 2,177 inputs but no additional mutant detections. This is a concrete example where test-case diversity directed by the contract matters more than sheer volume.

### 6.2 Defect-level outcomes

| ID | Synthetic change | Smoke | Boundary | Bounded grid |
|---|---|---|---|---|
| M01 | Exclusive membership threshold | Survive | Detect | Detect |
| M02 | Remove membership gate | Detect | Detect | Detect |
| M03 | Wrong discount rate | Detect | Detect | Detect |
| M04 | Remove discount cap | Survive | Detect | Detect |
| M05 | Round discount upward | Survive | Detect | Detect |
| M06 | Apply discount below threshold | Survive | Detect | Detect |
| M07 | Charge fee at zero | Detect | Detect | Detect |
| M08 | Inclusive fee threshold | Survive | Detect | Detect |
| M09 | Wrong fee amount | Detect | Detect | Detect |
| M10 | Accept negative subtotal | Survive | Detect | Detect |
| M11 | Exclude maximum subtotal | Survive | Detect | Detect |
| M12 | Accept Boolean subtotal | Survive | Detect | Detect |
| M13 | Coerce invalid membership type | Survive | Detect | Detect |
| M14 | Return floating-point value | Detect | Detect | Detect |
| M15 | Discount cap one cent too low | Survive | Detect | Detect |
| M16 | Isolated input-specific regression | Survive | Survive | Survive |
| M17 | Isolated membership-specific regression | Survive | Survive | Survive |
| M18 | Add rather than subtract discount | Detect | Detect | Detect |

### 6.3 Surviving mutations

M16 increments the total by one cent only at a subtotal of 123,456 cents. Its designated witness is (123456, False): the expected output is 123,456 cents while the variant returns 123,457 cents.

M17 decrements the total by one cent only for a member at a subtotal of 876,543 cents. The expected value is 871,543 cents, whereas the faulty implementation returns 871,542 cents.

Neither input occurs in the regularly spaced grid, and neither is near a known contract boundary. They therefore serve as explicit examples of unforeseen branches escaping all selected suites. They also demonstrate why the presence of a passing build should not be recast as the absence of defects. Source inspection, broader randomized or exhaustive testing when feasible, and targeted follow-up tests may improve coverage.

## 7. Interpretation and engineering implications

The principal result is not that 89 cases is an ideal regression suite size. It is that a boundary-oriented suite was more discriminating than the smoke cases for this particular defect population, and that the additional regularly sampled cases did not catch the deliberately isolated conditions. The composition and purpose of a test suite are distinct from its size.

A test-oriented acceptance policy should therefore track remaining counterexamples and coverage gaps explicitly. An organization might require evidence of input-validation coverage and risk-appropriate mutation detection before publishing a change; it should avoid treating a numerical mutation score as the only acceptance condition. Equivalent mutants, poorly chosen test oracles and unrealistic seeded changes can distort mutation metrics.

A practical AI-assisted workflow could require the AI to produce a change and explain intended behavior, then hand the change to a harness controlled independently. The harness records evidence rather than merely presenting pass/fail. Reviewers can examine actual unexpected values, tests exercised, known survivors and the relation between the patch and the requested behavior. This also gives a model or developer useful feedback for repair without allowing that feedback loop to redefine the acceptance standard.

## 8. Deployment recommendation

For an existing repository, begin by recording a baseline revision and the intended behavioral change. Add independently reviewed acceptance cases and keep existing regression tests. Run builds with pinned dependencies and a reproducible environment. For ordinary code changes, add linting, type checking, unit and integration tests. For higher-risk changes, include access-control scenarios, migrations, dependency checks, resource limits and failure recovery exercises.

Mutation checks may be selected according to risk-sensitive modules and scheduled separately when they are expensive. An automated merge should require explicit applicable checks, test provenance and a current review. Production deployment should additionally depend on environment-specific smoke checks, rollback readiness and independent health observations. AI agents should have constrained permissions; test runners should not receive unnecessary secrets, and arbitrary third-party patches should not execute outside an appropriate isolation boundary.

The prototype deliberately evaluates trusted, literal variants in-process; its use of dynamic compilation is not a recommendation for executing unknown model output in a release controller. Untrusted generated code requires suitable containment and no access to production credentials or sensitive data.

## 9. Limitations and future work

The experiment uses one small function, a hand-selected suite and 18 hand-selected mutants. Artifact generation and suite design are not independent randomized research activities, so no inference about production defect frequencies or statistically generalizable model performance is justified. No large language model was benchmarked, no external model-generated patches were collected, and no real repository change was evaluated. The two behavior-preserving controls provide only a limited check against erroneous rejection.

Additionally, the oracle and reference share a mathematical contract that might itself be incomplete. The oracle being expressed differently does not establish its correctness independently of human review. The test harness checks one deterministic call; it cannot detect unexpected side effects or establish behavior under concurrency, state transitions, network failures, or hostile inputs in a production environment.

A useful next experiment would compare a larger, preregistered set of fault operators and independently curated defects across several representative services, including stateful API endpoints, database transactions and asynchronous jobs. A more comprehensive design would measure coverage, mutant subsumption, equivalence detection, execution costs, and the rate at which actual human- and model-generated patches survive the same gate. Any comparative model evaluation should use documented model configurations, fixed tasks, repeated trials where appropriate, and an independently held-out acceptance suite.

## 10. Conclusion

AI-assisted engineering benefits from separating plausible proposals from independently reproducible acceptance evidence. In the defined synthetic study, contract-directed boundary and validation checks detected 16 of 18 verified defects compared with six detected by smoke tests. An expanded regular grid achieved the same result, and two intentionally seeded edge cases remained undetected. The evidence illustrates a bounded but valuable principle: strong software verification needs carefully selected behavioral checks, explicit known limitations, and accountable release decisions. The accompanying artifacts allow the reported observations to be inspected and reproduced without access to private data or services.

## References

[1] Jimenez, C. E., Yang, J., Wettig, A., Yao, S., Pei, K., Press, O., & Narasimhan, K. (2024). *SWE-bench: Can Language Models Resolve Real-world Github Issues?* International Conference on Learning Representations (ICLR). [Official conference publication](https://proceedings.iclr.cc/paper_files/paper/2024/hash/edac78c3e300629acfe6cbe9ca88fb84-Abstract-Conference.html).

[2] Just, R., Jalali, D., Inozemtseva, L., Ernst, M. D., Holmes, R., & Fraser, G. (2014). *Are mutants a valid substitute for real faults in software testing?* Proceedings of the ACM SIGSOFT 22nd Symposium on the Foundations of Software Engineering, 654–665. [Authors' publication record and article](https://homes.cs.washington.edu/~mernst/pubs/mutation-effectiveness-fse2014-abstract.html).

[3] Souppaya, M., Scarfone, K., & Dodson, D. (2022). *Secure Software Development Framework (SSDF) Version 1.1: Recommendations for Mitigating the Risk of Software Vulnerabilities.* NIST Special Publication 800-218. [Official report](https://csrc.nist.gov/pubs/sp/800/218/final). DOI: [10.6028/NIST.SP.800-218](https://doi.org/10.6028/NIST.SP.800-218).

## Disclosure and publication status

This report was drafted with OpenAI AI assistance, including construction and execution of its synthetic prototype and synthesis of the verified cited sources. The reported experimental observations are outputs of the accompanying executable code, not results from private employer systems. George Alfred Nyamema authorized publication under his name. The experiment was implemented and executed with AI assistance, and the supplied code and results permit independent verification. This is an independent technical report, not a peer-reviewed paper, journal article, formal thesis, or certification.
