import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "..", ".env.local") });
dotenv.config({ path: path.resolve(__dirname, "..", ".env") });

const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey =
  process.env.SUPABASE_SECRET_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error(
    "Missing Supabase credentials. Set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY (or SUPABASE_SECRET_KEY) in .env.local."
  );
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function hoursFromNow(hours) {
  return new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
}

const courses = [
  {
    id: "11111111-1111-4111-8111-111111111101",
    name: "Operating Systems",
    code: "CS-301",
    description:
      "Processes, threads, CPU scheduling, synchronization, deadlocks, memory management, and file systems.",
    instructor: "Dr. Ayesha Siddiqui",
    semester: "Fall 2026",
    color: "#4f46e5",
  },
  {
    id: "11111111-1111-4111-8111-111111111102",
    name: "Database Systems",
    code: "CS-302",
    description:
      "Relational model, SQL optimization, normalization, indexing, transactions, and concurrency control.",
    instructor: "Prof. Bilal Ahmed",
    semester: "Fall 2026",
    color: "#0d9488",
  },
  {
    id: "11111111-1111-4111-8111-111111111103",
    name: "Computer Networks",
    code: "CS-304",
    description:
      "OSI & TCP/IP stack, subnetting, routing algorithms, HTTP/DNS, and congestion control.",
    instructor: "Ms. Sana Tariq",
    semester: "Fall 2026",
    color: "#d97706",
  },
];

const assignments = [
  {
    id: "22222222-2222-4222-8222-222222222201",
    course_id: "11111111-1111-4111-8111-111111111101",
    title: "CPU Scheduling Simulation Report",
    description:
      "Compare FCFS, SJF, Priority, and Round Robin (quantum = 4ms). Calculate average waiting time and turnaround time for the given 5 processes.",
    due_date: hoursFromNow(28),
    status: "In Progress",
    priority: "High",
  },
  {
    id: "22222222-2222-4222-8222-222222222202",
    course_id: "11111111-1111-4111-8111-111111111102",
    title: "Normalization Lab (1NF to BCNF)",
    description:
      "Decompose the University Enrollment table into BCNF. Show functional dependencies and verify lossless-join decomposition.",
    due_date: hoursFromNow(50),
    status: "Pending",
    priority: "High",
  },
  {
    id: "22222222-2222-4222-8222-222222222203",
    course_id: "11111111-1111-4111-8111-111111111103",
    title: "VLSM Subnetting Worksheet",
    description:
      "Divide 192.168.40.0/24 across 4 departments with 60, 28, 12, and 6 hosts. Include network ID, broadcast, and usable host range.",
    due_date: hoursFromNow(57),
    status: "Pending",
    priority: "Medium",
  },
  {
    id: "22222222-2222-4222-8222-222222222204",
    course_id: "11111111-1111-4111-8111-111111111101",
    title: "Banker's Algorithm Practice Problems",
    description:
      "Solve 3 deadlock avoidance scenarios and determine safe sequences using Need = Max - Allocation.",
    due_date: hoursFromNow(-24),
    status: "Pending",
    priority: "High",
  },
  {
    id: "22222222-2222-4222-8222-222222222205",
    course_id: "11111111-1111-4111-8111-111111111102",
    title: "ER Diagram for Library Portal",
    description:
      "Draft entities, cardinality ratios, and participation constraints in draw.io and export PDF.",
    due_date: hoursFromNow(-72),
    status: "Done",
    priority: "Low",
  },
  {
    id: "22222222-2222-4222-8222-222222222206",
    course_id: "11111111-1111-4111-8111-111111111103",
    title: "Wireshark TCP 3-Way Handshake Capture",
    description:
      "Capture SYN, SYN-ACK, ACK packets and annotate sequence and acknowledgment numbers.",
    due_date: hoursFromNow(144),
    status: "In Progress",
    priority: "Medium",
  },
];

