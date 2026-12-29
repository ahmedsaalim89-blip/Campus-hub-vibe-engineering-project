-- CampusHub — Idempotent Demo Seed Data (SQL Editor version)
-- Safe to run multiple times without creating duplicate rows.
-- Due dates are calculated relative to now() so upcoming 3-day schedules always look realistic.

insert into public.courses (id, name, code, description, instructor, semester, color)
values
  (
    '11111111-1111-4111-8111-111111111101',
    'Operating Systems',
    'CS-301',
    'Processes, threads, CPU scheduling, synchronization, deadlocks, memory management, and file systems.',
    'Dr. Ayesha Siddiqui',
    'Fall 2026',
    '#4f46e5'
  ),
  (
    '11111111-1111-4111-8111-111111111102',
    'Database Systems',
    'CS-302',
    'Relational model, SQL optimization, normalization, indexing, transactions, and concurrency control.',
    'Prof. Bilal Ahmed',
    'Fall 2026',
    '#0d9488'
  ),
  (
    '11111111-1111-4111-8111-111111111103',
    'Computer Networks',
    'CS-304',
    'OSI & TCP/IP stack, subnetting, routing algorithms, HTTP/DNS, and congestion control.',
    'Ms. Sana Tariq',
    'Fall 2026',
    '#d97706'
  )
on conflict (id) do nothing;

insert into public.assignments (id, course_id, title, description, due_date, status, priority)
values
  (
    '22222222-2222-4222-8222-222222222201',
    '11111111-1111-4111-8111-111111111101',
    'CPU Scheduling Simulation Report',
    'Compare FCFS, SJF, Priority, and Round Robin (quantum = 4ms). Calculate average waiting time and turnaround time for the given 5 processes.',
    now() + interval '1 day' + interval '4 hours',
    'In Progress',
    'High'
  ),
  (
    '22222222-2222-4222-8222-222222222202',
    '11111111-1111-4111-8111-111111111102',
    'Normalization Lab (1NF to BCNF)',
    'Decompose the University Enrollment table into BCNF. Show functional dependencies and verify lossless-join decomposition.',
    now() + interval '2 days' + interval '2 hours',
    'Pending',
    'High'
  ),
  (
    '22222222-2222-4222-8222-222222222203',
    '11111111-1111-4111-8111-111111111103',
    'VLSM Subnetting Worksheet',
    'Divide 192.168.40.0/24 across 4 departments with 60, 28, 12, and 6 hosts. Include network ID, broadcast, and usable host range.',
    now() + interval '2 days' + interval '9 hours',
    'Pending',
    'Medium'
  ),
  (
    '22222222-2222-4222-8222-222222222204',
    '11111111-1111-4111-8111-111111111101',
    'Banker''s Algorithm Practice Problems',
    'Solve 3 deadlock avoidance scenarios and determine safe sequences using Need = Max - Allocation.',
    now() - interval '1 day',
    'Pending',
    'High'
  ),
  (
    '22222222-2222-4222-8222-222222222205',
    '11111111-1111-4111-8111-111111111102',
    'ER Diagram for Library Portal',
    'Draft entities, cardinality ratios, and participation constraints in draw.io and export PDF.',
    now() - interval '3 days',
    'Done',
    'Low'
  ),
  (
    '22222222-2222-4222-8222-222222222206',
    '11111111-1111-4111-8111-111111111103',
    'Wireshark TCP 3-Way Handshake Capture',
    'Capture SYN, SYN-ACK, ACK packets and annotate sequence and acknowledgment numbers.',
    now() + interval '6 days',
    'In Progress',
    'Medium'
  )
on conflict (id) do nothing;

