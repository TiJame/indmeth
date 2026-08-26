import {
  IconAutomation,
  IconDesign,
  IconDiagnose,
  IconImplement,
  IconImprovement,
  IconIot,
  IconMachine,
  IconQuality,
  IconSop,
  IconSustain,
} from "@/components/icons";

export const services = [
  {
    slug: "process-engineering",
    title: "Process Engineering",
    summary:
      "We map, measure, and redesign production flows to cut waste, reduce cycle time, and increase throughput.",
    icon: IconAutomation,
    details: [
      "Value stream mapping and time-and-motion studies",
      "Line balancing and capacity analysis",
      "Layout redesign for material and information flow",
      "Bottleneck identification and root-cause resolution",
    ],
  },
  {
    slug: "quality-management",
    title: "Quality Management Systems",
    summary:
      "We build ISO-aligned quality structures that reduce defects and keep every batch consistent.",
    icon: IconQuality,
    details: [
      "ISO 9001 / IATF 16949 readiness and internal audits",
      "FMEA, control plans, and inspection criteria",
      "Statistical process control (SPC)",
      "Supplier and incoming quality programs",
    ],
  },
  {
    slug: "standard-operating-procedures",
    title: "Standardization & SOPs",
    summary:
      "We turn tacit know-how into clear, visual work instructions your teams actually follow.",
    icon: IconSop,
    details: [
      "Standard work instructions and visual work aids",
      "Training matrices and skills certification",
      "5S and workplace organization",
      "Documentation systems and revision control",
    ],
  },
  {
    slug: "continuous-improvement",
    title: "Continuous Improvement",
    summary:
      "We embed Lean and Six Sigma practices so improvement keeps compounding after we leave.",
    icon: IconImprovement,
    details: [
      "Kaizen events and improvement roadmaps",
      "Lean and Six Sigma (DMAIC) projects",
      "OEE and downtime reduction programs",
      "KPI dashboards and daily management systems",
    ],
  },
  {
    slug: "automation-iot",
    title: "Industrial Automation & IoT",
    summary:
      "We connect machines and processes to real-time data so decisions are made on facts, not guesses.",
    icon: IconIot,
    details: [
      "Sensor retrofits and machine connectivity",
      "Real-time production and downtime monitoring",
      "PLC/HMI integration and control logic",
      "Predictive maintenance dashboards",
    ],
  },
  {
    slug: "machine-development",
    title: "Custom Machine Development",
    summary:
      "We design and build purpose-built equipment and fixtures for processes off-the-shelf machines can't handle.",
    icon: IconMachine,
    details: [
      "Concept design and mechanical engineering",
      "Prototyping and proof-of-concept builds",
      "Tooling, jigs, and fixture design",
      "Commissioning and operator training",
    ],
  },
] as const;

export const processSteps = [
  {
    number: "01",
    title: "Diagnose",
    icon: IconDiagnose,
    description:
      "We go to the shop floor, map the current state, and quantify losses in time, quality, and cost.",
  },
  {
    number: "02",
    title: "Design",
    icon: IconDesign,
    description:
      "We engineer the target process, standards, and technology needed to close the gap — sized to your operation.",
  },
  {
    number: "03",
    title: "Implement",
    icon: IconImplement,
    description:
      "We work alongside your team to deploy changes safely, train operators, and validate results in production.",
  },
  {
    number: "04",
    title: "Sustain",
    icon: IconSustain,
    description:
      "We install the metrics, routines, and ownership that keep the gains in place long after go-live.",
  },
] as const;

export const industries = [
  "Automotive & Auto Parts",
  "Metalworking & Machinery",
  "Food & Beverage",
  "Chemicals & Pharma",
  "Textile & Apparel",
  "Energy & Utilities",
] as const;

export const values = [
  {
    title: "Floor-first engineering",
    description:
      "Our recommendations are built from time on the shop floor, not from a slide deck — so they hold up in production.",
  },
  {
    title: "Data before opinion",
    description:
      "Every diagnosis is backed by measurement: cycle times, defect rates, downtime logs, and cost data.",
  },
  {
    title: "Built to be sustained",
    description:
      "We design processes and standards your own team can own, audit, and improve after the engagement ends.",
  },
  {
    title: "Cross-industry method",
    description:
      "Proven methodologies adapted to your context — not a generic template copied from another sector.",
  },
] as const;

