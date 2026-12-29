# USAS Internship Management System (UIMS)
### Final Year Project — Report Summary & Reference Document

> A web-based system that lets Universiti Sultan Azlan Shah (USAS) students find and apply for internship placements, lets academic supervisors review and place them, and lets administrators manage companies and staff. This document summarises the implemented system to support writing the FYP report.

---

## 1. Abstract

The **USAS Internship Management System (UIMS)** is a web application that digitises and centralises the university's industrial internship placement process. Traditionally, matching students to host companies, tracking applications, assigning academic supervisors, and collecting post-placement evaluations is handled through scattered emails, spreadsheets, and paper forms. UIMS replaces this with a single role-based platform.

The system supports **three user roles** — Student, Staff (academic supervisor), and Administrator. Students browse a directory of vetted host companies and apply directly; academic supervisors take students under their supervision, review their applications, and assign successful students to companies (creating an official internship record); administrators register companies and create student and staff accounts. After a placement, students submit a company review and supervisors record an evaluation, closing the feedback loop.

The system is implemented as a **single-page application (SPA)** using React and Tailwind CSS, connected to a **Node.js/Express server** with a normalised **PostgreSQL** database. It can also run as a stand-alone demo in the browser, without the server.

---

## 2. Introduction

### 2.1 Background
Industrial training (internship) is a mandatory component of most USAS undergraduate programmes. Coordinating it involves multiple stakeholders: students seeking placements, host companies offering positions, academic staff supervising students, and an administrator overseeing the programme. Managing this manually is slow, error-prone, and hard to audit.

### 2.2 Problem Statement
- Students lack a single place to **discover host companies** and **track the status** of their applications.
- Staff have no structured tool to **review applications**, **assign placements**, and **record evaluations**.
- Administrators struggle to **maintain company records** and gain a **system-wide overview** of placements.
- Communication and records are fragmented across email, spreadsheets, and paper.

### 2.3 Objectives
1. To design a centralised, role-based internship management system for students, staff, and administrators.
2. To allow students to **self-register**, browse host companies with full details (criteria, allowance, ratings), and **apply online**.
3. To allow staff to **supervise students**, **review applications**, and **assign students to companies**, automatically creating internship records.
4. To allow administrators to **register companies** and **create student and staff accounts**, and to monitor placements through a dashboard.
5. To capture **post-placement feedback** — student reviews of companies and supervisor evaluations of students.

### 2.4 Scope
**In scope:** user registration/login, role-based dashboards, company directory and application, supervisor assignment and placement, internship records, reviews and evaluations, company/user/internship management, and analytics dashboards.

**Out of scope:** payment, email/SMS notifications, and verification of email ownership at registration.

---

## 3. System Overview & Actors

| Actor | Description | Key responsibilities |
|-------|-------------|----------------------|
| **Student** | Self-registers (the only role with public sign-up), or is created by an administrator. | Build profile, browse companies, apply, track applications, view internship, submit company review. |
| **Staff** | Created by the Administrator. Acts as an **academic supervisor**. | Take students under supervision, review their applications, assign them to companies, evaluate interns. |
| **Administrator** | Seeded into the system ("created by the developer"). | Create student and staff accounts, register companies, monitor all placements and users. |

> **Design decision:** Earlier the design split staff into *Coordinator* and *Supervisor*. The final design **unifies them into one Staff role** — every staff member is an academic supervisor who manages their own students end-to-end.

---

## 4. Functional Requirements

### 4.1 Student
- FR-S1: Register a student account (full name, email, password typed twice, matrix number, course, CGPA). The two passwords must match; the second one is only checked on the page and never sent. There is no username to choose: the matrix number is used for signing in and as the display name. Only USAS students can register: the email must end in `@student.usas.edu.my` and the matrix number must be `I` or `D` followed by 8 digits (e.g. `I23200001`).
- FR-S2: Log in with their matrix number and password / log out.
- FR-S3: View a personal dashboard (progress line with the next step, current internship, recent applications, suggested companies). The main button opens the internship while the student has an active one, otherwise the company directory.
- FR-S4: Browse a **directory of companies**; filter by field and search by name/field/location.
- FR-S5: View a company's **full details** — description, selection criteria, valued skills, estimated monthly allowance, intern rating breakdown, past-intern reviews, and contact email.
- FR-S6: **Apply** to a company with a motivation statement. Not available while the student has an active (pending or ongoing) internship; re-applying after a rejection is allowed. Requires an approved resume (FR-S11) and an academic supervisor; until then the company page says what is missing instead of offering Apply.
- FR-S7: Track all applications and their status; **withdraw** a pending application (after confirming).
- FR-S8: View internship details, including the supervisor's evaluation.
- FR-S9: **Submit a review** (star rating + comment) of the company once the internship is completed. The rating is added to the company's overall rating. The student can **correct the review** later, which also corrects the rating. Other students see it as written by a "Former intern"; supervisors and administrators see the name.
- FR-S10: View and edit profile (skills, phone, CGPA, bio).
- FR-S11: **Submit a resume** (PDF, under 1 MB) in My Profile. The student is taken there on login until one is submitted, and cannot apply to companies until an administrator approves it. If changes are requested, the student sees the feedback and resubmits.
- FR-S12: Receive **in-app notifications** about resume decisions, supervisor changes, application decisions and internship progress.
- FR-S13: **Change password** in My Profile (all roles). Accounts created by an administrator get a notification to replace the temporary password.

