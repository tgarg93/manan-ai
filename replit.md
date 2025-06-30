# MindfulJournal - AI-Powered Journaling Application

## Overview

MindfulJournal is a modern web application that combines journaling with AI-powered insights and analysis. Built with a React frontend and Express backend, the application enables users to record their thoughts through text or voice, analyze emotional patterns, and engage with an AI companion for reflection and support.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Styling**: Tailwind CSS with custom dark theme design system
- **UI Components**: Radix UI components with shadcn/ui styling
- **State Management**: TanStack Query for server state and React hooks for local state
- **Routing**: Wouter for lightweight client-side routing
- **Build Tool**: Vite with custom configuration for development and production

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **API Design**: RESTful API with structured endpoints
- **Middleware**: Custom logging and error handling middleware
- **Development**: Hot reload support with Vite middleware integration

### Database Architecture
- **ORM**: Drizzle ORM with PostgreSQL dialect
- **Database**: PostgreSQL (configured for Neon serverless)
- **Schema**: Type-safe schema definitions with Zod validation
- **Migrations**: Drizzle Kit for schema management

## Key Components

### Core Features
1. **Voice Recording**: Speech-to-text journaling with Web Speech API
2. **Text Journaling**: Rich text editor with auto-save functionality
3. **AI Analysis**: Google Generative AI (Gemini) for sentiment analysis and title generation
4. **Chat Interface**: AI companion for reflection and conversation
5. **Emotional Insights**: Sentiment tracking and emotion visualization
6. **Daily Prompts**: Curated prompts to inspire journaling

### Database Schema
- **Users**: User authentication and profile management
- **Journal Entries**: Core journaling data with AI-generated metadata
- **AI Reflections**: AI-generated insights for journal entries
- **Chat Messages**: Conversation history with AI companion
- **Daily Prompts**: Rotating prompts for user inspiration

### UI/UX Design
- **Design System**: Dark-first theme with purple/blue accent colors
- **Responsive**: Mobile-first design with adaptive layouts
- **Accessibility**: ARIA-compliant components with keyboard navigation
- **Progressive Enhancement**: Graceful degradation for speech features

## Data Flow

### Journal Entry Creation
1. User inputs content via voice or text
2. Frontend validates and processes input
3. Backend analyzes content with Gemini AI for sentiment and emotions
4. Entry stored in database with generated metadata
5. Real-time UI updates reflect new data

### AI Chat Interaction
1. User sends message to chat interface
2. Message stored in database with context
3. Gemini AI processes conversation history for contextual response
4. AI response streamed back to frontend with progressive display
5. Conversation state maintained for continuity

### Emotional Analytics
1. Backend aggregates sentiment data across time periods
2. Emotion breakdown calculated from AI analysis
3. Trend analysis computed for visualization
4. Frontend displays interactive charts and insights

## External Dependencies

### AI Services
- **Google Generative AI (Gemini)**: Powers sentiment analysis, title generation, and chat responses
- **Web Speech API**: Browser-native speech recognition for voice journaling

### Infrastructure
- **Neon Database**: Serverless PostgreSQL hosting
- **Replit**: Development and deployment platform
- **Vite**: Development server and build tool

### UI Libraries
- **Radix UI**: Accessible component primitives
- **Tailwind CSS**: Utility-first styling framework
- **Lucide Icons**: Icon library for consistent UI elements

## Deployment Strategy

### Development
- **Local Development**: Vite dev server with hot reload
- **Database**: Neon serverless PostgreSQL instance
- **Environment**: Node.js with ESM modules

### Production Build
- **Frontend**: Vite production build with static asset optimization
- **Backend**: esbuild compilation for Node.js deployment
- **Database**: Drizzle migrations for schema deployment

### Environment Configuration
- **Database URL**: Required environment variable for PostgreSQL connection
- **AI API Keys**: Google Generative AI API key for AI features
- **Session Management**: Prepared for authentication implementation

## User Preferences

Preferred communication style: Simple, everyday language.

## Mobile App Extension

### React Native Mobile App
Added a complete React Native mobile app using Expo framework:

- **Project Structure**: Created `mobile/` directory with full Expo setup
- **Navigation**: Implemented tab navigation (Journal, Insights) and stack navigation for detailed views
- **Core Screens**: 
  - JournalHomeScreen: Entry list with daily prompts
  - NewEntryScreen: Text and voice input for new entries
  - ConversationScreen: AI chat interface
  - InsightsScreen: Emotional analytics dashboard
- **API Integration**: Connects to existing Express.js backend
- **Voice Features**: Native audio recording with Expo AV
- **UI Design**: Dark theme matching web app design
- **Cross-Platform**: iOS and Android support

### Mobile-Specific Features
- Native microphone permissions
- Touch-optimized UI components
- Mobile-friendly chat interface
- Responsive design for different screen sizes
- Offline storage preparation (AsyncStorage)

## Changelog

Changelog:
- June 30, 2025. Created React Native mobile app with Expo
- June 29, 2025. Initial setup