const notes = [
  {
    id: "33333333-3333-4333-8333-333333333301",
    course_id: "11111111-1111-4111-8111-111111111101",
    title: "Processes, Threads & CPU Scheduling",
    content: [
      "## Process vs Thread",
      "- A **process** is a program in execution with its own address space (text, data, heap, stack), PCB, and open files.",
      "- A **thread** is the smallest unit of CPU execution inside a process; threads share code, data, and heap but each has its own **registers, program counter, and stack**.",
      "- Context switching between threads is faster than between processes because address space (page table/TLB) does not need to be replaced.",
      "",
      "## Process States",
      "1. **New** — being created",
      "2. **Ready** — waiting in ready queue for CPU",
      "3. **Running** — instructions executing on CPU",
      "4. **Waiting (Blocked)** — waiting for I/O or event",
      "5. **Terminated** — finished execution",
      "",
      "## CPU Scheduling Algorithms",
      "- **FCFS (First-Come First-Served):** Non-preemptive; simple FIFO queue, suffers from the **convoy effect**.",
      "- **SJF (Shortest Job First):** Optimal for minimum average waiting time; can be preemptive (SRTF). Risk of **starvation** for long jobs.",
      "- **Priority Scheduling:** Runs highest priority process first; starvation solved using **aging**.",
      "- **Round Robin (RR):** Preemptive with fixed time quantum `q`. Best for time-sharing response time. Too small `q` causes high context-switch overhead; too large `q` behaves like FCFS.",
      "",
      "## Formulas",
      "- Turnaround Time = Completion Time - Arrival Time",
      "- Waiting Time = Turnaround Time - Burst Time",
      "- Response Time = First CPU Allocation Time - Arrival Time",
    ].join("\n"),
  },
  {
    id: "33333333-3333-4333-8333-333333333302",
    course_id: "11111111-1111-4111-8111-111111111101",
    title: "Deadlocks & Memory Management",
    content: [
      "## Four Coffman Conditions for Deadlock",
      "Deadlock can occur only if **all four** hold simultaneously:",
      "1. **Mutual Exclusion** — at least one resource is non-shareable.",
      "2. **Hold and Wait** — process holds a resource while waiting for another.",
      "3. **No Preemption** — resources cannot be forcibly taken away.",
      "4. **Circular Wait** — closed chain of processes waiting on each other.",
      "",
      "## Handling Deadlocks",
      "- **Prevention:** Break at least one Coffman condition (e.g., global resource ordering breaks circular wait).",
      "- **Avoidance:** **Banker's Algorithm** checks if granting a request leaves the system in a **safe state**. `Need = Max - Allocation`.",
      "- **Detection & Recovery:** Resource Allocation Graph (single instance) or Banker-style check (multiple instances), then terminate process or preempt resources.",
      "",
      "## Paging & Virtual Memory",
      "- Logical memory divided into **pages**; physical memory divided into **frames** of the same size.",
      "- Eliminates **external fragmentation**, though small **internal fragmentation** can occur on the last page.",
      "- **TLB (Translation Lookaside Buffer):** High-speed associative cache storing recent page-to-frame translations.",
      "- **Thrashing:** Occurs when a process spends more time swapping/paging than executing CPU instructions.",
      "- **Page Replacement:** FIFO (can suffer **Belady's anomaly**), Optimal (theoretical best), LRU (no Belady's anomaly).",
    ].join("\n"),
  },
  {
    id: "33333333-3333-4333-8333-333333333303",
    course_id: "11111111-1111-4111-8111-111111111102",
    title: "Normalization & Functional Dependencies",
    content: [
      "## Normal Forms",
      "- **1NF:** Atomic (indivisible) attribute values; no repeating groups or nested arrays.",
      "- **2NF:** In 1NF + no **partial dependency** (no non-prime attribute depends on only part of a composite candidate key).",
      "- **3NF:** In 2NF + no **transitive dependency** (for every FD `X -> Y`, either `X` is a superkey or `Y` is a prime attribute).",
      "- **BCNF:** Stricter than 3NF; for every non-trivial FD `X -> Y`, `X` **must** be a superkey.",
      "",
      "## ACID Properties of Transactions",
      "- **Atomicity:** All operations succeed or none take effect (undo logs).",
      "- **Consistency:** Moves database from one valid state to another.",
      "- **Isolation:** Concurrent transactions execute as if serialized.",
      "- **Durability:** Committed changes survive crashes (WAL / redo logs).",
      "",
      "## Concurrency Issues",
      "- **Dirty Read:** Reading uncommitted changes of another transaction.",
      "- **Non-Repeatable Read:** Same row returns different values on re-read.",
      "- **Phantom Read:** Re-running a range query returns newly inserted rows.",
    ].join("\n"),
  },
  {
    id: "33333333-3333-4333-8333-333333333304",
    course_id: "11111111-1111-4111-8111-111111111103",
    title: "OSI Model, TCP vs UDP & Subnetting",
    content: [
      "## TCP vs UDP",
      "- **TCP:** Connection-oriented (3-way handshake: SYN, SYN-ACK, ACK), reliable ordered delivery, flow control, congestion control, higher header overhead (20 bytes).",
      "- **UDP:** Connectionless, best-effort delivery, no ordering or retransmission, low overhead (8 bytes) — ideal for DNS, VoIP, gaming, live video.",
      "",
      "## OSI 7 Layers (Top to Bottom)",
      "7. Application (HTTP, DNS, SMTP)",
      "6. Presentation (TLS/SSL, encoding, compression)",
      "5. Session (dialog management)",
      "4. Transport (TCP, UDP, ports)",
      "3. Network (IP, ICMP, routers)",
      "2. Data Link (Ethernet, MAC, switches)",
      "1. Physical (cables, signals, bits)",
      "",
      "## Quick Subnetting Formula",
      "- Usable hosts = `2^(host_bits) - 2` (subtract network ID and broadcast address).",
      "- `/24` = 254 usable hosts (255.255.255.0)",
      "- `/26` = 62 usable hosts (255.255.255.192)",
      "- `/27` = 30 usable hosts (255.255.255.224)",
      "- `/28` = 14 usable hosts (255.255.255.240)",
    ].join("\n"),
  },
];

async function run() {
  console.log("Seeding CampusHub data into Supabase...");

  const cRes = await supabase
    .from("courses")
    .upsert(courses, { onConflict: "id", ignoreDuplicates: true });
  if (cRes.error) throw new Error(`Courses seed failed: ${cRes.error.message}`);

  const aRes = await supabase
    .from("assignments")
    .upsert(assignments, { onConflict: "id", ignoreDuplicates: true });
  if (aRes.error) throw new Error(`Assignments seed failed: ${aRes.error.message}`);

  const nRes = await supabase
    .from("notes")
    .upsert(notes, { onConflict: "id", ignoreDuplicates: true });
  if (nRes.error) throw new Error(`Notes seed failed: ${nRes.error.message}`);

  console.log(
    `Done! Seeded up to ${courses.length} courses, ${assignments.length} assignments, and ${notes.length} notes (existing rows preserved).`
  );
}

run().catch((err) => {
  console.error(err.message);
  console.error(
    "Tip: Make sure you ran supabase/schema.sql in your Supabase SQL Editor first."
  );
  process.exit(1);
});
