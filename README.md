<p align="center">
  <a href="" rel="noopener">
 <img width=auto height=200px src="https://avatars.githubusercontent.com/u/154098207?s=200&v=4" alt="Project logo"></a>
</p>

<h3 align="center">jello-sales</h3>

<div align="center">

[![Status](https://img.shields.io/badge/status-active-success.svg)]()
[![License](https://img.shields.io/badge/license-ISC-blue.svg)](/LICENSE)

</div>

---

<p align="center"> A gamified sales outreach application for the Shirly platform. Sales reps can contact organizations, track streaks, earn points, and send AI-assisted emails.
    <br> 
</p>

## 📝 Table of Contents

- [About](#about)
- [Features](#features)
- [Getting Started](#getting_started)
- [Architecture](#architecture)
- [Project Structure](#project_structure)
- [Gamification System](#gamification)
- [Firestore Collections](#firestore)
- [Local Development](#local_dev)
- [Deployment](#deployment)
- [Built Using](#built_using)
- [Authors](#authors)
- [Acknowledgements](#acknowledgement)

## 🧐 About <a name="about"></a>

`jello-sales` is a gamified sales outreach application designed to help sales representatives efficiently contact organizations, track their progress, and maintain engagement through a points and streak system. The application integrates AI-powered email generation, template management, and comprehensive analytics tracking.

## 🏗️ Architecture <a name="architecture"></a>

- **Vue 3 Composition API** with TypeScript
- **Pinia** for state management with persisted state
- **Firebase Functions** for backend operations (AI email generation, tracking)
- **Algolia** for organization search
- **Mobile-first design** optimized for sales reps on the go
- **UTM tracking** for attribution analytics

## Features <a name="features"></a>

### Daily Packs
- **10 random organizations** delivered daily
- **Filtered by type** (SEC schools, sororities, civic orgs, etc.)
- **Progress tracking** for each pack
- **Pack completion** rewards

### Gamification
- **Points system** for various actions
- **Streak tracking** with daily bonuses
- **Leaderboards** for competition
- **Achievement badges** (future)

### Email Management
- **Email templates** with variable substitution
- **AI-powered email generation** using LangChain/GPT-4
- **Email composer** with rich text editing
- **Send tracking** and open rates
- **Response tracking** and follow-ups

### Analytics & Tracking
- **UTM-tagged links** for attribution
- **Email open tracking** via Firebase Functions
- **Response tracking** and conversion metrics
- **Personal statistics** dashboard

### Organization Management
- **Search organizations** via Algolia
- **Organization details** and research
- **Contact information** management
- **Research notes** and tags

## 🏁 Getting Started <a name="getting_started"></a>

### Prerequisites

- Node.js 18+
- npm or yarn
- Firebase project with Firestore, Auth, and Functions enabled
- Algolia account with `prod_organizations` index
- OpenAI API key (for AI email generation)

### Installation

```bash
npm install
```

### Environment Variables

Create `.env.development` and `.env.production` files:

```env
VITE_FIREBASE_API_KEY=your-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
VITE_FIREBASE_APP_ID=your-app-id
VITE_ALGOLIA_SEARCH_APP_ID=your-algolia-app-id
VITE_ALGOLIA_SEARCH_API_KEY=your-algolia-search-key
VITE_DESCOPE_PROJECT_ID=your-descope-project-id
```

For Firebase Functions (in `functions/.env`):
```env
OPENAI_API_KEY=your-openai-api-key
```

### Development

```bash
npm run dev
```

The app runs on `http://localhost:4186` (or the next available port)

### Build

```bash
npm run build
```

### Type Checking

```bash
npm run type-check
```

### Linting

```bash
npm run lint
```

## 📁 Project Structure <a name="project_structure"></a>

```
jello-sales/
├── src/
│   ├── components/
│   │   ├── compose/          # Email composer components
│   │   ├── contacts/         # Contact card components
│   │   ├── layout/           # Navigation, layout
│   │   ├── mail/             # Mail thread components
│   │   ├── organizations/    # Organization components
│   │   ├── pack/             # Pack-related components
│   │   ├── stats/            # Stats display components
│   │   └── ui/               # Shared UI components
│   ├── composables/          # Vue composables
│   │   ├── usePoints.ts
│   │   └── useStreak.ts
│   ├── firebase/             # Firebase config
│   ├── router/               # Vue Router config
│   ├── services/             # Business logic services
│   │   ├── algolia-sales.service.ts
│   │   └── analytics-link.service.ts
│   ├── store/                # Pinia stores
│   │   ├── contacts.store.ts
│   │   ├── mail.store.ts
│   │   ├── pack.store.ts
│   │   └── salesUser.store.ts
│   ├── types/                # TypeScript types
│   ├── views/                # Page components
│   │   ├── ContactsView.vue
│   │   ├── MailView.vue
│   │   ├── PackView.vue
│   │   └── StatsView.vue
│   └── main.ts               # Application entry point
└── functions/
    └── src/
        ├── on-call/          # Callable functions
        │   └── generateAiEmail.ts
        └── on-request/        # HTTP functions
            └── trackEmailOpen.ts
```

## 🎮 Gamification System <a name="gamification"></a>

### Points System

| Action | Points |
|--------|--------|
| Complete research | 10 |
| Send email | 20 |
| Response received | 50 |
| Meeting scheduled | 100 |
| Conversion | 500 |
| Streak bonus | 5 × streak days |

### Streak System

- **Daily packs** must be completed to maintain streak
- **Streak bonuses** increase with consecutive days
- **Streak reset** if a day is missed
- **Maximum streak** tracked for achievements

## 📊 Firestore Collections <a name="firestore"></a>

### `sales_users/{uid}`
Sales rep profiles with:
- `streak` - Current streak count
- `points` - Total points earned
- `maxStreak` - Highest streak achieved
- `signature` - Email signature
- `lastPackDate` - Last pack completion date

### `sales_outreach/{id}`
Outreach history:
- `userId` - Sales rep ID
- `organizationId` - Organization contacted
- `emailSent` - Email content and metadata
- `status` - Response status
- `pointsEarned` - Points from this outreach
- `createdAt` - Timestamp

### `sales_templates/{id}`
Email templates:
- `name` - Template name
- `subject` - Email subject template
- `body` - Email body template
- `variables` - Available variables
- `isDefault` - Default template flag

### `sales_packs/{date}_{userId}`
Daily organization packs:
- `date` - Pack date
- `userId` - Sales rep ID
- `organizations` - Array of organization IDs
- `completed` - Completion status
- `completedAt` - Completion timestamp

## 🔐 Authentication <a name="authentication"></a>

The application uses Firebase Authentication with Descope integration. Users must be authenticated to:
- Access daily packs
- Send emails
- Track points and streaks
- View personal statistics

## 🚀 Deployment <a name="deployment"></a>

### Pre-deployment

```bash
npm run predeploy  # Builds the application
```

### Deploy to Firebase Hosting

```bash
npm run deploy
```

This will:
1. Build the application (`npm run build`)
2. Deploy to Firebase Hosting (`firebase deploy --only hosting:jello-sales`)

### Deploy Firebase Functions

```bash
cd functions
npm run deploy
```

## ⛏️ Built Using <a name = "built_using"></a>

- [Vue 3](https://vuejs.org/) – Progressive JavaScript framework
- [TypeScript](https://www.typescriptlang.org/) – Typed JavaScript
- [Vite](https://vitejs.dev/) – Next generation frontend tooling
- [Pinia](https://pinia.vuejs.org/) – State management
- [Tailwind CSS](https://tailwindcss.com/) – Utility-first CSS framework
- [Firebase](https://firebase.google.com/) – Backend infrastructure
- [Algolia](https://www.algolia.com/) – Search and discovery
- [OpenAI](https://openai.com/) – AI email generation
- [LangChain](https://www.langchain.com/) – LLM orchestration

## ✍️ Authors <a name = "authors"></a>

- [@stachelock](https://github.com/stachelock)

## 🎉 Acknowledgements <a name = "acknowledgement"></a>

- Thanks to the Vue.js and Firebase communities for excellent tooling and documentation.
- Thanks to contributors who help improve this project.
