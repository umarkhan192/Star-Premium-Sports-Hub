# Star Premium Sports Hub Samundri

Local Phase 5 for VS Code. This project runs a Next.js website and a shared, single-server SQLite booking calendar. It is a development build for testing the business workflow. Do not use it for live sales yet.

## Phase 5 navigation

On a computer, open Activities to compare rates and choose a sport. Choose Sign in for Member login, Create account or Staff login. On a phone, tap Account for membership or use the top right menu for staff access, directions and activity prices. Signed-in staff can jump straight to Dashboard.

Use Next slot to select the first available one-hour cricket session. The phone navigation switches to a total and Continue while you have a time selected in Booking. The X clears your selection. Review the date, time and price before sending a request. A selection alone does not hold the ground.

## The ground and prices

The white and light blue page shows the Samundri ground and its day and night prices. The first hero image, public/samundri.webp, is an AI-retouched interpretation of the exterior photograph. Sky, lighting, people and other details differ. Choose View original to compare it with the actual venue. Gallery photos are the supplied pictures cropped to remove phone controls and margins. Use the photo arrows or swipe left and right.

Tap a rate to find the first date with that type of available start. Select the exact time and duration before submitting. Book a slot returns to the booking picker. Choose a time opens the cricket picker with all start periods. Availability and prices still come from the shared calendar.

The update handles stock Phase 1, 2, 3 and 4 folders. Run the installer from the extracted update outside the existing app folder. Stop old servers, open the printed Local address, then refresh with Ctrl+F5 if the old banner is still displayed. This package does not publish a live site. The demo HTML is independent and uses fictional data.

## Members and cricket points

For an existing Windows installation use INSTALL-PHASE5.cmd from the extracted update, outside your Phase1 folder. The steps below are for a fresh installation in the project subfolder.

1. Choose Member login and then New here? Create an account. Enter your name, a Pakistani mobile number and a password of 8 to 128 characters. One membership per normalized phone number. No SMS or password recovery is configured. Use test accounts for now.
2. Book while signed in. My account shows your member ID, visits, receipts and points. If staff enter a booking at the counter, show your ID and provide your registered mobile number. Older guest receipts stay separate. Phone matching alone does not attach a booking.
3. An owner or admin approves pending requests. Staff mark a confirmed visit complete after play. The booking earns 10 points once, regardless of hours or how much has been collected. Children’s activities and cancelled or unlinked bookings earn nothing.
4. After ten completed cricket bookings, staff can open a confirmed member match under Bookings and choose Apply Rs. 100 off. Get the customer's agreement first. Any staff role may apply this once per match with at least Rs. 100 left to pay and 100 available points. Complete the redemption before closing the visit. It uses 100 points and reduces both the bill and the eventual sale by Rs. 100. Completing this match still earns 10 points.
5. Only the owner can record payment refunds. After all payments have been refunded, the owner or admin can cancel a confirmed match. Cancellation automatically returns any redeemed points. Completed matches are final.
6. Test both roles using separate browser profiles. Owner, admin, cashier and member share a single session cookie per browser profile. Staff passwords are separate from membership passwords. A session expires after eight hours. Switching to a staff login replaces the current membership session.
7. The standalone HTML demo uses fictional data only. Select Member login and Explore member account to see the points history. Staff login opens sample roles and tomorrow’s Demo Falcons match is eligible for a discount. The actual account system requires the local server.

## Windows quick start

Install Node.js 24 or newer. Extract the ZIP to a normal folder in your user profile and open the folder containing package.json in VS Code. Run each command separately in the terminal.

```powershell
npm ci
npm run setup
npm run dev
```

Alternatively, double-click START-LOCAL.cmd after extracting the folder. The first installation needs an internet connection. Save the three generated passwords privately on first setup. Do not paste the password screen into chat. Later runs keep the existing logins. When Next.js says Ready, open the local URL it prints, usually http://127.0.0.1:3000. Press Ctrl+C to stop.

The owner, admin and cashier sign in from Staff login. On mobile open the menu first. The owner uses the generated password for the owner role. A public email address is never a password. There is no email login or password recovery in this local version.

## What to try

