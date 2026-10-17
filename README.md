# MindSathi 🧠
### AI-powered cognitive support for older adults and their caregivers

MindSathi is a cognitive-support platform designed to help older adults living with dementia through engaging memory activities, everyday reminders, AI-assisted support, and caregiver visibility.

**Memory support · Adaptive cognitive games · Sahara.AI · Reminders · Caregiver monitoring**

---

## What it offers

- **Cognitive games** — interactive activities designed around memory, attention, recall, recognition, and pattern skills.
- **Sahara.AI** — an AI-powered memory companion for supportive conversations and everyday assistance.
- **Personalized insights** — use activity and game performance to help summarize progress and guide recommendations.
- **Reminders** — support for daily routines and medication reminders.
- **Caregiver support** — a dedicated caregiver experience for monitoring activities and progress.
- **Accessible experience** — an interface designed with older users and ease of use in mind.

## Technology

- **Web:** React, TypeScript, Vite
- **Mobile / caregiver app:** Flutter
- **Backend services:** Firebase Authentication and Cloud Firestore
- **AI integration:** Google Gemini
- **UI and visualization:** Tailwind CSS, Recharts, Lucide

> Technology and features may vary by application module. Check the source code and configuration for the current implementation.

## Repository structure

```text
MindSathi/
├── src/                    # Web application
├── public/                 # Static assets
├── flutter_caregiver_app/  # Flutter caregiver app
├── firestore.rules         # Firestore security rules
├── .env.example            # Environment variable template
├── package.json
└── README.md
```

## Run the web app locally

**Requirements:** Node.js and npm.

1. Clone the repository:

   ```bash
   git clone https://github.com/CodeeSAI/MindSathi.git
   cd MindSathi
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Configure environment variables using `.env.example`. Add valid values to your local `.env.local` file. Never commit real API keys, credentials, or private configuration.

4. Start the development server:

   ```bash
   npm run dev
   ```

5. Open the local URL printed in the terminal.

To create a production build:

```bash
npm run build
```

## Privacy and responsible use

MindSathi is a support tool, not a diagnostic system or a substitute for professional medical advice or care. AI-generated content can be inaccurate; caregivers and qualified professionals should use their judgment.

Use synthetic data for demos. Do not commit personal health information, Firebase service credentials, API keys, or real users' private details. Review Firebase security rules and environment configuration before deploying.

## Project status

MindSathi is an evolving team project. Features and integrations may change as development continues.

---

<div align="center">

**MindSathi — supporting memory, independence, and more connected caregiving.**

</div>
