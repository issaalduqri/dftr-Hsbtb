# Daftar Hisabat

## Overview

Daftar Hisabat is a personal finance/accounting ledger mobile application built with Expo (React Native). The app allows users to manage contacts and track debit/credit transactions against those contacts. It's an Arabic-language app ("دفتر حسابات" means "Account Book") with features for adding contacts, recording transactions, viewing reports, and importing/exporting data backups.

The app currently uses **local storage** (AsyncStorage) for all data persistence on the client side. There is a server component (Express) set up with Drizzle ORM and PostgreSQL configuration, but the server routes are essentially empty — the app functions as a client-only application at this time.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend (Expo / React Native)

- **Framework**: Expo SDK 54 with React Native 0.81, using the new architecture (`newArchEnabled: true`)
- **Routing**: expo-router v6 with file-based routing. The app uses a tab layout with 4 tabs (Home, Contacts, Reports, Settings) plus modal screens for adding/editing contacts and transactions
- **State Management**: Local component state with `useState` and `useFocusEffect` for data refreshing. TanStack React Query is installed and configured (`lib/query-client.ts`) but currently used minimally — data fetching is done directly from AsyncStorage
- **Data Storage**: All app data (contacts, transactions) is stored locally using `@react-native-async-storage/async-storage` via the `lib/storage.ts` module. Each entity uses UUID generation via `expo-crypto`
- **Typography**: Cairo font family (Arabic-optimized Google Font) with Regular, SemiBold, and Bold weights
- **UI Components**: Custom components with no external UI library. Uses `expo-haptics` for tactile feedback, `expo-blur` for glass effects, and `react-native-reanimated` for animations
- **Screen Presentation**: Modal screens use `formSheet` presentation with sheet detents for add/edit flows

### Tab Structure
- **Home (`index.tsx`)**: Dashboard with total debit/credit summary, recent transactions, and top contacts
- **Contacts (`contacts.tsx`)**: Contact list with balances, add/delete functionality
- **Reports (`reports.tsx`)**: Financial reports with filtering (all/debtors/creditors)
- **Settings (`settings.tsx`)**: Data export (JSON), import, and clear all data functionality

### Data Model (Client-Side)
- **Contact**: `id`, `name`, `phone?`, `notes?`, `createdAt`
- **Transaction**: `id`, `contactId`, `type` (debit/credit), `amount`, `description`, `date`, `createdAt`
- Transactions are linked to contacts via `contactId`
- Balance calculation: debit amounts minus credit amounts per contact

### Backend (Express Server)

- **Framework**: Express 5 running on Node.js with TypeScript (compiled via `tsx` for dev, `esbuild` for production)
- **Current State**: The server is set up with CORS handling and static file serving for production builds, but has **no application API routes** defined yet. The `server/routes.ts` file creates an HTTP server with no endpoints
- **Storage Layer**: `server/storage.ts` has a `MemStorage` class with User CRUD operations (in-memory Map), but this is not connected to anything meaningful
- **Database Config**: Drizzle ORM is configured for PostgreSQL (`drizzle.config.ts`) with a schema in `shared/schema.ts` that only defines a `users` table. This schema is not used by the app's actual features
- **CORS**: Configured to allow requests from Replit domains and localhost origins

### Build & Deployment
- **Development**: Two processes — `expo:dev` for the Expo dev server and `server:dev` for the Express server
- **Production**: Static web build via custom `scripts/build.js` that bundles the Expo app, then served by Express alongside the API
- **Database Migrations**: Drizzle Kit with `db:push` command, though no meaningful schema exists yet

### Key Design Decisions
1. **Client-first architecture**: All data lives on-device via AsyncStorage, making the app work offline. The server infrastructure exists but is unused for data
2. **Arabic RTL interface**: The app uses Arabic text throughout with Cairo font for proper Arabic rendering
3. **File-based data backup**: Export/import via JSON files using `expo-file-system`, `expo-sharing`, and `expo-document-picker`
4. **Modal forms**: Contact and transaction forms use iOS-style form sheets rather than full-screen navigation

## External Dependencies

### Core Framework
- **Expo SDK 54**: Mobile app framework with managed workflow
- **React Native 0.81**: Cross-platform mobile UI
- **expo-router 6**: File-based navigation

### Data & Storage
- **AsyncStorage**: On-device key-value storage for all app data
- **Drizzle ORM + PostgreSQL**: Configured but not actively used for app features. Uses `DATABASE_URL` environment variable
- **drizzle-zod**: Schema validation integration (configured for users table only)

### Server
- **Express 5**: HTTP server for API and static file serving
- **pg**: PostgreSQL client (installed but minimally used)
- **http-proxy-middleware**: Used in development to proxy Expo requests

### UI & UX
- **@expo-google-fonts/cairo**: Arabic font family
- **expo-haptics**: Tactile feedback on actions
- **expo-blur / expo-glass-effect**: Visual blur effects
- **react-native-reanimated**: Animation library
- **react-native-gesture-handler**: Touch gesture handling
- **react-native-keyboard-controller**: Keyboard-aware scrolling
- **@expo/vector-icons / Ionicons**: Icon set

### Data Management
- **@tanstack/react-query**: Async state management (configured, minimally used)
- **expo-crypto**: UUID generation for entity IDs
- **expo-file-system**: File operations for data export
- **expo-sharing**: Share files with other apps
- **expo-document-picker**: Import backup files
- **zod**: Schema validation

### Environment Variables
- `DATABASE_URL`: PostgreSQL connection string (required for server/Drizzle)
- `EXPO_PUBLIC_DOMAIN`: Public domain for API requests from the client
- `REPLIT_DEV_DOMAIN`: Replit development domain (auto-set by Replit)
- `REPLIT_DOMAINS`: Comma-separated list of Replit domains for CORS