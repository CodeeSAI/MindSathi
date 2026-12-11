# 🧠 MindSathi
### Your Mind. Our Sathi.

**Cognitive activities, daily reminders, and caregiver support for older adults.**

MindSathi brings cognitive activities, a conversational memory companion, everyday reminders, progress insights, and caregiver support into one accessible experience—designed to encourage connection, routine, and greater day-to-day independence.

<p align="center">
  <img src="docs/screenshots/00-landing.webp" alt="MindSathi landing page with sign-in and offline practice options" width="960">
</p>

[Open MindSathi](https://mind-sathi-pi.vercel.app/)

<p align="center">
  <a href="https://github.com/CodeeSAI/MindSathi"><img src="https://img.shields.io/badge/Project-MindSathi-2E7D32?style=flat-square" alt="MindSathi project"></a>
  <img src="https://img.shields.io/badge/Web-React%20%7C%20TypeScript-3178C6?style=flat-square" alt="React and TypeScript">
  <img src="https://img.shields.io/badge/Backend-Firebase-FFCA28?style=flat-square" alt="Firebase">
</p>

---

## 🌿 About MindSathi

Dementia can affect memory, attention, communication, and everyday routines—not only for the person experiencing it, but also for their family and caregivers. MindSathi is a digital support platform built around those daily needs.

It combines cognitive games, the **Sahara guide**, reminders, memory-based activities, and a caregiver workspace.

> MindSathi is a supportive companion, not a diagnostic tool or a replacement for professional healthcare.

## ✨ At a glance

| 🧠 Cognitive wellness | 💬 Sahara guide | ⏰ Daily routines | 🤝 Caregiver support |
|---|---|---|---|
| Memory and attention activities | On-device activity guidance | Reminders and everyday assistance | Progress, reminders, and safety visibility |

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

### 💬 Sahara guide

Ask Sahara to open a game, Memory Garden, or your reminders. The guide processes typed requests on-device and supports English, Hindi, and Assamese. Voice controls are available where supported.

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

The mobile screens show offline practice with sample reminders.

### Sign in

<p align="center">
  <img src="docs/screenshots/01-login.webp" alt="MindSathi sign-in form" width="960">
</p>

| 1. Choose a game | 2. Ask Sahara for help | 3. Check reminders |
|:--:|:--:|:--:|
| <img src="docs/screenshots/02-cognitive-games.webp" alt="Offline games menu" width="300"> | <img src="docs/screenshots/03-sahara-guide.webp" alt="Sahara opens Memory Match from a typed request" width="300"> | <img src="docs/screenshots/04-reminders.webp" alt="Offline practice reminders checklist" width="300"> |

---

## 🧭 How the experience connects

```mermaid
flowchart LR
    A[Older adult] --> B[MindSathi]
    B --> C[Cognitive games]
    B --> D[Sahara guide]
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
| Activity guide and reports | **On-device guidance and activity summaries** |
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
- Sahara guidance and game activity summaries run locally. The app does not send chat, reminders, or game histories to a text-generation provider.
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
