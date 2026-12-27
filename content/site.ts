/**
 * Everything you'd want to edit about the portfolio lives here.
 * Swap the placeholder text for your own.
 */

export const site = {
  name: "Your Name",
  tagline: "designer · developer · maker of cozy things",
  intro:
    "Welcome to my little village! Wander around, say hi to the villagers, or knock on a house to learn more about me.",
};

export type Section = {
  id: "about" | "projects" | "contact";
  title: string;
  emoji: string;
};

export const sections: Section[] = [
  { id: "about", title: "About me", emoji: "🌸" },
  { id: "projects", title: "Projects", emoji: "🍓" },
  { id: "contact", title: "Contact", emoji: "💌" },
];

export const about = {
  paragraphs: [
    "Write a couple of sentences about who you are and what you love making.",
    "Add where you're based, what you're learning, or what kind of work you're looking for.",
  ],
  skills: ["Skill one", "Skill two", "Skill three", "Skill four"],
};

export const projects: { title: string; blurb: string; tags: string[]; href?: string }[] = [
  { title: "Project one", blurb: "One line about what it is and why it's neat.", tags: ["tag", "tag"] },
  { title: "Project two", blurb: "One line about what it is and why it's neat.", tags: ["tag"] },
  { title: "This village", blurb: "A cozy 3D portfolio built with Next.js and Three.js.", tags: ["Next.js", "Three.js"] },
];

export const contact = {
  message: "Want to work together or just say hi? My mailbox is always open.",
  links: [
    { label: "Email", href: "mailto:you@example.com" },
    { label: "GitHub", href: "https://github.com/" },
    { label: "LinkedIn", href: "https://www.linkedin.com/" },
  ],
};

/** Villagers wandering the island, and what they say when clicked. */
export const villagers = [
  {
    name: "Gubby",
    x: -2.5,
    z: 5.5,
    seed: 1,
    lines: ["hmph… welcome, i guess 🍓", "don't touch my hat.", "the pond is MY spot."],
  },
  {
    name: "Gubby",
    x: 4,
    z: 4,
    seed: 2,
    lines: ["have you visited the houses?", "i'm not grumpy, my face is just like this", "strawberry season!!"],
  },
  {
    name: "Gubby",
    x: -5,
    z: 0.5,
    seed: 3,
    lines: ["the projects house is my favorite", "*munches strawberry*", "you look nice today"],
  },
  {
    name: "Gubby",
    x: 5.5,
    z: -0.5,
    seed: 4,
    lines: ["shh, i'm counting clouds", "hello hello!", "go knock on a door!"],
  },
];
