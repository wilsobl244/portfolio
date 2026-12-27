/**
 * Everything you'd want to edit about the portfolio lives here.
 * Swap the placeholder text for your own.
 */

export const site = {
  name: "Bianca Wilson",
  wordmark: "bianca",
  /** The personal brand, shown in the village and in the classic portfolio. */
  tagline: ["Developer by profession.", "Creator by nature."],
  focus: "Software engineering · Creative technology · Human-centered design",
  hint: "Explore the village or use the menu.",
  /** Shown in search results and when the link is shared. */
  description:
    "Portfolio of Bianca Wilson, a software developer working in software engineering, creative technology and human-centered design.",
  /** The address of the published site, such as "https://example.com". */
  url: "",
};

export type Section = {
  id: "about" | "projects" | "contact";
  /** Heading of the page. */
  title: string;
  /** Shorter name for the menu. */
  menu: string;
};

export const sections: Section[] = [
  { id: "about", title: "About me", menu: "About" },
  { id: "projects", title: "Projects", menu: "Projects" },
  { id: "contact", title: "Contact", menu: "Contact" },
];

/*
 * Anything left empty ("" or []) below is simply not shown on the site, so it
 * is safe to publish at any time and fill in the rest later.
 */

export const about: {
  greeting: string;
  title: string;
  paragraphs: string[];
  /** A shorter, more formal introduction for the classic portfolio. */
  summary: string;
  photo: { src: string; alt: string; width: number; height: number };
  /** A card shows its picture, or else its icon (see Profile.tsx). */
  beyondCode: { title: string; text: string; image?: string; icon?: "brush" | "cube" | "waves" }[];
  education: { school: string; degree: string; when: string; courses: string[] };
  awards: { title: string; text: string }[];
  skills: { group: string; items: string[] }[];
} = {
  greeting: "Hi, I'm Bianca!",
  title: "I'm a computer science developer, digital artist and creative entrepreneur from Corpus Christi, Texas.",
  paragraphs: [
    "I've always loved creating things, whether that's developing software, designing clothing for my brand, Kookie Kuma, creating digital illustrations, or bringing miniature worlds to life through 3D modeling.",
    "What excites me most is the intersection of technology, art and design. I love experimenting with new tools, exploring emerging AI technologies, and finding creative ways to solve problems.",
    "My goal is to become a software engineer while continuing to explore the creative possibilities of technology and build experiences that are both functional and meaningful.",
  ],
  summary:
    "Software developer with a passion for interactive development and human-centered design. I build responsive web applications, design intuitive interfaces and turn creative ideas into working products, supported by a background in digital illustration and 3D modeling.",
  photo: { src: "/bianca.webp", alt: "Bianca Wilson smiling, wearing round glasses", width: 452, height: 584 },
  beyondCode: [
    { title: "Kookie Kuma", text: "My own clothing brand", image: "/projects/kookie-kuma.webp" },
    { title: "Digital art", text: "Illustration, animation and character design", icon: "brush" },
    { title: "3D modeling", text: "Miniature worlds like this village", icon: "cube" },
    {
      title: "Competitive swimming",
      text: "15 years of discipline, perseverance and continuous improvement",
      icon: "waves",
    },
  ],
  education: {
    school: "Texas A&M University–Corpus Christi",
    degree: "Bachelor of Science in Computer Science",
    when: "December 2026",
    courses: [
      "Human-Computer Interaction",
      "Software Engineering",
      "Image Processing and Computer Vision",
      "Senior Software Engineering Capstone",
    ],
  },
  awards: [
    { title: "Best Project, Software Engineering class", text: "Team award" },
    { title: "Ennis Joslin Scholarship", text: "Full-ride scholarship" },
  ],
  skills: [
    { group: "Languages", items: ["JavaScript", "Python", "SQL", "HTML5", "CSS3"] },
    { group: "Frameworks and data", items: ["React", "Next.js", "Node.js", "Supabase", "PostgreSQL", "ASP.NET", "REST APIs"] },
    { group: "Tools", items: ["Git and GitHub", "Visual Studio Code", "Render", "Blender", "Roblox Studio", "Jira", "Agile (Scrum)"] },
    {
      group: "Design and development",
      items: [
        "Frontend development",
        "Responsive web development",
        "Database integration",
        "Application deployment",
        "UI/UX design",
        "Human-centered design",
        "Interactive prototyping",
        "Usability testing",
        "3D modeling",
        "AI-assisted development",
      ],
    },
  ],
};

