# DriveBuddy bookings system

How a booking travels from a customer's phone to a driver, and how to set it up.
**Running cost: ₹0. No card needed.** Everything runs on free Google services.

## The design in one picture

```
 Customer's browser                   Firebase (free Spark plan)         Google Apps Script (free)
 ─────────────────                    ──────────────────────────         ─────────────────────────
 Booking form ── create ───────────▶ Firestore bookings/{id}  ◀── every minute ──  alerts robot
   (guest, or logged in                status: new                       (apps-script/Code.js,
    with Google)                                                          inside the Google Sheet
                                                                          "DriveBuddy Bookings")
 /account ◀── own bookings ───────    customers/{phone}  ◀─────────────  • numbers it DB-1042
                                      bookings/{id}/events ◀───────────  • customer record + timeline
 /admin (admin Google account)                                           • Telegram + email alert
   live list ◀── onSnapshot ───────   bookings, drivers, customers       • adds a row to the Sheet
   Confirm / Assign / Complete ────▶  update + timeline (one batch)      • reminder if still "New"
                                                                           after 10 minutes
```

- The website stays a static site on GitHub Pages (free).
- Firestore stores everything (free up to 50,000 reads and 20,000 writes a day; DriveBuddy uses a few thousand).
- The alerts robot is a Google Apps Script attached to a Google Sheet. It runs on Google's servers every minute, so alerts arrive **within a minute even when every laptop and phone is off**. It also writes each booking into the Sheet, so you can read them like Excel.
- Apps Script on a normal Gmail account allows 90 minutes of automatic runs a day, 100 emails a day and **20,000 web calls a day** (every Firestore query, Telegram message and phone notification is one). The robot uses roughly 30 minutes a day, one email per booking, and about 4,300 web calls on a quiet day (at most 4 a minute; it was about 24,000 before 24 Nov 2026, which hit the limit). How it stays there (see "schedule" in `Code.js`):
  - **Every minute:** new bookings (alert within a minute). **Every 2 minutes:** what changed in the apps and `/admin` — confirmations, the Sheet, customer notifications, automatic offers, the drivers' Start / Arrived / Job done / payment taps; prices accepted and jobs given back every 4 minutes. **At once** whenever the website or an app rings the doorbell (a burst of rings within 20 seconds is one run). **Every ~5 minutes:** reminders, ratings, payment links. **Every 10 minutes:** driver applications (the website's form also rings at once), the Drivers sheet, trip-link times. **Open offers:** every minute while there are any. **Telegram buttons:** every 2 minutes while something waits (payouts older than 2 days: every 30 minutes).
  - **Safety valve:** past 14,000 calls in a day (India date) the robot goes to slow mode until midnight — new bookings still alert every minute, the rest every 10 minutes — and tells Telegram once. If Google's limit is hit anyway, the run stops at once and the robot pauses for half an hour between tries. The day's count is in the script property `fetchBudget`.

## Data model

| Collection | One document per | Written by | Read by |
|---|---|---|---|
| `bookings/{id}` | booking | customer, on the website or in the app (create, `source` = `website` / `app`), robot (ref, alerts, what the customer was told, `driverConfirmed`, the trains home at the drop `returnCheck` and `returnPrice`), admin (status, driver, agreed price, `driverConfirmed`, `returnChoice`), the customer once (`returnChoice`: "I booked this train") | admin; the customer who made it while logged in; the assigned driver while it is *Driver assigned* **and** `driverConfirmed` is his |
| `bookings/{id}/events/{id}` | change or internal note | robot, admin | admin only |
| `drivers/{id}` | driver application | applicant (create), admin (status, note) | admin |
| `customers/{phone}` | customer, by mobile number | robot only | admin |
| `users/{uid}` | login account | that customer | that customer, admin |
| `users/{uid}/devices/{id}` | phone with the DriveBuddy app and notifications on | the app (push token + language) | that customer; the robot |
| `admins/{email}` | admin Google account | robot's `setup` (or the Firebase console) | that admin, to check their own access |
| `meta/counters` | — | robot only | nobody from a browser |
| `offers/{bookingId}` | job offered to drivers | admin, robot (also `cashCollected`: cash the driver kept); the driver who takes it or gives it back | admin; Active drivers of the cities in `cities` (open offers); the driver who took it |
| `alertTests/{driverId}` | test alert asked for (*Send test alert* in /admin, *Send me a test alert* in the Driver app) | admin or that driver (`at`, once a minute at most); robot (`result`) | admin, that driver |
| `meta/flags` | the robot's switches /admin follows (`hideDriverPhone`) | robot only | admin |
| `tripTaps/{bookingId}` | job a driver is on | the assigned driver (Start, Arrived, Job done, Boarded the train, Reached home, then *Paid by UPI* / *Paid in cash* once) — never a price | admin, that driver (also after the job is completed) |
| `ratings/{bookingId}` | completed job the customer rated | that customer (once) | admin, that customer |
| `reminders/{bookingId}`, `offerAlerts/{bookingId}` | the robot's own notes (reminders, payment, rating request; who was alerted) | robot only | nobody from a browser |

