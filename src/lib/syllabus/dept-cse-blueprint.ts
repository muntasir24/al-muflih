import type { SyllabusBlueprintNode } from "./bcs-non-dept-blueprint";

/**
 * Unified Departmental (CSE / IT / ICT) Syllabus Blueprint
 *
 * Grounded in:
 *  1) IT_Topics_Subject_Wise.pdf (17 sections, pp. 1–8)
 *  2) DU MSc in CSE Admission Test (Probability, Bayes, Modular Congruence, 2's Complement Overflow, C Pointers/Bitwise, Automata/Turing Machine, Architecture, OS, DBMS)
 *  3) BUET MSc in CSE Admission Test (Pointer Arithmetic, Linked-List Queue, Max Heap, Dijkstra/MST, B+ Tree, Cache Write-Through/Back, Superscalar/Pipelining, OS Page Fault/Deadlock, RAID, Relational Algebra, K-Map Don't Care, D Flip-Flop Clock Div, CFG/NFA-to-DFA, Factory Pattern, Use Case, NAT/PAT)
 *  4) BPSC Assistant Programmer & Govt/Bank IT (C/C++, Python/PHP/JS basics, Linux Admin & Commands, Client-Server, TCP/UDP Sockets, ICMP/DNS/SMTP/POP/FTP/HTTP, 2FA/Crypto)
 *  5) Petrobangla Assistant Manager (ICT / CSE / IT) (C output tracing, Java Access Specifiers, SQL, Subnetting/VLSM, OS/Security, Telecom)
 *
 * Design notes:
 * - Ordered by core exam priority first (C, OOP, DS, Algo, DBMS, Networks, OS+Linux, Security, Data Comm, Architecture, SE, DLD, Compiler/TOC, Discrete Math, AI, Fundamentals/Cloud).
 * - Heavy topics are split into clean 1-click tickable leaves.
 * - Handwritten cues, written-exam Qs, and resource hints live inside `notesMd` (zero UI clutter).
 * - `bookPage` is intentionally omitted so you can record your own departmental sheet/book pages in TopicDetailPanel.
 */
