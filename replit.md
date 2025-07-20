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

## Recent Changes

### July 15, 2025 - Navigation UI Overhaul with Prominent Hamburger Menu
- **Navigation Redesign**: Replaced complex sidebar with clean top navigation featuring prominent hamburger menu
- **Logo Update**: Integrated custom Manan logo throughout entire application replacing Sanskrit text
- **Enhanced Hamburger**: Made menu button larger and more prominent with border styling for better discoverability
- **Top Bar Layout**: Logo positioned top-left, hamburger menu top-right with optional "New Entry" button for journals page
- **Dropdown Navigation**: Comprehensive dropdown menu with all navigation options, active state indicators, and logout functionality
- **Mobile Responsive**: Optimized for both desktop and mobile with appropriately sized touch targets
- **User Preference**: Implemented per user feedback requesting more discoverable navigation over sidebar approach
- **Logo Refinement**: Removed redundant "Manan" text next to logo and increased logo size for better visibility
- **Immersive Design**: Removed white border below navigation for seamless, immersive user experience

### July 15, 2025 - Home Page Redesign with Bolt-Style Interface
- **Interface Redesign**: Updated home page to match Bolt's clean, centered dialog box design
- **Prompt as Heading**: Replaced generic heading with daily prompt as main title for personalized experience
- **Dialog Box Entry**: Added card-style dialog box for journal entry input with integrated voice controls
- **Voice Integration**: Embedded voice recording with live transcription directly in the dialog box
- **Recording Controls**: Added start/stop recording buttons with real-time timer and visual indicators
- **Enhanced UX**: Maintained keyboard shortcuts (Enter to submit) and improved visual feedback
- **Simplified Layout**: Cleaner design with prompt as focal point and dialog box for immediate action

### July 20, 2025 - Progressive Knowledge Graph Building During Onboarding
- **AI-Powered Knowledge Extraction**: Integrated Gemini AI to analyze responses at end of each onboarding section
- **Real-Time Knowledge Mapping**: Extracts structured insights (goals, values, fears, habits) as users progress
- **In-Place Goal Visualization**: Replaced popup overlay with elegant in-place "Your Goal Map" that flows naturally with content
- **User-Controlled Progress**: Added "Continue" button after visualization instead of auto-progression to next section
- **Clean Visualization Experience**: Hides previous questions during goal map display for focused insights viewing
- **Dynamic Loading Messages**: Shows "Understanding Your Goals..." for first sections, "Updating my understanding of you..." for later ones
- **Immediate Final Animation**: Removed delay on completion screen for smooth transition to final knowledge graph
- **Question Hiding Fix**: Completely hides regular onboarding content when visualization is active
- **Layout Cleanup**: Removed duplicate insights sections and text summaries for streamlined experience
- **Visual Graph Focus**: Replaced text-based node lists with proper visual knowledge graph component
- **Robust Error Handling**: Shows fallback visualization even when AI knowledge extraction fails or times out
- **Extended Timeout**: Increased AI processing timeout from 15s to 25s to reduce failures
- **User-Friendly Language**: Rebranded "Knowledge Graph" as "Goal Map" and "Understanding Your Goals" for better user comprehension
- **Neural Animation Integration**: Uses same brain/neural pathway animation from final onboarding throughout the flow
- **Enhanced Insights Display**: Shows personalized insights with "What I've learned about you" section after each visualization
- **Graceful Degradation**: Always shows visualization with helpful messages even if knowledge extraction fails
- **Demo Protection**: Knowledge extraction disabled for demo users to control AI costs
- **API Response Fix**: Fixed critical bug where frontend received Response objects instead of parsed JSON data
- **Smart Recommendations**: Added contextual suggestions for "success" question based on user's goals
- **Quick Fill Testing**: Added section-based pre-fill functionality for efficient testing of different onboarding stages

### July 20, 2025 - Enhanced Onboarding with Sectioned Progress UI  
- **Progress Indicator Redesign**: Replaced basic progress bars with step-by-step indicator showing 4 sections
- **Visual Step Tracking**: Circular indicators with checkmarks for completed sections, numbers for current/future
- **Section Headers**: Added clear section titles: "Getting to know you", "Your Primary Goal", "Core Values", "Current Habits"
- **Step Counter**: Shows current step within active section (e.g., "2 of 4") for clear progress tracking
- **Purple Theme Integration**: Progress indicators use app's purple accent color with smooth transitions
- **Enhanced UX**: Users can see exactly where they are and what's coming next in the onboarding flow