export type Shot = {
  src: string;
  /** A bigger copy for the enlarged view. */
  large?: string;
  width: number;
  height: number;
  /** Describes the picture for people who can't see it. */
  alt: string;
  caption: string;
};

/** A longer page about one project. Leave out any part you don't need. */
export type CaseStudy = {
  overview: string[];
  /** Short facts shown in a row at the top. */
  facts: { label: string; value: string }[];
  /** Who made what. Shown right under the facts. */
  credit?: string;
  /** A short silent clip that loops. It replaces the large picture at the top. */
  demo?: { src: string; poster: string; width: number; height: number; alt: string; caption: string };
  problem?: { title: string; text: string }[];
  constraints?: string[];
  /** How I worked. */
  process?: string;
  contributions?: string[];
  /** Features with a picture; `shot` is a position in `shots`. */
  features?: { title: string; text: string; shot: number }[];
  alsoIncludes?: string[];
  challenges?: { title: string; steps: { label: string; text: string }[] }[];
  results?: { value: string; text: string }[];
  /** How the data flows, step by step. */
  pipeline?: string[];
  technical?: string[];
  stack?: { layer: string; tools: string }[];
  decisions?: { title: string; text: string }[];
  next?: string[];
  /** Every screenshot. The first one is shown large at the top. */
  shots?: Shot[];
  /** Small print at the end. */
  note?: string;
};

export type Project = {
  /** The end of the link: #projects/slug */
  slug: string;
  title: string;
  /** One or two sentences: what it does. */
  blurb: string;
  /** Short facts under the title, such as your role and the year. */
  meta: string[];
  tags: string[];
  /** 16:10 looks best. */
  image?: string;
  /** The same picture for dark mode, if there is one. */
  imageNight?: string;
  imageAlt?: string;
  /** Full links, starting with https:// */
  live?: string;
  liveNote?: string;
  code?: string;
  study?: CaseStudy;
};

export const projectsIntro = "A few things I've designed and built, from first idea to working software.";