export const DEPT_CSE_BLUEPRINT: SyllabusBlueprintNode[] = [
  // =========================================================================
  // 1. C & PYTHON PROGRAMMING (Core Priority)
  // =========================================================================
  {
    title: "1. C & Python Programming",
    priority: "urgent",
    notesMd:
      "Core Priority (IT Topics PDF p.1). High-frequency written & MCQ output tracing in Petrobangla AM, BPSC Assistant Programmer, DU MSc & BUET MSc.",
    children: [
      {
        title: "C Basics, Control Flow & Output Tracing",
        priority: "urgent",
        notesMd:
          "Petrobangla AM (2024) & BPSC AP: sequential `if` vs `else-if` output tracing, `switch`, `while` vs `do-while` (executes at least once), assignment `=` vs `==`, prime/palindrome/factorial loops.",
      },
      {
        title: "Increment / Decrement & Bitwise Operators",
        priority: "high",
        notesMd:
          "Ref: IT Topics PDF p.1 & DU MSc. Pre/post increment (`++i` vs `i++`) order of evaluation, bitwise `&`, `|`, `^`, `<<`, `>>` expressions.",
      },
      {
        title: "Recursion & Recurrence Tracing",
        priority: "urgent",
        notesMd:
          "Ref: IT Topics PDF p.1. Base case, stack frames, recursive factorial/Fibonacci/tower-of-Hanoi output tracing (BPSC AP / Bank IT written).",
      },
      {
        title: "Pointers & Pointer Arithmetic",
        priority: "urgent",
        notesMd:
          "Ref: IT Topics PDF p.1 & BUET/DU MSc. `*p++`, `(*p)++`, multidimensional array pointers, inserting into sorted list using pointer notation only (without `[]`), string compare pointers.",
      },
      {
        title: "Dynamic Memory Allocation (malloc, calloc, realloc, free)",
        priority: "high",
        notesMd:
          "Ref: IT Topics PDF p.1. Differences between `malloc()` (uninitialized) and `calloc()` (zero-initialized), resizing with `realloc()`, memory leaks & dangling pointers.",
      },
      {
        title: "Python & Web Scripting Basics",
        priority: "medium",
        notesMd:
          "BPSC Assistant Programmer: Python `def` functions, list/dict basics, PHP/JavaScript client vs server-side scripting.",
      },
    ],
  },

  // =========================================================================
  // 2. OBJECT-ORIENTED PROGRAMMING (OOP - Java / C++)
  // =========================================================================
  {
    title: "2. Object-Oriented Programming (OOP)",
    priority: "urgent",
    notesMd:
      "Ref: IT Topics PDF p.4. Frequently tested in Petrobangla AM (Java access specifiers) & BUET MSc (design/class modeling).",
    children: [
      {
        title: "Abstraction & Encapsulation",
        priority: "high",
        notesMd:
          "Ref: IT Topics PDF p.4. Abstract classes vs interfaces, data hiding, getters/setters.",
      },
      {
        title: "Inheritance & Access Specifiers",
        priority: "urgent",
        notesMd:
          "Ref: IT Topics PDF p.4 & Petrobangla AM (2024). Java `public`, `private`, `protected`, default visibility matrix (within class / package / subclass outside package / outside package).",
      },
      {
        title: "Polymorphism (Overloading & Overriding)",
        priority: "urgent",
        notesMd:
          "Ref: IT Topics PDF p.4. Compile-time (method/operator overloading) vs runtime (method overriding), dynamic dispatch.",
      },
      {
        title: "Constructor vs Destructor",
        priority: "high",
        notesMd:
          "Ref: IT Topics PDF p.4 & BUET MSc. Default/parameterized/copy constructors, why a class fails to compile without a matching constructor, C++ virtual destructors.",
      },
      {
        title: "Interface & Virtual Function",
        priority: "high",
        notesMd:
          "Ref: IT Topics PDF p.4 (Handwritten cue: GfG). Pure virtual functions in C++, multiple inheritance via Java interfaces, lambda expressions in Java.",
      },
      {
        title: "MVC Architecture",
        priority: "medium",
        notesMd:
          "Ref: IT Topics PDF p.4. Model-View-Controller separation of concerns in web/enterprise apps.",
      },
    ],
  },

  // =========================================================================
  // 3. DATA STRUCTURES (Core Priority)
  // =========================================================================
  {
    title: "3. Data Structures",
    priority: "urgent",
    notesMd:
      "Core Priority (IT Topics PDF pp.1–2). Heavy focus in BUET MSc, DU MSc & Govt IT written exams.",
    children: [
      {
        title: "Time & Space Complexity Analysis",
        priority: "urgent",
        notesMd:
          "Ref: IT Topics PDF p.1. Big-O, Omega, Theta notations; comparing $O(1)$, $O(\\log n)$, $O(n)$, $O(n \\log n)$, $O(n^2)$ for loops and nested code.",
      },
      {
        title: "Linked List (Singly, Doubly & Circular)",
        priority: "high",
        notesMd:
          "Ref: IT Topics PDF p.1 & BUET MSc. Insertion/deletion complexity, implementing a Queue using Linked List (`enqueue`/`dequeue` procedures).",
      },
      {
        title: "Stack, Queue & Priority Queue",
        priority: "high",
        notesMd:
          "Ref: IT Topics PDF p.1. LIFO/FIFO operations, circular queue, priority queue applications.",
      },
      {
        title: "Expression Evaluation (Infix, Postfix, Prefix)",
        priority: "high",
        notesMd:
          "Ref: IT Topics PDF p.2. Stack-based Infix-to-Postfix/Prefix conversion and expression evaluation.",
      },
      {
        title: "Searching Algorithms (Linear & Binary Search)",
        priority: "high",
        notesMd:
          "Ref: IT Topics PDF p.1, DU MSc & BPSC AP. Binary search $O(\\log n)$ time complexity and minimum/maximum comparisons on sorted arrays.",
      },
      {
        title: "Sorting Algorithms & Stability",
        priority: "high",
        notesMd:
          "Ref: IT Topics PDF p.1. Bubble, Selection, Insertion, Merge, Quick, Counting, Radix sort — best/avg/worst time, space, and stability.",
      },
      {
        title: "Binary Tree & Tree Traversals",
        priority: "high",
        notesMd:
          "Ref: IT Topics PDF p.1. Inorder, Preorder, Postorder, Level-order; reconstructing a tree from Inorder + Preorder/Postorder.",
      },
      {
        title: "Binary Search Tree (BST) & AVL Tree",
        priority: "high",
        notesMd:
          "Ref: IT Topics PDF p.1 & BUET MSc. BST search/insert/delete, AVL balance factor & rotations (LL, RR, LR, RL).",
      },
      {
        title: "B-Tree & B+ Tree Indexing",
        priority: "high",
        notesMd:
          "Ref: IT Topics PDF p.1 & BUET MSc. Order, key/pointer capacity, leaf linking in B+ trees for DBMS indexing.",
      },
      {
        title: "Heap (Max Heap, Min Heap & Heap Sort)",
        priority: "high",
        notesMd:
          "Ref: IT Topics PDF p.2 & BUET MSc. Building Max/Min Heap from an array (Heapify), insert/extract-max in $O(\\log n)$.",
      },
      {
        title: "Graph Representations, BFS, DFS, Bipartite & DAG",
        priority: "urgent",
        notesMd:
          "Ref: IT Topics PDF p.2. Adjacency matrix vs list, BFS/DFS traversal & applications, bipartite graph 2-coloring, Directed Acyclic Graph (DAG) properties.",
      },
    ],
  },

  // =========================================================================
  // 4. ALGORITHMS (Core Priority)
  // =========================================================================
  {
    title: "4. Algorithms",
    priority: "urgent",
    notesMd:
      "Core Priority (IT Topics PDF p.2). Essential for BUET MSc, DU MSc & Assistant Programmer.",
    children: [
      {
        title: "Recurrence Relations & Master Theorem",
        priority: "high",
        notesMd:
          "Ref: IT Topics PDF p.2. Solving $T(n) = aT(n/b) + f(n)$ via Master Theorem and substitution/recursion tree.",
      },
      {
        title: "Divide and Conquer",
        priority: "high",
        notesMd:
          "Ref: IT Topics PDF p.2. Merge Sort, Quick Sort, Binary Search, Strassen's matrix multiplication.",
      },
      {
        title: "Greedy Approach & Huffman Coding",
        priority: "high",
        notesMd:
          "Ref: IT Topics PDF p.2 & BUET MSc. Greedy choice property, bottlenecks of greedy algorithms, Huffman prefix-free tree & average code length.",
      },
      {
        title: "Dynamic Programming & Knapsack (0/1 vs Fractional)",
        priority: "urgent",
        notesMd:
          "Ref: IT Topics PDF p.2. Overlapping subproblems & optimal substructure; 0/1 Knapsack (DP) vs Fractional Knapsack (Greedy), LCS, Matrix Chain Multiplication.",
      },
      {
        title: "Minimum Spanning Tree (Kruskal's & Prim's)",
        priority: "urgent",
        notesMd:
          "Ref: IT Topics PDF p.2 & BUET MSc. Cut property, Kruskal with Disjoint Set Union (DSU), Prim with priority queue, edge-weight tracing.",
      },
      {
        title: "Shortest Path (Dijkstra, Bellman-Ford, Floyd-Warshall)",
        priority: "urgent",
        notesMd:
          "Ref: IT Topics PDF p.2 & BUET MSc. Single-source non-negative (Dijkstra), negative weights & cycle detection (Bellman-Ford), all-pairs $O(V^3)$ (Floyd-Warshall).",
      },
      {
        title: "Hashing & Collision Resolution",
        priority: "high",
        notesMd:
          "Ref: IT Topics PDF p.2 & BUET MSc. $O(1)$ average lookup, hash functions, chaining vs open addressing (linear/quadratic probing, double hashing).",
      },
      {
        title: "Topological Sort & Hamiltonian Cycle",
        priority: "medium",
        notesMd:
          "Ref: IT Topics PDF p.2. DAG topological ordering (Kahn's/DFS), Euler tour vs Hamiltonian cycle, TSP.",
      },
      {
        title: "P, NP, NP-Hard & NP-Complete",
        priority: "high",
        notesMd:
          "Ref: IT Topics PDF p.2. Polynomial-time reducibility, SAT, 3-SAT, Clique, Vertex Cover, TSP.",
      },
    ],
  },

  // =========================================================================
  // 5. DATABASE MANAGEMENT SYSTEMS (DBMS - Core Priority)
  // =========================================================================
  {
    title: "5. Database Management Systems (DBMS)",
    priority: "urgent",
    notesMd:
      "Core Priority (IT Topics PDF p.3). Top-weighted subject across Petrobangla, BPSC AP, DU MSc & BUET MSc.",
    children: [
      {
        title: "Database vs File System & Generalization/Specialization",
        priority: "medium",
        notesMd:
          "Ref: IT Topics PDF p.3 Written Qs: Advantage of database over file system; Generalization (bottom-up) vs Specialization (top-down).",
      },
      {
        title: "Keys & Integrity Constraints",
        priority: "urgent",
        notesMd:
          "Ref: IT Topics PDF p.3. Super, Candidate, Primary, Alternate, Foreign, Composite keys; entity & referential integrity.",
      },
      {
        title: "ER Diagram (Association, Aggregation, Composition)",
        priority: "urgent",
        notesMd:
          "Ref: IT Topics PDF p.3 (Handwritten bracket: Association, Aggregation, Composition). Cardinality ratios, weak entity sets, converting ER to relational tables.",
      },
      {
        title: "Normalization (1NF, 2NF, 3NF, BCNF)",
        priority: "urgent",
        notesMd:
          "Ref: IT Topics PDF p.3. Functional dependencies, partial/transitive dependency removal, lossless join & dependency preservation.",
      },
      {
        title: "Relational Algebra",
        priority: "urgent",
        notesMd:
          "Ref: IT Topics PDF p.3 & BUET MSc. Selection ($\\sigma$), Projection ($\\pi$), Union, Set Difference, Cartesian Product, Natural Join, Division.",
      },
      {
        title: "SQL Queries, Joins & DDL/DML",
        priority: "urgent",
        notesMd:
          "Ref: IT Topics PDF p.3 & BUET MSc. `SELECT`, `GROUP BY`, `HAVING`, subqueries, `INNER/LEFT/CROSS` joins (Cartesian product tuple count), DDL constraints.",
      },
      {
        title: "Truncate vs Delete vs Drop",
        priority: "high",
        notesMd:
          "Ref: IT Topics PDF p.3 Written Q: DDL vs DML, rollback capability, `WHERE` clause support, identity/space reset.",
      },
      {
        title: "RAID & ACID Properties (Transactions & Concurrency)",
        priority: "high",
        notesMd:
          "Ref: IT Topics PDF p.3 & BUET MSc. RAID 0/1/5/6/10 effective capacity math; Atomicity, Consistency, Isolation, Durability; serializability & 2PL.",
      },
      {
        title: "View, Cursor & Trigger",
        priority: "medium",
        notesMd:
          "Ref: IT Topics PDF p.3. Virtual tables (View), row-by-row processing (Cursor), event-driven `BEFORE/AFTER` Triggers.",
      },
    ],
  },

  // =========================================================================
  // 6. COMPUTER NETWORKS (Core Priority)
  // =========================================================================
  {
    title: "6. Computer Networks",
    priority: "urgent",
    notesMd:
      "Core Priority (IT Topics PDF p.4). Subnetting, VLSM, NAT/PAT, OSI/TCP-IP and protocols appear in almost every IT exam.",
    children: [
      {
        title: "OSI & TCP/IP Reference Models",
        priority: "urgent",
        notesMd:
          "Ref: IT Topics PDF p.4. All 7 OSI layers vs 4/5 TCP/IP layers, PDU names (Frame, Packet, Segment), layer-wise protocols & devices.",
      },
      {
        title: "Network Devices (Hub, Switch, Router, Repeater, Gateway)",
        priority: "high",
        notesMd:
          "Ref: IT Topics PDF p.4. Collision domain vs broadcast domain for Repeater/Hub (L1), Bridge/Switch (L2), Router (L3), Gateway (L7).",
      },
      {
        title: "IPv4 vs IPv6 & Loopback / Special Addresses",
        priority: "high",
        notesMd:
          "Ref: IT Topics PDF p.4. IPv4 classes (A–E), private IP ranges, loopback (`127.0.0.1` / `::1`), APIPA, IPv6 128-bit structure.",
      },
      {
        title: "Subnetting, VLSM & IP Assignment",
        priority: "urgent",
        notesMd:
          "Ref: IT Topics PDF p.4 & BUET MSc. CIDR notation, usable hosts ($2^h - 2$), network/broadcast address, VLSM design & assigning IPs to topology diagrams.",
      },
      {
        title: "Routing Algorithms & Longest Prefix Match",
        priority: "high",
        notesMd:
          "Ref: IT Topics PDF p.4. Distance Vector (RIP/Bellman-Ford) vs Link State (OSPF/Dijkstra), BGP, Longest Prefix Match in routing tables.",
      },
      {
        title: "Flow Control (Stop-and-Wait, Go-Back-N, Selective Repeat)",
        priority: "high",
        notesMd:
          "Ref: IT Topics PDF p.4. Sliding window sizes, efficiency/utilization math, sequence number space.",
      },
      {
        title: "Error Detection & Control (CRC, Checksum, Parity)",
        priority: "high",
        notesMd:
          "Ref: IT Topics PDF p.4. CRC polynomial division, Internet Checksum, Hamming distance.",
      },
      {
        title: "Multiple Access Protocols (ALOHA, CSMA/CD, CSMA/CA)",
        priority: "medium",
        notesMd:
          "Ref: IT Topics PDF p.4. Pure vs Slotted ALOHA efficiency, Ethernet CSMA/CD vs Wi-Fi CSMA/CA.",
      },
      {
        title: "TCP vs UDP, Sockets & Congestion Control",
        priority: "high",
        notesMd:
          "BPSC AP & BUET MSc: 3-way handshake, TCP flow/congestion control (AIMD, Slow Start), UDP header & use cases, sockets.",
      },
      {
        title: "Application & Utility Protocols (DNS, DHCP, NAT, PAT, ARP, ICMP, HTTP, SMTP, FTP)",
        priority: "urgent",
        notesMd:
          "Ref: IT Topics PDF p.4, BUET MSc & BPSC AP. Port numbers, ARP/RARP, DHCP DORA, NAT vs PAT (BUET MSc favorite), ICMP ping/traceroute, Firewall & VPN.",
      },
    ],
  },

  // =========================================================================
  // 7. OPERATING SYSTEMS & LINUX (Core Priority)
  // =========================================================================
  {
    title: "7. Operating Systems & Linux",
    priority: "urgent",
    notesMd:
      "Core Priority (IT Topics PDF pp.5–6). Memory management math, CPU scheduling, Deadlock, and Linux commands are top exam staples.",
    children: [
      {
        title: "Process & Process State Diagram",
        priority: "high",
        notesMd:
          "Ref: IT Topics PDF p.5 & DU MSc. New, Ready, Running, Waiting/Blocked, Terminated transitions; PCB contents.",
      },
      {
        title: "Thread vs Program vs Process & IPC",
        priority: "high",
        notesMd:
          "Ref: IT Topics PDF p.5. User vs kernel threads, shared address space vs separate PCB, Inter-Process Communication (pipes, shared memory, message passing).",
      },
      {
        title: "Types of OS & Multitasking vs Multithreading vs Multiprocessing",
        priority: "high",
        notesMd:
          "Ref: IT Topics PDF p.5. Batch, Multiprogramming, Multiprocessing, Multitasking, Distributed, Clustered OS comparisons.",
      },
      {
        title: "CPU Scheduling Algorithms",
        priority: "urgent",
        notesMd:
          "Ref: IT Topics PDF p.6. FCFS, SJF, SRTF, Round Robin, Priority Scheduling; turnaround time, waiting time & Gantt chart math.",
      },
      {
        title: "Deadlock & Banker's Algorithm",
        priority: "urgent",
        notesMd:
          "Ref: IT Topics PDF p.6 & BUET MSc. 4 Coffman conditions, Resource Allocation Graph, Banker's safe-sequence math.",
      },
      {
        title: "Semaphores & Process Synchronization",
        priority: "high",
        notesMd:
          "Ref: IT Topics PDF p.6. Wait/Signal (`P`/`V`), binary vs counting semaphores, Producer-Consumer, Dining Philosophers, Readers-Writers.",
      },
      {
        title: "Memory Allocation (First Fit, Best Fit, Worst Fit)",
        priority: "high",
        notesMd:
          "Ref: IT Topics PDF p.6. Internal vs external fragmentation, partitioning placement math.",
      },
      {
        title: "Paging, Segmentation & Virtual Memory Math",
        priority: "urgent",
        notesMd:
          "Ref: IT Topics PDF p.6 & BUET MSc. Logical-to-physical address translation, page table size, TLB effective access time (EAT), thrashing.",
      },
      {
        title: "Page Replacement Algorithms (FIFO, LRU, Optimal)",
        priority: "urgent",
        notesMd:
          "Ref: IT Topics PDF p.6 & BUET MSc. Page fault counting on reference strings, Belady's anomaly in FIFO.",
      },
      {
        title: "Disk Architecture & Scheduling Math (HDD)",
        priority: "high",
        notesMd:
          "Ref: IT Topics PDF p.6. Seek time, rotational latency, transfer time; FCFS, SSTF, SCAN, C-SCAN head movement math.",
      },
      {
        title: "File Systems (FAT, NTFS, ext4) & Windows vs UNIX",
        priority: "medium",
        notesMd:
          "Ref: IT Topics PDF p.6 & BPSC AP. FAT32 vs NTFS limits/features, UNIX inode structure.",
      },
      {
        title: "Linux Administration & Essential Commands",
        priority: "urgent",
        notesMd:
          "Ref: IT Topics PDF p.6 (Red-box core) & BPSC AP (10% weightage). `chmod`, `chown`, `grep`, `awk`, `sed`, `ps`, `kill`, `top`, `df`, `du`, `find`, `ssh`, `tar`, pipe/redirection.",
      },
    ],
  },

  // =========================================================================
  // 8. COMPUTER & NETWORK SECURITY (Core Priority)
  // =========================================================================
  {
    title: "8. Computer & Network Security",
    priority: "urgent",
    notesMd:
      "Core Priority (IT Topics PDF p.6). Includes handwritten Neso Academy reference for cryptography.",
    children: [
      {
        title: "CIA Triad & All Kinds of Attacks",
        priority: "urgent",
        notesMd:
          "Ref: IT Topics PDF p.6. Confidentiality, Integrity, Availability; Passive vs Active attacks, DoS/DDoS, Phishing, SQLi, XSS, CSRF, MITM, Replay.",
      },
      {
        title: "Authentication, 2FA & HTTP GET vs POST Security",
        priority: "high",
        notesMd:
          "Ref: IT Topics PDF p.6 & BPSC AP (2026). Strong authentication (2FA/MFA), GET vs POST parameter exposure, HTTPS/TLS.",
      },
      {
        title: "Classical & Symmetric Cryptography (Caesar, DES, AES)",
        priority: "high",
        notesMd:
          "Ref: IT Topics PDF p.6 (Handwritten cue: Neso Academy). Caesar cipher shift math, block sizes & key lengths of DES (56-bit) and AES (128/192/256-bit).",
      },
      {
        title: "Asymmetric Cryptography (RSA & Diffie-Hellman)",
        priority: "high",
        notesMd:
          "Ref: IT Topics PDF p.6 (Handwritten cue: Neso Academy). Public/private key math ($p, q, n, \\phi(n), e, d$), compress-before-encrypt vs encrypt-after-compress (BUET MSc).",
      },
      {
        title: "Digital Signature & Hash Functions",
        priority: "high",
        notesMd:
          "Ref: IT Topics PDF p.6. SHA-256/MD5 properties (preimage, collision resistance), signing with sender private key for authenticity & non-repudiation.",
      },
      {
        title: "Blockchain Fundamentals",
        priority: "medium",
        notesMd:
          "Ref: IT Topics PDF p.6. Distributed ledger, Merkle tree, consensus (PoW/PoS), immutability.",
      },
    ],
  },

  // =========================================================================
  // 9. DATA COMMUNICATION & TELECOM (Core Priority)
  // =========================================================================
  {
    title: "9. Data Communication & Telecom",
    priority: "high",
    notesMd:
      "Core Priority (IT Topics PDF p.3 & p.8). Math-heavy section in Govt IT & Telecom exams.",
    children: [
      {
        title: "Transmission Modes, Media & Topologies",
        priority: "high",
        notesMd:
          "Ref: IT Topics PDF p.3 & BUET MSc. Simplex/Half/Full Duplex, Twisted Pair/Coax/Fiber, Mesh cable count $n(n-1)/2$ & ports $(n-1)$.",
      },
      {
        title: "Noise & Channel Capacity Math (Nyquist & Shannon)",
        priority: "urgent",
        notesMd:
          "Ref: IT Topics PDF p.3. Nyquist $C = 2B \\log_2 L$, Shannon $C = B \\log_2(1 + SNR)$, dB conversion.",
      },
      {
        title: "Line Coding & Analog-to-Digital Conversion (ADC)",
        priority: "high",
        notesMd:
          "Ref: IT Topics PDF p.3 (Handwritten cue: 'Same type' for ADC). NRZ, Manchester, Differential Manchester, AMI, sampling theorem.",
      },
      {
        title: "PCM & Delta Modulation (DM) Math",
        priority: "high",
        notesMd:
          "Ref: IT Topics PDF p.3. Sampling rate ($\\ge 2f_{max}$), quantization levels, bit rate $n \\cdot f_s$, SNR in PCM/DM.",
      },
      {
        title: "Modulation Math (AM, FM & Digital Modulation)",
        priority: "high",
        notesMd:
          "Ref: IT Topics PDF p.3. Amplitude/Frequency modulation index, bandwidth, power math; ASK, FSK, PSK, QAM.",
      },
      {
        title: "Multiplexing Math & Multiple Access (FDMA, TDMA, CDMA)",
        priority: "high",
        notesMd:
          "Ref: IT Topics PDF p.3. FDM/TDM/WDM frame rate & bit rate math; FDMA vs TDMA vs CDMA comparison & Walsh codes.",
      },
      {
        title: "Optical Fiber, Antenna Math & Cellular (2G, 3G, 4G, 5G)",
        priority: "medium",
        notesMd:
          "Ref: IT Topics PDF p.3 & p.8. Numerical aperture, Snell's law, antenna wavelength/gain math, GSM/CDMA/UMTS/LTE evolution.",
      },
    ],
  },

  // =========================================================================
  // 10. MICROPROCESSOR & COMPUTER ARCHITECTURE
  // =========================================================================
  {
    title: "10. Microprocessor & Computer Architecture",
    priority: "high",
    notesMd:
      "Ref: IT Topics PDF pp.4–5. High-yield in BUET MSc & DU MSc (Cache, Pipelining, 8086, Hazards).",
    children: [
      {
        title: "Memory Hierarchy & Cache Mapping / Write Policies",
        priority: "urgent",
        notesMd:
          "Ref: IT Topics PDF p.4 & BUET MSc. Register -> L1/L2/L3 Cache -> RAM -> Disk; Direct/Associative/Set-Associative mapping, Write-Through vs Write-Back.",
      },
      {
        title: "Von Neumann vs Harvard & RISC vs CISC",
        priority: "high",
        notesMd:
          "Ref: IT Topics PDF p.4. Bottleneck & bus differences; RISC fixed-length load-store vs CISC variable-length instructions.",
      },
      {
        title: "8086 Architecture (EU, BIU, ALU) & Addressing Modes",
        priority: "urgent",
        notesMd:
          "Ref: IT Topics PDF pp.4–5 (Handwritten cue: '8086 Architecture থেকে EU, BIU, ALU ইত্যাদি চিহ্নিত করা'). 20-bit physical address calculation, segment registers, addressing modes.",
      },
      {
        title: "Microprocessor vs Microcontroller",
        priority: "high",
        notesMd:
          "Ref: IT Topics PDF p.5 & BUET MSc. External vs on-chip RAM/ROM/I/O, power/cost/use-case comparison.",
      },
      {
        title: "Pipelining, Data Path & Pipeline Hazards",
        priority: "urgent",
        notesMd:
          "Ref: IT Topics PDF p.5 & BUET MSc. Structural, Data (RAW/WAR/WAW) & Control/Branch hazards; forwarding, stalls, branch prediction, superscalar processors.",
      },
      {
        title: "CPU Time, Performance & Organization Math",
        priority: "high",
        notesMd:
          "Ref: IT Topics PDF p.5. $CPU\\text{ Time} = IC \\times CPI \\times \\text{Clock Cycle Time}$, Amdahl's Law speedup.",
      },
      {
        title: "2's Complement Overflow & Computer Arithmetic",
        priority: "high",
        notesMd:
          "DU MSc & BUET MSc: 4-bit/8-bit signed 2's complement overflow/underflow detection, restoring/non-restoring division.",
      },
    ],
  },

  // =========================================================================
  // 11. SOFTWARE ENGINEERING & SYSTEM DESIGN
  // =========================================================================
  {
    title: "11. Software Engineering & System Design",
    priority: "high",
    notesMd:
      "Ref: IT Topics PDF p.7. Key written & MCQ questions in BUET MSc & Govt IT.",
    children: [
      {
        title: "SDLC & Process Models (Waterfall, Agile, Spiral)",
        priority: "high",
        notesMd:
          "Ref: IT Topics PDF p.7 & BUET MSc. Phases of SDLC, Waterfall pros/cons, Agile/Scrum, Incremental vs Spiral.",
      },
      {
        title: "Requirement Analysis & Data Flow Diagram (DFD)",
        priority: "high",
        notesMd:
          "Ref: IT Topics PDF p.7. Functional vs non-functional requirements, Context/Level-0/Level-1 DFD.",
      },
      {
        title: "UML Diagrams (Class & Use Case Diagrams)",
        priority: "high",
        notesMd:
          "Ref: IT Topics PDF p.7 & BUET MSc. Use Case actors/include/extend (e.g., e-commerce), Class diagram relationships (Association, Aggregation, Composition).",
      },
      {
        title: "Design Patterns (Factory, Singleton, Observer)",
        priority: "high",
        notesMd:
          "Ref: IT Topics PDF p.7 & BUET MSc. Creational (Singleton, Factory), Structural (Adapter, Decorator), Behavioral (Observer, Strategy).",
      },
      {
        title: "Software Testing Methods & Validation vs Verification",
        priority: "urgent",
        notesMd:
          "Ref: IT Topics PDF p.7. Unit, Integration, System, Regression, Black-box (boundary value/loop testing) vs White-box; Validation ('right product') vs Verification ('product right').",
      },
    ],
  },

  // =========================================================================
  // 12. DIGITAL LOGIC DESIGN (DLD & DSD)
  // =========================================================================
  {
    title: "12. Digital Logic Design (DLD & DSD)",
    priority: "high",
    notesMd:
      "Ref: IT Topics PDF p.7 & p.8. Classic BUET MSc & Assistant Engineer/Programmer hardware questions.",
    children: [
      {
        title: "Boolean Algebra, Logic Gates & K-Map (with Don't Care)",
        priority: "urgent",
        notesMd:
          "Ref: IT Topics PDF p.7 & BUET MSc. De Morgan's laws, SOP/POS, 3/4-variable K-Map minimization with Don't Care (`X`) conditions, Universal gates (NAND/NOR).",
      },
      {
        title: "Combinational Circuits (Adder, BCD Adder, Mux)",
        priority: "high",
        notesMd:
          "Ref: IT Topics PDF p.7. Half/Full Adder, 4-bit BCD Adder (+6 correction), Multiplexer ($2^n:1$) & Demultiplexer.",
      },
      {
        title: "Decoder, Encoder & 7-Segment Display",
        priority: "medium",
        notesMd:
          "Ref: IT Topics PDF p.7. $n:2^n$ Decoder, Priority Encoder, BCD-to-7-Segment decoder logic.",
      },
      {
        title: "Flip-Flops & Clock Division",
        priority: "high",
        notesMd:
          "Ref: IT Topics PDF p.7 & BUET MSc. SR, JK, D, T flip-flops, excitation tables, dividing 100 MHz clock to 50/25 MHz using D flip-flops.",
      },
      {
        title: "Registers, Counters, ROM & PLA",
        priority: "medium",
        notesMd:
          "Ref: IT Topics PDF p.7. Shift registers, Synchronous vs Ripple counters, PROM/EPROM, PLA vs PAL.",
      },
      {
        title: "MOSFET / CMOS & Logic Families",
        priority: "low",
        notesMd:
          "Ref: IT Topics PDF p.8. CMOS inverter/gates, TTL vs CMOS power & speed.",
      },
    ],
  },

  // =========================================================================
  // 13. COMPILER & THEORY OF COMPUTATION (TOC)
  // =========================================================================
  {
    title: "13. Compiler & Theory of Computation (TOC)",
    priority: "high",
    notesMd:
      "Ref: IT Topics PDF p.7. Heavily tested in BUET MSc & DU MSc.",
    children: [
      {
        title: "Regular Expressions & Language Theory",
        priority: "high",
        notesMd:
          "Ref: IT Topics PDF p.7 & BUET MSc. Regex for identifiers (`L(L|D)*`), binary strings ending/containing patterns.",
      },
      {
        title: "DFA, NFA & NFA-to-DFA Conversion",
        priority: "urgent",
        notesMd:
          "Ref: IT Topics PDF p.7, DU MSc & BUET MSc. Designing DFA/NFA, subset construction for NFA-to-DFA, minimal DFA.",
      },
      {
        title: "Context-Free Grammar (CFG) & Palindromes",
        priority: "high",
        notesMd:
          "Ref: IT Topics PDF p.7 & BUET MSc. Writing CFG (e.g., even-length palindromes), ambiguity, eliminating left recursion & epsilon productions.",
      },
      {
        title: "Parsing, Intermediate Code & Turing Machine",
        priority: "medium",
        notesMd:
          "BUET MSc & DU MSc: LL(1)/LR/SLR/LALR parser states, Three-Address Code (TAC), Turing Machine model & decidability.",
      },
    ],
  },

  // =========================================================================
  // 14. DISCRETE MATH & EXAM PROBABILITY
  // =========================================================================
  {
    title: "14. Discrete Math & Exam Probability",
    priority: "high",
    notesMd:
      "Ref: IT Topics PDF p.8 + DU MSc / BUET MSc discrete & probability staples.",
    children: [
      {
        title: "Propositional & Predicate Logic",
        priority: "high",
        notesMd:
          "Ref: IT Topics PDF p.8. Truth tables, quantifiers ($\\forall, \\exists$), translating English statements to logic.",
      },
      {
        title: "Tautology, Contradiction, Contrapositive, Converse & Inverse",
        priority: "high",
        notesMd:
          "Ref: IT Topics PDF p.8 & DU MSc. Logical equivalence $p \\to q \\equiv \\neg q \\to \\neg p$ (contrapositive).",
      },
      {
        title: "Mathematical Induction & Pigeonhole Principle",
        priority: "high",
        notesMd:
          "Ref: IT Topics PDF p.8 & BUET MSc. Base/inductive step proofs, Pigeonhole principle & inclusion-exclusion (divisibility counting).",
      },
      {
        title: "Modular Congruence & Number Theory",
        priority: "medium",
        notesMd:
          "DU MSc: Solving $ax \\equiv b \\pmod{m}$, GCD/LCM, Fermat's Little Theorem.",
      },
      {
        title: "Probability, Bayes' Theorem & Combinatorics",
        priority: "high",
        notesMd:
          "DU MSc: Conditional probability, Bayes' Theorem, Bayesian Network marginal probability, Binomial distribution $nC_k p^k (1-p)^{n-k}$, Mean/Variance/SD.",
      },
    ],
  },

  // =========================================================================
  // 15. ARTIFICIAL INTELLIGENCE & MACHINE LEARNING
  // =========================================================================
  {
    title: "15. Artificial Intelligence & Machine Learning",
    priority: "medium",
    notesMd:
      "Ref: IT Topics PDF p.8. Covers agents, ML/DL fundamentals, neural nets, and optimization algorithms.",
    children: [
      {
        title: "Intelligent Agents & PEAS Framework",
        priority: "medium",
        notesMd:
          "Ref: IT Topics PDF p.8 (Handwritten cue: PEAS — Performance, Environment, Actuators, Sensors). Simple reflex, model-based, goal-based, utility-based & learning agents.",
      },
      {
        title: "ML vs DL & Learning Types (Supervised, Unsupervised, Reinforcement)",
        priority: "medium",
        notesMd:
          "Ref: IT Topics PDF p.8. Regression/Classification vs Clustering/Dimensionality Reduction vs RL (reward/policy).",
      },
      {
        title: "Neural Networks (ANN, RNN, CNN)",
        priority: "medium",
        notesMd:
          "Ref: IT Topics PDF p.8. Perceptron, backpropagation, activation functions, CNN for spatial/image data, RNN/LSTM for sequential data.",
      },
      {
        title: "Optimization Algorithms (Gradient Descent, GA, PSO, ACO)",
        priority: "medium",
        notesMd:
          "Ref: IT Topics PDF p.8. Gradient Descent (batch/SGD/Adam), Genetic Algorithm (selection/crossover/mutation), Particle Swarm & Ant Colony Optimization.",
      },
    ],
  },

  // =========================================================================
  // 16. COMPUTER FUNDAMENTALS & CLOUD INFRASTRUCTURE
  // =========================================================================
  {
    title: "16. Computer Fundamentals & Cloud Infra",
    priority: "medium",
    notesMd:
      "Ref: IT Topics PDF p.1 & p.8 + Assistant Programmer general IT awareness.",
    children: [
      {
        title: "Computer Memory Systems & Number Systems",
        priority: "high",
        notesMd:
          "Ref: IT Topics PDF p.1. Primary (SRAM/DRAM/ROM/PROM/EEPROM), Secondary, Cache, Virtual memory, Binary/Octal/Hex conversions & ASCII/Unicode.",
      },
      {
        title: "Cloud Computing (IaaS, PaaS, SaaS) & Virtualization",
        priority: "medium",
        notesMd:
          "Ref: IT Topics PDF p.8. Public/Private/Hybrid cloud, Type-1 vs Type-2 Hypervisors, Containers vs VMs.",
      },
      {
        title: "Data Center, Server & Client-Server Architecture",
        priority: "medium",
        notesMd:
          "Ref: IT Topics PDF p.8 & BPSC AP. Tiered data centers, web/app/DB servers, load balancing, distributed client-server model.",
      },
    ],
  },
];
