# Smart Utility Toolkit 🛠️

A premium, feature-rich mobile utility app built with **Expo** and **React Native**. Designed with a sleek dark theme, glassmorphism aesthetics, and smooth animations for a modern, professional experience.

## ✨ Features

### 🔄 Unit Converter
- Convert between units across 5 categories: Length, Temperature, Weight, Volume, and Speed
- Instant real-time conversion with smart number formatting
- Swap units with animated interaction

### 🧮 Calculator
- Full-featured scientific calculator
- Clean, responsive button layout with haptic feedback
- Expression history and memory support

### ⏱️ Stopwatch & Timer
- Precision stopwatch with lap tracking
- Countdown timer with preset durations
- Background-safe timer operation

### ✅ Task / Checklist Manager
- Create, edit, and delete tasks
- Mark tasks as completed with visual feedback
- Priority levels (Low, Medium, High) with color coding
- Filter by All / Active / Completed
- Progress bar showing completion percentage
- Clear completed tasks in bulk
- **Persistent offline storage** via AsyncStorage

### 📝 Quick Notes
- Create and manage notes with rich color coding
- Search and filter functionality
- Edit and delete with confirmation dialogs
- **Persistent offline storage** via AsyncStorage

## 🎨 Design

- **Dark-first premium theme** with carefully curated color palette
- **Glassmorphism** card effects with subtle gradients
- **Smooth animations** powered by `react-native-reanimated`
- **Consistent design system** using shared Palette, Spacing, and BorderRadius tokens
- Purple/cyan accent gradient throughout the app

## 🏗️ Architecture

```
app/
├── _layout.tsx              # Root layout with dark theme
├── (tabs)/
│   ├── _layout.tsx          # Tab navigator configuration
│   ├── index.tsx            # Unit Converter
│   ├── calculator.tsx       # Calculator
│   ├── timer.tsx            # Stopwatch & Timer
│   ├── tasks.tsx            # Task / Checklist Manager
│   └── notes.tsx            # Quick Notes
components/                  # Reusable UI components
constants/
│   └── theme.ts             # Design system tokens
```

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- npm or yarn
- Expo CLI (`npx expo`)

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd hngmobile

# Install dependencies
npm install

# Start the development server
npx expo start
```

### Running on devices

- **iOS Simulator**: Press `i` in the terminal
- **Android Emulator**: Press `a` in the terminal
- **Expo Go**: Scan the QR code with the Expo Go app
- **Development Build**: Follow [Expo docs](https://docs.expo.dev/develop/development-builds/introduction/)

### Building APK

```bash
# Install EAS CLI
npm install -g eas-cli

# Build for Android
eas build --platform android --profile preview
```

## 🔧 Tech Stack

| Technology | Purpose |
|---|---|
| Expo SDK 54 | App framework |
| React Native 0.81 | Cross-platform UI |
| Expo Router | File-based navigation |
| React Native Reanimated | Animations |
| AsyncStorage | Persistent local storage |
| Expo Linear Gradient | Gradient backgrounds |
| MaterialCommunityIcons | Icon system |

## 📱 Offline Support

All data (tasks and notes) is persisted locally using `@react-native-async-storage/async-storage`. The app works fully offline with no server dependency.

## 📄 License

This project is private and built as part of the HNG Mobile Development Internship.
