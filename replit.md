# SCI - Sistema de Contagem de Impressão

## Overview

SCI (Sistema de Contagem de Impressão) is a SaaS platform for monitoring printers in corporate environments. The system is designed to work with restrictive corporate networks by using agents that only require outbound HTTPS connections. It provides multi-tenant capabilities with real-time monitoring, print counting, and comprehensive reporting for printer management across multiple companies.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript using Vite as the build tool
- **UI Library**: Shadcn/ui components built on Radix UI primitives
- **Styling**: Tailwind CSS with custom CSS variables for theming
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack Query (React Query) for server state management
- **Forms**: React Hook Form with Zod validation

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ESM modules
- **Database ORM**: Drizzle ORM with PostgreSQL dialect
- **Session Management**: Express sessions with PostgreSQL storage using connect-pg-simple
- **Development**: Hot reload with Vite middleware integration

### Database Design
- **Multi-tenant Architecture**: Company-based data isolation
- **Core Entities**:
  - Companies (tenant isolation)
  - Agents (data collectors per company)
  - Printers (managed by agents)
  - Print Counters (usage tracking)
  - Activity Logs (audit trail)
  - Users (authentication)
- **Schema Management**: Drizzle migrations with PostgreSQL UUID primary keys

### Authentication & Authorization
- Session-based authentication using Express sessions
- Multi-tenant access control at the company level
- User management system for administrative access

### Data Collection Architecture
- **Agent-based Collection**: Lightweight agents deployed in corporate networks
- **Outbound HTTPS Only**: Agents communicate via HTTPS to overcome firewall restrictions
- **Multiple Connection Modes**: Direct, proxy, and polling modes for different network configurations
- **Real-time Status Tracking**: Agent status monitoring with heartbeat mechanism

### API Design
- RESTful API endpoints with consistent error handling
- Zod schema validation for request/response data
- Comprehensive CRUD operations for all entities
- Real-time statistics and activity logging

## External Dependencies

### Database
- **Neon Database**: Serverless PostgreSQL with connection pooling
- **Database Driver**: @neondatabase/serverless with WebSocket support

### UI Components
- **Radix UI**: Comprehensive set of accessible component primitives
- **Lucide React**: Icon library for consistent iconography
- **Embla Carousel**: Carousel component for data presentation

### Development Tools
- **Vite**: Fast build tool with HMR support
- **TypeScript**: Type safety across frontend and backend
- **ESBuild**: Fast JavaScript bundler for production builds
- **Replit Integration**: Development environment integration with runtime error overlay

### CSS Framework
- **Tailwind CSS**: Utility-first CSS framework
- **PostCSS**: CSS processing with autoprefixer
- **Custom CSS Variables**: Theming system with light/dark mode support

### Validation & Forms
- **Zod**: Runtime type validation and schema generation
- **React Hook Form**: Form state management with performance optimization
- **Drizzle-Zod**: Integration between Drizzle ORM and Zod schemas

### Utilities
- **date-fns**: Date manipulation and formatting
- **clsx & class-variance-authority**: Dynamic className handling
- **nanoid**: Unique ID generation