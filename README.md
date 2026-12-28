# Bianca Wilson's portfolio

A cozy, interactive 3D village where every cottage door opens onto a page of my portfolio. There is also a classic one-page version for anyone who wants to get straight to the projects.

![The village in daylight, with three cottages, wooden signs and a pond](public/projects/village.webp)

## What's inside

- **Walk-in pages:** pick a cottage and the camera glides through its door to About, Projects or Contact.
- **Day and night:** one button turns the whole village and site to night, with a moon, stars and fireflies.
- **Little residents:** Gubby strolls around the village, Bee fishes at the pond, and the duck quacks when you click it.
- **Classic view:** a scrolling page at `/classic` with project showcases, case studies, skills and a résumé. It prints neatly too.
- **Working contact form:** messages are checked on the server and sent by email.
- **Made for everyone:** keyboard navigation, a pause button and support for reduced motion.

## Built with

Next.js, React, TypeScript, three.js, React Three Fiber, drei and Resend. The water and the character movement are custom code.

![The village at night](public/projects/village-night.webp)

## Run it

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

## Edit it

- All text, projects and links: `content/site.ts`
- Résumé: save it as `public/resume.pdf` and the résumé buttons appear
- Village: `components/village/`
- Classic page: `app/classic/` and `components/classic/`

## Put it online

The site runs on any host that supports Next.js. On [Vercel](https://vercel.com):

1. Push this repository to GitHub.
2. In Vercel, choose **Add New > Project** and import the repository. The default settings are right.
3. Add the environment variable below, then deploy.

The site finds its own address on Vercel. With a custom domain, set `url` in `content/site.ts`.

### Contact form

Messages are sent through [Resend](https://resend.com).

1. Sign up with the same email address that should receive the messages. Without your own domain, Resend only delivers to that address.
2. Create an API key.
3. Save it in Vercel under **Settings > Environment Variables** as `RESEND_API_KEY`, then redeploy.

To try it on your own computer, copy `.env.example` to `.env.local` and put the key there. Without a key, the form offers to open the visitor's email app instead.
