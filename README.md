# jello-sales

A gamified sales outreach app for the Shirly platform. Sales reps can contact organizations, track streaks, earn points, and send AI-assisted emails.

## Features

- **Daily Packs**: Get 10 random organizations to contact each day, filtered by type (SEC schools, sororities, civic orgs, etc.)
- **Gamification**: Track streaks, earn points, compete on leaderboards
- **Email Templates**: Use pre-built or custom templates with variable substitution
- **AI Email Generation**: Generate personalized outreach emails using LangChain/GPT-4
- **Analytics Tracking**: UTM-tagged links for attribution in jello-landing
- **Mobile-First UI**: Optimized for both mobile and desktop

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn
- Firebase project with Firestore, Auth, and Functions enabled
- Algolia account with `prod_organizations` index

### Environment Variables

Create a `.env` file with:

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

### Installation

```bash
npm install
```

### Development

```bash
npm run dev
```

The app runs on `http://localhost:4186`

### Build

```bash
npm run build
```

### Deploy

```bash
npm run deploy
```

## Project Structure

```
jello-sales/
├── src/
│   ├── components/
│   │   ├── compose/          # Email composer components
│   │   ├── layout/           # Navigation, layout
│   │   ├── pack/             # Pack-related components
│   │   ├── stats/            # Stats display components
│   │   └── ui/               # Shared UI components
│   ├── composables/          # Vue composables
│   ├── firebase/             # Firebase config
│   ├── router/               # Vue Router config
│   ├── services/             # Business logic services
│   ├── store/                # Pinia stores
│   ├── styles/               # Global CSS
│   ├── types/                # TypeScript types
│   └── views/                # Page components
└── functions/
    └── src/
        ├── on-call/          # Callable functions
        └── on-request/       # HTTP functions
```

## Firestore Collections

- `sales_users/{uid}` - Sales rep profiles with streaks, points, signature
- `sales_outreach/{id}` - Outreach history and email tracking
- `sales_templates/{id}` - Email templates
- `sales_packs/{date}_{userId}` - Daily organization packs

## Points System

| Action | Points |
|--------|--------|
| Complete research | 10 |
| Send email | 20 |
| Response received | 50 |
| Meeting scheduled | 100 |
| Conversion | 500 |
| Streak bonus | 5 × streak days |

## License

Private - Stachelock Labs