### July 15, 2025 - Fixed Onboarding Detection for Returning Users
- **Server-Side Detection**: Fixed onboarding detection to check user's server-side `onboardingCompleted` field first
- **Persistent State**: Onboarding completion now persists across devices and browser sessions
- **Fallback Support**: Maintained localStorage fallback for backward compatibility
- **User Experience**: Returning users no longer forced through onboarding flow unnecessarily

### July 11, 2025 - Integrated Conversational Onboarding Flow
- **Major Integration**: Added conversational onboarding flow to main app with automatic user detection
- **Simplified UX**: Updated mood suggestions to simple options like "😄 Excited", "😰 Anxious", "😌 Calm", etc.
- **Knowledge Graph Redirect**: After onboarding completion, users are automatically redirected to knowledge graph page
- **Complete UI Enhancements**: Added "Select multiple" subtitle, skip button functionality, and emoji mood suggestions
- **Neural Animation**: Created immersive brain/neural pathway animation during knowledge graph building
- **App Integration**: Onboarding automatically shows for new users on first login, seamlessly integrating with existing auth flow
- **Smart Detection**: App checks localStorage for onboarding completion and shows flow only when needed

### July 6, 2025 - Critical Security Fix: User Data Caching
- **CRITICAL FIX**: Eliminated all caching for user-specific API endpoints to prevent cross-user data contamination
- **Server-Side**: Disabled HTTP caching headers on knowledge graph and personal insights endpoints
- **Client-Side**: Removed React Query caching for user-specific data (staleTime: 0, gcTime: 0)
- **Data Integrity**: Fixed authentication session bug that allowed users to see cached data from other users
- **Security Enhancement**: Added explicit no-cache headers (no-cache, no-store, must-revalidate) for all personal data

### July 3, 2025 - AI Cost Protection and Demo Knowledge Graph Sync
- **AI Cost Protection**: Implemented comprehensive restrictions for demo users to prevent unauthorized AI API usage
- **Demo Mode Detection**: Added isDemoUser() helper to identify and restrict AI features for cost control
- **AI Feature Restrictions**: Disabled sentiment analysis, knowledge extraction, AI chat, and personal insights for demo accounts
- **One-Time Knowledge Sync**: Successfully performed AI knowledge extraction for demo account (29 nodes, 13 relationships from 6 entries)
- **Automatic Sync**: Demo account now automatically performs AI knowledge extraction on first server startup
- **Demo Experience**: Demo users can explore all features but AI operations are properly blocked while maintaining authentic knowledge graph data

### July 3, 2025 - Demo Account and Data Management
- **Demo Account Created**: Added demo@mananai.com account with password demo123 for easy testing
- **Synthetic Journal Data**: Generated 6 realistic journal entries spanning a week with varied emotions and themes
- **Removed Migration Feature**: Eliminated demo data migration functionality as it was a one-time transfer feature
- **Automated Demo Setup**: Demo account and data are automatically created when server starts
- **Logout Fix**: Fixed logout redirect issue using full page refresh instead of router navigation

### July 3, 2025 - Shared Navigation Component Implementation
- **Navigation Refactor**: Created reusable NavigationHeader component to eliminate code duplication across pages
- **Centralized Logout**: Moved logout functionality into shared component with consistent UI/UX across all pages
- **Component Features**: Supports customizable back button, New Entry button for journals page, and consistent dropdown menu
- **Code Efficiency**: Reduced maintenance overhead by consolidating navigation logic into single component
- **Consistent UX**: Ensured uniform logout behavior and navigation styling across journals, insights, knowledge graph, and profile pages

### July 3, 2025 - Simplified Email-Only Authentication
- **Streamlined User System**: Simplified registration to use only email and password (removed username and full name requirements)
- **Automatic Demo Data Migration**: Registration now automatically transfers all demo journal entries and knowledge insights to new user accounts
- **Updated Authentication Flow**: Modified login and registration forms to use email as primary identifier
- **Backend Compatibility**: Updated auth service to use email for both username field (backward compatibility) and email field
- **Simplified UI**: Removed complex migration checkbox interface in favor of automatic transfer with clear messaging
- **One-Time Migration**: Demo data transfer is designed as a one-time feature for preserving existing user exploration data

