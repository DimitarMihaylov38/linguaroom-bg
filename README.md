# LinguaRoom BG

LinguaRoom BG is a mobile app for people learning English or German. Users can create language rooms and chat with other learners in real time.

**Android APK:** [Download / install LinguaRoom BG](https://expo.dev/accounts/dimitarmihaylov38/projects/linguaroom-bg/builds/60646c72-50b8-40da-b726-8434042eca8e)


## Run locally

Requirements: Node.js, npm, Expo Go, and a Supabase project.

Install the dependencies:

```bash
npm install
```

Start the app:

```bash
npx expo start --tunnel
```

Create a `.env` file in the project folder:

```env
EXPO_PUBLIC_SUPABASE_URL=your_supabase_url
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
```

Scan the QR code with Expo Go. The Android APK also works without Expo Go.


## Tech stack

React Native, Expo, React Navigation (Stack and Tabs), and Supabase (authentication, database, storage, and real-time updates).

## Functional Guide

### 1. Project Overview

**Application name:** LinguaRoom BG  
**Category:** Language learning / Group chat

The app connects people who want to practice English or German. They can find a room for their language and level, create their own rooms, and chat with other users.

### 2. User Access & Permissions

**Guest:** Can open the Login and Register screens.  
**Signed-in user:** Can browse rooms, view room details, enter chats, create rooms, manage their own rooms, edit or delete their own rooms, and use the Profile screen.

### 3. Authentication & Session Handling

On startup, the app checks the existing Supabase session. Users without a session see Login and Register; signed-in users go to the main app. Registration requires email confirmation. Logging out returns the user to the authentication screens. Supabase persists the session so users remain signed in after restarting the app.

### 4. Navigation Structure

A root Stack Navigator separates authentication screens from the main app and detail screens. The main app uses three bottom tabs: **Rooms**, **My Rooms**, and **Profile**. Other Stack screens include Create Room, Room Details, Edit Room, Chat, and Camera.

### 5. List → Details Flow

The **Rooms** screen loads rooms from Supabase. Users can pull down to refresh the list or select a room to open its details. The selected room's data is passed through navigation parameters. From the details screen, users can continue to the room's chat.

### 6. Data Source & Backend

The app uses a real Supabase backend. Rooms, messages, profiles, and authentication data are stored online rather than in hardcoded local lists. Supabase Realtime updates the chat and typing indicators.

### 7. Data Operations (CRUD)

- **Read:** Display available rooms, room details, messages, and user data.
- **Create:** Create a room and send chat messages.
- **Update:** Edit a room owned by the signed-in user.
- **Delete:** Delete a room owned by the signed-in user.

The app refreshes the relevant screens after changes and shows loading or error feedback when needed.

### 8. Forms Used

Login, Register, Create Room, and Edit Room are the main forms.

### 9. Validation Rules

- **Email:** Required and must have a valid format.
- **Password:** Required, at least 8 characters, with uppercase and lowercase letters and a number; leading or trailing spaces are not allowed.
- **Confirm password:** Must match the password.
- **Room name:** Required, 3–80 characters after trimming spaces.
- **Room description:** Maximum 500 characters.

Language and level use custom selection controls. The chat has a Switch to show or hide typing indicators. Scrollable, keyboard-aware layouts keep form inputs usable.

### 10. Native Device Features

The app uses the device camera to take a profile photo. The image is uploaded to Supabase Storage and can be displayed as the user's avatar.

### 11. Typical User Flow

1. Register with an email address, confirm the email, and log in.
2. Browse language rooms or create one by choosing a language and level.
3. Open a room, view its details, and enter the chat.
4. Exchange messages, view typing indicators, and manage your own rooms from **My Rooms**.
5. Update your profile photo or log out from **Profile**.

### 12. Error & Edge Case Handling

The app displays feedback for invalid form fields, failed authentication, and unsuccessful network operations. Loading states are shown while data is being fetched. Empty lists and missing content are handled in the interface.

### How to Test the Chat

Create two accounts and sign in on two Android devices, or on a device and an emulator. Join the same room and exchange messages. Typing indicators can be enabled or disabled with the Switch in the chat. Each new user must confirm their email before signing in.
