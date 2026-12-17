Noty — Repository Documentation Plan (README.md)

Create a comprehensive, accurate README.md at the repository root documenting the Noty multi-user personal task manager, its Next.js and Firebase architecture, setup workflows, and per-user data isolation model.
User Review & Critical Decisions
The documentation plan incorporates your confirmed preferences from the clarification step so README.md reflects the live codebase rather than placeholder stack names.
Technology Stack Coverage: Document the actual implemented stack (Next.js App Router / React, Firebase Authentication, and Cloud Firestore with Tailwind CSS) rather than Express/MongoDB.
Screenshots Section: Include a structured Screenshots section with clear step-by-step instructions for capturing and embedding local application screenshots.
Setup Scope: Cover local development installation, Firebase Auth & Firestore rules setup, environment variable placeholders (with zero real secrets), and production build commands.

1. Overview & Core Concept
What It Does: Provides developers, reviewers, and contributors with a single authoritative guide explaining what Noty does, how its multi-user authentication and private task isolation work, and how to run or deploy it safely.
Target Audience / Persona: Engineers evaluating the repository, contributors setting up local development, and project owners configuring Firebase Authentication providers and Firestore security rules.
Key Value: Eliminates setup guesswork by aligning documentation directly with the live application configuration, security model, and available npm scripts.

2. Documentation Structure & Reader Journey
Reader Flow:
Project Overview & Key Features: Immediate summary of Noty's multi-user capabilities—registration, login/logout, profile and password management, task CRUD with due date/time and priority, and the interactive Pending / Overdue / Upcoming / Completed overview.
Technologies Used: Clear breakdown of the frontend framework, styling/animation libraries, authentication layer, and database/rules tooling.
Installation, Firebase Setup & Running the App: Copy-pasteable commands for installing dependencies, configuring Firebase Authentication providers (Email/Password + Google), deploying firestore.rules, starting the local server, and creating a production build.
Environment Variables & Security Notes: Explains .env.example variables and firebase-applet-config.json strictly using safe placeholders—never exposing real passwords, API keys, or credentials.
Architecture & Private Task Isolation: Concise explanation of how authentication, profile records, and user-scoped task subcollections keep every user's data private.
Screenshots: Dedicated section outlining the recommended views to capture (Sign-In / Registration, Task Workspace Overview, Task Detail / Form, and Profile Settings) and how to link them.

3. Key Product Decisions & Trade-Offs
Accurate Live Stack Documentation:
Chosen Approach: Document Next.js (React 19), Firebase Auth, and Cloud Firestore as the verified runtime stack.
Why: Matches the actual dependencies, scripts, and deployed Firestore security rules in the repository so every setup command works out of the box.
Alternatives Considered: Listing Express/MongoDB literally from the generic template, which would produce broken installation instructions.
Placeholder-Only Environment Guidance:
Chosen Approach: Reference .env.example variable names (GEMINI_API_KEY, APP_URL) and describe firebase-applet-config.json fields abstractly without copying literal credential values into README.md.
Why: Prevents accidental secret exposure in documentation while keeping local setup clear.
Alternatives Considered: Inlining configuration snippets directly into README.md, which risks leaking project keys.

4. Technical Architecture & Data Strategy
System & Isolation Diagram:
Text
┌───────────────────────────┐      Email/Password or Google      ┌──────────────────────────┐
│   Noty React Client UI    │ ─────────────────────────────────▶ │  Firebase Authentication │
│  (SignInGate, Workspace,  │                                    │   (Issues verified UID)  │
│   Task & Profile Modals)  │ ◀───────────────────────────────── └──────────────────────────┘
└─────────────┬─────────────┘
              │  Scoped queries & mutations (authReady + uid)
              ▼
┌───────────────────────────────────────────────────────────────────────────────────────────┐
│                                  Cloud Firestore Rules                                    │
│            Enforces request.auth.uid == userId & ownerId == request.auth.uid              │
└─────────────────────────────────────────────┬─────────────────────────────────────────────┘
                                              │
                                              ▼
                       ┌────────────────────────────────────────────┐
                       │  /users/{userId}                           │
                       │    └─ /tasks/{taskId} (private per user)   │
                       └────────────────────────────────────────────┘

5. Run the website:

  Install dependencies:

  Bash
  npm install

6.Start the development server:
  Bash
  npm run dev
  Open http://localhost:3000 in your browser.

Data Model & Isolation Summary:
User Accounts: Each user signs in via Email/Password or Google and maintains a private profile record storing display name, email, and bio, readable and writable only by that UID.
Private Tasks: Tasks live inside a user-scoped subcollection with strict server-side security rules checking ownership, field types, character bounds, and immutable creation timestamps.
Profile & Password Updates: Basic profile edits synchronize across Firebase Auth and Firestore, while password updates require re-authentication with the user's current password.
