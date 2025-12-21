# 🚆 OnTrack  
**AI-Driven Fleet Management Dashboard for Rail Operations**

OnTrack is a **high-fidelity, AI-powered fleet management platform** designed for modern rail operations. It combines real-time monitoring, intelligent decision support, and secure operational controls into a single unified dashboard.

The system is built with a **safety-first philosophy**, ensuring that all AI-recommended actions are explicitly reviewed and confirmed by operators before execution.

---

## 📌 Key Highlights

- AI-assisted operational control using natural language  
- Real-time fleet synchronization across all trainsets  
- Enterprise-grade audit trails and safety confirmations  
- Token-optimized AI context handling for scalability  
- Modern, high-performance frontend architecture  

---

## 🧠 Core Features

### 1. AI Fleet Assistant (Intelligence Layer)

- **Natural Language Commands**  
  Control and query fleet operations using plain English  
  > Example: *“Put T-105 on the Blue Line”*

- **Context-Aware Intelligence**  
  The AI receives a **minimized, token-optimized snapshot** of the fleet state, enabling accurate reasoning without exceeding token limits.

- **Action Confirmation Workflow**  
  All AI-proposed operational changes must be **manually approved** before being applied.

- **Google Search Grounding**  
  The assistant can retrieve external data using live web search and provides **verifiable source links** directly in the chat.

- **Rate-Limit Protection**  
  Automatic **60-second cooldown mechanism** when the Gemini API quota is reached.

---

### 2. Fleet Dashboard & Real-Time Monitoring

- **Live Status Tracking**  
  Real-time synchronization with Firestore for all **40 trainsets**.

- **System Integration Mocking**
  - IBM Maximo maintenance status  
  - Cleaning schedules  
  - Rolling-stock, signalling, and telecom certificates  

- **Interactive Train Cards**
  - Change service status (Revenue / Standby / Maintenance)
  - Update system-level properties  

- **Alert System**
  - Open job cards  
  - Expired certificates  
  - Maintenance blocks  

---

### 3. Automated Scheduling & Planning

- **AI-Generated Induction Planning**  
  Generates daily deployment plans based on:
  - Mileage thresholds  
  - Maintenance needs  
  - Branding and contractual constraints  

- **Strategy Reasoning**  
  Each plan includes a **human-readable explanation** of deployment logic.

---

### 4. Operational Tools

- **Activity Feed (Audit Trail)**  
  Real-time log of all manual and AI-triggered actions.

- **Smart Filtering**
  - Service status  
  - Custom properties  

- **Certificate Management**
  - Renew expiring or expired safety certificates via modals.

---

### 5. Secure Access & Authentication

- **Firebase Authentication**
  - Google Sign-In  
  - Email / Password login  

- **Protected Routes**
  - Dashboard access restricted to authenticated users.

---

## 🧱 Technology Stack

### Frontend
- **React 19.0**
- **Vite 6.0**
- **TypeScript 5.7**
- **Tailwind CSS 3.4**
- Custom SVG-based UI components

### Backend & Infrastructure
- **Firebase 11.2**
  - Firestore (Real-time NoSQL database)
  - Firebase Authentication

### Artificial Intelligence
- **Google Gemini SDK (`@google/genai`)**
  - Model: **gemini-3-flash-preview**
  - Optimized for low latency and high context

### Deployment
- Vercel / Cloud platforms
- Custom `vite.config.ts` for environment variable mapping

---

## ⚙️ Architecture Principles

- Safety-first AI execution  
- Token-efficient intelligence  
- Real-time state consistency  
- Enterprise-inspired UX patterns  

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- Firebase project (Firestore + Auth enabled)
- Google Gemini API access

### Installation

```bash
git clone https://github.com/your-username/ontrack.git
cd ontrack
npm install