### July 2, 2025 - User Management System Implementation
- **Authentication System**: Added complete user registration and login flow with session management
- **Database Schema**: Enhanced users table with email, session tracking, and proper authentication fields
- **Security**: Implemented bcrypt password hashing and secure session tokens with expiration
- **API Routes**: Added authentication endpoints (/api/auth/register, /api/auth/login, /api/auth/logout, /api/auth/user)
- **Frontend**: Created login and register pages with form validation and error handling
- **Protected Routes**: App now requires authentication to access journal features
- **Session Management**: Cookie-based sessions with automatic cleanup and secure handling
- **Logout Functionality**: Added logout option to navigation dropdown with proper session cleanup

### July 2, 2025 - Profile Page Implementation
- **New Feature**: Added comprehensive Profile page with user information management
- **Database Schema**: Extended users table with profile fields (profilePicture, name, dateOfBirth, sex, relationship, location)
- **API Routes**: Added GET and PATCH endpoints for profile management (/api/profile)
- **Navigation Integration**: Added Profile tab to all page navigation menus
- **UI Design**: Consistent dark theme design matching existing app aesthetic with proper navigation header
- **Edit/Save Functionality**: In-place editing with form validation and error handling

### July 2, 2025 - Manan AI Coach Implementation
- **Major AI Upgrade**: Transformed AI from basic reflection to sophisticated "Manan" coaching system
- **Knowledge Graph Integration**: AI now references user's personal knowledge graph (Values, Goals, Fears, etc.)
- **Coaching Methodology**: Implemented GROW framework and motivational interviewing techniques
- **Contextual Responses**: AI provides personalized guidance based on established patterns and prior entries
- **Enhanced Prompts**: Updated both reflection and chat prompts to deliver hyper-personal coaching

### July 2, 2025 - Audio Recording System Completion
- **Schema Fix**: Added missing audio fields to journal entry validation schema
- **Audio Storage**: Fixed critical issue preventing audio data from being saved to database
- **Audio Playback**: Implemented audio players in recent entries and conversation views
- **Full Integration**: Voice recordings now capture, store, and display properly throughout the app

### June 30, 2025 - Knowledge Graph Data Integrity & Cleanup
- **Critical Fix**: Implemented automatic cleanup of orphaned knowledge data when journal entries are deleted
- **Sync Status Component**: Created intelligent sync status indicator with real-time progress tracking
- **Database Cleanup**: Added `cleanupKnowledgeForDeletedEntry()` method to maintain data integrity
- **Auto-invalidation**: Frontend now automatically refreshes knowledge graph when entries are deleted
- **UI Improvements**: Replaced manual extraction interface with streamlined sync status component

### June 30, 2025 - Personal Knowledge Graph Implementation
- **Major Feature**: Added comprehensive personal knowledge graph system
- **AI Knowledge Extraction**: Implemented automatic extraction of structured insights from journal entries using Google Gemini AI
- **Database Schema**: Extended with three new tables (knowledge_nodes, knowledge_relationships, knowledge_extractions) 
- **Knowledge Node Types**: Values, Goals, Fears, Desires, Habits, Roles, Events, Feelings, People, Context
- **Relationship Types**: supports, conflicts_with, linked_to, derived_from, triggered_by, evolved_from, associated_with
- **API Endpoints**: Added /api/knowledge-graph, /api/extract-knowledge, /api/personal-insights
- **Frontend**: Created Knowledge Graph page with extraction interface and visualization
- **Navigation**: Added Knowledge Graph to main menu

### Architecture Changes
- **Knowledge Extractor Service**: Gemini-powered service for extracting structured knowledge from journal text
- **Confidence Scoring**: AI confidence tracking for nodes and relationships (0-1 scale)
- **Evidence Tracking**: Linking extracted knowledge back to source journal entries
- **Personal Insights**: AI-generated insights based on accumulated knowledge patterns

## Changelog

- June 29, 2025. Initial setup
- June 30, 2025. Personal Knowledge Graph system implementation
- June 30, 2025. Fixed database connection issues and knowledge extraction processing. Confirmed knowledge graph uses authentic user journal data, not synthetic content.