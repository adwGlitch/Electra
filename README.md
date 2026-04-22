# ElectraQuest 2026 ⚡

A high-stakes, real-time, competitive online quiz platform built for IEEE IAS SB CE Kidangoor. 

ElectraQuest 2026 removes the complexity of managing live quiz events by providing an inherently secure, anti-cheat enabled environment with a real-time, auto-updating leaderboard. Driven completely by React on the frontend and powered seamlessly by Firebase Cloud Firestore on the backend.

## 🚀 Features

### **Participant Flow**
- **Strict Registration**: Requires Name, College, and Department before access.
- **Precision Timing**: Strict 10-second timer per question.
- **Reaction Speed Tracking**: Ranks participants automatically by how quickly they lock in answers.
- **Instant Result Submission**: Pushes the secure payload dynamically to the cloud on completion.
- **Anti-Cheat Lock**: The browser disables right-clicks, copying, and keyboard shortcuts. Switching tabs or exiting fullscreen instantly auto-submits their existing score and flags them on the leaderboard.

### **Admin Dashboard**
- **Live Leaderboard**: The dashboard strictly tracks and sorts participants by **Score** and then **Reaction Time**, automatically reorganizing ranks as Firebase pushes live updates without needing to refresh.
- **Live Analytics**: At-a-glance dashboard showing total registrations, disqualified users, and average session scores.
- **CSV Export**: Instantly export the master leaderboard to Excel/CSV for offline records.
- **Real-Time Question Management**: Add, edit, or delete questions directly from the dashboard. Changes sync live to any connected devices.
- **Participant Control**: Kick/Disqualify users instantly from the records.

## 💻 Tech Stack
- **Framework**: Built in Vite + React.js
- **Styling**: Vanilla CSS (Responsive Mobile-First Light Theme)
- **Icons & Animations**: `lucide-react` & `framer-motion`
- **Backend & Database**: Firebase Cloud Firestore 

## 🛠️ Setup Instructions

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Firebase
Create a project on the Firebase Console, enable Firestore (Start in Test Mode), and grab your `firebaseConfig`.
Open `src/firebase.js` and replace the placeholder config with your keys.

### 3. Run Development Server
```bash
npm run dev
```

### 4. Build for Production
```bash
npm run build
```

---
*If any technical error or doubt about it contact Adwaith Krishna S no 7025900705*