**Booking lifecycle:** `new → confirmed → assigned → completed`, or `cancelled` from any open state. Completed and cancelled bookings can be reopened.
**Driver lifecycle:** `new (applied) → verified → active ⇄ inactive`, or `rejected`. Only `active` drivers can be assigned.

Design choices, and why:

- **Bookings are never deleted**, only cancelled, so the history stays complete.
- **One customer record per phone number**, so five guest bookings from one person are one customer.
- **Internal notes live in the admin-only timeline**, never on the booking, because a logged-in customer can read their own booking. The same goes for prices: the booking holds only what the customer pays (`quote`); the driver's cost and the profit go in the timeline.
- **Outstation trips and one-way drops carry a `trip`** (destination, km, days, return days and the estimate the customer saw). See [outstation-pricing.md](outstation-pricing.md).
- **Admin access is an entry in `admins/`**, created from the robot's `ADMIN_EMAILS` property. No email address is written in the code or the rules.
- **Each change and its timeline entry are saved together** (one batch from the admin panel, one commit from the robot), so the history can never disagree with the booking.
- **The robot runs under a lock** and only numbers bookings that have no number yet, so a booking is never numbered or alerted twice.

`firestore.rules` enforces all of this. `tests/rules/rules.test.mjs` checks every role against it (`npm run test:rules`, needs Java). `scripts/alerts-script.test.mjs` runs the robot against a simulated Firestore (`npm test`).

## One-time setup (about 20 minutes)

Use the Google account that **owns the Firebase project** (Firebase console → ⚙ Project settings → Users and permissions → Owner).

**1. Turn on Google login (free).** Firebase console → Authentication → Get started → Sign-in method → **Google** → Enable → Save. Then Authentication → Settings → Authorized domains → Add domain → `thedrivebuddy.in`.

**2. Make your Telegram bot.** In Telegram, open **@BotFather**, send `/newbot`, choose a name (e.g. *DriveBuddy Alerts*) and a username ending in `bot`. Copy the token it gives you (looks like `123456:ABC-xyz`). Then open your new bot, press **START** and send `hi`.

**3. Create the alerts robot** (with the Firebase owner account).
1. Go to https://sheets.new and name the sheet **DriveBuddy Bookings**.
2. Extensions → **Apps Script**. Click *Untitled project* at the top and rename it **DriveBuddy**. Delete the sample code. Open `apps-script\Code.js` from this repo in Notepad, copy everything, and paste it in.
3. ⚙ Project Settings → tick **Show "appsscript.json" manifest file in editor**. Back in the editor, open `appsscript.json` and replace its contents with `apps-script\appsscript.json` from this repo. Save (Ctrl+S).
4. Reload the Sheet. A **DriveBuddy** menu appears → **Connect Telegram and start**. Google asks for permission: choose your account → *Advanced* → *Go to DriveBuddy (unsafe)*: it is your own script → Allow. Run the menu item again, paste the bot token from step 2, OK.
5. You get "All set ✅", Telegram gets "DriveBuddy alerts are connected", and the Sheet fills with every booking so far.

Optional script properties (⚙ Project Settings → Script properties): `ADMIN_EMAILS` (who can open `/admin`; default: the account that owns the script; several allowed, comma-separated — run the menu item again after changing it) and `ALERT_EMAIL` (where alert emails go; `none` turns email off).

