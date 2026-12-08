# AP-Needs

A civic issue reporting platform that connects residents with government teams to report, track, and resolve local problems.

AP-Needs brings location-based reporting, community support, and official updates into one workflow. Residents can document an issue, discover nearby reports, and follow its progress. Government users work from a dedicated portal to review reports, communicate updates, and record resolutions.

[Features](#features) · [Architecture](#architecture) · [UML Diagrams](#uml-diagrams) · [Getting Started](#getting-started) · [Documentation](#documentation)

## Features

- **Citizen reporting:** Submit categorized issues with descriptions, severity, location, and optional photos.
- **Map and search:** Explore reports on an interactive map, search by report reference or description, and filter by location.
- **Duplicate detection:** Compare nearby reports using semantic similarity and support an existing report when it describes the same problem.
- **Community support:** Upvote active reports, with separate annual allowances for posting and supporting issues.
- **Government workspace:** Review and filter reports, manage issue statuses, add official comments, and submit resolution remarks with optional evidence.
- **Progress tracking:** View report history, official updates, and resolution details through citizen timelines.
- **Role-based access:** Separate citizen and government experiences, with email/password authentication and Google sign-in for citizens.

## Architecture

The application is organized as three services. The React client communicates with the Express API, which manages authentication, issue workflows, and MongoDB persistence. The API calls a separate Python service for semantic duplicate scoring.

| Component | Technology | Responsibility |
| --- | --- | --- |
| Web client | React, TypeScript, Vite, Tailwind CSS | Citizen and government interfaces |
| Backend API | Node.js, Express, TypeScript, Mongoose | Authentication, reports, support quotas, and issue history |
| AI service | FastAPI, Sentence Transformers, NumPy | Description embeddings and cosine similarity using MiniLM |
| Database | MongoDB | Users, geospatial issue data, and event history |
| Maps and location | Leaflet, OpenStreetMap, Geoapify | Interactive maps and address search |
| Image storage | Cloudinary or local filesystem | Citizen photos and government evidence |

Duplicate detection first narrows candidates by matching category and label within a geographic radius, then compares descriptions. Resolved, closed, and sample reports are excluded. Similarity scores guide the reporting interface; they are not probabilities. If scoring is unavailable, the reporting flow continues with normal submission.

### Repository Structure

```text
civic-sense/
├── client/                 React frontend and UI tests
├── server/                 Express API, Mongoose models, and backend tests
├── ai-service/             FastAPI scoring service and Python tests
│   └── experiments/        Model evaluation and experimentation
├── DEPLOYMENT.md           Deployment notes
└── README.md
```

## UML Diagrams

The diagrams below reflect the current implementation and render directly on GitHub using Mermaid.

### Domain Model

`User`, `Issue`, and `IssueEvent` are MongoDB documents. `Location` and `Resolution` are embedded objects. Relationships between documents use ObjectId references; `?` marks optional fields.

```mermaid
classDiagram
    direction TB

    class User {
        ObjectId _id
        UserRole role
        ObjectId municipalityId?
        string googleId?
        string name
        string email
        string password?
        string avatar?
        number postsCountYear
        number upvotesCountYear
        number lastResetYear
    }

    class Issue {
        ObjectId _id
        ObjectId userId
        string reference?
        string photoUrl?
        string category
        string label
        string description
        Severity severity
        IssueStatus status
        ObjectId municipalityId?
        boolean isSample
        number upvotes
        ObjectId[] upvotedBy
    }

    class Location {
        string type = Point
        number[] coordinates
        number latitude
        number longitude
        string country
        string state
        string district
        string city
        string locality
    }

    class Resolution {
        string remarks?
        string evidenceUrl?
        Date resolvedAt?
        ObjectId resolvedBy?
    }

    class IssueEvent {
        ObjectId _id
        ObjectId issueId
        ObjectId actorId
        UserRole actorRole
        IssueEventType type
        IssueStatus fromStatus?
        IssueStatus toStatus?
        string message?
        string evidenceUrl?
        Date createdAt
    }

    class UserRole {
        <<enumeration>>
        citizen
        government
    }

    class Severity {
        <<enumeration>>
        Low
        Medium
        High
    }

    class IssueEventType {
        <<enumeration>>
        created
        status_change
        official_comment
        resolution
    }

    User "1" --> "0..*" Issue : reports via userId
    User "0..*" -- "0..*" Issue : supports via upvotedBy
    Issue "1" *-- "1" Location : location
    Issue "1" *-- "0..1" Resolution : resolution
    Issue "1" <-- "0..*" IssueEvent : issueId
    User "1" <-- "0..*" IssueEvent : actorId
    User "0..1" <-- "0..*" Resolution : resolvedBy
    User ..> UserRole
    Issue ..> Severity
    IssueEvent ..> UserRole
    IssueEvent ..> IssueEventType
```

Issue coordinates use `[longitude, latitude]` with a geospatial index. Backend severity values are `Low`, `Medium`, and `High`. Citizens have separate annual limits of 10 reports and 10 upvotes. Municipality identifiers are stored, but government queries currently do not enforce municipality scoping.

### Report and Resolution Workflow

```mermaid
sequenceDiagram
    actor Citizen
    participant Client as React Client
    participant API as Express API
    participant DB as MongoDB
    participant AI as FastAPI / MiniLM
    actor Official as Government User

    Note over Client,API: Authenticated requests use a role-checked JWT
    Citizen->>Client: Submit issue details and optional photo
    Note over Client,API: Photos use signed Cloudinary uploads or local API uploads
    Client->>API: Check for duplicate reports
    API->>DB: Find nearby open reports with matching category and label
    DB-->>API: Candidate reports
    opt Candidates found
        API->>AI: Compare description with candidate descriptions
        AI-->>API: Ranked similarity scores or service error
    end
    API-->>Client: Duplicate tier and matching reports
    alt Citizen supports an eligible match
        Client->>API: Upvote existing report
        API->>DB: Reserve upvote quota and update report
        API-->>Client: Updated report and quota
    else New submission proceeds under client policy
        Client->>API: Create report
        API->>DB: Check post quota and save issue as Reported
        API->>DB: Attempt creation event and update post count
        API-->>Client: Report reference and updated quota
    else Client policy blocks submission
        Client-->>Citizen: Explain matching report and allow editing
    end

    Official->>Client: Open government workspace
    Client->>API: Request reports with government JWT
    API->>DB: Query reports with filters and pagination
    API-->>Client: Reports
    Official->>Client: Update status, comment, or resolve
    Client->>API: Submit official action
    API->>DB: Update issue when applicable and append history event
    API-->>Client: Updated issue or comment
    Citizen->>Client: View report timeline
    Client->>API: Request public issue history
    API->>DB: Read chronological events
    API-->>Client: Official updates without actor identities
    Client-->>Citizen: Display progress and resolution
```

Duplicate checking is a separate, read-only request. Medium matches allow submission as new; high matches allow it only when all returned matches are blocked by exhausted upvote quota. Own or already-supported matches block that option when the overall tier is high. The create endpoint does not independently repeat the duplicate check.

### Issue Lifecycle

```mermaid
stateDiagram-v2
    state "In Progress" as InProgress

    [*] --> Reported : Citizen creates report
    Reported --> Acknowledged
    Reported --> InProgress
    Reported --> Closed
    Acknowledged --> InProgress
    Acknowledged --> Resolved : Resolve with remarks
    Acknowledged --> Closed
    InProgress --> Resolved : Resolve with remarks
    InProgress --> Closed
    Resolved --> InProgress : Reopen and clear resolution
    Resolved --> Closed
    Closed --> [*]
```

Government users control transitions after report creation. Resolution requires remarks and can include uploaded evidence. Reopening clears the current resolution while retaining history. Resolved and closed reports do not accept upvotes; legacy reports without a stored status are treated as `Reported`.

## Getting Started

Use Node.js with npm and Python 3.12. A persistent MongoDB database is recommended; local development can use the backend's temporary in-memory database.

Install the client and backend dependencies from the repository root:

```sh
npm run install:all
```

Start the backend and frontend in separate terminals:

```sh
# Backend — http://localhost:5000
npm run dev:server
```

```sh
# Frontend — http://localhost:3000
npm run dev:client
```

For semantic duplicate detection, follow the [AI service setup guide](ai-service/README.md#setup-and-run) and run the scorer alongside the application. The embedding model is downloaded on first use unless already cached. Google sign-in, address search, and cloud uploads require their respective service configuration; see the component documentation and example configuration files.

The local in-memory database is temporary: use persistent MongoDB storage to retain reports between runs.

## Development

Build the client and backend:

```sh
npm run build
```

Run the JavaScript test suites:

```sh
npm test --prefix server
npm test --prefix client
```

Run the Python tests after installing the AI service's development requirements:

```sh
cd ai-service
.venv/bin/python -m pip install -r requirements-dev.txt
.venv/bin/pytest
```

The client and backend use Vitest; the AI service uses pytest. The actual embedding-model integration test is opt-in, as described in the [AI service guide](ai-service/README.md#tests).

## Documentation

- [Backend notes](server/README.md) — duplicate-check behavior and backend integration.
- [AI service guide](ai-service/README.md) — setup, scoring API, and testing.
- [Model experiments](ai-service/experiments/README.md) — evaluation and model-selection workflow.
- [Deployment notes](DEPLOYMENT.md) — deployment architecture and operational context.

## Current Limitations

- Semantic similarity thresholds are not calibrated against a representative civic-report dataset. The model is English-focused and may miss distinctions involving negation, numbers, or small wording changes.
- Category and label matching use exact strings, which limits matching for free-text categories.
- Duplicate guidance is enforced by the citizen interface rather than the report-creation endpoint.
- Government access currently spans non-sample reports without municipality-based isolation.

## Attribution

Maps use [OpenStreetMap](https://www.openstreetmap.org/copyright) data. Address search uses [Geoapify](https://www.geoapify.com/geocoding-api/). Provider attribution is also displayed in the application interface.