/** The first project is the featured one. */
export const projects: Project[] = [
  {
    slug: "fitpath",
    title: "FitPath",
    blurb: "A fitness planner that makes it simple to build a weekly routine, find exercises and track workouts.",
    meta: ["Sole developer and UI/UX designer", "2026"],
    tags: ["JavaScript", "HTML5", "CSS3", "Node.js", "Express", "UI/UX"],
    image: "/projects/fitpath/home.webp",
    imageAlt: "FitPath home page with the headline Your training. Your pace. beside a weekly plan",
    live: "https://fit-path-2b9s.onrender.com/index.html",
    liveNote: "The live site can take a minute to wake up.",
    code: "https://github.com/wilsobl244/fit-path",
    study: {
      overview: [
        "FitPath is an interactive fitness planner that simplifies workout organization, exercise tracking and weekly routines, without the complexity of traditional fitness apps.",
      ],
      facts: [
        { label: "Role", value: "Sole developer and UI/UX designer" },
        { label: "Type", value: "University HCI project" },
        { label: "Year", value: "2026" },
        { label: "Built with", value: "HTML, CSS, JavaScript, Node.js, Express" },
      ],
      credit:
        "FitPath was submitted as part of an academic group project. I independently designed, developed and deployed the entire website.",
      problem: [
        {
          title: "The problem",
          text: "Many fitness apps overwhelm people with complicated navigation, too much information and features they don't need. For beginners, planning and tracking workouts becomes a task of its own.",
        },
        {
          title: "My solution",
          text: "One simplified interface built around three things: planning the week, organizing exercises and giving clear feedback on every action.",
        },
      ],
      features: [
        {
          title: "Personalized onboarding",
          text: "Setup is split into four quick steps. Only goals, experience and training days are required, so nobody faces a long form.",
          shot: 1,
        },
        {
          title: "An exercise library that's easy to search",
          text: "Exercises can be filtered by muscle group or found by name, then added to or removed from any workout day.",
          shot: 2,
        },
        {
          title: "A starting point for the week",
          text: "Starter plans match a person's goal and available equipment. They preview the routine first and can be customized afterwards.",
          shot: 3,
        },
        {
          title: "Workout logging and progress",
          text: "Every completed set is logged, and progress charts show how training changes over time.",
          shot: 4,
        },
      ],
      alsoIncludes: [
        "Interactive weekly calendar",
        "Rest-day management",
        "Exercise instructions",
        "Undo",
        "Success and error feedback",
        "Light and dark themes",
        "Responsive on phones",
      ],
      contributions: [
        "Designed the complete interface and visual identity",
        "Developed the entire interactive web application",
        "Built the onboarding, weekly calendar and exercise management",
        "Built workout logging, with confirmation, error and undo interactions",
        "Created responsive layouts and light and dark themes",
        "Managed the source code on GitHub and deployed the app on Render",
      ],
      technical: [
        "FitPath is a multi-page app written in plain JavaScript, HTML and CSS. A small Node.js and Express server delivers it, and it is deployed on Render.",
        "Plans, workout logs and the chosen theme are saved in the browser, so people can start right away without an account.",
      ],
      decisions: [
        {
          title: "User-centered navigation",
          text: "The weekly calendar is the main interface, so people can understand and manage their schedule without digging through menus.",
        },
        {
          title: "Error prevention and recovery",
          text: "Confirmations, clear feedback and undo show people what their actions did, and help them recover from mistakes.",
        },
        {
          title: "Visual consistency",
          text: "Consistent type, spacing, buttons and components reduce cognitive load and make every page predictable.",
        },
        {
          title: "Accessibility in mind",
          text: "Readable type, clear hierarchy, responsive layouts and two themes. Full accessibility compliance has not been formally verified yet.",
        },
      ],
      next: [
        "Usability tests with beginners",
        "Thorough keyboard and screen reader testing",
        "Syncing plans between devices",
      ],
      shots: [
        {
          src: "/projects/fitpath/home.webp",
          large: "/projects/fitpath/home-large.webp",
          width: 1200,
          height: 621,
          alt: "Home page with the headline Your training. Your pace. and a card listing a workout for each day",
          caption: "Home page",
        },
        {
          src: "/projects/fitpath/setup.webp",
          large: "/projects/fitpath/setup-large.webp",
          width: 1200,
          height: 633,
          alt: "Step 1 of 4: choosing a fitness goal, with Increase Strength selected",
          caption: "Setup, step 1 of 4",
        },
        {
          src: "/projects/fitpath/exercises.webp",
          large: "/projects/fitpath/exercises-large.webp",
          width: 1200,
          height: 595,
          alt: "Exercise library with filters and illustrated cards for goblet squat, leg press and reverse lunge",
          caption: "Exercise library",
        },
        {
          src: "/projects/fitpath/starter-plan.webp",
          large: "/projects/fitpath/starter-plan-large.webp",
          width: 1200,
          height: 990,
          alt: "A recommended week, listing exercises with sets and reps for Tuesday and Wednesday",
          caption: "Starter plan preview",
        },
        {
          src: "/projects/fitpath/progress.webp",
          large: "/projects/fitpath/progress-large.webp",
          width: 1200,
          height: 684,
          alt: "Progress page with totals for workouts, sets and volume above a chart for one exercise",
          caption: "Progress page, with sample data",
        },
        {
          src: "/projects/fitpath/sign-in.webp",
          large: "/projects/fitpath/sign-in-large.webp",
          width: 1200,
          height: 693,
          alt: "Sign-in form beside a purple panel with an illustrative activity chart",
          caption: "Sign-in screen design, with an illustrative chart",
        },
      ],
      note: "I used ChatGPT as a support tool for brainstorming, debugging and refining implementation details. I directed the design, development decisions, integration and final implementation.",
    },
  },
  {
    slug: "rig-studio",
    title: "Rig Studio",
    blurb:
      "A solo, AI-assisted desktop app that turns layered PSD art into a live 2D VTuber avatar, with auto-rigging, face tracking and OBS streaming.",
    meta: ["Solo project", "In progress", "2026"],
    tags: ["Electron", "JavaScript", "WebGL", "MediaPipe", "Node.js"],
    image: "/projects/rig-studio/live.webp",
    imageAlt: "Rig Studio in live mode, showing a blue-haired character in a top hat beside the tracking settings",
    study: {
      overview: ["A desktop app that turns layered Photoshop art into a live, face-tracked 2D VTuber avatar."],
      facts: [
        { label: "Role", value: "Solo project: concept, product direction, development and character art" },
        { label: "Timeline", value: "December 2026, in progress" },
        { label: "Platform", value: "Windows" },
      ],
      credit:
        "Rig Studio started as my own idea: one app that takes a character from layered artwork to live streaming. It imports a Photoshop file, recognizes parts such as eyes, mouth and hair, and builds a movable avatar. Users can refine the rig by hand, control it with a webcam and microphone, and send it to OBS.",
      demo: {
        src: "/projects/rig-studio/demo.mp4",
        poster: "/projects/rig-studio/demo-poster.webp",
        width: 824,
        height: 568,
        alt: "The blue-haired character in a top hat turns, looks around and talks",
        caption: "Live mode: my character follows the mouse and lip-syncs to the microphone",
      },
      problem: [
        {
          title: "The problem",
          text: "Making a 2D avatar usually means placing meshes and setting poses by hand, then using a separate app for face tracking. Rig Studio puts both steps in one tool.",
        },
      ],
      constraints: [
        "Handle inconsistent layer names and messy artwork",
        "Keep manual edits when a rig is regenerated",
        "Animate smoothly while tracking and streaming",
        "Process camera video on the user's device",
      ],
      process:
        "I came up with the concept, chose the features and developed the app using AI coding tools. I worked in short versions, testing on real character art and using the problems I found to decide what to fix next. Automated tests helped keep earlier fixes from breaking.",
      features: [
        {
          title: "Auto Rig",
          text: "Recognizes each part and sets up head turns, blinks, mouth shapes and hair movement. Any wrong match can be fixed before the rig is generated.",
          shot: 1,
        },
        {
          title: "Manual editing",
          text: "Every layer has a mesh that can be brushed, subdivided, pinned or rebuilt, with full undo.",
          shot: 2,
        },
        {
          title: "Warp grids and keyframes",
          text: "Poses are saved at points along a slider, such as eyes left and eyes right. The app blends smoothly between them.",
          shot: 3,
        },
        {
          title: "Live mode",
          text: "Face tracking, lip-sync, expressions and hair physics bring the character to life, ready for streaming.",
          shot: 0,
        },
      ],
      alsoIncludes: [
        "PSD groups, masks and clipping",
        "Transparent OBS output",
        "Command-line tool",
        "Autosave and backups",
        "Crash recovery",
      ],
      challenges: [
        {
          title: "Hardest problem: laggy OBS output",
          steps: [
            {
              label: "Problem",
              text: "OBS received only 4–6 FPS. Each frame was copied back from the graphics card (about 110 ms), then compressed as an image (about 170 ms).",
            },
            {
              label: "Solution",
              text: "The app now sends the artwork once, then only updated vertex positions, about 50 KB per frame for the sample character. OBS draws the avatar itself. If it falls behind, old frames are skipped so delay doesn't build up.",
            },
            { label: "Result", text: "About 30 FPS, matching the output target." },
            {
              label: "Trade-off",
              text: "The OBS page needs its own renderer, so it reuses the editor's to keep the two consistent.",
            },
          ],
        },
        {
          title: "Another challenge: believable head turns",
          steps: [
            {
              label: "Problem",
              text: "Facial features first moved independently, so they drifted apart at wider angles.",
            },
            { label: "Solution", text: "Moving them over one shared 3D head shape fixed that." },
            {
              label: "Result",
              text: "A later fix cut side-hair sliding from as much as 50–100 px to about 4 px on a complex test character.",
            },
          ],
        },
      ],
      results: [
        { value: "4–6 → 30 FPS", text: "OBS output" },
        { value: "86", text: "automated tests passing" },
        { value: "About 2 ms", text: "per frame to calculate the sample character's pose (CPU only, excluding drawing)" },
        { value: "78 layers", text: "and 40,000 triangles in the largest character tested" },
      ],
      pipeline: ["PSD", "Layer recognition", "Mesh and rig", "Live tracking", "WebGL", "OBS"],
      technical: [
        "The desktop app and command-line tool share one rigging engine, so rigs behave the same in both. Face tracking runs in a separate worker when supported, which helps keep the interface responsive.",
        "Projects use the app's own format, so it does not export to Live2D or VTube Studio.",
      ],
      stack: [
        { layer: "Desktop", tools: "Electron, Node.js" },
        { layer: "Interface", tools: "JavaScript, HTML, CSS" },
        { layer: "Graphics", tools: "WebGL, custom mesh deformation" },
        { layer: "Tracking", tools: "MediaPipe, WebAssembly, Web Workers" },
        { layer: "Audio", tools: "Microphone analysis for lip-sync" },
        { layer: "Streaming", tools: "Local HTTP server, OBS Browser Source" },
        { layer: "Testing and packaging", tools: "Node test runner, electron-builder" },
      ],
      next: [
        "Test tracking across more webcams and lighting conditions",
        "Measure 60 FPS and long streaming sessions",
        "Add arm tracking and physics collisions",
        "Support more Photoshop blend modes",
        "Sign the Windows installer",
      ],
      shots: [
        {
          src: "/projects/rig-studio/live.webp",
          large: "/projects/rig-studio/live-large.webp",
          width: 1200,
          height: 692,
          alt: "Live mode with the character in a top hat, view buttons and face tracking settings",
          caption: "Live mode",
        },
        {
          src: "/projects/rig-studio/auto-rig.webp",
          large: "/projects/rig-studio/auto-rig-large.webp",
          width: 1200,
          height: 1047,
          alt: "Auto Rig dialog listing layers with the part and side recognized for each one",
          caption: "Auto Rig, checking the recognized parts",
        },
        {
          src: "/projects/rig-studio/mesh.webp",
          large: "/projects/rig-studio/mesh-large.webp",
          width: 1200,
          height: 693,
          alt: "Mesh mode with a dense grid of points over the character's bangs",
          caption: "Mesh mode",
        },
        {
          src: "/projects/rig-studio/deformer.webp",
          large: "/projects/rig-studio/deformer-large.webp",
          width: 1200,
          height: 1095,
          alt: "Deformer mode with the character looking to one side and a pivot marker on one eye",
          caption: "Deformer mode, eyes to one side",
        },
      ],
      note: "The character is my own artwork.",
    },
  },
  {
    slug: "bows-and-glow",
    title: "Bows & Glow",
    blurb: "An online boutique for a real client, with a storefront for shoppers and a studio where the owner runs it all.",
    meta: ["Frontend developer and UI/UX designer", "2026"],
    tags: ["Next.js", "React", "JavaScript", "Supabase", "PostgreSQL"],
    image: "/projects/bows/home.webp",
    imageAlt: "Bows & Glow home page with the headline Little Bows, Brighter Days beside a photo of a pink hair bow",
    // The repository is private or not published yet, so this link would show an
    // error page. Once it is public, use "https://github.com/wilsobl244/bows-and-glow".
    code: "",
    study: {
      overview: [
        "Bows & Glow is a boutique e-commerce app for a real business client. Shoppers browse handmade bows and send order requests, and the owner manages everything from a private admin studio.",
      ],
      facts: [
        { label: "Role", value: "Frontend developer and UI/UX designer" },
        { label: "Type", value: "Senior capstone, client project" },
        { label: "Year", value: "2026" },
        { label: "Built with", value: "Next.js, React, Supabase, PostgreSQL" },
      ],
      credit:
        "Bows & Glow was a three-person capstone. I was responsible for the frontend: the storefront, the admin interface and the user experience.",
      problem: [
        {
          title: "The problem",
          text: "The boutique's products and customer questions were spread across social channels, so shoppers had to ask for details before they could order.",
        },
        {
          title: "Our solution",
          text: "One branded shop with photos, prices and a clear way to order, plus one place for the owner to manage products, requests and the website itself.",
        },
      ],
      contributions: [
        "Designed and developed the customer-facing interface",
        "Built responsive storefront layouts",
        "Created the product catalog and product detail pages",
        "Created the shopping cart and favorites",
        "Developed search and navigation",
        "Developed the administrative interface",
        "Connected the frontend to backend services",
        "Improved visual consistency and usability",
      ],
      features: [
        {
          title: "A catalog that's easy to browse",
          text: "Shoppers can switch collections, search, filter and sort, then save favorites or add a bow to their bag without leaving the page.",
          shot: 1,
        },
        {
          title: "Ordering by request",
          text: "The bag shows the subtotal and how close an order is to free shipping. Shoppers send an order request, and no payment is taken online.",
          shot: 2,
        },
        {
          title: "Product management",
          text: "The owner can add products, change prices, feature favorites and take items on or offline with one switch.",
          shot: 4,
        },
        {
          title: "A website the owner can edit",
          text: "Headlines, photos and homepage sections can be changed, shown or hidden from the studio, without touching any code.",
          shot: 6,
        },
      ],
      alsoIncludes: [
        "Customer accounts",
        "Custom orders",
        "Order and message inbox",
        "Sales reports",
        "Promotions",
        "Photo library",
        "CSV export",
      ],
      technical: [
        "The storefront and studio are one Next.js and React app. Supabase provides the PostgreSQL database, sign-in and photo storage.",
        "Every table has row-level security rules, so the database itself checks who may read or change something.",
      ],
      next: ["Secure online payments", "Shipping updates and notifications", "Usability tests with real shoppers"],
      shots: [
        {
          src: "/projects/bows/home.webp",
          large: "/projects/bows/home-large.webp",
          width: 1200,
          height: 643,
          alt: "Home page with the headline Little Bows, Brighter Days beside a photo of a pink hair bow",
          caption: "Home page",
        },
        {
          src: "/projects/bows/shop.webp",
          large: "/projects/bows/shop-large.webp",
          width: 1200,
          height: 641,
          alt: "Hair Bows collection with category tabs, filters and four bows with prices",
          caption: "Hair Bows collection",
        },
        {
          src: "/projects/bows/bag.webp",
          large: "/projects/bows/bag-large.webp",
          width: 1200,
          height: 634,
          alt: "Bag panel with one Cream Bow, the free shipping progress and a Send order request button",
          caption: "Shopping bag",
        },
        {
          src: "/projects/bows/contact.webp",
          large: "/projects/bows/contact-large.webp",
          width: 1200,
          height: 641,
          alt: "Contact page with the headline Let's keep in touch and a message form",
          caption: "Contact page",
        },
        {
          src: "/projects/bows/products.webp",
          large: "/projects/bows/products-large.webp",
          width: 1200,
          height: 637,
          alt: "Admin list of products with photo, collection, price, stock and a live switch",
          caption: "Admin studio: products",
        },
        {
          src: "/projects/bows/edit.webp",
          large: "/projects/bows/edit-large.webp",
          width: 1200,
          height: 636,
          alt: "Edit product panel for the Cream Bow with photo upload and details",
          caption: "Admin studio: editing a product",
        },
        {
          src: "/projects/bows/storefront.webp",
          large: "/projects/bows/storefront-large.webp",
          width: 1200,
          height: 631,
          alt: "Storefront editor with a list of homepage sections and fields for the headline, text and photo",
          caption: "Admin studio: storefront editor",
        },
        {
          src: "/projects/bows/orders.webp",
          large: "/projects/bows/orders-large.webp",
          width: 1200,
          height: 633,
          alt: "Inbox with one order request and one custom request, names hidden",
          caption: "Admin studio: orders, with names hidden",
        },
        {
          src: "/projects/bows/dashboard.webp",
          large: "/projects/bows/dashboard-large.webp",
          width: 1200,
          height: 637,
          alt: "Dashboard with new requests, revenue, live products and a setup checklist",
          caption: "Admin studio: dashboard before launch",
        },
      ],
    },
  },
  {
    slug: "village",
    title: "The village",
    blurb: "A cozy 3D world that doubles as my portfolio. Every house opens a page, and night falls in dark mode.",
    meta: ["Personal project", "2026"],
    tags: ["Next.js", "React", "TypeScript", "Three.js"],
    image: "/projects/village.webp",
    imageNight: "/projects/village-night.webp",
    imageAlt: "Three pastel cottages with wooden signs around a duck pond",
  },
];

