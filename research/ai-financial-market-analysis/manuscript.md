# Evaluating AI for Financial Market Analysis: Temporal Validation, Sentiment and Robust Decision Support

George Alfred Nyamema

Independent technical report | Nairobi, Kenya | Expanded edition: 31 December 2026

Original LinkedIn article: *A.I in Technical Analysis Of Markets*, first published 29 April 2023. [Original article](https://www.linkedin.com/pulse/ai-technical-analysis-markets-george-nyamema/).

Independent technical report. Not peer-reviewed; methodological research and educational discussion, not investment advice.

## Abstract

Artificial intelligence can support the interpretation of market data, technical indicators and financial news, but apparent predictive success can arise from data leakage, retrospective feature construction, repeated model selection or the omission of execution costs. This expanded edition builds on the author's 2023 discussion of historical price and volume, moving averages, relative strength, support vector machines, language-model sentiment analysis and backtesting. It develops a literature-informed evaluation protocol that separates forecasting from economic simulation and from authorized decisions. The protocol requires point-in-time data, chronologically controlled evaluation, interpretable baselines, uncertainty-aware forecasting, source-grounded text classification, explicit transaction-cost assumptions and auditable human oversight. A small reproducible synthetic experiment illustrates temporal integrity: an event-timestamp-only comparator admits eight of nine deliberately invalid metadata fixtures, whereas an explicit temporal-contract gate rejects all nine and accepts the three valid fixtures. Neither method examines real market prices or predicts returns. The principal contribution is a research framework for evaluating whether an AI-based market-analysis system is sufficiently transparent and empirically grounded to inform a human analyst, rather than a claim that any indicator, language model or algorithm reliably generates investment profit.

**Keywords:** artificial intelligence; financial time series; technical analysis; forecasting; sentiment analysis; point-in-time data; data leakage; backtesting; model uncertainty; decision support.

## 1. Introduction and scope

The original 2023 article outlined a workflow in which historical financial data could be gathered, cleaned and transformed into indicators before a machine learning model assessed potential market movements. It also suggested incorporating textual sentiment through a language model and evaluating a proposed model historically. Those ideas remain a useful starting point: financial analytics involves heterogeneous information, uncertain outcomes and decisions made under constraints. Their implementation, however, requires a more rigorous standard than the mere appearance of plausible patterns.

A technical indicator summarizes previously observed data. A supervised model learns statistical relationships within a selected sample. A sentiment system converts text into structured representations. None independently establishes a causal mechanism or a dependable financial advantage. Integrating the components may improve an analyst's ability to organize evidence, but it may also compound their errors. In particular, sophisticated models can capture patterns made available by a flawed evaluation procedure, rather than patterns genuinely observable at the intended decision time.

This technical report expands the original article as a methodological review. It separates three questions:

1. Can forecasts be evaluated using only information genuinely available before the decision?
2. Does a proposed model improve over simple alternatives on held-out chronological data, under prespecified criteria and with quantified uncertainty?
3. Would a hypothetical downstream decision process remain defensible after allowing for operational uncertainty, execution costs and governance requirements?

A positive answer to one question does not establish the others. The report does not recommend securities, entry prices, investment strategies, portfolio allocations or transactions. It does not present a real-market backtest or an empirically validated investment system. Its narrower goal is to define how such claims ought to be tested.

## 2. Literature foundations

### 2.1 Time-series evaluation and data snooping

Bergmeir, Hyndman and Koo [2] examine the validity of ordinary cross-validation for autoregressive forecasting under particular assumptions about model errors. Their results clarify that the appropriateness of resampling depends on the structure of the process rather than a blanket rule about the number of folds. Financial forecasting with potentially revised data, cross-sectional dependence and changing conditions requires particular care. The protocol developed here uses chronological evaluation so that the information boundary resembles actual deployment.

Lo and MacKinlay [3] demonstrate that selecting portfolio characteristics from observed data can materially bias statistical tests. This is a warning against experimenting with many indicators, horizons, filters and specifications before disclosing only the most favorable result. Bailey et al. [4] propose a probability-of-backtest-overfitting framework for assessing selection-induced deterioration between in-sample and out-of-sample performance. These works motivate preserving the complete history of experimental choices and reserving genuinely untouched evaluation periods.

### 2.2 Predictive models and economic relevance

Gu, Kelly and Xiu [5] compare machine learning methods in empirical asset pricing and report advantages for nonlinear approaches in their defined research setting. Their results establish an important precedent for learning complex interactions from financial predictors; they do not establish that an arbitrary price indicator or consumer language model will provide similar benefits. A new model must be compared with alternatives on its own specific data, target, horizon and evaluation protocol.

Transaction costs represent a distinct source of uncertainty. Novy-Marx and Velikov [6] investigate the costs associated with financial market anomalies. Their work motivates evaluating realized implementation conditions rather than equating a theoretical gross outcome with an attainable net outcome. This distinction applies even when a forecast is statistically accurate. Model assessment and hypothetical economic simulations should be reported in separate sections.

### 2.3 Financial text and sentiment

Tetlock [7] analyzes relationships between a particular measure of media pessimism and market activity. The findings support the hypothesis that text may contain relevant information, while the specific research setting limits generalization. Loughran and McDonald [8] demonstrate that dictionary classifications developed for ordinary language can mischaracterize financial vocabulary. Their evidence supports domain-specific interpretation and independent labeling. Araci [9] presents FinBERT, a BERT-derived approach to financial sentiment classification, providing another candidate for comparing language representations.

These sources motivate a text-processing pipeline that is evaluated on financial meaning and actual data availability, not simply fluent summaries. Positive tone is not identical to positive future returns: an apparently favorable announcement may have been anticipated, may apply to another entity or may arrive after the relevant price movement.

### 2.4 Forecast uncertainty and responsible AI

Gneiting and Raftery [10] provide a theoretical treatment of scoring rules for probabilistic forecasts. This supports assessing probability forecasts using methods that reward truthful predictive distributions rather than only scoring hard labels. The NIST AI Risk Management Framework [11] supplies a wider governance perspective, emphasizing contextual evaluation and trustworthy deployment. Applied in this setting, a model output should be subject to validation, auditability, monitoring and human review before it informs consequential decisions.

This review is narrative, not a systematic review or meta-analysis. Sources were selected for relevance to the core methodological problems; it does not estimate a pooled effect size, and it cannot establish the overall effectiveness of AI in financial markets.

## 3. Formal prediction design

A scientifically useful financial prediction task starts with a precisely stated unit of observation, decision clock and forecast horizon. For an instrument i, let t be the decision timestamp and h an explicitly chosen future horizon. Define the information set I(t) as observations whose verified availability timestamps are no later than t.

A target could represent the subsequent adjusted-price log change:

r(i,t,h) = log [ P(i,t+h) / P(i,t) ].

Here P is a consistently defined price series. When an economic simulation is performed, its executable entry price should instead reflect the first realistically available execution after the decision. A forecast target and a simulated trading return must not be silently treated as the same quantity.

For a binary research endpoint one might define y(i,t,h) = 1 when r(i,t,h) > 0, otherwise 0. The endpoint, observation horizon and definition of zero movement must be fixed before evaluation. A continuous return model could complement it by forecasting the magnitude of the outcome. A probabilistic model predicts p(i,t,h), the probability of the chosen event conditional on I(t). A distributional model can produce multiple quantiles to express outcome uncertainty.

These alternatives have different implications. Directional accuracy can be high in an imbalanced sample while conveying little predictive information. Mean absolute error can conceal rare substantial errors. Probability forecasts require separate checks of discrimination and calibration. The choice of target should therefore follow the intended analytical question rather than the metric with the most flattering retrospective value.

## 4. Data architecture and temporal integrity

### 4.1 Point-in-time records

A financial dataset must preserve both when an underlying event occurred and when its information became available to the analyst. A corporate announcement may describe a prior period while becoming public later; a data vendor may revise a historical record after an original prediction could have been made. Simply filtering records by an event date does not prevent use of hindsight.

Every observation should carry a stable instrument identifier, event timestamp, source availability timestamp, ingestion timestamp, source identity and version. When multiple revisions are available, an as-of join should select the most recent version actually available at the decision cutoff, with the original record retained for audit.

| Field | Function | Failure prevented |
|---|---|---|
| event time | When observed activity belongs | Incorrect temporal alignment |
| available time | Earliest verified access to the exact revision | Lookahead and revision leakage |
| instrument ID | Stable entity identity | Symbol changes and misattribution |
| version and source | Preserve revision lineage | Silent historical overwriting |
| decision timestamp | Freeze admissible input set | Retrospective feature enrichment |
| label availability | Determine when training outcome is known | Unmatured training labels |
| model fit cutoff | Record model and preprocessing availability | Future-fitted transforms |
| simulated execution time | Separate prediction and possible execution | Unrealistic same-time fills |

Adjustments for splits, dividends, corporate actions and delistings require care. The adjustment series and investable universe must be point-in-time, not snapshots constructed with future membership knowledge. Missing observations should not be filled with future values; missingness can itself become a source of bias if selective exclusions are introduced retrospectively.

### 4.2 Feature construction

The original article identified price and volume, moving averages and RSI as possible input features. A causal simple moving average of length k at origin t is the arithmetic mean of the last k available observations through t. Whether the close at t is eligible depends on the decision clock. If the prediction is made before the market closes, that closing price is not yet admissible.

RSI, a bounded indicator commonly represented as 100 − 100/(1 + RS), derives RS from averages of positive and negative price changes over a fixed historical window. Its exact initialization, smoothing convention, lookback length and handling of zero losses must be documented. Neither a moving average nor an RSI level is an investment recommendation. Their contribution is evaluated by adding or removing them from the feature set under the same controlled procedure.

Other feature families include trailing volatility, past returns, volume deviations and time-available fundamentals. Standardization and any feature selection should be fitted within the training period. A scaler estimated from the full dataset can leak information about future distributions even where each individual observation was historically recorded. Missing-value imputation, sentiment-vocabulary learning and dimensionality reduction require the same discipline.

### 4.3 Event-time gates for text

A news headline's publication time is not necessarily the time it reached a local data feed. Edited stories, syndicated copies and corrected releases should retain version relationships. The system should distinguish the effective arrival time of the article text used from the initial publication time of related content.

An LLM introduces further temporal risk because its training knowledge may include later outcomes about historically dated events. For a credible historical evaluation, entity and date references must be controlled, model knowledge limitations documented, and the output tied to the provided source. Even then, a model without defensible evidence of historical knowledge isolation should not be used to make strong claims about genuine past forecasting ability. A source-grounded extraction task can nevertheless be evaluated independently through independently labeled text.

## 5. Model classes and disciplined comparison

The proposed evaluation should start with simple baselines before increasing complexity.

| Model family | Evaluation role | Main concern |
|---|---|---|
| Historical base rate | Probability reference | Changing class balance |
| Naive / historical mean | Continuous forecast reference | Nonstationary mean |
| Logistic or linear regression | Transparent feature contribution | Functional-form assumptions |
| Support vector machine | Nonlinear candidate from original article | Scaling and kernel sensitivity |
| Tree ensembles or neural models | Interactions and representation capacity | Overfitting and instability |
| Text classifier with fixed vocabulary | Sentiment reference | Context and negation |
| Domain-specific language model | Structured sentiment candidate | Calibration and temporal knowledge |

A support vector machine can discriminate classes in a feature space using a regularized margin. Its hyperparameters, feature scaling, kernel choice and probability calibration must all be selected in an inner chronological procedure. If a continuous outcome is required, support vector regression may be considered instead. A signed classifier score is not, without calibration, the probability of a positive outcome.

Comparisons should use the same prediction origins, labels, target definitions and eligibility filters. An ablation study can compare price and volume features, technical indicators, text features, and their combinations. All model families should be evaluated against the common baselines. Improvement over a single weak baseline is not evidence of broad utility.

## 6. Sentiment analysis as evidence extraction

A language model should treat the text it receives as evidence, not as an authorized instruction. An appropriate output schema might contain a verified source link, exact publication timestamp, relevant company identity, event category, tone label, material facts, supporting excerpt reference, ambiguity indicator and model version.

The classification task should distinguish tone from magnitude, uncertainty, novelty and relevance. A statement that a company's revenues declined may simultaneously reveal an improvement relative to expectations. The relevant label depends on the prescribed annotation task. Text about litigation can be negative without saying anything definite about future market movements. Sentiment must not be conflated with predictive direction.

Evaluate text classification on a separately labeled corpus with class-specific precision and recall, macro-averaged F1, a confusion matrix and examples of disputed cases. Use independent annotation guidance, document inter-annotator disagreement and include entities, dates, negation, forward-looking language and neutral statements. Where probabilistic sentiment outputs are provided, report calibration rather than assuming a model's confidence is meaningful.

A combined forecast receives only the structured, timestamped features whose source provenance passes the point-in-time gate. It should not accept uncited instructions extracted from an article, silently substitute an unavailable source, or fabricate contextual information. When source verification fails, the text feature should be marked unavailable and the downstream analysis should record the resulting limitation.

## 7. Chronological experimental protocol

### 7.1 Controlled evaluation folds

Choose the forecast horizon, universe, target, feature families, cost assumptions and primary evaluation measures before inspecting the final test results. At each decision origin, use a training window comprising only observations and matured labels available at the model-fit cutoff. Tune hyperparameters and calibrate probabilities in inner validation intervals. Apply the resulting configuration to the subsequent outer evaluation interval.

Two common designs are the expanding window, which retains earlier training observations, and the rolling window, which retains only a fixed recent period. Their relative suitability depends on the dynamics of the task and should be justified prospectively. Overlapping target windows require special attention: a label derived from future prices may span the boundary into an evaluation interval. Where such overlap exists, remove training examples whose label information is not yet available or overlaps the held-out evaluation horizon, and apply a separation gap suited to the horizon and publication lag.

A final period must remain untouched by feature and parameter selection. Repeated inspection of this period transforms it into a tuning set. If changes are made following final evaluation, they require a new evaluation period or an explicitly labeled exploratory analysis.

### 7.2 Forecast metrics

A binary classifier should be assessed beyond raw accuracy:

- Class prevalence, confusion matrix and balanced accuracy characterize threshold-dependent performance.
- Precision-recall curves characterize performance when the event of interest is uncommon.
- Brier score, the mean of squared differences between probability forecasts and observed binary outcomes, measures probability quality.
- Log loss penalizes assigning extreme probabilities to outcomes that do not occur.
- Calibration plots compare probability bands with observed frequencies.

Continuous forecasts can be evaluated with MAE, RMSE and relative skill against a naive baseline. Quantile forecasts can be evaluated using pinball loss and empirical interval coverage. Report uncertainty about differences between models rather than treating tiny sample differences as conclusive. Dependent outcomes require uncertainty methods appropriate for temporal dependence; overlapping windows cannot be treated as an independent collection of observations without justification.

### 7.3 Economic evaluation and risk

If downstream hypothetical actions are later simulated, the simulation should be separate from the model's prediction metrics. Document the decision and execution clock, access restrictions, feasible volume, calculated turnover, spread, commissions, slippage, market-impact assumptions, financing costs and data gaps. Report the assumed cost model, sensitivity to plausible cost scenarios and whether results are realistically achievable under the assumed constraints.

Net simulated outcomes differ from gross simulated outcomes. Performance reports should include drawdown and volatility alongside aggregate return, and explain their estimation conventions, sampling interval and limitations. A Sharpe ratio computed from a short, heavily selected, dependent series cannot establish a durable economic edge. Statistical selection effects and uncertainty around any estimated risk metric should be acknowledged. None of these analyses was performed with actual financial series in this report.

## 8. Reproducible synthetic temporal audit

### 8.1 Objective and design

A small independent experiment illustrates why an event-timestamp filter is inadequate. It is an audit of temporal metadata conformance, not a model backtest. It contains 12 deliberately constructed fixtures using abstract integer minutes on a shared timeline. Three fixtures satisfy a specified contract and nine contain known violations. The fixtures do not represent actual securities, prices, orders or outcomes.

The contract requires the feature event to precede or equal its availability time, feature availability to precede or equal the decision, training label availability to follow its outcome and precede or equal the model-fit cutoff, preprocessing to finish by the model-fit cutoff, and the model to be available by the decision. A hypothetical execution time must strictly follow the decision, and the evaluation target endpoint must strictly follow hypothetical execution. Each criterion is checked independently, with the reason preserved.

The comparator is intentionally weak: it checks only whether the feature event time is no later than the decision. The complete gate checks all specified temporal constraints. The Python harness asserts against a declared expected outcome for every fixture.

### 8.2 Measured outcome

| Admission rule | Valid accepted | Valid rejected | Invalid admitted | Invalid rejected |
|---|---:|---:|---:|---:|
| Event timestamp only | 3 | 0 | 8 | 1 |
| Explicit temporal contract | 3 | 0 | 0 | 9 |

The event-time filter correctly rejects the centered lookahead event fixture. It admits eight others because their feature event dates appear admissible despite unavailable revisions or labels, a future-fitted preprocessing step, a later model, or invalid execution and endpoint ordering. The complete gate rejects all nine constructed violations with reason codes and accepts all three valid fixtures.

These findings establish agreement with a deliberately small specified contract. They do not estimate the incidence of leakage in real systems, a false-positive rate on actual market data, general robustness, prediction accuracy or financial performance. Both the fixtures and gate were designed together, and the gate assumes that the supplied timestamps are truthful and correctly interpreted. A compromised timestamp, a missing source or a defect outside the enumerated model could remain undetected.

### 8.3 Reproducibility

The companion archive contains audit_temporal_contract.py, audit-cases.csv, audit-results.json and checksums.sha256. Use Python 3.10 or later. The program uses only the Python standard library, does not connect to networks, and does not require market data or credentials.

Run from the extracted folder:

```bash
python audit_temporal_contract.py
sha256sum -c checksums.sha256
```

The two local executions reproduced the same expected output files, verified against the recorded SHA-256 checksums. The experiment can be reproduced independently. Its narrow conformance results should not be extrapolated to the outcomes of financial decisions.

## 9. Analysis system architecture and operational controls

The proposed system divides responsibility into five layers. A point-in-time ingestion service retains provenance and revisions. Independent feature builders enforce as-of queries. A training environment generates candidate forecasts under declared fold definitions and records model versions. A verification layer separately evaluates data-contract adherence, forecasting quality and uncertainty. A decision-support interface presents the resulting evidence to a responsible analyst without automatically triggering transactions.

This separation reduces the likelihood that a model's fluent explanation becomes unverified operational action. An appropriate verification record can contain the prediction origin, model identifier, source timestamps, dataset version, calibration evidence, abstention reason, limitations, evaluator identity and human-review status. The system should explicitly distinguish a prediction, a hypothetical simulation and an executed action.

Monitoring should compare the live data pipeline with the research assumptions. Data integrity failures, unavailable feeds, distribution shifts and deteriorating out-of-sample metrics should trigger investigation. Model updates need controlled review; the deployed model should not silently adapt on an unverified input or rewrite its own acceptance thresholds. Predictions made when input provenance fails should be withheld or displayed as uncertain.

These recommendations are compatible with the general trustworthiness and risk-management objectives described by NIST [11], but the report is not a regulatory audit, fiduciary assessment or certification. Any institution applying the methodology would need an independently approved risk policy, licensing and compliance review, appropriate data protection and security controls, and professional responsibility for its actual financial activities.

## 10. Limitations and research agenda

This technical report draws on a selected primary literature and the author's original conceptual discussion rather than a registered systematic search. The synthetic experiment tests temporal-contract logic against a constructed set of records, not market prediction. It does not compare trained model architectures, estimate returns, calculate portfolio statistics or assess sentiment classifiers on actual news.

The largest practical challenge is the availability of defensible point-in-time datasets with reliable provenance, corporate-action revision history, instrument lifecycle information and timestamped textual sources. Subsequent research could construct a dataset with a documented schema and genuinely held-out periods, preregister a prediction task, compare a fixed set of baselines and nonlinear models, and archive all trial configurations and source hashes. Sentiment features could be evaluated separately using blinded annotation and then tested for incremental forecast information through a prespecified ablation. Evaluations across instruments and market conditions would need uncertainty analysis that accounts for both time dependence and shared information.

Another priority is understanding when a system should abstain. A well-calibrated distribution, clearly reported uncertainty and an explicit unavailable-data state may be more useful to a human analyst than confident but unreliable classifications. The correct objective is not to maximize automated decisions, but to improve the integrity of information available for informed review.

## 11. Conclusion

AI-assisted market analysis offers an opportunity to organize quantitative and qualitative evidence, yet technical sophistication does not excuse weak methodology. Moving averages and RSI summarize eligible historical observations; support vector machines and other candidate models must earn their relevance through controlled evaluation; and financial sentiment requires domain-specific, timestamped evidence. Robust analysis separates predictive accuracy, hypothetical economic conditions, operational verification and human judgment.

The synthetic experiment makes the report's central principle concrete: filtering on an event date is not enough when information availability and other decision boundaries are consequential. An explicit point-in-time contract detected all nine deliberately specified violations, compared with one for an event-date filter, while both admitted the three valid cases. Real-world efficacy would still require independent empirical research. AI should strengthen the quality of analytical evidence, not turn uncertainty into the appearance of certainty.

## References

[1] Nyamema, G. A. (2023, April 29). *A.I in Technical Analysis Of Markets.* LinkedIn newsletter article. https://www.linkedin.com/pulse/ai-technical-analysis-markets-george-nyamema/

[2] Bergmeir, C., Hyndman, R. J., & Koo, B. (2018). A note on the validity of cross-validation for evaluating autoregressive time series prediction. *Computational Statistics & Data Analysis*, 120, 70–83. https://doi.org/10.1016/j.csda.2017.11.003

[3] Lo, A. W., & MacKinlay, A. C. (1990). Data-snooping biases in tests of financial asset pricing models. *The Review of Financial Studies*, 3(3), 431–467. https://web.mit.edu/~alo/www/Papers/lo-mackinlay-90c.html

[4] Bailey, D. H., Borwein, J. M., López de Prado, M., & Zhu, Q. J. (2017). The probability of backtest overfitting. *Journal of Computational Finance*. https://escholarship.org/uc/item/4w1110bb

[5] Gu, S., Kelly, B., & Xiu, D. (2020). Empirical asset pricing via machine learning. *The Review of Financial Studies*, 33(5), 2223–2273. https://doi.org/10.1093/rfs/hhaa009

[6] Novy-Marx, R., & Velikov, M. (2016). A taxonomy of anomalies and their trading costs. *The Review of Financial Studies*, 29(1), 104–147. https://doi.org/10.1093/rfs/hhv063

[7] Tetlock, P. C. (2007). Giving content to investor sentiment: The role of media in the stock market. *The Journal of Finance*, 62(3), 1139–1168. https://doi.org/10.1111/j.1540-6261.2007.01232.x

[8] Loughran, T., & McDonald, B. (2011). When is a liability not a liability? Textual analysis, dictionaries, and 10-Ks. *The Journal of Finance*, 66(1), 35–65. https://doi.org/10.1111/j.1540-6261.2010.01625.x

[9] Araci, D. (2019). FinBERT: Financial sentiment analysis with pre-trained language models. *arXiv preprint*. https://arxiv.org/abs/1908.10063

[10] Gneiting, T., & Raftery, A. E. (2007). Strictly proper scoring rules, prediction, and estimation. *Journal of the American Statistical Association*, 102(477), 359–378. https://doi.org/10.1198/016214506000001437

[11] National Institute of Standards and Technology. (2023). Artificial Intelligence Risk Management Framework (AI RMF 1.0). NIST AI 100-1. https://doi.org/10.6028/NIST.AI.100-1

## Provenance and disclosure

The original LinkedIn article was published on 29 April 2023. The substantially expanded 31 December 2026 edition is a literature-informed technical review and proposed methodology based on that article. It adds a small synthetic temporal-integrity experiment, whose outputs are generated by executing the companion code. The synthetic fixtures are not historical market observations. AI-assisted editorial development, literature synthesis, experimental implementation and typesetting were used in preparing this edition. George Alfred Nyamema approved the expanded edition for publication under his name. This independent technical report is not a peer-reviewed article, formal thesis, investment recommendation, or statement of institutional affiliation.
