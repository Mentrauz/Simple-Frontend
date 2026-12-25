// Everything the homepage plates and the case studies say about each project.

/** A rectangle on a 1440 x 900 screenshot: x, y, width, height. */
export type Rect = [number, number, number, number]

export type Project = {
  slug: "agent-hub" | "hireme" | "optimise-windows" | "ai-clipper"
  name: string
  summary: string
  status: string
  links: { label: string; href: string }[]
  plate: {
    light: string
    dark?: string
    alt: string
    /** Pieces of the real interface that lift off the screenshot. */
    parts: Rect[]
    /** The layout underneath, drawn as a blueprint. */
    blocks: Rect[]
  }
  problem: string
  how: string[]
  hard: { title: string; text: string; code: string; file: string }[]
  demo: { title: string; text: string }
  stack: string[]
  limits: string[]
}

const repo = (name: string) => ({ label: "Source code", href: `https://github.com/Mentrauz/${name}` })
const live = (href: string) => ({ label: "Live site", href })

export const PROJECTS: Project[] = [
  {
    slug: "agent-hub",
    name: "Agent-HUB",
    summary: "A visual canvas for building multi-agent AI workflows, running them and stopping for human approval.",
    status: "Live demo, MIT licence. The dashboard needs an account",
    links: [live("https://agenthub-seven-rouge.vercel.app/"), repo("Agent-HUB")],
    plate: {
      light: "/work/agent-hub-home-light.webp",
      dark: "/work/agent-hub-home-dark.webp",
      alt: "Agent-HUB home page: a headline beside a workflow graph waiting at an approval node",
      parts: [[777, 363, 114, 57], [930, 282, 115, 58], [930, 443, 115, 58], [1083, 363, 115, 57], [1236, 282, 115, 58], [1236, 443, 115, 58], [64, 554, 146, 44]],
      blocks: [[0, 0, 1440, 64], [64, 188, 600, 180], [64, 400, 560, 80], [64, 554, 312, 44], [753, 199, 622, 384], [64, 694, 328, 130], [392, 694, 328, 130], [720, 694, 328, 130], [1048, 694, 328, 130]],
    },
    problem: "A chain of AI agents is hard to follow in code. From outside the run it is not clear which step ran, what it was given or what it is about to change.",
    how: [
      "You draw a graph from 41 node types, or import a Dify or n8n workflow and have it converted into one.",
      "An interpreter runs the graph node by node, saving each step. It stops at a step budget, a visit limit per node, a subgraph depth, a wall-clock limit and a token budget.",
      "Events stream to the browser over server-sent events, so the canvas shows the node that is running.",
      "A tool that writes something pauses the run until a person approves or rejects it.",
    ],
    hard: [
      {
        title: "Conditions without eval",
        text: "Router and loop conditions are typed on the canvas, so they cannot go to eval. A tokeniser and a recursive-descent parser read a deliberately small grammar, with paths limited to results, input and item.",
        code: `orExpr   := andExpr ( "||" andExpr )*
andExpr  := notExpr ( "&&" notExpr )*
notExpr  := "!" notExpr | primary`,
        file: "src/modules/graph/expression.ts",
      },
      {
        title: "Fetching addresses that strangers type",
        text: "A public URL can redirect to a private one. Redirects are followed by hand, and every hop must resolve only to public addresses. A DNS rebinding race is still possible, which the file says plainly.",
        code: `for (let hop = 0; hop <= maxRedirects; hop++) {
  await assertPublicHttpUrl(url);
  const res = await fetch(url, { ...init, redirect: "manual" });`,
        file: "src/lib/net/publicFetch.ts",
      },
      {
        title: "Approving something once",
        text: "Two clicks or a retried request must not run a write twice. Each request carries an idempotency key, only a pending row can change state, and resuming the run is a separate, checked call.",
        code: `// Atomic CAS: only a PENDING row can transition.
const updated = await this.approvalRepo.respond({ ... });
if (!updated) {
  throw new Error("Review request was already responded to");
}`,
        file: "src/modules/approval/approval-engine/approvalEngine.ts",
      },
    ],
    demo: { title: "Run a graph up to its approval", text: "Drag the nodes, or focus one and use the arrow keys. Run steps through the graph and waits for you at the approval." },
    stack: ["Next.js", "React", "TypeScript", "XYFlow", "PostgreSQL with pgvector", "Prisma", "Zod", "Clerk"],
    limits: [
      "The code node runs JavaScript in node:vm with a timeout. It is not a security boundary.",
      "There is no built-in scheduler. Cron triggers need something outside to call them.",
      "Some retrieval modules are in the repository but not yet wired into the pipeline.",
    ],
  },
  {
    slug: "hireme",
    name: "HireME",
    summary: "Bengaluru startups that posted a role in the last 30 days, read from their own job boards.",
    status: "Live, MIT licence",
    links: [live("https://hireme-liart-psi.vercel.app/"), repo("HireME")],
    plate: {
      light: "/work/hireme-companies.webp",
      alt: "HireME company list with search, filters with counts and company cards",
      parts: [[124, 237, 1191, 56], [404, 406, 293, 395], [713, 406, 293, 395], [1023, 406, 293, 395]],
      blocks: [[0, 0, 1440, 56], [124, 124, 540, 40], [124, 237, 1191, 56], [124, 328, 240, 560], [404, 406, 293, 395], [713, 406, 293, 395], [1023, 406, 293, 395], [404, 818, 293, 82], [713, 818, 293, 82], [1023, 818, 293, 82]],
    },
    problem: "Job sites are full of old listings. That makes it hard to tell which startups are hiring now, or to check it against what the companies themselves have posted.",
    how: [
      "A nightly job reads each company's public board (Ashby, Greenhouse, Keka, Lever or Workable) and drops postings older than 30 days or without a date.",
      "A model reads each new posting and returns work mode, level, stack and pay, quoting the sentence behind each claim.",
      "Filters live in the address bar, so a search can be shared and works without JavaScript.",
    ],
    hard: [
      {
        title: "Not believing the model",
        text: "A work mode or a salary is kept only if the quote the model gave is really in the posting, ignoring case, spacing and punctuation. An unsupported claim is dropped, so nothing invented is stored.",
        code: `const needle = squash(value);
return needle.length >= 4 && haystack.includes(needle)
  ? value.trim() : undefined;`,
        file: "src/lib/classifyJob.ts",
      },
      {
        title: "Counts that stay useful after you click",
        text: "If a facet's counts included its own selection, every other option would read zero. Each facet's query leaves its own filter out and keeps all the rest.",
        code: `if (skip !== "workMode" && f.workMode.length)
  m.workMode = { $in: f.workMode };
if (skip !== "seniority" && f.seniority.length)
  m.seniority = { $in: f.seniority };`,
        file: "src/lib/queries.ts",
      },
      {
        title: "A moving backdrop that costs little",
        text: "Glyphs are grouped into six brightness levels, so a frame is a dozen draw calls, not one per glyph. It pauses off screen and draws one still frame under reduced motion.",
        code: `const LEVELS = 6;
/** One colour string per brightness level, parsed once. */`,
        file: "src/components/GlyphField.tsx",
      },
    ],
    demo: { title: "Filters that show what you would add", text: "Pick a few options and watch the counts in the other groups change while the group you picked from holds still." },
    stack: ["Next.js", "TypeScript", "MongoDB", "Gemini", "GitHub Actions"],
    limits: [
      "It covers Bengaluru only.",
      "No accuracy figure is published for the classifier yet. The tooling to measure it against hand labels is in the repository.",
      "Roles the classifier has not read yet are skipped by the filters that depend on it.",
      "A change on a careers page is noted but does not count as hiring.",
    ],
  },
  {
    slug: "optimise-windows",
    name: "Optimise-Windows",
    summary: "A plain guide to making Windows 11 feel faster with settings it already has.",
    status: "Live",
    links: [live("https://optimise-windows.vercel.app/"), repo("Optimise-Windows")],
    plate: {
      light: "/work/optimise-home-light.webp",
      dark: "/work/optimise-home-dark.webp",
      alt: "Optimise-Windows home page with a settings sidebar, a search box and recommended tweaks",
      parts: [[571, 9, 458, 30], [405, 406, 430, 34], [366, 538, 450, 34], [872, 590, 492, 130]],
      blocks: [[0, 0, 1440, 48], [12, 66, 276, 60], [12, 140, 276, 420], [12, 590, 276, 150], [364, 72, 1000, 409], [364, 590, 492, 310], [872, 590, 492, 130], [872, 736, 492, 164]],
    },
    problem: "Advice on speeding up Windows mixes useful settings with risky myths, and rarely says how to undo a change.",
    how: [
      "Every tweak has its path in Settings, numbered steps, why it helps and how to undo it.",
      "You can tune the list for a laptop, desktop or gaming PC and tick things off. Progress stays in your browser.",
      "On Windows, buttons open the matching Settings page directly. A separate page lists what to leave alone.",
    ],
    hard: [
      {
        title: "Search that forgives",
        text: "People search for symptoms, often misspelt. Words are matched exactly, by prefix, inside another word or within one or two edits, with a short hand-written synonym list and a heavier weight for titles.",
        code: `const max = q.length >= 8 ? 2 : 1;
if (editDistance(q, w) <= max) best = 0.4;`,
        file: "lib/search.ts",
      },
      {
        title: "No flash of the wrong theme",
        text: "A tiny inline script applies the saved theme before the first paint. When you switch, transitions are paused for one frame so every colour changes together.",
        code: `var t=localStorage.getItem("\${KEY_THEME}");
if(t==="light"||t==="dark")
  document.documentElement.setAttribute("data-theme",t);`,
        file: "components/AppState.tsx",
      },
      {
        title: "Links that open the right card",
        text: "A search result points at one tweak. Its card opens from the address, scrolls into view and is highlighted, while closed cards are inert so the keyboard skips what you cannot see.",
        code: `<div className="expander__inner" inert={!open}>`,
        file: "components/TweakCard.tsx",
      },
    ],
    demo: { title: "Search that says why", text: "Type a symptom, spelt however you like. Each result lists the words that matched and how." },
    stack: ["Next.js", "React", "TypeScript", "Plain CSS", "Fluent UI icons"],
    limits: [
      "The steps are written for Windows 11 26H2 and will drift as Settings changes.",
      "The buttons that open Settings work only on Windows.",
      "The synonym list is short and written by hand. A word that is not on it gets no synonym match.",
      "It is not affiliated with Microsoft.",
    ],
  },
  {
    slug: "ai-clipper",
    name: "AI Clipper Unlimited",
    summary: "A self-hosted app that turns long videos into captioned 9:16 clips.",
    status: "Open source, MIT licence. Run it yourself, there is no hosted demo",
    links: [repo("AI-Clipper-Unlimited")],
    plate: {
      light: "/work/clipper-landing.webp",
      alt: "AI Clipper landing page with a link field and three vertical sample clips",
      parts: [[429, 359, 559, 60], [444, 591, 165, 294], [625, 547, 190, 338], [831, 591, 165, 294]],
      blocks: [[154, 10, 1132, 40], [442, 89, 556, 42], [490, 150, 460, 104], [476, 268, 488, 70], [429, 359, 559, 60], [631, 429, 178, 58], [444, 591, 165, 294], [625, 547, 190, 338], [831, 591, 165, 294]],
    },
    problem: "Finding the good half minute in a long video or a live stream means watching all of it.",
    how: [
      "Paste a YouTube, Twitch or Kick link, or upload a file. Speech is transcribed on your own machine.",
      "An AI service you choose reads the timestamped transcript with loudness marks and picks moments.",
      "ffmpeg cuts each one to 9:16 and adds word-by-word captions and a hook.",
      "For live streams it records into a rolling buffer and clips while the stream is still running.",
    ],
    hard: [
      {
        title: "Eight AI providers, one contract",
        text: "Every provider is asked for the same thing: JSON that follows a small schema. Gemini takes the schema directly, others are told it in the prompt, and the answer is dug out even if it arrives wrapped in a sentence.",
        code: `how = PROVIDERS[provider()][2]
return {"gemini": _gemini, "openai": _openai,
        "anthropic": _anthropic}[how](model, prompt, schema, timeout)`,
        file: "studio/ai.py",
      },
      {
        title: "What counts as loud",
        text: "Loud is measured against the recording itself, using the median and the median distance from it, so a few seconds of dead silence cannot stretch the scale. Without an AI key, clips are picked this way.",
        code: `mid = np.median(db)
spread = 1.4826 * np.median(np.abs(db - mid))
return (db - mid) / max(float(spread), 1.0)`,
        file: "studio/brain.py",
      },
      {
        title: "Not stopping the recording",
        text: "ffmpeg writes video segments to disk and sends the audio down a pipe at the same time. Loudness is measured second by second from that pipe, and live AI checks get a short timeout so a slow answer cannot stall the recording.",
        code: `level = float(20 * np.log10(np.sqrt((x ** 2).mean() + 1e-10)))`,
        file: "studio/live.py",
      },
    ],
    demo: { title: "Pick moments by loudness", text: "Drag the threshold line to choose moments, then see how a wide frame fits a tall one. In the app there is no slider: without an AI key it takes the loudest stretches that contain speech." },
    stack: ["Python", "FastAPI", "ffmpeg", "yt-dlp", "sherpa-onnx", "SQLite or PostgreSQL", "Plain HTML, CSS and JavaScript"],
    limits: [
      "You need Python 3.10 or newer and ffmpeg, and the first start downloads a speech model of about 480 MB.",
      "Without an AI key, clips are picked by loudness only.",
      "Clip only videos you made or have permission to use, and follow the terms of the sites you fetch from and post to.",
    ],
  },
]

export const getProject = (slug: string) => PROJECTS.find((p) => p.slug === slug)
export const nextProject = (slug: string) => PROJECTS[(PROJECTS.findIndex((p) => p.slug === slug) + 1) % PROJECTS.length]