insert into public.notes (id, course_id, title, content)
values
  (
    '33333333-3333-4333-8333-333333333301',
    '11111111-1111-4111-8111-111111111101',
    'Processes, Threads & CPU Scheduling',
    E'## Process vs Thread\n- A **process** is a program in execution with its own address space (text, data, heap, stack), PCB, and open files.\n- A **thread** is the smallest unit of CPU execution inside a process; threads share code, data, and heap but each has its own **registers, program counter, and stack**.\n- Context switching between threads is faster than between processes because address space (page table/TLB) does not need to be replaced.\n\n## Process States\n1. **New** — being created\n2. **Ready** — waiting in ready queue for CPU\n3. **Running** — instructions executing on CPU\n4. **Waiting (Blocked)** — waiting for I/O or event\n5. **Terminated** — finished execution\n\n## CPU Scheduling Algorithms\n- **FCFS (First-Come First-Served):** Non-preemptive; simple FIFO queue, suffers from the **convoy effect**.\n- **SJF (Shortest Job First):** Optimal for minimum average waiting time; can be preemptive (SRTF). Risk of **starvation** for long jobs.\n- **Priority Scheduling:** Runs highest priority process first; starvation solved using **aging**.\n- **Round Robin (RR):** Preemptive with fixed time quantum `q`. Best for time-sharing response time. Too small `q` causes high context-switch overhead; too large `q` behaves like FCFS.\n\n## Formulas\n- Turnaround Time = Completion Time - Arrival Time\n- Waiting Time = Turnaround Time - Burst Time\n- Response Time = First CPU Allocation Time - Arrival Time'
  ),
  (
    '33333333-3333-4333-8333-333333333302',
    '11111111-1111-4111-8111-111111111101',
    'Deadlocks & Memory Management',
    E'## Four Coffman Conditions for Deadlock\nDeadlock can occur only if **all four** hold simultaneously:\n1. **Mutual Exclusion** — at least one resource is non-shareable.\n2. **Hold and Wait** — process holds a resource while waiting for another.\n3. **No Preemption** — resources cannot be forcibly taken away.\n4. **Circular Wait** — closed chain of processes waiting on each other.\n\n## Handling Deadlocks\n- **Prevention:** Break at least one Coffman condition (e.g., global resource ordering breaks circular wait).\n- **Avoidance:** **Banker''s Algorithm** checks if granting a request leaves the system in a **safe state**. `Need = Max - Allocation`.\n- **Detection & Recovery:** Resource Allocation Graph (for single instance) or Banker-style algorithm (multiple instances), then terminate process or preempt resources.\n\n## Paging & Virtual Memory\n- Logical memory divided into **pages**; physical memory divided into **frames** of the same size.\n- Eliminates **external fragmentation**, though small **internal fragmentation** can occur on the last page.\n- **TLB (Translation Lookaside Buffer):** High-speed associative cache storing recent page-to-frame translations.\n- **Thrashing:** Occurs when a process spends more time swapping/paging than executing CPU instructions (insufficient frames for its working set).\n- **Page Replacement:** FIFO (can suffer **Belady''s anomaly**), Optimal (theoretical best), LRU (no Belady''s anomaly).'
  ),
  (
    '33333333-3333-4333-8333-333333333303',
    '11111111-1111-4111-8111-111111111102',
    'Normalization & Functional Dependencies',
    E'## Normal Forms\n- **1NF:** Atomic (indivisible) attribute values; no repeating groups or nested arrays.\n- **2NF:** In 1NF + no **partial dependency** (no non-prime attribute depends on only part of a composite candidate key).\n- **3NF:** In 2NF + no **transitive dependency** (for every FD `X -> Y`, either `X` is a superkey or `Y` is a prime attribute).\n- **BCNF:** Stricter than 3NF; for every non-trivial FD `X -> Y`, `X` **must** be a superkey.\n\n## ACID Properties of Transactions\n- **Atomicity:** All operations succeed or none take effect (undo logs).\n- **Consistency:** Moves database from one valid state to another.\n- **Isolation:** Concurrent transactions execute as if serialized.\n- **Durability:** Committed changes survive crashes (WAL / redo logs).\n\n## Concurrency Issues\n- **Dirty Read:** Reading uncommitted changes of another transaction.\n- **Non-Repeatable Read:** Same row returns different values on re-read.\n- **Phantom Read:** Re-running a range query returns newly inserted rows.'
  ),
  (
    '33333333-3333-4333-8333-333333333304',
    '11111111-1111-4111-8111-111111111103',
    'OSI Model, TCP vs UDP & Subnetting',
    E'## TCP vs UDP\n- **TCP:** Connection-oriented (3-way handshake: SYN, SYN-ACK, ACK), reliable ordered delivery, flow control, congestion control, higher header overhead (20 bytes).\n- **UDP:** Connectionless, best-effort delivery, no ordering or retransmission, low overhead (8 bytes) — ideal for DNS, VoIP, gaming, live video.\n\n## OSI 7 Layers (Top to Bottom)\n7. Application (HTTP, DNS, SMTP)\n6. Presentation (TLS/SSL, encoding, compression)\n5. Session (dialog management)\n4. Transport (TCP, UDP, ports)\n3. Network (IP, ICMP, routers)\n2. Data Link (Ethernet, MAC, switches)\n1. Physical (cables, signals, bits)\n\n## Quick Subnetting Formula\n- Usable hosts = `2^(host_bits) - 2` (subtract network ID and broadcast address).\n- `/24` = 254 usable hosts (255.255.255.0)\n- `/26` = 62 usable hosts (255.255.255.192)\n- `/27` = 30 usable hosts (255.255.255.224)\n- `/28` = 14 usable hosts (255.255.255.240)'
  )
on conflict (id) do nothing;