**4. Publish the security rules.** Firebase console → Firestore Database → **Rules** → replace everything with the contents of `firestore.rules` → **Publish**. (Or from `C:\git\drivebuddy`: `npx firebase-tools login` then `npm run deploy:backend`.) No indexes are needed: every query is on one field.

**5. Publish the website:** `git push`. Then open https://thedrivebuddy.in/admin/, sign in with the admin Google account, and make a test booking from your phone. It should reach Telegram and the Sheet within a minute.

### If setup shows an error

- **"Firestore 403 … permission"**: the script is running under a Google account that is not an Owner of the Firebase project. Use the owner account, or add this account as Owner in Firebase → Users and permissions.
- **"No Telegram chat found"**: open the bot, press START, send `hi`, and run **Connect Telegram and start** again.
- **A row in the Sheet looks wrong, or you deleted rows**: DriveBuddy menu → **Refresh the whole sheet**.

## Customer updates

When you move a booking along in `/admin`, the customer hears about it:

- **In the DriveBuddy app** (customers logged in on the app): a phone notification for *Confirmed*, *Driver assigned* (with the driver's name), *Completed* and *Cancelled*, in the language they use in the app. Tapping it opens that booking. The robot sends these within a minute through Expo's free push service; nothing to set up here.
- **On WhatsApp, one tap (free, works now):** open the booking in `/admin` after assigning a driver → **Tell the customer their driver is coming** → *English* or *हिंदी*. WhatsApp opens with the driver's name, number, trip time and pickup typed in; press Send.
- **On WhatsApp, automatic (optional, paid per message):** the robot sends the same details by itself the moment you assign a driver. Off until you set up the WhatsApp Business API: see [whatsapp.md](whatsapp.md).

Each booking remembers what the customer was last told (`pushedKey`, `whatsappKey`), so nothing is sent twice; assigning a different driver tells them again.

**After changing `apps-script/Code.js`** (as in this update), paste the new file into the Sheet's Apps Script editor (Extensions → Apps Script → select all in `Code.js` → paste → Save). The every-minute trigger keeps running.

If the change is in the web address part (the doorbell or the train lookup, `doGet`), the address keeps serving the old version until you deploy a new one: **Deploy → Manage deployments → ✏ (edit) → Version: New version → Deploy**. The address stays the same, so nothing on the website changes. (The automatic deploy in docs/automatic-deploys.md pushes the code but does not do this step.)

## Automation: what the robot does by itself

The Driver and Customer apps and the robot now handle the simple jobs without a call:

1. **Instant booking.** A booking from a logged-in customer for *1 hour*, *3 hours* or *12 hours in the city*, or a trip whose estimate the customer accepted in the app (**Accept price**), is confirmed by the robot within a minute ("auto-confirmed" in Telegram, "Confirmed automatically" in the history) and offered to drivers as usual. Hospital / emergency bookings are always a call. Script property `INSTANT_BOOKINGS` = `off` stops it.

   **Offered to drivers by itself, at an estimate.** Once a booking is *Confirmed* (by the robot or by you), it goes to drivers by itself whenever there is a price: the price you agreed on the call, else the trip price the customer accepted, else the site's own pricing in `site-settings.ts` — *1 hour* / *3 hours* / *12 hours* at their prices, *Local full day* at the top of its range (`prices.fullDay.to`), each plus `prices.nightExtra` once when any of the booked time is between 12 AM and 5 AM, *Night driver* at its from-price (`prices.nightFrom`), an outstation trip or one-way drop at the estimate the customer saw. Hospital / emergency, monthly, wedding / event and trips without an estimate wait for you to offer them. In `/admin` the booking shows *Estimated price* and the offer form starts at it. (Instant confirmation is unchanged: only the bookings above confirm themselves.)

   **What the driver is paid: the private rate card.** By default an automatic offer pays the driver the price minus DriveBuddy's cut: the steps in the Script Property `AUTO_OFFER_CUTS` (default 30% → 25% → 20% while nobody takes it; `25` = a fixed 25%), and for long trips (*one-way drop*, *outstation*) always 35% → 30% → 25%, one step every `AUTO_OFFER_STEP_MIN` minutes (default 2). With the rate card set, automatic *Local full day*, *12 hours*, *one-way drop* and *outstation* offers pay him his rate instead: full day = the 8-hour rate; 12 hours = the 12-hour rate; one-way (farther than the same-day distance) = his whole time T — on the road from the start to the drop (the booking's km at the site's `outstation.drive`: its breaks and any night's rest, day and night when the booking asked) plus his way home (the booking's estimate of the wait and the ride) — each full 24 hours a day rate, the hours left over at the hourly rate (never more than one day rate), at least one day rate; outstation = the days × the day rate. If nobody takes it, his pay goes up by ₹50 a step, ₹150 at most (never up to the price). DriveBuddy's share is shown in `/admin` for reference. A job whose price is not above his rate is not offered: Telegram says *"the price … is below the driver's rate … — check the price"* once. Night driver, 1 hour and 3 hours keep the % cut, and so do same-day drops and trips (up to the first nearby tier in `site-settings.ts`, `prices.outstationNear[0].upToKm`) and trips without a distance: the day rate is for long drives.

   The rates are **set in Script Properties only** (Apps Script → ⚙ Project Settings → Script properties → `DRIVER_RATES`), as one line of JSON with whole rupees: `{"local8h": …, "local12h": …, "localExtraHour": …, "tripDay": …, "returnHour": …}`. They are never written in this repo, the website or the apps (the repo is public). Missing or not valid (every value a whole number 1–100000): the % cut, exactly as before.
2. **Call to confirm — the customer's details only after it.** A driver who takes a job in the Driver app has the job, but sees the customer's name, number and address (and can tap Start or share his location) only once you have confirmed him (`driverConfirmed` on the booking). Telegram asks you to call him: *"DB-1042: Raju Sahu took it — call him to confirm · 98933 02783 · 3 hours · Sun 3:30 pm · Shankar Nagar"* with two buttons. **Confirmed ✓** confirms him (or open the booking in `/admin` → *In the apps* → **Confirm driver ✓**; pressing Confirmed ✓ afterwards just says it is already done). A driver you assign yourself in `/admin` is confirmed at once (by the office). **Give to someone else** (only before he taps Start) puts the booking back to *Confirmed* and offers the job to drivers again from the start, never to him — no strike, since it was your call — and his phone hears "DriveBuddy gave this job to another driver". Nobody pressed a button after 15 minutes: one reminder. Only presses in your own chat count. Script property `CONFIRM_BY_CALL` = `off` stops the calls: every take is then confirmed at once (by `auto`).
3. **Can't make it.** A driver can give back a job he took, until he taps Start. The robot offers it again from the start (never to him) and adds a strike to his record (Drivers tab: *Jobs given back*).
4. **Reminders.** An hour before the trip time, the customer ("Your driver Raju arrives at 3:30 pm") and the driver ("Job at 3:30 pm · Shankar Nagar") get one notification.
5. **Trip taps.** The driver taps **Start → Arrived → Job done** (one-way drops: **→ Boarded the train → Reached home**; by bus he skips Boarded) in the Driver app. For outstation trips and one-way drops the times go to the booking's clock and Telegram, as with the trip link; you still save the final bill. For local jobs (1 hour, 3 hours, 12 hours, full day, night) **Arrived** starts the customer's meter (the booking's `clock.startAt`, written once) and **Job done** makes the bill — the price the job went to the driver at (the price agreed on the call, else the price the customer accepted, else the price of the offer he took, else its estimate), plus each hour over the package after 15 minutes' grace at `prices.localExtraHour` in `site-settings.ts` — and completes the booking. So the bill and the driver's pay always come from the same price.
   **The train check at the drop** (one-way drops over 160 km, 24 Nov 2026). At the first drop time the robot sees (the trip link's *Car dropped* or the app's *Job done*) it looks up up to 3 trains home (he is ready `trains.toStationMinutes` after the drop), writes them on the booking (`returnCheck`, the robot's alone) and the trip link, sends Telegram (*"DB-1042: car dropped 7:30 PM at Ranchi. Trains home: 1) 18452 9:40 PM → Raipur 7:10 AM · ₹2,650 … — the customer books his ticket."*) and pushes the customer (*"Your driver has dropped the car. Book his ticket home — pick a train."*). No train within 12 h: it suggests a bus; the lookup could not run: it says to call. The customer books the ticket and taps **I booked this train** (`returnChoice`, once, one of the trains offered; `/admin` can set any train or clear it); the robot writes the final price with that train (`returnPrice`), pushes it and tells Telegram. The final bill takes his wait from the **Boarded** tap (see docs/outstation-pricing.md).
6. **Payment.** A completed job with a bill is paid without a gateway: see *Payments without a gateway* below (script property `UPI_ID`). Razorpay stays available: with `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` set, the robot sends a Razorpay payment link by SMS instead (the app shows **Pay** / **Paid ✓**, the robot checks every 5 minutes).
7. **Ratings.** After the job (and the payment, when payments are on) the customer is asked once to rate the driver. Ratings make the driver's average in the Drivers tab; a 5-star customer is invited to review you on Google. Drivers rated below 4 (3+ ratings) or with 3+ jobs given back get new jobs after the others. Below 3.5 with 5+ ratings, Telegram asks whether to pause him — the robot never does that itself.
8. **Payouts.** Mondays around 9:30, one Telegram per driver with done, unpaid jobs: what he earned **minus the cash he kept**. *"Pay Raju Sahu ₹450 · UPI raju@okaxis · 3 jobs (earned ₹1,350 − cash he kept ₹900)"* with **Paid ✓** — pay him, then press it. If he kept more cash than he earned: *"Raju Sahu owes DriveBuddy ₹300 … — collect it"* with **Settled ✓**; if it comes out even, *"nothing to pay"* with **Settled ✓**. Either button marks those jobs paid. Only presses in your own chat count.
9. **9 pm report.** Today's bookings, revenue, DriveBuddy's cut, jobs nobody took, drivers online, payments today (*UPI ₹X (n) · cash ₹Y (n) · unpaid ₹Z (n)*) and payouts due (and cash to collect from drivers).
10. **One zone: Raipur, Bhilai and Durg.** Every offer — yours and the robot's — goes to the drivers of all three cities at once (a driver registered in Bhilai often waits in Raipur), nearest first by GPS; Bilaspur is its own zone. If nobody has taken an automatic offer 10 minutes after its pay reached the top, the customer hears "Still finding your driver".

### The driver's number, his card, Change driver, job alerts (25 Nov 2026)

**Customers never get the driver's number** (like Rapido). They see his
**driver card** once DriveBuddy has confirmed him — `bookings/{id}.driverCard`
= `{ name, photoUrl, rating, ratingCount, trips, experienceYears, verified,
since }`, written by the robot with the confirmation and again every night
while the booking is open (no number, no address) — and a **Call DriveBuddy**
button (`contact.phone`, and WhatsApp). Before the confirmation: *"Driver found
— DriveBuddy is confirming him"*. Pushes, the WhatsApp template (its 4th value
is now DriveBuddy's number, see docs/whatsapp.md) and the one-tap WhatsApp in
/admin never carry his number. The office, the Sheet and Telegram still get it
from `drivers/{id}`. The driver still gets the customer's details once
confirmed, as before.

Drivers are known **by id**: `assignedDriver` = `{ id, name }` (his number too
only until the switch below), `tracking/{bookingId}.driverId` (instead of
`driverPhone`). `tripTaps` and `offers` (never customer-readable) keep his
number. The rules accept the id **or** the old number for now, so no driver
loses his jobs while phones update.

**The switch, `HIDE_DRIVER_PHONE`** (Script Property, off by default). In this
order:

1. Paste the new `apps-script/Code.js` first (its first minute gives every
   assigned booking its driver card). Then publish `firestore.rules` and the
   website together (one push to `main`): the rules accept both ways, and
   they must be live before the apps that find jobs by id.
2. Release the Driver app update that finds its jobs by id and writes the live
   map with `driverId` (and the customer app with the driver card). Wait until
   every active driver has updated — check in the Play Console, or ask in the
   drivers' group; an old Driver app still works until step 3.
3. Set `HIDE_DRIVER_PHONE` = `on`. Within 10 minutes the robot tells /admin
   (`meta/flags`; /admin then assigns drivers without their number), takes the
   number off every booking it sees change, and works through every booking
   (100 every 10 minutes, the newest first; an old booking without an id gets
   it from `drivers/`) and the live maps; Telegram says when it is done. Any
   booking or live map an older app writes with the number afterwards loses it
   again (at once for bookings, nightly for live maps). From then an **old**
   Driver app no longer finds its jobs: that is why step 2 comes first.
4. In a later release the rules' phone fallback can go (`isMe`, `isMyJob`,
   `meAsDriverRef`, `isTrack`).

Setting it back to `off` makes /admin write the number again; switching on
again later cleans every booking again.

**Change driver.** The customer (the app, My account) may ask for another
driver twice per booking, before he taps Start: `driverChangeRequest = { at,
reason }` (rules: the owner, while assigned, no clock start, no Start tap,
`driverChanges` < 2, one at a time). The robot (at once on its doorbell, else
within 10 minutes) — like Telegram's *Give to someone else*, **no strike** —
puts the booking back to *Confirmed* with no driver, offers the job to the
zone again (a fresh automatic offer if the office had assigned him itself),
never to him or an earlier one (`offerAlerts.skipIds`), counts
`driverChanges`, keeps `changedDrivers`, and clears the request. He hears
*"The customer chose another driver for DB-1042 — this does not count against
you"*, the customer *"Finding you another driver"*, the office *"DB-1042: the
customer changed driver Raju Sahu (reason: …). Offered to other drivers."*
Already started: only the request goes, and the customer is asked to call.

**Job alerts that arrive.** Every push's Expo ticket is kept and its receipt
read the next minute (only while some wait — an idle robot asks nothing). A
missing Android key (`InvalidCredentials`) used to fail silently for every
alert; now `drivers/{id}.lastAlert = { at, ok, error }` says whether his phone
took the last one (Drivers tab), and any failure other than *the app is gone
from that phone* reaches Telegram once a day per kind, in plain words —
*"Job alerts can't reach drivers' phones: the Android notification key is
missing in Expo (expo.dev → drivebuddy-driver → Credentials → Android → FCM V1
service account key)"*. `DeviceNotRegistered` clears that phone's token: he
must open the Driver app. **Send test alert** (Drivers tab, and the Driver
app) writes `alertTests/{driverId}`; the robot pushes *"Test alert — job
alerts work ✓"* on the jobs channel and writes the result in words.

The apps ring the robot's doorbell with `{ "action": "driver-change" }` or `{
"action": "alert-test" }` (a POST body) for these two, so the plain doorbell
stays at its 6 calls; without it the robot finds a change within 10 minutes
and a test within the hour.

### Payments without a gateway (UPI link + the driver confirms)

No payment gateway, no fee. Set it up once: Apps Script → ⚙ Project Settings → Script properties:

- `UPI_ID` — DriveBuddy's own UPI ID, e.g. `drivebuddy@ybl` (the one on your UPI QR). Payments stay off until it is set (or until the Razorpay keys are, which then take priority).
- `UPI_NAME` — the name shown in the customer's UPI app; default `DriveBuddy`.

How a job is paid:

1. **The robot sends the driver no price**: his job screen (`tripTaps`) holds only his own taps, never the bill. The customer sees the bill in the DriveBuddy app (a local job's bill at **Job done**, or the trip bill you save in `/admin`) and pays that.
2. The booking gets a UPI pay link (`upi://pay?pa=…&am=750.00&tn=DB-1042`): the customer taps **Pay ₹750 by UPI** in the DriveBuddy app, or scans your QR the driver shows, or pays the driver cash.
3. The driver taps **Paid by UPI** or **Paid in cash** — once. The amount is the booking's bill (if he taps before you have saved a trip's bill, the payment is recorded when you save it). The booking becomes *Paid ✓* (method and "confirmed by the driver" in the booking's *In the apps* panel), Telegram says *"DB-1042: Raju Sahu collected ₹750 in cash"*, and the customer is asked to rate the driver.
4. Cash he kept is written on his job offer (*Cash kept by driver* in `/admin`) and comes off his Monday payout. Check UPI payments against your UPI app's history: the booking number is in each payment's note.

**Cash limit (like Uber).** A driver who holds more of DriveBuddy's cash than `payments.cashLimit` in `site-settings.ts` (default **2000**: cash he kept minus what he earned, over his unpaid jobs) gets **no new job alerts** until he settles. Telegram tells you once when he crosses it (with a **Settled ✓** button), and his phone gets one reminder a day (9 am–9 pm): *"Settle ₹X with DriveBuddy to get new jobs"*. The Driver app's Earnings screen shows him the same limit (it reads it from `app-config.json`). Once you have collected: press **Settled ✓**, or mark his jobs paid in `/admin` — he gets alerts again within 5 minutes. There is no script property for the limit: change it in `site-settings.ts` only.

After pasting the new `Code.js`, nothing else is needed: the Monday and 9 pm triggers set themselves up on the next minute's run (or run **Connect Telegram and start** again). Publish the new `firestore.rules` at the same time as the apps that use them.

**Publishing the "details only after confirmation" change — in this order**, or drivers' current jobs vanish from their phones:

1. **The robot first.** Paste the new `Code.js` into the Apps Script editor by hand (or push only `apps-script/Code.js` to `main` first) and wait one or two minutes. On its first run the robot confirms every job that is assigned right now: jobs you assigned yourself get `driverConfirmed` by `office`; jobs a driver took in the app get the Telegram question (press **Confirmed ✓** for each). It then sets the script property `driverConfirmBackfill` = `v1` (delete it to run the pass again). Check in `/admin` that each assigned job shows *Driver confirmed* (or is waiting for your call).
2. **The Driver app** version that asks for its jobs with the confirmation (`driverConfirmed.driverId`). It works with the old rules too.
3. **Then `firestore.rules` and the website together** (one push to `main` deploys both). The website writes `driverConfirmed` when you assign a driver or press **Confirm driver ✓**, which only the new rules accept; for the minutes in between, a driver you assign is confirmed by the robot within a minute. Older Driver app versions stop seeing their jobs at this step.

## Everyday use

- **New booking:** Telegram buzzes (plus email, plus a new row in the Sheet). Tap *Open in admin panel*, or call the number in the message.
- In `/admin` the top tiles are shortcuts (*New – call now*, *Needs action*, *Booked today*). The table works like a spreadsheet: filter by status, city and date, search, click a column heading to sort, click a row for details. The **Next step** button on each row does the usual move in one click: **Confirm** → **Assign driver** → **Complete**. **Excel** downloads exactly the rows you are looking at.
- **The Google Sheet** is a live copy kept by the robot: newest bookings on top, a colour per status, filter buttons on every column, and a **Summary** tab (today, this week, this month, by city, by package, by month). Status and driver changes from `/admin` reach it within a minute. Add your own columns (e.g. *Paid?*) anywhere; the robot never touches them. Treat the robot's columns as read-only: change bookings in `/admin`.
- A booking left "New" for 10 minutes sends one reminder to Telegram.
- **Outstation trip or one-way drop:** the alert shows the trip and the estimate. On the call, open the booking → **Work out the price**, type what the driver costs, read out the price, **Save this price**. Details in [outstation-pricing.md](outstation-pricing.md).
- **Driver assigned:** in the booking's panel, tap **English** or **हिंदी** under *Tell the customer their driver is coming*, then Send in WhatsApp. App users also get a notification by themselves.
- **New driver application:** Telegram alert and a row in the *Drivers* sheet. In the Drivers tab: Verify (after the ID and police check) → Activate.
- To add another admin later: add the email to the `ADMIN_EMAILS` script property and run **Connect Telegram and start** again.

## Optional paid upgrades

- **Phone + SMS-code login:** Firebase charges per SMS, and it needs the Blaze plan with a card. Switch to Blaze, enable *Phone* under Authentication → Sign-in method, and set `login.phoneOtp: true` in `site-settings.ts`.
- **Alerts in seconds instead of within a minute:** Cloud Functions (Blaze). The full version is in git history, commit `1115476`.
