# 🧠 MindSathi
### Your Mind. Our Sathi.

**An AI-powered cognitive support platform for older adults living with dementia and the people who care for them.**

MindSathi brings together cognitive games, an AI memory companion, daily reminders, progress insights, and caregiver support in one accessible experience—designed to encourage connection, routine, and greater day-to-day independence.

<p align="center">
  <a href="https://github.com/CodeeSAI/MindSathi"><img src="https://img.shields.io/badge/Project-MindSathi-2E7D32?style=flat-square" alt="MindSathi project"></a>
  <img src="https://img.shields.io/badge/Web-React%20%7C%20TypeScript-3178C6?style=flat-square" alt="React and TypeScript">
  <img src="https://img.shields.io/badge/Backend-Firebase-FFCA28?style=flat-square" alt="Firebase">
  <img src="https://img.shields.io/badge/AI-Gemini-7E57C2?style=flat-square" alt="Gemini AI">
</p>

---

## ✨ At a glance

| 🧠 Cognitive wellness | 💬 Sahara.AI | 🔔 Daily routine | 🤝 Caregiver support |
|---|---|---|---|
| Interactive cognitive activities | AI memory companion | Reminders for everyday tasks | Progress and safety visibility |

**Explore:** [Features](#-what-you-can-do) · [App preview](#-inside-mindsathi) · [Technology](#-technology) · [Run locally](#-run-locally)

## 🌿 What is MindSathi?

MindSathi is being built to make cognitive support easier to access and easier to use. Older adults can engage with activities, receive routine reminders, and interact with **Sahara.AI** for supportive everyday assistance. Caregivers have a separate experience for checking activity, reminders, and available progress information.

MindSathi is designed as a supportive companion—not a replacement for a clinician, a caregiver, or a personal care plan.

## 💚 What you can do

### 🧩 Adaptive cognitive activities
Short, approachable games offer practice with memory, attention, recall, recognition, and patterns. The planned experience adjusts challenge based on activity performance so sessions can remain engaging.

The five featured games are:

- **Memory Match** — match cards and exercise recall.
- **Focus Finder** — find a target and practise attention.
- **Daily Life Recall** — remember routine activities.
- **Pattern Path** — follow patterns and build reasoning.
- **Picture Recall** — look, remember, and recall visual details.

### 💬 Sahara.AI — your memory companion
Sahara.AI provides a conversational experience for everyday guidance, reminders, and gentle suggestions. The project is designed for multilingual support, including **English, Hindi, and Assamese**.

### 🌱 Memory Garden
A calm space designed to encourage personal memories and positive engagement through familiar photos, notes, and meaningful moments.

### ⏰ Reminders and routines
Support for medication and daily-activity reminders helps users and caregivers keep track of scheduled tasks. Reminder information should always be checked against the person's real care plan.

### 📈 Cognitive insights
Game activity and performance can be summarized into understandable progress information and recommendations. These are supportive observations, not clinical assessments or a dementia diagnosis.

### 🛟 Caregiver monitoring and safety
The caregiver experience brings relevant information into one place, including activity progress, reminders, alerts, and safety-related controls where implemented.

---

## 🖼️ Inside MindSathi

These previews use screenshots from the project. Select a section to expand it.

<details open>
<summary><strong>01 · Sign-in and welcome experience</strong></summary>

![MindSathi sign-in screen](mindsathi-login.jpg)

The welcome screen introduces the MindSathi identity and provides a simple sign-in flow.
</details>

<details>
<summary><strong>02 · Cognitive games</strong></summary>

![MindSathi cognitive games](mindsathi-games.jpg)

The game menu gives users a clear choice of activities, with a short explanation of each game.
</details>

<details>
<summary><strong>03 · Sahara.AI companion</strong></summary>

![Sahara.AI memory companion](mindsathi-sahara-ai.jpg)

The companion interface combines text conversation, voice input, read-aloud options, and quick prompts.
</details>

<details>
<summary><strong>04 · Caregiver dashboard</strong></summary>

![MindSathi caregiver dashboard](mindsathi-caregiver-dashboard.jpg)

A summary view brings together patient status, reminders, cognitive report information, and recent activity.
</details>

<details>
<summary><strong>05 · Emergency and safety hub</strong></summary>

![MindSathi emergency and safety hub](mindsathi-safety-hub.jpg)

The safety interface presents emergency actions and a feed of safety-related alerts. Always validate integrations and alert delivery before relying on them in real situations.
</details>

---

## 🧭 How the experience connects

```mermaid
flowchart LR
    A[Older Adult] --> B[MindSathi App]
    B --> C[Cognitive Games]
    B --> D[Sahara.AI]
    B --> E[Reminders]
    C --> F[Activity & Performance]
    D --> G[Everyday Assistance]
    E --> H[Routine Tracking]
    F --> I[Caregiver View]
    G --> I
    H --> I
```

The intended journey is simple: **engage → receive support → track routine and activity → share useful visibility with caregivers**. Exact capabilities depend on the module and its current implementation.

## 🧰 Technology

| Layer | Technologies |
|---|---|
| Web application | React, TypeScript, Vite |
| Caregiver mobile app | Flutter |
| Authentication and data | Firebase Authentication, Cloud Firestore |
| AI integration | Google Gemini |
| Styling and components | Tailwind CSS, Lucide |
| Charts and visual insights | Recharts |

## 🚀 Run locally

**Prerequisites:** Node.js and npm.

1. Clone the repository:

   ```bash
   git clone https://github.com/CodeeSAI/MindSathi.git
   cd MindSathi
   ```

2. Install packages:

   ```bash
   npm install
   ```

3. Review `.env.example` and create a local `.env.local` containing the environment values required by your setup. **Never commit API keys, passwords, Firebase service credentials, or private configuration.**

4. Start the web development server:

   ```bash
   npm run dev
   ```

5. Open the local address printed in the terminal.

To check a production build:

```bash
npm run build
```

## 🗂️ Repository map

```text
MindSathi/
├── src/                      # React web application
├── public/                   # Static assets
├── flutter_caregiver_app/    # Flutter caregiver application
├── firestore.rules           # Firestore security rules
├── .env.example              # Environment variable template
├── package.json
└── README.md
```

## 🔐 Privacy, safety, and responsible use

- Use synthetic data when demonstrating the app.
- Never commit real patient information, API keys, access tokens, or private credentials.
- Review authentication, database rules, and access permissions before any public deployment.
- AI-generated responses can be incorrect and must not be treated as medical advice.
- MindSathi is a support tool; it does not diagnose dementia or replace professional care.
- Emergency and medication-related functions must be verified thoroughly before any real-world use.

## 🛣️ Where the project can grow

- More personalized cognitive activities and progress views
- Stronger offline-friendly experiences for everyday use
- Improved accessibility and multilingual interaction
- Clearer caregiver summaries and reminder workflows
- More testing around privacy, reliability, and safe AI responses

## 🤝 Contributing

Bug reports, accessibility improvements, documentation updates, and thoughtful feature suggestions are welcome. For code contributions, create a focused branch, test your changes, and open a pull request.

---

<div align="center">

**MindSathi — Your Mind. Our Sathi.**

*Supporting memory, independence, and more connected caregiving.*

</div>
