# Design Diagrams — Sitemap, User Flows, Architecture

(Mermaid diagrams render in GitHub, VS Code with the "Markdown Preview Mermaid" extension, and mermaid.live. A rendered sitemap image is in `reference/05-sitemap-diagram.png`.)

## 1. Sitemap
```mermaid
flowchart TD
  H[Home /] --> AB[About /about]
  H --> DR[Darshan /darshan]
  H --> PT[Paath /paath]
  H --> RD[Ram Darbar /ram-darbar]
  H --> SV[Seva /seva]
  H --> PR[Prasad /prasad]
  H --> DN[Daan /daan]
  H --> UT[Utsav /utsav]
  H --> YT[Yatra /yatra]
  H --> MD[Media /media]
  H --> BL[Blog /blog]
  H --> AC[Account /account]
  H --> AR[Aarti Sangrah /aarti - 22 items]
  H --> HC[Hanuman Chalisa /hanuman-chalisa]
  H --> SVC[Temple Services /services + #stay]
  H --> FQ[FAQs /faqs]
  H --> CT[Contact /contact]
  AR --> AR1[Deity filter] & AR2[Type chips] & AR3[Favourites] & AR4[Vidhi & bhog]
  MD --> MD5[Instagram Reels]
  AB --> AB1[History] & AB2[Legends] & AB3[Trust]
  DR --> DR1[Timings] & DR2[Live] & DR3[Today's Shringar]
  PT --> PT1[Hanuman Chalisa] & PT2[Bajrang Baan] & PT3[Sankatmochan Ashtak] & PT4[Sundarkand] & PT5[Aarti] & PT6[Ram Raksha Stotra]
  RD --> RD1[Significance] & RD2[Ram Naam Japa] & RD3[Ram Stuti]
  SV --> SV1[Chola Seva] & SV2[Bhog] & SV3[Sundarkand Path] & SV4[Havan] --> CK[Checkout] --> CF[Confirmation]
  DN --> DN1[One-time] & DN2[Monthly] --> CK
  UT --> UT1[Hanuman Jayanti] & UT2[Ram Navami] & UT3[Diwali] & UT4[Dussehra]
  MD --> MD1[Gallery] & MD2[Videos] & MD3[Bhajans] & MD4[Wallpapers]
  AC --> AC1[My Bookings] & AC2[Receipts] & AC3[Saved Paths]
```

## 2. Seva booking flow
```mermaid
sequenceDiagram
  actor B as Devotee
  participant W as Website
  participant API as Next.js API
  participant RZ as Razorpay
  participant WA as WhatsApp BSP
  participant A as Admin
  B->>W: Choose seva + date (Tue/Sat)
  W->>API: Check slot availability
  API-->>W: Available
  B->>W: Sankalp form (name, gotra, wish) + add-ons
  W->>API: Create booking (pending)
  API->>RZ: Create order
  B->>RZ: Pay (UPI/card)
  RZ-->>API: Webhook payment.captured (verify signature)
  API->>API: Booking = confirmed, receipt PDF
  API->>WA: Confirmation template
  API-->>A: New booking in dashboard
  A->>API: Upload seva photo/video after puja
  API->>WA: "Your seva is complete" + media link
```

## 3. Chalisa reading flow
```mermaid
flowchart LR
  A[Open /paath/hanuman-chalisa] --> B{Mode}
  B -->|Read| C[Verse cards + meaning toggle]
  B -->|Listen| D[Audio player, verse highlight sync]
  C & D --> E[Path counter +1 on completion]
  E --> F{Goal reached? 7/11/108}
  F -->|Yes| G[Completion card → share]
  F -->|No| C
  E --> H[(localStorage / account)]
```

## 4. Architecture
```mermaid
flowchart TB
  U[Browser / PWA] --> CDN[Vercel Edge / CDN]
  CDN --> NX[Next.js App Router - SSR/ISR]
  NX --> CMS[Payload CMS]
  NX --> DB[(Postgres)]
  CMS --> DB
  NX --> S3[(Object storage: images/audio)]
  NX --> RZ[Razorpay]
  NX --> WA[WhatsApp BSP]
  NX --> EM[Email - Resend]
  NX --> YT[YouTube Live embed]
  RZ -- webhook --> NX
```

## 5. Data model (ER)
```mermaid
erDiagram
  USER ||--o{ BOOKING : makes
  USER ||--o{ DONATION : gives
  USER ||--o{ JAPA_LOG : records
  SEVA ||--o{ BOOKING : "booked as"
  SEVA ||--o{ SEVA_SLOT : has
  BOOKING ||--|| PAYMENT : "paid by"
  DONATION ||--|| PAYMENT : "paid by"
  DONATION ||--o| RECEIPT : generates
  FESTIVAL ||--o{ EVENT : schedules
  PATH ||--o{ VERSE : contains
  ALBUM ||--o{ MEDIA : holds
```