export const contact = {
  message: "Want to work together or just say hi? I'd love to hear from you.",
  location: "Corpus Christi, Texas",
  availability: "Open to entry-level software engineering roles, junior developer positions and internships.",
  email: "", // you@yourmail.com
  github: "https://github.com/wilsobl244",
  linkedin: "", // https://www.linkedin.com/in/...
};

/** Shown on a page that has nothing on it yet. */
export const emptyRoom = "This room is still being decorated. Please come back soon!";

/**
 * Credits for models made by other people. The licence of the apple requires
 * this to stay visible on the site.
 */
export const credits = [
  {
    title: "Cute Apple (Free)",
    href: "https://sketchfab.com/3d-models/cute-apple-free-3d348d6b548e44f28527a4a5c9201c53",
    author: "pixelatedcrown",
    authorHref: "https://sketchfab.com/pixelatedcrown",
    license: "CC BY 4.0",
    licenseHref: "https://creativecommons.org/licenses/by/4.0/",
    note: "modified",
  },
];

/** Who wanders the island, and what they say when clicked. Add more entries for more villagers. */
export const villagers = [
  {
    name: "Gubby",
    x: -3.4,
    z: 4.15,
    seed: 1,
    lines: [
      "hmph… welcome, i guess 🍓",
      "don't touch my hat.",
      "the pond is MY spot.",
      "have you visited the houses?",
      "i'm not grumpy, my face is just like this",
      "*munches strawberry*",
      "you look nice today",
      "go knock on a door!",
    ],
    nightLines: ["make a wish!", "shh… the bunny cloud is asleep", "i'm not scared of the dark. you are."],
  },
];

/** Shown below the software projects. */
export const creativeWork = {
  title: "Kookie Kuma",
  text: "My own clothing brand, with sweet, bakery-themed designs.",
  image: "/projects/kookie-kuma.webp",
  imageAlt: "Kookie Kuma shirt with a girl in a chef's hat, bear faces and rhinestones around a big heart",
  /** Full link, starting with https:// */
  shop: "",
};