export const insights = [
  {
    slug: "reduce-changeover-time",
    category: "Continuous Improvement",
    title: "Five ways to cut changeover time on mixed-model lines",
    excerpt:
      "SMED principles adapted for lines that run dozens of SKUs a day — where the biggest wins usually aren't on the machine.",
    body: [
      "On mixed-model lines, changeover time rarely comes down to the physical swap of tooling. By the time a technician starts the changeover, most of the delay has already been baked in by how the work was set up.",
      "1. Separate internal and external work. Anything that can be prepared while the line is still running — staging tools, pre-heating, pulling the next work order — should never happen while the line is stopped. This single shift, the core idea behind SMED, typically accounts for the largest share of the reduction.",
      "2. Standardize the sequence, not just the task. Two technicians doing the same changeover in a different order will produce two different times. A documented, trained sequence removes the variation before you optimize anything else.",
      "3. Design for tool-less adjustment where possible. Every bolt, shim, or manual measurement is a place where changeover time depends on the skill of whoever is doing it that day. Locating pins, quick clamps, and pre-set stops make the result repeatable.",
      "4. Measure changeover time by SKU pair, not as an average. Averages hide the two or three transitions that are dragging the whole schedule down — and those are usually the ones worth fixing first.",
      "5. Treat the changeover like a process with its own standard work. Once it's timed, sequenced, and trained, it should be audited the same way you'd audit any other standard on the floor.",
      "None of these require new capital equipment. In most plants we've worked with, the first real reduction in changeover time comes from re-sequencing and standardizing the current process — automation and tooling investments pay off faster once that foundation is in place.",
    ],
  },
  {
    slug: "sop-that-people-follow",
    category: "Standardization",
    title: "Why most SOPs fail — and how to write ones operators actually use",
    excerpt:
      "The difference between a document that sits in a binder and a standard that shapes daily behavior on the line.",
    body: [
      "Most standard operating procedures are written to satisfy an audit, not to be used at a workstation. That's usually visible in the document itself: dense paragraphs, generic language, and no clear link between the instruction and the decision an operator has to make in the moment.",
      "A standard that gets followed usually has three things a compliance-oriented SOP often skips. First, it's built from direct observation of how the task is actually performed by the best operator doing it today — not from how the process was designed on paper. Second, it's visual: photos or simple diagrams at the point of use outperform text almost every time, especially across shifts and language differences. Third, it states the 'why' behind key steps, particularly quality checks and safety points — operators who understand the reason for a step are far more likely to keep following it under pressure.",
      "Ownership matters as much as format. A standard that's handed down from engineering with no line involvement is treated as someone else's document. A standard that the operators helped write — even if engineering drives the final structure — is treated as their own way of working.",
      "Finally, a standard needs a maintenance mechanism. Processes drift: materials change, tooling wears, shortcuts get discovered. Without a scheduled review tied to the same continuous improvement routine that generated the standard in the first place, even a well-written SOP will quietly go stale within a year.",
    ],
  },
  {
    slug: "iot-retrofit-legacy-lines",
    category: "Automation & IoT",
    title: "Getting real-time data out of machines that were never built for it",
    excerpt:
      "A practical, low-capex path to connecting legacy equipment before committing to a full automation project.",
    body: [
      "Most plants don't lack ambition around Industry 4.0 — they lack a starting point that doesn't require replacing equipment that still runs perfectly well. The good news is that meaningful real-time visibility doesn't require the machine itself to be 'smart'.",
      "The most reliable entry point is signal-level retrofitting: current clamps, vibration sensors, or simple contact sensors added to an existing machine to detect run/stop state, cycle counts, or abnormal conditions — without touching the machine's control logic. This gets you accurate downtime and output data in days, not months, and carries very little risk to production.",
      "The second step is context, not more sensors. Raw machine state means little without linking it to the job, operator, and reason code running at the time. A lightweight interface for operators to log stoppage reasons turns a stream of on/off signals into an actionable downtime Pareto.",
      "Only once that foundation is proven — and the organization has built the habit of actually using the data — does it make sense to invest in deeper PLC-level integration or predictive analytics. Skipping straight to a full automation platform, before the basic data habits exist, is the most common reason IoT projects stall after the pilot.",
    ],
  },
] as const;
