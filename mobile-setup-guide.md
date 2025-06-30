# MindfulJournal Mobile App Setup Guide

## Overview
This guide outlines the steps to convert the web-based MindfulJournal app into a mobile app using React Native and Expo.

## Architecture Changes Required

### 1. Create New Expo Project Structure
```
mobile/
├── App.js
├── app.json
├── package.json
├── components/
├── screens/
├── services/
└── assets/
```

### 2. Component Migration Strategy
- Convert React components to React Native components
- Replace HTML elements with React Native equivalents:
  - `div` → `View`
  - `button` → `TouchableOpacity` or `Pressable`
  - `input` → `TextInput`
  - `p`, `h1`, etc. → `Text`
- Replace CSS/Tailwind with React Native StyleSheet

### 3. Navigation Changes
- Replace Wouter with React Navigation
- Implement stack navigation for journal entries
- Add tab navigation for main sections

### 4. Key Adaptations Needed

#### UI Components
- Remove shadcn/ui components (web-only)
- Implement custom React Native UI components
- Use React Native UI libraries like NativeBase or Tamagui

#### Styling
- Convert Tailwind classes to StyleSheet objects
- Implement responsive design for different screen sizes
- Use React Native's Dimensions API

#### Voice Recording
- Replace Web Speech API with Expo AV or react-native-voice
- Handle permissions for microphone access

#### AI Integration
- Keep existing Gemini API integration
- Ensure API calls work with React Native networking

### 5. Required Dependencies
```json
{
  "expo": "~49.0.0",
  "@react-navigation/native": "^6.1.0",
  "@react-navigation/stack": "^6.3.0",
  "@react-navigation/bottom-tabs": "^6.5.0",
  "expo-av": "~13.4.0",
  "expo-sqlite": "~11.3.0",
  "react-native-elements": "^3.4.0",
  "react-native-vector-icons": "^10.0.0"
}
```

## Implementation Steps

### Step 1: Project Setup
1. Create new Replit with Expo template
2. Initialize Expo project structure
3. Set up basic navigation

### Step 2: Backend Adaptation
- Keep existing Express backend
- Ensure CORS is configured for mobile requests
- Test API endpoints with mobile client

### Step 3: Component Migration
1. Start with core components:
   - Journal entry form
   - Entry list
   - AI chat interface
2. Convert styling gradually
3. Test on Expo Go app

### Step 4: Platform-Specific Features
- Implement native voice recording
- Add push notifications for reminders
- Handle device storage for offline access

### Step 5: Testing & Deployment
- Test on iOS and Android via Expo Go
- Build standalone apps when ready
- Deploy to app stores

## Challenges to Address

1. **Styling Migration**: Significant effort to convert web CSS to React Native styles
2. **Component Libraries**: Need to find React Native alternatives for current UI components
3. **Voice Recording**: Different implementation required for mobile
4. **Database**: Consider using SQLite for offline functionality
5. **Authentication**: Implement secure mobile authentication

## Recommended Approach

1. **Start Small**: Begin with a minimal viable mobile app
2. **Progressive Migration**: Convert features one by one
3. **Hybrid Approach**: Consider keeping web app and mobile app in sync
4. **Use Expo Managed Workflow**: Easier deployment and updates

## Next Steps

Would you like me to:
1. Create a new Expo project structure in this Replit?
2. Start migrating specific components?
3. Set up the backend to work with mobile clients?
4. Focus on a particular aspect of the mobile conversion?