1. In a private browser window, select Indoor cricket and tomorrow. Choose two hours starting at 5 PM. With the example settings you should see Rs. 2,600. Use fictional customer details and request the booking. The slip shows Pending and Unpaid.
2. In your main browser window, sign in as owner. Open Bookings, select the request, and approve it. The customer can reopen My booking to refresh the latest slip. The shortcut stores the latest guest reference in that browser only.
3. Record an advance only after checking it. The cashier can record the remaining balance. Enter a unique transaction reference for a wallet or card payment. In this local version these are manual records. No funds move. Use Print / Save PDF or share the summary via WhatsApp.
4. Open Events. Choose Tournament or Event, add a title, time and description, and publish. Keep the reserve box checked to block cricket during the event. Uncheck it for an announcement only. The homepage refreshes within 15 seconds. Remove an event to release its hours. Past events leave the public list automatically.
5. During a tournament, select Slides or Jumping. The kids' zone has no availability cap and bookings may overlap freely. Enter the number of children. Each activity has its own booking.
6. Use Accounts to review sales, collections, amounts due, expenses and the cash count. The visit must be marked complete to count as a sale. A pending request only reserves the slot. Payment collection uses the actual collection date. A cash count is a snapshot, not a locked shift. Refund recording is limited to the owner before a visit is completed. Return funds separately and then cancel a fully refunded reservation.
7. Use Settings as owner to change future rates, day and night start hours and booking approval. Previously booked rates stay unchanged.

## Provisional rules

One exclusive cricket ground, open 24/7, with one-hour start increments. Pakistan time throughout. The initial day rate is Rs. 1,000 from 6 AM. The night rate is Rs. 1,600 from 6 PM. Confirm these cutoffs with the owner. Kids' slides and jumping each use Rs. 150 per child per hour as an assumption. A guest request blocks the selected time until staff approve or cancel it. No advance is required in this version. The schedule currently allows starts up to 89 days ahead.

## Source map

- app/hub.tsx — homepage, reservation picker, gallery, events and footer
- app/staff.tsx — counter, accounts, cash counts, staff calendar and event publishing
- app/shared.tsx — receipts, dialogs and branding
- app/api/hub/route.ts — local storage, staff sessions and booking operations
- lib/model.ts — rates, availability, permissions and reporting rules
- lib/info.ts — confirmed venue WhatsApp, address and contact email
- public — venue badge and four real venue photos extracted from the supplied screenshots. Map opens an address search because the exact pin has not been verified.

## Checks

```powershell
npm test
npm run check
npm run build
npm run start
```

Run sequentially with the development server stopped. The route tests use temporary data separate from the app. To rebuild the portable demo only, run npm run preview:html. The demo uses browser storage and has no password checks. It is for fictional bookings only and is separate from the server application. Never deploy the demo as a booking server.

## Before launch

Keep the data directory outside source control. It contains the local SQLite database and password hashes. Keep local copies private. The current service uses one database file on a single persistent host and does not connect to Supabase. Do not deploy this storage setup to ephemeral serverless instances. No production database or payment account was used.

For a live deployment replace local storage with a shared production database and transactional slot locking, add per-person authentication and recovery, verify customer phone ownership, add request limits and expiry for unapproved holds, and configure backups, privacy and refund policies. Integrate merchant-approved online payments and verified callbacks if needed. Test cancellations, receipt printing, permissions and restoration with the venue before switching on live bookings.

## Phase 2

The homepage adds a swipeable gallery banner, a six-day calendar with paging and a day or night start-time filter. Next free searches from the selected day and checks the entire duration. The displayed slot rate is for the first hour, and the summary prices every hour separately.

Owner and admin open on Overview. The cards refer to today in Pakistan time. Use the chart to compare completed sales and net collections for 7 or 14 days. Tap an individual bar for a daily total. The ground calendar counts reserved hours for the displayed day, including pending requests and blocking events. Open hours exclude elapsed time. Tap an open hour to prefill a booking. A booking spanning midnight appears in both calendars and counts once on the start date in the sales report. Cashiers go straight to Bookings.

The optional RESET-STAFF.cmd is for Windows. Stop the development server and open the command in private. Save the new passwords in a password manager before choosing Yes. Choosing Yes replaces all three local passwords and signs out active staff. No keeps the current logins. The installer offers an optional reset with a separate confirmation. Choose new credentials before sharing access to a previously exposed local login.

The offline demo is a separate build with fictional reports and requests. Do not use it for customer records. To regenerate it, run npm run preview:html.
