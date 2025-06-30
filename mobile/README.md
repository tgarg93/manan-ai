# MindfulJournal Mobile App

A React Native mobile app for mindful journaling with AI-powered insights.

## Features

- **Voice Journaling**: Record your thoughts and convert them to text
- **AI Conversations**: Chat with an AI companion about your entries
- **Emotional Insights**: Track your emotional patterns over time
- **Daily Prompts**: Get inspired with thoughtful daily questions
- **Cross-Platform**: Works on both iOS and Android

## Setup Instructions

### Prerequisites

1. Install Node.js (18+ recommended)
2. Install Expo CLI globally: `npm install -g @expo/cli`
3. Install Expo Go app on your phone ([iOS](https://apps.apple.com/app/expo-go/id982107779) | [Android](https://play.google.com/store/apps/details?id=host.exp.exponent))

### Getting Started

1. Navigate to the mobile directory:
   ```bash
   cd mobile
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Update the API URL in `services/api.js`:
   ```javascript
   const BASE_URL = 'https://your-backend-url.com'; // Replace with your backend URL
   ```

4. Start the development server:
   ```bash
   npx expo start
   ```

5. Scan the QR code with Expo Go app to run on your device

## Project Structure

```
mobile/
├── App.js                 # Main app component with navigation
├── screens/               # App screens
│   ├── JournalHomeScreen.js    # Home screen with entries list
│   ├── NewEntryScreen.js       # Create new journal entries
│   ├── ConversationScreen.js   # AI chat interface
│   └── InsightsScreen.js       # Emotional insights dashboard
├── services/              # API and external services
│   └── api.js            # Backend API integration
├── components/           # Reusable UI components
├── utils/                # Helper functions
└── assets/              # Images, icons, fonts
```

## Key Mobile Features

### Voice Recording
- Native audio recording using Expo AV
- Microphone permissions handling
- Visual recording indicators

### Navigation
- Bottom tab navigation for main sections
- Stack navigation for detailed views
- Smooth transitions between screens

### Offline Support (Planned)
- Local SQLite storage
- Sync with backend when connected
- Cached insights and entries

## API Integration

The mobile app connects to the same Express.js backend as the web app:

- `GET /api/journal-entries` - Fetch user entries
- `POST /api/journal-entries` - Create new entry
- `GET /api/chat-messages` - Load chat history
- `POST /api/chat-messages` - Send chat message
- `GET /api/insights` - Get emotional analytics

## Deployment

### Development Build
```bash
npx expo build:android
npx expo build:ios
```

### Production Build
```bash
npx expo build:android --type app-bundle
npx expo build:ios --type archive
```

## Technical Notes

- **React Native**: 0.72.6
- **Expo SDK**: 49.0.0
- **Navigation**: React Navigation 6
- **Audio**: Expo AV for voice recording
- **Storage**: AsyncStorage for local data

## Next Steps

1. Implement speech-to-text conversion
2. Add push notifications for journaling reminders
3. Implement offline mode with local storage
4. Add biometric authentication
5. Create app store builds for distribution