### 4.2 Staff (Academic Supervisor)
- FR-T1: Log in with their 4-digit staff number and password / log out.
- FR-T2: View a dashboard (students supervised, applications to review, ongoing internships, evaluations due).
- FR-T3: **Take a student under supervision** (assign self as the student's academic supervisor) from a searchable list of unsupervised students.
- FR-T4: **Review applications** submitted by their own supervised students. If the student is moved to another supervisor in the meantime, the decision is refused.
- FR-T5: **Assign a student to a company** (approve an application), specifying start/end dates (the start date cannot be in the past) — this creates an internship record with the staff as supervisor. Refused if the student already has an active internship or the company has no intake slots left. The student's other open applications are withdrawn automatically.
- FR-T6: **Reject** an application with feedback (required), or mark it *under review*.
- FR-T7: **Evaluate** an intern — rate company performance, professional score, and write a suitability note. Available once the internship has started. The supervisor who wrote it can **correct it** later; the student is notified and the date of the change is shown.
- FR-T8: Mark a pending internship as started, and an ongoing internship as completed (each after confirming). Started before its planned start date, the internship records today as its start date; completed before its planned end date, it records today as its end date.
- FR-T9: Remove a student from supervision (after confirming), unless they have an active or unevaluated internship.
- FR-T10: **View the resume** of any student they supervise.
- FR-T11: Receive in-app notifications when their students apply, withdraw an application or submit a review, and when students are assigned to or moved from them.
- FR-T12: Open the matching list directly from the dashboard figures (to review, ongoing, evaluations due).
- FR-T13: Open a **student's profile** from the applications list or student list: matrix number, CGPA, phone, email, bio, skills and resume.
- FR-T14: **Cancel a placement** that is pending or ongoing, with a reason the student can read. The intake slot is freed, the related application is closed, and the student can apply again.
- FR-T15: **Search** their own students by name, matrix number, course or company.

### 4.3 Administrator
- FR-A1: Log in with their username and password / log out. Only administrators sign in with a username.
- FR-A2: View a system dashboard with KPIs and charts (applications by status, placements by company, recent placements).
- FR-A3: **Register a company** with full details (field, location, contact, allowance range, intake slots, skills, selection criteria, description), and **edit** it later. Company names must be unique. A company can be removed only while it has no applications or internships.
- FR-A4: Search companies by name, field, location or contact, and view a company's detail page with its applications and interns.
- FR-A5: **Create student and staff accounts** with a temporary password. Emails, matrix numbers and staff numbers must be unique. Students and staff get no username to type: theirs is always their matrix or staff number, and follows it when that number is corrected. The administrator can also **edit** an account, **set a new temporary password**, or **remove** it (students without internship records; staff who supervise no students or internships).
- FR-A6: View all students and staff (with supervisor assignment and placement status), searchable by name, username, email, matrix number, course, department or supervisor.
- FR-A7: View all internships across the university, with filtering and search (by student, matrix number, company, field or supervisor).
- FR-A8: **Assign, change or remove a student's supervisor**, seeing each staff member's department and current number of students. Students without a supervisor are listed separately. A supervisor cannot be changed while the student has an active or unevaluated internship.
- FR-A9: **Review student resumes** — view the PDF, then approve it or ask for a new one with feedback. The list is searchable.
- FR-A10: Receive in-app notifications when a student registers and needs a supervisor, when a resume is submitted, or when a staff member removes a student from supervision.
- FR-A11: **Read the supervisor's evaluation and the student's review** of any internship, from the Internships page (read-only).
- FR-A12: **Change their own name, username and email** in My Profile.

---

## 5. Non-Functional Requirements
- **Usability:** clean, consistent, role-aware interface; responsive across mobile, tablet, and desktop.
- **Accessibility:** sufficient colour contrast, visible keyboard focus states, labelled form inputs, menus and pop-ups that close with Escape, reduced-motion support, and a light or dark theme that each person chooses.
- **Performance:** single-page application with instant client-side navigation and no full page reloads.
- **Maintainability:** modular component-based architecture with a central data/state layer.
- **Portability:** runs in any modern browser; the server runs on any system with Node.js and PostgreSQL.

---

## 6. System Architecture

UIMS follows a **client–server architecture**: a single-page application in the browser, and a server that holds the data and enforces every rule.

```
┌──────────────────────────────┐
│ Browser (SPA)                │
│  React pages per role        │
│  AppContext: queries, actions│
└──────────────┬───────────────┘
               │ HTTPS, same address for pages and /api
┌──────────────▼───────────────┐
│ Cloudflare Pages             │
│  Website files               │
│  /api → passed to the server │
└──────────────┬───────────────┘
               │ HTTPS + shared key
┌──────────────▼───────────────┐
│ Server (Tencent Cloud)       │
│  Caddy (HTTPS certificate)   │
│  Express: sessions, checks,  │
│  workflow rules, resumes     │
│  PostgreSQL: all records     │
└──────────────────────────────┘
```

- **Presentation layer:** React function components, organised by role, styled with Tailwind CSS utility classes and a custom design token system. `AppContext` gives them **lookups** (entity fetch by id), **queries** (derived/joined data) and **actions** (changes such as *apply*, *assign to company*, *create staff*).
- **Application/logic layer:** each action is one request, `POST /api/actions/<name>`. The server checks who is asking and what they sent, runs the workflow rule in `shared/rules.js`, and saves the result in one database transaction. Changes run one at a time, so two people cannot take the same student or the last intake slot.
- **Data layer:** PostgreSQL holds the entities in §8, the uploaded resumes and the sign-in sessions. The server sends each person only the records they may see.

**Demo mode:** `npm run dev` runs the same pages and the same rules without a server, on sample data kept in the browser (`localStorage` and IndexedDB). The published website does not contain the demo data or the demo sign-in buttons. It has its own demo accounts (marked `is_demo` in the database): only someone signed in to one of them sees "Switch role", which moves to another demo account without a password. The server checks that both accounts are demo accounts, so a real account never sees the menu and can never be switched to.

---

## 7. Technology Stack

| Layer | Technology | Reason |
|-------|------------|--------|
| Language | JavaScript (ES2020+, JSX) | Standard for React SPAs. |
| UI library | **React 18** | Component-based, declarative UI, huge ecosystem. |
| Build tool / dev server | **Vite 6** | Fast hot-reload dev server and optimised production builds. |
| Styling | **Tailwind CSS v4** | Utility-first styling with a custom design-token theme. |
| Routing | **React Router v7** | Declarative, role-protected client-side routing. |
| Icons | **lucide-react** | Consistent, lightweight SVG icon set. |
| Charts | Custom **SVG** components | Lightweight donut and bar charts without an extra dependency. |
| State management | **React Context API** | Central app state and business logic without external libraries. |
| Server | **Node.js** + **Express 5** | Same language as the front end, so both use the same workflow rules. |
| Database | **PostgreSQL** | Relational, with transactions and constraints that protect the workflow. |
| Hosting | **Cloudflare Pages** (website), **Tencent Cloud Lighthouse** + **Caddy** (server) | Fast website delivery; a server under our control with automatic HTTPS. |
| Automated tests | **Vitest** + **React Testing Library** | Run the rules and the real pages in a simulated browser with one command. |

---

## 8. Data Model (Database Design)

The system is built around **ten core entities**. All `*_id` fields are primary keys; `*_id` fields referencing another table are foreign keys.

### 8.1 Entity-Relationship Diagram (Mermaid)

```mermaid
erDiagram
    USER ||--o| STUDENT : "is a"
    USER ||--o| STAFF : "is a"
    USER ||--o| ADMINISTRATOR : "is a"
    ADMINISTRATOR ||--o{ COMPANY : registers
    STAFF ||--o{ STUDENT : supervises
    STUDENT ||--o{ APPLICATION : submits
    COMPANY ||--o{ APPLICATION : receives
    STUDENT ||--o{ INTERNSHIP : undertakes
    STAFF ||--o{ INTERNSHIP : supervises
    COMPANY ||--o{ INTERNSHIP : hosts
    INTERNSHIP ||--o| STUDENT_REVIEW : has
    INTERNSHIP ||--o| SUPERVISOR_COMMENT : has
    USER ||--o{ NOTIFICATION : receives

    USER {
        string user_id PK
        string username
        string password
        string email
        string role
        string name
    }
    STUDENT {
        string student_id PK
        string user_id FK
        string matrix_no
        string course
        float cgpa
        string supervisor_id FK
        object resume
    }
    STAFF {
        string staff_id PK
        string user_id FK
        string department
        string title
    }
    ADMINISTRATOR {
        string admin_id PK
        string user_id FK
    }
    COMPANY {
        string company_id PK
        string registered_by FK
        string company_name
        string field_of_work
        string email
        int salary_min
        int salary_max
    }
    APPLICATION {
        string application_id PK
        string student_id FK
        string company_id FK
        string status
        date date_applied
        string reviewed_by FK
    }
    INTERNSHIP {
        string internship_id PK
        string student_id FK
        string supervisor_id FK
        string company_id FK
        string status
        date start_date
        date end_date
    }
    STUDENT_REVIEW {
        string review_id PK
        string internship_id FK
        int rating
        string comment
        date date_created
        date date_updated
    }
    SUPERVISOR_COMMENT {
        string comment_id PK
        string internship_id FK
        int company_performance_rating
        int professional_score
        string suitability_note
        date date_created
        date date_updated
    }
    NOTIFICATION {
        string notification_id PK
        string user_id FK
        string text
        string link
        boolean read
    }
```

### 8.2 Relationships (summary)
- **User → Student / Staff / Administrator:** one-to-one (each user account has exactly one role profile).
- **Staff → Student:** one-to-many (`Student.supervisor_id`) — a staff member is the academic supervisor of many students.
- **Administrator → Company:** one-to-many — the admin registers companies.
- **Student → Application** and **Company → Application:** one-to-many — a student applies to many companies; a company receives many applications.
- **Student / Staff / Company → Internship:** one-to-many — a student undertakes internships, a staff supervises them, a company hosts them.
- **Internship → Student_Review / Supervisor_Comment:** one-to-one — a placement has at most one student review (once completed) and one supervisor evaluation (once started).
- **User → Notification:** one-to-many — each user has their own in-app notifications.

### 8.3 Data Dictionary

**USER**

| Attribute | Type | Description |
|-----------|------|-------------|
| user_id (PK) | string | Unique account identifier |
| username | string | Display name (@username). Only administrators sign in with it; students and staff use their matrix or staff number |
| password | string | Password, stored only as a salted scrypt hash *(plain text in demo mode)* |
| email | string | Email address |
| role | string | `student` \| `staff` \| `administrator` |
| name | string | Full name |
| is_demo | boolean | Server only: a demo account on the published website, which can switch to other demo accounts (default false) |
| made_in_demo | boolean | Server only: a demo account that a visitor created, so a visitor may remove it again (default false) |

**STUDENT**

| Attribute | Type | Description |
|-----------|------|-------------|
| student_id (PK) | string | Student profile id |
| user_id (FK) | string | Linked user account |
| matrix_no | string | University matric number: I or D, then 8 digits (e.g. I23200001). A password may not contain it. |
| course | string | Programme of study: BSc Computer Science, BSc Multimedia, Diploma in Information Technology or Diploma in Multimedia |
| cgpa | float | Cumulative grade point average |
| phone | string | Contact number |
| skills | string[] | List of skills |
| bio | string | Short biography |
| supervisor_id (FK) | string | Assigned academic supervisor (Staff), nullable |
| resume | object | File name, size, file, status (`submitted` / `approved` / `rejected`), date submitted, admin feedback (`note`, `previous_note`) and, while an update is being checked, the still-valid `approved_version`; empty until submitted |

**STAFF**

| Attribute | Type | Description |
|-----------|------|-------------|
| staff_id (PK) | string | Staff profile id |
| user_id (FK) | string | Linked user account |
| staff_no | string | Lecturer's staff number: 4 digits (e.g. 0001). A password may not contain it. |
| department | string | Faculty / department |
| title | string | Academic title (e.g. Senior Lecturer) |

**ADMINISTRATOR**

| Attribute | Type | Description |
|-----------|------|-------------|
| admin_id (PK) | string | Administrator profile id |
| user_id (FK) | string | Linked user account |

**COMPANY**

| Attribute | Type | Description |
|-----------|------|-------------|
| company_id (PK) | string | Company id |
| registered_by (FK) | string | Administrator who registered it |
| company_name | string | Company name |
| address | string | Location |
| field_of_work | string | Industry / field |
| contact_person | string | Contact name |
| email | string | Contact email |
| website | string | Website |
| size | string | Company size |
| openings | int | Total intake slots (slots left = openings minus pending and ongoing internships) |
| description | string | Internship description |
| salary_min / salary_max | int | Estimated monthly allowance range (RM) |
| criteria | string[] | Selection criteria sought |
| skills | string[] | Skills the company values |
| rating_breakdown | int[5] | Count of 1★–5★ reviews from past interns |

**APPLICATION**

| Attribute | Type | Description |
|-----------|------|-------------|
| application_id (PK) | string | Application id |
| student_id (FK) | string | Applicant |
| company_id (FK) | string | Target company |
| status | string | `applied` \| `under_review` \| `approved` \| `rejected` \| `withdrawn` |
| date_applied | date | Submission date |
| motivation | string | Student's motivation statement |
| reviewed_by (FK) | string | Staff who reviewed it |
| review_note | string | Decision note / feedback |

**INTERNSHIP**

| Attribute | Type | Description |
|-----------|------|-------------|
| internship_id (PK) | string | Internship id |
| student_id (FK) | string | Placed student |
| supervisor_id (FK) | string | Academic supervisor (Staff) |
| company_id (FK) | string | Host company |
| status | string | `pending` \| `ongoing` \| `completed` \| `terminated` |
| start_date / end_date | date | Placement period |
| end_reason | string | Why the placement was cancelled (only when `terminated`) |

**STUDENT_REVIEW**

| Attribute | Type | Description |
|-----------|------|-------------|
| review_id (PK) | string | Review id |
| internship_id (FK) | string | Related internship |
| rating | int | 1–5 star rating of the company |
| comment | string | Written review |
| date_created | date | Submission date |
| date_updated | date | Date it was last corrected (empty if never) |

**SUPERVISOR_COMMENT**

| Attribute | Type | Description |
|-----------|------|-------------|
| comment_id (PK) | string | Evaluation id |
| internship_id (FK) | string | Related internship |
| company_performance_rating | int | 1–5 rating of company |
| professional_score | int | 1–5 rating of the student's professionalism |
| suitability_note | string | Supervisor's written assessment |
| date_created | date | Date recorded |
| date_updated | date | Date it was last corrected (empty if never) |

**NOTIFICATION**

| Attribute | Type | Description |
|-----------|------|-------------|
| notification_id (PK) | string | Notification id |
| user_id (FK) | string | Who receives it |
| text | string | Message shown |
| link | string | Page it opens |
| read | boolean | Whether it has been read |

---

## 9. Process Flow (System Workflow)

```mermaid
flowchart TD
    Dev([Developer seeds Admin account]) --> AdminLogin[Admin logs in]
    AdminLogin --> CreateStaff[Create student and staff accounts]
    AdminLogin --> AddCompany[Register companies + details]

    Reg([Student self-registers]) --> Profile[Create profile: matrix no. + course]
    Profile --> Resume[Submit resume PDF]
    Resume --> Check{Admin approves?}
    Check -- No, resubmit --> Resume
    Check -- Yes --> Browse[View available companies]
    Browse --> Apply[Apply to a company]

    AdminLogin --> AssignSup[Assign supervisors to students]
    AssignSup --> Review
    CreateStaff --> StaffLogin[Staff logs in]
    StaffLogin --> Supervise[Take student under supervision]
    Supervise --> Review[Review student applications]
    Apply --> Review
    Review --> Assign[Assign student to company]
    Assign --> Intern[Internship created - pending or ongoing]
    Intern -- Mistake or student leaves --> Cancel[Staff cancels the placement]
    Cancel --> Browse

    Intern --> Rate[Staff evaluates student and company, any time after the start]
    Intern --> Complete[Staff marks the internship completed]
    Complete --> SReview[Student reviews the company]
```

### 9.1 Application status lifecycle
`applied → under_review → approved` (placed) **or** `rejected`; a student may also `withdraw` a pending application, and any still open are withdrawn automatically when the student is placed. An approved application becomes `withdrawn` if its placement is cancelled.

### 9.2 Internship status lifecycle
`pending → ongoing → completed`, or `terminated` (shown as *Cancelled*) from pending or ongoing. A placement with a future start date begins as `pending`; the supervisor marks it started, then completed. Pending and ongoing internships each use one of the company's intake slots.

### 9.3 Resume status lifecycle
`submitted → approved` **or** `rejected → submitted` (resubmitted) until approved. A student can replace an approved resume: the new version is reviewed the same way, and the approved one keeps counting until the new one is approved. The student can also drop the update.

---

## 10. UI/UX Design

### 10.1 Design direction
An **academic, professional** look — clean, trustworthy, and data-dense for the management dashboards, with a welcoming public landing/auth experience.

### 10.2 Design system (style guide)
| Element | Specification |
|---------|---------------|
| Brand (primary) | Academic blue `#1F5AA0` |
| Accent | Teal `#0F766E` |
| Positive / CTA | Dark green `#007A55` (Apply, Approve), 5.4:1 contrast with white text |
| Warning / Pending | Amber `#D97706` |
| Danger | Red `#DC2626` |
| Background / Surface | `#F6F9FC` / `#FFFFFF` (dark theme: `#0B1524` / `#132136`) |
| Text / Muted | `#0F2540` / `#475569` (dark theme: `#E6EDF6` / `#A3B3C7`) |
| Typography | **Inter** (all UI text and headings) |
| Components | Cards, status badges, modals, toasts, rating stars, KPI cards, data tables, donut & bar charts |

### 10.3 Page inventory
- **Public:** Landing page, Login (with demo accounts in demo mode), Student Registration.
- **Student:** Dashboard, Find Internships (company directory), Company View + Apply, My Applications, My Internship (+ review), Profile.
- **Staff:** Dashboard, Applications (review & assign), My Students (supervise & evaluate), Profile.
- **Administrator:** Dashboard (charts), Companies (+ register + detail), Internships, Resumes, Users (+ create student / staff).

### 10.4 Accessibility & responsiveness
WCAG-AA-oriented colour contrast, visible focus rings, labelled inputs, `prefers-reduced-motion` support, and layouts tested at mobile (375px), tablet (800px), and desktop (1280px). Tables become labelled cards when there isn't room for their columns, and buttons are taller on phones.

### 10.5 Light and dark theme
Every page has a sun/moon button that switches the theme, and My Profile offers Light, Dark or Same as device. Until a person chooses, UIMS follows their device. The choice is kept in their browser (`localStorage`), so it affects nobody else and does not follow them to another device. Pages use the same classes in both themes: `index.css` changes only the colour values. Text in the dark theme was measured on every page and meets WCAG AA contrast.

---

## 11. Implementation

### 11.1 Project structure
```
src/                        # The website
├── main.jsx                # App entry (providers + router)
├── App.jsx                 # Route definitions + role guards
├── index.css               # Tailwind theme & design tokens
├── data/
│   └── mockData.js         # Demo data (users, applications…), not in the published website
├── context/
│   ├── AppContext.jsx      # Chooses server or demo mode; useApp() for the pages
│   ├── ServerProvider.jsx  # Loads records from the server and sends actions to it
│   ├── DemoProvider.jsx    # Runs everything in the browser, without a server
│   └── useAppView.js       # Lookups and queries for the pages
├── lib/
│   ├── api.js, mode.js     # Requests to the server; server or demo mode
│   ├── helpers.js          # Formatting, search, ratings
│   ├── theme.js            # Light or dark theme (public/theme.js sets it before the page is drawn)
│   ├── useBusy.js          # Stops a button or form from sending twice
│   ├── usePageTitle.js     # Names the browser tab after the page
│   ├── useEscape.js        # Closes open menus with Escape
│   ├── storage.js          # Browser storage for demo mode
│   └── useResumeUrl.js     # Link to an uploaded or sample resume
├── components/
│   ├── ui.jsx              # Buttons, badges, cards, avatars, rating stars
│   ├── Form.jsx, SearchBox.jsx, FilterTabs.jsx  # Inputs, search, list filters
│   ├── Modal.jsx, ConfirmModal.jsx, BusyButton.jsx, Toast.jsx
│   ├── CompanyCard.jsx, CompanyFormModal.jsx, Charts.jsx
│   ├── ResumeCard.jsx, ResumeViewer.jsx, PasswordCard.jsx
│   ├── StudentModal.jsx, InternshipFeedback.jsx  # Student details; evaluation and review
│   ├── StudentProgress.jsx, NotificationBell.jsx
│   ├── LogoLink.jsx, ErrorBoundary.jsx
│   ├── ThemeButton.jsx, ThemeCard.jsx  # Switch the theme; choose it on My Profile
│   ├── DemoAccounts.jsx, DemoSwitcher.jsx, ResetDemoButton.jsx  # Demo mode only
│   ├── DemoBadge.jsx       # Marks demo accounts and companies for real administrators
│   └── layout/AppLayout.jsx# Sidebar + top bar shell
└── pages/
    ├── public/             # Landing, Login, Register
    ├── student/            # Dashboard, Browse, CompanyView, Applications, MyInternship
    ├── staff/              # Dashboard, ReviewApplications, MyStudents
    ├── admin/              # Dashboard, Companies, CompanyDetail, Internships, Resumes, Users
    └── Profile.jsx         # Shared profile page

shared/                     # Used by the website and the server
├── constants.js            # Roles, statuses, courses, departments
├── workflow.js             # Small rules: who can evaluate, resume states, valid CGPA…
├── rules.js                # The workflow rules: every action
├── demo.js                 # Keeps demo accounts from counting for real people
└── sampleCompanies.js      # The companies UIMS starts with

server/
├── index.js                # Start-up and settings
├── app.js                  # Routes: sign-in, records, actions, resumes
├── requests.js             # Who may do what, and checks on what they send
├── view.js                 # Which records each person receives
├── records.js, db.js       # Loading and saving; PostgreSQL connection
├── schema.sql              # Database tables and constraints
├── passwords.js, limits.js # Password hashing; limits on repeated attempts
└── manage.js               # Commands: create an administrator, reset a password, add companies

functions/api/[[path]].js   # Runs on Cloudflare: passes /api to the server
deploy/                     # Server set-up script and service definition
```

### 11.2 Key implementation notes
- **Authentication:** passwords are stored as salted scrypt hashes. New passwords need at least 8 characters and cannot be a common one or the username. Signing in creates a session that lasts 7 days (12 hours for administrators), kept in a cookie that page scripts cannot read; the database keeps only a hash of it. Changing or resetting a password signs out the account's other browsers. After 10 wrong passwords, a person must wait 15 minutes.
- **Protection of the website:** Cloudflare sends strict security headers: only the site's own scripts, styles and fonts run, and no other website can show UIMS in a frame. Requests from other websites, unusual methods and oversized uploads stop at Cloudflare. The server answers only requests that carry the website's secret key.
- **Protection of the server:** a firewall opens only SSH and the web ports, SSH accepts only a key, PostgreSQL has no network port, and the UIMS service runs as its own user without system rights. Security updates install themselves; when one needs a restart, it happens at 04:30.
- **Security log:** sign-ins, refused sign-ins and every change by an administrator are written to the server's log, without passwords.
- **Authorisation:** the server decides from the session who is acting, never from what the request claims. Students only act for themselves, staff only for their own students, and administrators cannot change each other's accounts. A resume opens only for the student, their current supervisor and administrators.
- **Privacy:** other students' reviews arrive without names, and staff see only basic details of students who have no supervisor yet.
- **Role-based routing:** routes under `/app` are wrapped in guards that redirect unauthorised roles; the dashboard and the shared `/app/applications` route render different components per role.
- **Business logic** lives in `shared/rules.js` as **actions** — e.g. `applyToCompany`, `assignSupervisor`, `assignToCompany` (creates an internship), `rejectApplication`, `cancelPlacement`, `saveReview`, `saveEvaluation`, `submitResume`, `reviewResume`, `saveCompany`, `createStudentAccount`, `createStaffAccount`, `updateAccount`. Actions that can be refused return `{ ok, error }`, and check the current status first, so two people acting at once cannot overwrite each other.
- **Error recovery:** a change is saved completely or not at all. If the server cannot be reached, the page says so, keeps what the person typed, and lets them try again. Buttons ignore further clicks while they wait.
- **Refreshing:** an open page asks for its records once a minute. The database gives every change a new version number, and the server reads the records again only when that number is new. If nothing changed since the page's last answer, the server says only that, instead of sending all records again.
- **Company rating** is computed from a 1★–5★ breakdown and shown as an average with review count (e.g. "4.4 (20)") on the directory and as a full distribution on the company page.

---

## 12. Testing & Verification

### 12.1 Automated tests
Run with `npm test`. The 224 tests start from the demo data and are in the `tests/` folder:

| File | Tests | What it checks |
|------|-------|----------------|
| `helpers.test.js` | 12 | Registration rules, resume file checks, ratings, dates, search |
| `rules.test.jsx` | 40 | Workflow rules: applying, placing, slots, supervisors, internships, reviews, evaluations, resumes, accounts, saved data |
| `screens.test.jsx` | 45 | Every page opens for its role, access control, and the main tasks of each role done by clicking and typing |
| `server-pages.test.jsx` | 16 | The pages with the server on: no demo tools for real accounts, the role switcher for demo accounts, demo accounts marked for administrators, what the server refuses, refreshing, lost connection, ended session, double clicks; the Cloudflare part |
| `theme.test.jsx` | 17 | Light and dark theme: the button on public pages and for each role, the choice on My Profile, what is remembered |
| `server/` (8 files) | 94 | The real server over real requests with a test database: sign-in, sessions, switching between demo accounts, what demo accounts may see and change and that they don't affect real people, refreshing, privacy, permissions, simultaneous changes, resumes, protection against guessing and flooding |

Layout, colours and PDF display are not covered by these tests and are checked by hand.

### 12.2 Manual tests
Each role's workflow was also exercised end-to-end in the browser:

| Test | Expected | Result |
|------|----------|--------|
| Student applies to a company | Application created; status shows *Applied* | ✅ |
| Staff sees only their own students' applications | Review queue scoped by `supervisor_id` | ✅ |
| Staff assigns student to company | Application → *Approved*; internship created with staff as supervisor | ✅ |
| Staff takes an unsupervised student | Student moves under supervision | ✅ |
| Student submits company review | Review recorded and displayed | ✅ |
| Staff evaluates an intern | Evaluation (ratings + note) recorded | ✅ |
| Admin creates student/staff & registers company | New records appear in Users/Companies | ✅ |
| Build / compile | No errors; responsive at all breakpoints | ✅ |

---

## 13. Demo Accounts

These accounts exist only in demo mode and in the local test database. All their passwords are `uims2026`. In demo mode, a "Switch role" menu in the top bar allows quick role switching.

The published website has its own demo accounts, with a different password kept outside the code: an administrator, two lecturers and two students (one on an internship, one applying). They are marked `is_demo` in the database. Only someone signed in to one of them sees "Switch role", which moves between those five accounts without a password; real accounts never see it and can't be switched to.

Demo accounts are kept apart from real records, and the server checks every change they make:

- **They see** only demo people, those people's applications, internships, reviews and notifications, and every company. Free slots still count real interns.
- **They change** only those demo records. A change that would touch a real account, a real student or a company registered from a real account is refused as a whole.
- **What they do doesn't count for real people.** Demo placements take no intake slots from real students. Demo reviews and their stars are shown to demo accounts only. The home page and the administrator's dashboard count real records only.
- **What they make is demo data too.** Accounts that a demo administrator creates are demo accounts. Companies it registers are seen only by demo accounts and by real administrators.
- **Real students and lecturers never see them.** Real administrators do, on the Users and Companies pages, marked "Demo". Demo applications, internships and resumes are left out of the administrator's other lists.
- **Demo and real people can't be put together.** A demo student only gets a demo lecturer, and a real student a real one.
- **Numbers and emails** belong to one account each, so new demo accounts keep away from those that real people need: matrix numbers start with I99 or D99, staff numbers with 9, and USAS emails are refused. If an older demo account does hold a number that a real person needs, a real administrator is told so, and can change or remove that account.
- **Removing:** a demo administrator can remove accounts made in the demo, but not the five that visitors share. A real administrator can remove a company that only demo accounts have used, together with their records there.
- **Notifications** don't pass between demo and real accounts.
- **Passwords and sign-in:** demo accounts can't change their own password or reset another account's, since visitors share them. Nor can they change the username, matrix number or staff number that a demo account signs in with. A real administrator can still change both.

| Username | Role | Notes |
|----------|------|-------|
| `aisyah` | Student | Placed at Maybank + has applications |
| `hafiz` | Student | Just signed up: no resume, supervisor or applications yet |
| `rahman` | Staff | Supervises students with applications to review/assign |
| `farah` | Staff | Supervises interns to evaluate |
| `admin` | Administrator | Creates accounts and companies, reviews resumes, assigns supervisors |

---

## 14. Limitations
1. **Email addresses are not verified** — someone could register with a student email that is not theirs. An administrator still checks their resume before they can apply.
2. **No self-service password recovery** — an administrator sets a new temporary password.
3. **In-app notifications only** — no email/SMS alerts on status changes. Open pages update once a minute.
4. **One server** — if it stops, the website cannot load records until it is back. The database is copied every night on the same server.
5. **Fixed date in demo mode** — the demo treats 3 June 2026 as "today" so the sample data stays meaningful. The published system uses the real date in Malaysia.

---

## 15. Future Enhancements
1. **Email verification and password recovery** by email.
2. **Backups on another server**, and monitoring that warns when the system stops.
3. **Wider document management**, such as offer letters and reports, alongside the resume upload already included.
4. **Email/SMS notifications** for application and placement status changes.
5. **Reporting & export** — downloadable PDF/Excel placement reports for the administrator.
6. **Smart matching/recommendations** between student skills and company criteria.
7. **CI/CD** — run the automated tests on every change, and test in several real browsers.
8. **Mobile application** version.

---

## 16. Conclusion

UIMS demonstrates a complete, role-based workflow for managing university internships — from company registration and student application through supervisor-driven placement to post-placement evaluation. Its server enforces every rule on a relational database with secure authentication, while the same rules also run in a stand-alone demo. The system meets all stated objectives within the defined scope and provides a solid foundation for future development.

---

## Appendix A — How to Run the Project
1. Install **Node.js** (LTS, version 22.12 or newer) if not already installed.
2. Open the project folder in a terminal (or VS Code).
3. Install dependencies (first time only): `npm install`
4. **Demo mode** (no server): `npm run dev`, then open `http://localhost:5173` in a browser.
5. **With the server:** run `npm run server` in one terminal and `npm run dev:server` in another, then open the same address. Without a `DATABASE_URL`, the server keeps a small test database with the demo accounts in `.uims-database`. Delete that folder to start again.
6. Run the automated tests (optional): `npm test`

### Publishing
- **Website:** `https://uims-usas.pages.dev` (Cloudflare Pages project `uims-usas`). To publish a new version: `npm run build`, then `npx wrangler pages deploy dist --project-name uims-usas`. The project holds two settings: `API_ORIGIN` (the server's address) and the secret `PROXY_KEY`.
- **Server:** copy `server/`, `shared/`, `deploy/`, `package.json` and `package-lock.json` to the server and run `deploy/setup-server.sh` there; the top of the script explains its options. Running it again installs a newer version and keeps the data. `deploy/harden-server.sh` applies the security settings of the server.
- **On the server:** `sudo uims-admin create-admin <username> <email> "<full name>"`, `sudo uims-admin reset-password <username>`, `sudo journalctl -u uims` for its log. Nightly database copies are in `/var/backups/uims`.

## Appendix B — Suggested Report Chapter Mapping
| Report chapter | Use sections |
|----------------|--------------|
| Ch.1 Introduction | §2 (Background, Problem, Objectives, Scope) |
| Ch.2 Literature Review | §7 (technology justification) + your own references |
| Ch.3 Methodology | §6 Architecture, §7 Stack, development approach |
| Ch.4 System Analysis & Design | §3 Actors, §4–5 Requirements, §8 Data Model, §9 Workflow, §10 UI/UX |
| Ch.5 Implementation | §11 Implementation |
| Ch.6 Testing | §12 Testing & Verification |
| Ch.7 Conclusion & Future Work | §14 Limitations, §15 Future Enhancements, §16 Conclusion |

---

*Document generated as a reference summary of the implemented UIMS system. Project: USAS Internship Management System (UIMS).*
