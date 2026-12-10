# 🧠 MindSathi
### Your Mind. Our Sathi.

**AI-powered cognitive support for older adults and the people who care for them.**

MindSathi brings cognitive activities, a conversational memory companion, everyday reminders, progress insights, and caregiver support into one accessible experience—designed to encourage connection, routine, and greater day-to-day independence.

<p align="center">
  <img src="docs/screenshots/01-login.webp" alt="MindSathi welcome and sign-in screen" width="960">
</p>

<p align="center">
  <a href="https://github.com/CodeeSAI/MindSathi"><img src="https://img.shields.io/badge/Project-MindSathi-2E7D32?style=flat-square" alt="MindSathi project"></a>
  <img src="https://img.shields.io/badge/Web-React%20%7C%20TypeScript-3178C6?style=flat-square" alt="React and TypeScript">
  <img src="https://img.shields.io/badge/AI-Groq%20API-F55036?style=flat-square" alt="Groq API">
  <img src="https://img.shields.io/badge/Backend-Firebase-FFCA28?style=flat-square" alt="Firebase">
</p>

---

## 🌿 About MindSathi

Dementia can affect memory, attention, communication, and everyday routines—not only for the person experiencing it, but also for their family and caregivers. MindSathi is a digital support platform built around those daily needs.

It combines approachable cognitive games, **Sahara.AI**, reminders, memory-based activities, and a caregiver experience. The goal is to make supportive routines simpler, give users engaging activities, and help caregivers see useful information in one place.

> MindSathi is a supportive companion, not a diagnostic tool or a replacement for professional healthcare.

## ✨ At a glance

| 🧠 Cognitive wellness | 💬 Sahara.AI | ⏰ Daily routines | 🤝 Caregiver support |
|---|---|---|---|
| Memory and attention activities | AI-powered conversational companion | Reminders and everyday assistance | Progress, reminders, and safety visibility |

