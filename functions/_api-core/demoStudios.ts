/**
 * Competition-grade pre-generated Studio packs for every demo note.
 * Each pack contains:
 *  - mind_map: Large, crisp, syntactically valid Mermaid mindmap (20–28 nodes)
 *  - study_guide: Markdown guide with summary, concepts, formulas, flowchart & self-test
 *  - slides: 5-slide Markdown presentation deck with embedded Mermaid diagram
 *  - report: Analytical report with comparison table & Mermaid diagram
 *  - audio: Engaging 2-host podcast script (Alex & Sam) for browser TTS
 */

export interface DemoStudioPack {
  mind_map: string;
  study_guide: string;
  slides: string;
  report: string;
  audio: string;
}

export const DEMO_NOTE_STUDIOS: Record<string, DemoStudioPack> = {
  'demo-note-01': {
    mind_map: `mindmap
  root((Deadlocks & OS))
    Coffman Conditions
      Mutual Exclusion
        Non-shareable resource
      Hold and Wait
        Holds while requesting
      No Preemption
        Voluntary release only
      Circular Wait
        Cycle in wait-for graph
    Handling Strategies
      Prevention
        Break 1 condition
        Ordered resource lock
      Avoidance
        Banker's Algorithm
        Safe State Check
        Resource-Request Graph
      Detection & Recovery
        Wait-For Graph Cycle
        Process Termination
        Resource Preemption
      Ignorance
        Ostrich Algorithm
    Banker's Algorithm
      Available Vector
      Max Matrix
      Allocation Matrix
      Need = Max - Allocation
      Safe Sequence Proof
    Exam Traps
      Unsafe != Deadlocked
      Single vs Multi Instance
      Starvation Risk`,
    study_guide: `# Operating Systems — Deadlocks & Banker's Algorithm

## 1. Executive Summary
A **deadlock** occurs when a set of processes is permanently blocked because each process holds a resource needed by another. Breaking **any one** of the four Coffman conditions prevents deadlock completely.

## 2. Core Conditions (All 4 Required)
- **Mutual Exclusion:** At least one resource is held in a non-shareable mode.
- **Hold and Wait:** A process holds at least one resource while waiting for additional ones.
- **No Preemption:** Resources cannot be forcibly reclaimed; they are released voluntarily.
- **Circular Wait:** A closed chain $P_0 \\to P_1 \\to \\dots \\to P_0$ exists.

## 3. Decision Flow
\`\`\`mermaid
flowchart LR
  A["Resource Request"] --> B{"Request <= Need?"}
  B -- No --> E["Error: Exceeds Max"]
  B -- Yes --> C{"Request <= Available?"}
  C -- No --> W["Process Waits"]
  C -- Yes --> D["Pretend Allocate"]
  D --> F{"Safe Sequence Exists?"}
  F -- Yes --> G["Grant Request"]
  F -- No --> R["Rollback & Wait"]
\`\`\`

## 4. Key Formulas
- \`Need[i, j] = Max[i, j] - Allocation[i, j]\`
- Safe state holds if every process can finish in some sequence $\\langle P_{i_1}, P_{i_2}, \\dots, P_{i_n} \\rangle$.

## 5. Critical Self-Test Questions
1. Explain why an **unsafe state** is NOT always a deadlocked state.
2. Why does Banker's Algorithm require *a priori* knowledge of \`Max\` claims?
3. How does total ordering of resources break **Circular Wait**?`,
    slides: `## Deadlocks & Banker's Algorithm
- **Course:** CSE 301 Operating Systems
- **Goal:** Prevent permanent resource stalling in concurrent systems
- **Exam Weight:** Very High (95% predicted probability)

---

## The 4 Coffman Conditions
- **Mutual Exclusion:** Non-shareable lock ownership
- **Hold & Wait:** Keep allocated, block on new request
- **No Preemption:** Only owner releases voluntarily
- **Circular Wait:** Cycle in Resource Allocation Graph

---

## Deadlock Strategy Comparison
\`\`\`mermaid
flowchart TD
  S["Deadlock Problem"] --> P["Prevention: Break a Condition"]
  S --> A["Avoidance: Safe State Check"]
  S --> D["Detection: Cycle Finder"]
  S --> O["Ostrich: Ignore Rare Case"]
\`\`\`

---

## Banker's Algorithm Matrices
- **Available:** Free instances of each resource type
- **Max:** Maximum declared demand per process
- **Allocation:** Currently held resources
- **Need = Max - Allocation:** Remaining claim before completion

---

## Final Exam Checklist
- Always compute **Need** matrix first in numerical problems
- Show every step of updating **Work = Work + Allocation[i]**
- Clearly state the final **Safe Sequence** or prove why none exists`,
    report: `# Analytical Report: OS Deadlock Mitigation Strategies

## Introduction
Concurrent operating systems multiplex scarce resources (locks, I/O devices, memory frames). Unchecked resource contention leads to deadlock, freezing dependent execution threads.

## Comparative Matrix
| Strategy | Overhead | Guarantee | Real-World Usage |
|---|---|---|---|
| Prevention | Low–Medium | Complete | Kernel lock ordering |
| Banker's Avoidance | High ($O(mn^2)$) | Complete | Embedded/safety systems |
| Detection & Recovery | Periodic | Eventual | Databases (deadlock victim) |
| Ostrich Algorithm | Zero | None | General desktop OS |

## Risk Flow
\`\`\`mermaid
flowchart LR
  S["System State"] --> SF["Safe State"]
  S --> US["Unsafe State"]
  US --> DL["Deadlock"]
  US --> OK["Completes Luckily"]
\`\`\`

## Conclusion
For modern general-purpose systems, **lock ordering** (preventing circular wait) paired with **database-style detection** achieves the best balance of throughput and correctness.`,
    audio: `Alex: Hey Sam! Finals are right around the corner and everyone is stressing over Deadlocks in CSE 301. What is the single most important thing to remember?
Sam: Great question, Alex! Deadlock needs all four Coffman conditions at the exact same time: Mutual Exclusion, Hold and Wait, No Preemption, and Circular Wait. Break even one, and deadlock becomes impossible.
Alex: And what about Banker's Algorithm? Professors love asking numerical safe-sequence questions!
Sam: Super easy once you memorize one formula: Need equals Max minus Allocation. Then loop through processes looking for any row where Need is less than or equal to Work. When it finishes, add its Allocation back to Work!
Alex: Wait — is an unsafe state automatically deadlocked?
Sam: Classic exam trap! No! Unsafe just means the OS can no longer guarantee everyone finishes safely if they suddenly ask for their maximum claim. Good luck on the exam!`,
  },

  'demo-note-02': {
    mind_map: `mindmap
  root((Shortest Paths))
    Single-Source
      BFS Unweighted
        Queue FIFO
        O(V + E)
      Dijkstra
        Non-negative weights
        Min-Priority Queue
        O((V + E) log V)
      Bellman-Ford
        Allows negative weights
        V - 1 relaxations
        Detects negative cycles
        O(V * E)
      DAG Shortest Path
        Topological Sort
        Single Linear Pass
        O(V + E)
    All-Pairs
      Floyd-Warshall
        Dynamic Programming
        O(V^3) time
        Handles negative edges
      Johnson's Algorithm
        Reweighting via BF
        Sparse Graph Winner
    Core Technique
      Edge Relaxation
        d[v] > d[u] + w(u,v)
      Path Reconstruction
        Parent pointers
    Real Applications
      GPS Navigation
      OSPF Network Routing
      Arbitrage Detection`,
    study_guide: `# Graph Algorithms — Shortest Paths Mastery

## 1. Executive Summary
Shortest-path algorithms all share one fundamental operation — **Edge Relaxation**:
$$\\text{if } d[v] > d[u] + w(u,v), \\text{ update } d[v] = d[u] + w(u,v)$$

## 2. Algorithm Selector Flowchart
\`\`\`mermaid
flowchart TD
  Q["Shortest Path Problem"] --> U{"Unweighted?"}
  U -- Yes --> BFS["Use BFS: O(V + E)"]
  U -- No --> D{"Is it a DAG?"}
  D -- Yes --> TOPO["Topo Sort + Relax: O(V + E)"]
  D -- No --> N{"Negative Weights?"}
  N -- No --> DIJ["Dijkstra: O((V+E) log V)"]
  N -- Yes --> BF["Bellman-Ford: O(VE)"]
\`\`\`

## 3. Complexity Summary
- **Dijkstra (Binary Heap):** $O((V + E) \\log V)$ — fails with negative edges!
- **Bellman-Ford:** $O(VE)$ — $V$-th pass detects negative cycles.
- **Floyd-Warshall:** $O(V^3)$ — all pairs via intermediate node $k$.

## 4. Self-Test Questions
1. Give a 3-vertex counterexample where Dijkstra fails on a negative edge.
2. Why does Bellman-Ford run exactly $V - 1$ relaxation rounds?`,
    slides: `## Shortest Path Algorithms
- **Course:** CSE 207 Data Structures & Algorithms
- **Core Concept:** Greedy vs Dynamic Programming Edge Relaxation

---

## Choosing the Right Algorithm
\`\`\`mermaid
flowchart LR
  G["Graph"] --> W{"Weights >= 0?"}
  W -- Yes --> D["Dijkstra"]
  W -- No --> B["Bellman-Ford"]
  G --> AP["All Pairs"] --> F["Floyd-Warshall"]
\`\`\`

---

## Dijkstra's Greedy Invariant
- Uses a **Min-Heap** to always finalize the closest unsettled vertex
- Once popped, its shortest distance is **proven final** (for $w \\ge 0$)
- Time Complexity: **$O((V + E) \\log V)$**

---

## Bellman-Ford & Negative Cycles
- Relaxes **every edge** $V - 1$ times
- Run **1 extra pass**: if any distance still shrinks, a **negative cycle** exists!
- Used in currency arbitrage detection & RIP routing

---

## Exam Tips
- Trace \`dist[]\` and \`parent[]\` neatly in tables
- Mention **heap stale-entry skipping** (\`if (d > dist[u]) continue\`)`,
    report: `# Technical Report: Shortest-Path Algorithm Trade-offs

## Context
Routing systems, compilers, and logistics engines depend on fast shortest-path evaluation across sparse and dense graphs.

## Performance Comparison
| Algorithm | Weight Support | Time Complexity | Negative Cycle |
|---|---|---|---|
| BFS | Unit only | $O(V+E)$ | N/A |
| Dijkstra | Non-negative | $O((V+E)\\log V)$ | Fails |
| Bellman-Ford | Any | $O(VE)$ | Detects |
| Floyd-Warshall | Any | $O(V^3)$ | Detects |

## Relaxation Flow
\`\`\`mermaid
flowchart LR
  U["Vertex u"] --> E["Edge (u,v) weight w"] --> V{"d[u]+w < d[v]?"}
  V -- Yes --> UP["Update d[v] & parent[v]"]
  V -- No --> KP["Keep d[v]"]
\`\`\`

## Conclusion
For real-time road networks (non-negative, sparse), Dijkstra with binary heaps or A* search dominates. Bellman-Ford remains indispensable for negative-edge constraints and cycle verification.`,
    audio: `Alex: Sam, I always mix up when to use Dijkstra versus Bellman-Ford!
Sam: Super simple rule: if all edge weights are non-negative, pick Dijkstra every time — it runs in O of V plus E times log V with a min-heap.
Alex: And the moment I spot a negative edge?
Sam: Switch straight to Bellman-Ford! It relaxes every edge V minus 1 times. And on the V-th pass, if any distance still decreases, boom — you caught a negative-weight cycle!`,
  },

  'demo-note-03': {
    mind_map: `mindmap
  root((RISC 5-Stage Pipeline))
    Pipeline Stages
      IF Instruction Fetch
        PC + I-Cache
      ID Instruction Decode
        Register File Read
        Control Signals
      EX Execute / ALU
        Arithmetic & Branch
      MEM Memory Access
        D-Cache Load/Store
      WB Write Back
        Register Update
    Pipeline Hazards
      Structural Hazards
        Separate I/D Cache
      Data Hazards (RAW)
        EX/MEM Forwarding
        MEM/WB Forwarding
        Load-Use 1-Cycle Stall
      Control Hazards
        Branch Prediction
        2-Bit Saturating Counter
        Branch Target Buffer
    Performance Metrics
      Ideal CPI = 1.0
      Speedup = k / (1 + stalls)
      Clock Cycle = max(stage)`,
    study_guide: `# 5-Stage RISC Pipeline & Hazard Resolution

## 1. Executive Summary
Pipelining overlaps the execution of multiple instructions across **IF → ID → EX → MEM → WB**, driving ideal throughput toward **CPI = 1.0**.

## 2. Pipeline Architecture
\`\`\`mermaid
flowchart LR
  IF["IF: Fetch"] --> ID["ID: Decode"] --> EX["EX: ALU"] --> MEM["MEM: Data Cache"] --> WB["WB: Write Back"]
  EX -. "EX/MEM Forward" .-> EX
  MEM -. "MEM/WB Forward" .-> EX
\`\`\`

## 3. Hazard Cheat-Sheet
- **Structural:** Fixed with Harvard architecture (separate I-Cache & D-Cache).
- **Data (RAW):** Fixed by forwarding paths; **Load-Use** still incurs **1 stall cycle**.
- **Control:** Mitigated via dynamic **2-bit branch prediction** and **BTB**.`,
    slides: `## 5-Stage RISC Pipeline
- **Stages:** IF → ID → EX → MEM → WB
- **Goal:** Overlap execution for near-1.0 CPI

---

## Hazard Taxonomy
\`\`\`mermaid
flowchart TD
  H["Pipeline Hazards"] --> S["Structural: Resource Conflict"]
  H --> D["Data: RAW Dependency"]
  H --> C["Control: Branch Delay"]
\`\`\`

---

## Forwarding vs Stalling
- **ALU → ALU:** 0 stalls with EX/MEM forwarding
- **Load → Use:** 1 mandatory bubble (unless compiler reorders)

---

## Branch Prediction
- **1-bit:** Mispredicts twice per loop exit
- **2-bit Saturating:** Tolerates single loop-exit anomaly (>92% accuracy)

---

## Speedup Formula
- $Speedup = \\frac{T_{unpipelined}}{T_{pipelined}} = \\frac{k}{1 + \\text{Stall Cycles/Inst}}$`,
    report: `# Pipeline Efficiency Analysis

## Overview
Instruction-level parallelism via a 5-stage pipeline improves clock throughput dramatically, limited primarily by **load-use data hazards** and **branch mispredictions**.

## Hazard Impact
| Hazard Type | Frequency | Mitigation | Residual Penalty |
|---|---|---|---|
| Structural | Rare | Dual I/D Cache | 0 cycles |
| ALU Data RAW | ~30% | Forwarding | 0 cycles |
| Load-Use RAW | ~15% | Compiler reorder | 1 cycle |
| Control Branch | ~20% | 2-bit Predictor | 1–2 cycles |

## Conclusion
Combining **full forwarding** with a **2-bit branch predictor** keeps effective CPI near \`1.15–1.25\` on typical integer workloads.`,
    audio: `Alex: Sam, why does a load-use hazard still stall for one cycle even when forwarding is turned on?
Sam: Think about the timing! An ALU result is ready right after the EX stage, so it forwards immediately. But a load instruction doesn't get its data from memory until the end of the MEM stage — one cycle too late for the very next instruction's EX stage!
Alex: So we insert one bubble, or let the compiler slide an independent instruction in between?
Sam: Exactly! That's classic hardware-software co-design.`,
  },

  'demo-note-04': {
    mind_map: `mindmap
  root((Linear Algebra & SVD))
    Eigenvalues
      Av = λv
      det(A - λI) = 0
      Trace = Sum of λ
      Det = Product of λ
    Diagonalization
      A = P D P^-1
      Fast Matrix Powers A^k
      Symmetric Matrices
        Real Eigenvalues
        Orthogonal Eigenvectors
        A = Q Λ Q^T
    SVD Factorization
      A = U Σ V^T
      Left Singular Vectors U
      Singular Values Σ >= 0
      Right Singular Vectors V
    ML Applications
      PCA Dimensionality Reduction
      Low-Rank Compression
      LoRA Fine-Tuning
      Recommender Systems`,
    study_guide: `# Eigenvalues, Diagonalization & SVD Intuition

## 1. Executive Summary
**Eigenvalues** reveal the directions where a linear transformation only stretches or flips space. **SVD** generalizes this insight to *any* rectangular $m \\times n$ matrix.

## 2. Geometric View of SVD
\`\`\`mermaid
flowchart LR
  X["Input Vector x"] --> VT["V^T: Rotate / Reflect"] --> S["Σ: Stretch Axes"] --> U["U: Rotate / Reflect"] --> Y["Output Ax"]
\`\`\`

## 3. Core Formulas
- **Characteristic Equation:** $\\det(A - \\lambda I) = 0$
- **Spectral Theorem (Symmetric):** $A = Q \\Lambda Q^T$
- **SVD (Any Matrix):** $A = U \\Sigma V^T$`,
    slides: `## Eigenvalues & SVD
- **Course:** MATH 245 Linear Algebra
- **Power:** Unlock PCA, compression, and modern ML

---

## Characteristic Equation
- Solve $\\det(A - \\lambda I) = 0$
- Quick Check: $\\sum \\lambda_i = \\text{tr}(A)$ and $\\prod \\lambda_i = \\det(A)$

---

## Spectral Theorem
- Real symmetric matrix $A = A^T$:
  - All eigenvalues are **real**
  - Eigenvectors are **orthogonal**
  - $A = Q \\Lambda Q^T$

---

## SVD Decomposition Flow
\`\`\`mermaid
flowchart LR
  A["Matrix A"] --> VT["V^T"] --> SIG["Σ (Singular Values)"] --> U["U"]
\`\`\`

---

## Why Engineers Love SVD
- Best low-rank approximation (**Eckart–Young Theorem**)
- Powers **PCA**, image compression, and **LoRA** adapters`,
    report: `# Analytical Note: Spectral Methods in Machine Learning

## Summary
Diagonalization and SVD form the mathematical backbone of modern dimensionality reduction and compression.

## Key Comparison
| Property | Eigendecomposition | SVD |
|---|---|---|
| Matrix Shape | Square ($n \\times n$) | Any ($m \\times n$) |
| Guaranteed Existence | Only if diagonalizable | Always exists |
| Orthogonal Factors | Only if symmetric | Always orthogonal |

## Conclusion
Master \`tr(A)\` and \`det(A)\` sanity checks for fast, error-free exam calculations.`,
    audio: `Alex: Sam, SVD always looks terrifying on paper. Give me the 10-second intuition!
Sam: Every matrix multiplication A times x is just three simple geometric moves: V transpose rotates the space, Sigma stretches it along perpendicular axes, and U rotates it again!
Alex: Oh wow, that actually makes PCA click instantly!`,
  },

  'demo-note-05': {
    mind_map: `mindmap
  root((Virtual Memory))
    Address Translation
      Page Table
      TLB Cache
      EMAT Formula
      Multi-Level Paging
    Page Replacement
      FIFO
        Simple Queue
        Belady's Anomaly
      LRU
        Stack Property
        No Anomaly
      Optimal (Belady)
        Theoretical Lower Bound
        Future Lookahead
      Clock / Second-Chance
        Hardware Friendly
    Thrashing
      Working Set Model
      Page Fault Rate Spike
      CPU Utilization Collapse
      Local vs Global Replacement`,
    study_guide: `# Virtual Memory & Page Replacement Cheat-Sheet

## 1. Executive Summary
Virtual memory decouples logical program addresses from physical RAM frames using **paging**, a fast **TLB cache**, and smart **page replacement** policies.

## 2. Address Translation Flow
\`\`\`mermaid
flowchart LR
  CPU["CPU Logical Addr"] --> TLB{"TLB Hit?"}
  TLB -- Yes --> PA["Physical Frame"]
  TLB -- No --> PT["Page Table Walk"] --> PF{"In RAM?"}
  PF -- Yes --> PA
  PF -- No --> D["Page Fault -> Disk Swap"]
\`\`\`

## 3. Core Formula
$$\\text{EMAT} = \\alpha (t_{TLB} + t_{mem}) + (1 - \\alpha)(t_{TLB} + 2t_{mem})$$`,
    slides: `## Virtual Memory & Paging
- Gives every process an isolated, large address space

---

## TLB Translation Flow
\`\`\`mermaid
flowchart LR
  VA["Virtual Address"] --> TLB{"TLB?"}
  TLB -- Hit --> RAM["RAM Frame"]
  TLB -- Miss --> PT["Page Table"] --> RAM
\`\`\`

---

## Replacement Policies
- **FIFO:** Easy, but suffers from **Belady's Anomaly**
- **LRU:** Great locality, immune to anomaly
- **Optimal:** Minimum possible faults (benchmark)

---

## Preventing Thrashing
- Monitor **Page Fault Frequency (PFF)**
- Maintain process **Working Set** inside RAM

---

## Exam Tip
- Always draw the full frame matrix for every page reference!`,
    report: `# Virtual Memory Performance Study

## Matrix
| Policy | Implementation Cost | Belady's Anomaly | Fault Rate |
|---|---|---|---|
| FIFO | Very Low | Yes | High |
| LRU | Medium–High | No | Low |
| Clock | Low | No | Low–Medium |
| Optimal | Impossible online | No | Minimum |

## Conclusion
Practical operating systems use **Clock/Second-Chance** approximations of LRU paired with aggressive TLB caching.`,
    audio: `Alex: Sam, why does adding more RAM frames sometimes cause MORE page faults in FIFO?
Sam: That's the famous Belady's Anomaly! Because FIFO ignores recency of use, it can accidentally evict a heavily used page right before it's needed again. LRU and Optimal never suffer from that because they satisfy the stack property!`,
  },

  'demo-note-06': {
    mind_map: `mindmap
  root((Transformers))
    Self-Attention
      Query Key Value
      Scaled Dot-Product
      Divide by sqrt(d_k)
      Softmax Weights
    Multi-Head Attention
      Parallel Subspaces
      Capture Syntax + Semantics
      Concat + Linear Proj
    Architecture Blocks
      Positional Encoding
      Residual Connections
      Layer Normalization
      Position-wise FFN
    Encoder vs Decoder
      BERT Encoder Only
      GPT Causal Decoder
      T5 Seq2Seq
    Modern Upgrades
      FlashAttention IO-aware
      RoPE Embeddings
      KV Caching`,
    study_guide: `# Attention Is All You Need — Annotated Summary

## 1. Executive Summary
Transformers eliminate sequential recurrence (RNN/LSTM) entirely by computing **parallel multi-head self-attention** across all tokens simultaneously.

## 2. Core Formula
$$\\text{Attention}(Q, K, V) = \\text{softmax}\\left(\\frac{QK^T}{\\sqrt{d_k}}\\right) V$$

## 3. Transformer Block Flow
\`\`\`mermaid
flowchart LR
  IN["Input + Pos Enc"] --> MHA["Multi-Head Attention"] --> AN1["Add & Norm"] --> FFN["Feed Forward"] --> AN2["Add & Norm"] --> OUT["Output"]
\`\`\`

## 4. Why Divide by $\\sqrt{d_k}$?
Large dot products push softmax into flat regions with **vanishing gradients**; scaling by $1/\\sqrt{d_k}$ restores unit variance.`,
    slides: `## Attention Is All You Need
- **Paper:** Vaswani et al., NeurIPS 2017 (128,000+ citations)
- **Breakthrough:** Full parallelism + global token context

---

## Scaled Dot-Product Attention
- $Q$ = Query (what I'm looking for)
- $K$ = Key (what I offer)
- $V$ = Value (information payload)

---

## Transformer Block
\`\`\`mermaid
flowchart TD
  E["Embeddings + Pos"] --> A["Multi-Head Self-Attention"] --> R["Residual + LayerNorm"] --> F["FFN"] --> O["Next Layer"]
\`\`\`

---

## Modern LLM Families
- **Encoder-only:** BERT (classification, embeddings)
- **Decoder-only:** GPT, Claude, Gemini (generation)
- **IO-Aware:** FlashAttention speeds up long context

---

## Takeaway
- Self-attention connects **any two tokens in $O(1)$ path length**!`,
    report: `# Paper Review: Attention Is All You Need

## Abstract Impact
By replacing recurrent dependencies with parallelizable self-attention layers, Transformers unlocked billion-scale pretraining across language, vision, and multimodal AI.

## Complexity Comparison
| Layer Type | Complexity/Layer | Sequential Ops | Max Path Length |
|---|---|---|---|
| Self-Attention | $O(n^2 d)$ | $O(1)$ | $O(1)$ |
| Recurrent (RNN) | $O(n d^2)$ | $O(n)$ | $O(n)$ |
| Convolutional | $O(k n d^2)$ | $O(1)$ | $O(\\log_k n)$ |

## Conclusion
Attention's $O(1)$ path length and GPU parallelism remain the defining foundation of modern generative AI.`,
    audio: `Alex: Sam, why did Transformers completely replace RNNs in modern AI?
Sam: Two massive reasons! RNNs had to process words one by one, making GPU training slow and causing long-range memory loss. Transformers look at every token in parallel using Self-Attention — connecting the first word of a page to the last word in one single hop!`,
  },
};