**Jump to:** [Features](#-what-you-can-do) · [Screenshots](#-inside-mindsathi) · [How it works](#-how-the-experience-connects) · [Tech stack](#-technology) · [Setup](#-run-locally)

## 💚 What you can do

### 🧩 Cognitive training games

A simple activity menu helps users choose exercises for memory, focus, recall, and reasoning. The current game collection includes:

- **Memory Match** — match cards and practise recall.
- **Focus Finder** — find the target and practise attention.
- **Daily Life Recall** — engage with prompts inspired by everyday routines.
- **Pattern Path** — follow patterns and exercise reasoning.
- **Picture Recall** — remember and recall visual details.

The intended adaptive experience can use activity performance to help keep practice engaging. Game activity and scores should be interpreted as engagement information—not clinical evidence or a diagnosis.

### 💬 Sahara.AI — your memory companion

Sahara.AI offers a conversational interface for everyday guidance, supportive prompts, and assistance with routines. The project is designed for multilingual access, including **English, Hindi, and Assamese**. The interface includes text conversation, voice input, read-aloud controls, and quick suggestions where configured.

### 🌱 Memory Garden

A gentle space for meaningful memories, familiar photos, personal notes, and positive engagement. It is intended to help users return to personal moments and activities that matter to them.

### 🔔 Reminders and routines

Reminder features help users and caregivers keep track of scheduled activities, including medication reminders where configured. Always follow the person's actual care plan and confirm reminder details with a responsible caregiver or healthcare professional.

### 📈 Cognitive insights

Activity history and game performance can be presented as understandable summaries to support conversations between users and caregivers. These summaries are not medical evaluations and should not be used to diagnose, treat, or predict a condition.

### 🛟 Caregiver dashboard and safety hub

The caregiver interface brings important information together, including patient status, reminder information, cognitive reports, and safety-related actions. Emergency alerts, calling, or location features must be tested in the intended deployment before anyone relies on them during a real emergency.

---

## 🖼️ Inside MindSathi

Expand a section to view each application screen at a comfortable size.

<details open>
<summary><strong>01 · Welcome and sign-in</strong></summary>
<p align="center">
  <img src="docs/screenshots/01-login.webp" alt="MindSathi welcome and sign-in screen" width="960">
</p>

A welcoming entry point with a simple sign-in form and clear MindSathi branding.
</details>

<details>
<summary><strong>02 · Cognitive games</strong></summary>
<p align="center">
  <img src="docs/screenshots/02-cognitive-games.webp" alt="MindSathi cognitive games menu" width="600">
</p>

A clear activity menu for Memory Match, Focus Finder, Daily Life Recall, Pattern Path, and Picture Recall.
</details>

<details>
<summary><strong>03 · Sahara.AI memory companion</strong></summary>
<p align="center">
  <img src="docs/screenshots/03-sahara-ai.webp" alt="Sahara.AI memory companion conversation" width="600">
</p>

A chat experience with voice controls, read-aloud options, and quick prompts for reminders and activities.
</details>

<details>
<summary><strong>04 · Caregiver dashboard</strong></summary>
<p align="center">
  <img src="docs/screenshots/04-caregiver-dashboard.webp" alt="MindSathi caregiver dashboard" width="600">
</p>

A consolidated view of patient status, medication reminders, cognitive report information, and recent activity.
</details>

<details>
<summary><strong>05 · Emergency and safety hub</strong></summary>
<p align="center">
  <img src="docs/screenshots/05-safety-hub.webp" alt="MindSathi emergency and safety hub" width="600">
</p>

An interface for safety actions and alerts. Validate all alert delivery and emergency integrations before real-world use.
</details>

---

## 🧭 How the experience connects

```mermaid
flowchart LR
    A[Older adult] --> B[MindSathi]
    B --> C[Cognitive games]
    B --> D[Sahara.AI]
    B --> E[Reminders]
    C --> F[Activity insights]
    D --> G[Everyday assistance]
    E --> H[Routine support]
    F --> I[Caregiver view]
    G --> I
    H --> I
```

**Engage → Receive support → Maintain routines → Share useful visibility with caregivers**

The diagram shows the product concept; exact behavior depends on the current implementation and enabled integrations.

## 🧰 Technology

| Layer | Technology |
|---|---|
| Web application | React, TypeScript, Vite |
| AI companion | **Groq API** |
| Authentication and data | Firebase Authentication, Cloud Firestore |
| Caregiver mobile application | Flutter |
| Styling and components | Tailwind CSS, Lucide |
| Charts and visual insights | Recharts |

## 🚀 Run locally

**Prerequisites:** Node.js and npm.

1. Clone the repository:

   ```bash
   git clone https://github.com/CodeeSAI/MindSathi.git
   cd MindSathi
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Review `.env.example` and create a local `.env.local` with the environment variables required by your setup. Use your own valid configuration. **Never commit API keys, passwords, Firebase service credentials, or private configuration.**

4. Start the development server:

   ```bash
   npm run dev
   ```

5. Open the local address printed in the terminal.

To create a production build:

```bash
npm run build
```

## 🗂️ Repository map

```text
MindSathi/
├── src/                       # React web application
├── public/                    # Static assets
├── flutter_caregiver_app/     # Flutter caregiver application
├── firestore.rules            # Firestore security rules
├── .env.example               # Environment variable template
└── README.md
```

## 🔐 Privacy, safety, and responsible use

- Use synthetic data for demonstrations and screenshots.
- Never commit real patient information, API keys, access tokens, or private credentials.
- Keep Groq API credentials on the server side in production; do not expose a secret API key in browser code or a public repository.
- Review Firebase authentication, database rules, access permissions, and deployment configuration before public release.
- AI-generated responses can be inaccurate and should not be treated as medical advice.
- MindSathi does not diagnose dementia or replace professional healthcare.
- Emergency and medication-related workflows must be verified thoroughly before any real-world use.

## 🌱 Future directions

- More personalized cognitive activities and progress views
- Improved offline-friendly access for everyday use
- Continued multilingual and accessibility improvements
- Clearer caregiver summaries and reminder workflows
- Stronger testing for privacy, reliability, and safe AI behavior

## 🤝 Contributing

Bug reports, accessibility improvements, documentation fixes, and practical feature suggestions are welcome. For code contributions, create a focused branch, test your changes, and open a pull request.

---

<p align="center">

**MindSathi — Your Mind. Our Sathi.**

*Supporting memory, independence, and more connected caregiving.*

</p>

## Landing page

![MindSathi’s welcome screen with sign-in, practice, and caregiver navigation](docs/screenshots/sprint-landing.png)

**Open your care space** goes to sign-in. **Try a memory activity** opens practice when offline activity access is available on the device.
