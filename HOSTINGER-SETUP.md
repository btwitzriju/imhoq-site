# Putting the site on Hostinger (MySQL, no Supabase)

## Upload cleanly (important)
GitHub uploads do not delete old files. Old leftovers can clash with the new code (for example an old `src/app/page.tsx` next to the new home page) and make the build fail or show a mixed site. Before uploading:
1. In the repository, open the folders `src`, `public`, `database` and `supabase` (if present) one by one and delete each (the three dots menu > Delete directory > Commit).
2. Then upload everything inside the new `imhoq-site` folder.
3. If you already created the database before this update, run once in phpMyAdmin: `ALTER TABLE users MODIFY role ENUM('student','client','admin') NOT NULL DEFAULT 'student';`

## You can upgrade the live site first (soft launch)
Upload this code to the same GitHub repository now. Hostinger rebuilds it. Until you add the database settings (DB_NAME, DB_USER, DB_PASSWORD), these parts stay hidden or show a friendly "opens soon" message, so nothing breaks:
- the lead popup and the contact form (the page shows call and WhatsApp instead)
- student register and login
- the payment confirmation form (people send the payment screenshot on WhatsApp)
- the AI chat icon (it appears only when ANTHROPIC_API_KEY is set)

Everything else (all public pages, courses, portfolio, policies, book a session with UPI details) works straight away.
When you are ready, follow the steps below, then redeploy. The hidden parts switch on by themselves.

Names of menus can differ a little in hPanel. Use the closest match.

1. **Database:** hPanel > Databases > Management. Create a MySQL database, a user and a password. Write down the database name, user and password. Note the host name hPanel shows (often `localhost`).
2. **Create the tables:** open phpMyAdmin for that database, choose Import, and upload `database/schema.mysql.sql`.
3. **Email account for password reset:** hPanel > Emails. Create an address such as `no-reply@imhoq.com`. Use its SMTP details (host, port, user, password) below.
4. **Code on GitHub:** make a private repository and upload this folder. Do not upload `node_modules`, `.next` or any `.env` file.
5. **Create the Web App:** hPanel > Websites > Add website > Web App (Node.js) > import the GitHub repository. Hostinger builds it.
6. **Environment variables:** in the app settings add the names from `.env.example` (DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD, SITE_URL, SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM, and ANTHROPIC_API_KEY if you want the AI chat). Redeploy.
7. **Domain:** connect imhoq.com to the new app. Back up the old WordPress site first.
8. **First admin:** register on the site, then in phpMyAdmin run:
   `UPDATE users SET role = 'admin' WHERE email = 'YOUR_EMAIL';`
9. Log in, open `/admin`, and press **Load starter content**.

## Update: full admin panel, student area and file storage
1. phpMyAdmin > SQL tab: run `database/update-1-files.sql` once. It creates the `files` table (images and PDFs are stored inside MySQL, so redeploys never delete them).
2. Upload the code to GitHub and wait for the Hostinger build.
3. Log in as admin and open `/admin`. The top menu has: Site settings, Courses, Students, Certificates, Services, Portfolio, Testimonials, Book a session, Blog. On the Dashboard press **Load starter content** once (only if the lists are empty); then edit everything from the menu.
4. Courses: add a course, save it, then add modules and lessons, PDFs, class schedule and the group link on the same page. Students see them after they are enrolled.
5. Enrolling: approve a UPI payment on the Dashboard, or open Students > a student > Enrol.
6. Certificates: a student asks after the course length is over. Admin > Certificates > Approve makes the number. Anyone can check it at `/verify/NUMBER`.
7. Upload the signature image in Site settings > Certificate.
8. Page text (top menu): edit the About Me page and Privacy, Terms, Refund and Course Access pages. Home page "How it works" and questions, the About box, and the service "How we work" steps are in Site settings.
9. Emails: with SMTP set (SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM), you get an email for every new lead and payment (address set in Site settings > Alerts and booking), and customers get confirmations. Payment approved, enrolment and certificate approved also email the student. Send a test lead after deploy and check the spam folder once.
10. Booking: paste a Cal.com, Calendly or Google Calendar booking link in Site settings > Alerts and booking. People who book a session see it after they pay, and it goes in the approval email.
11b. Clients: run `database/update-2-clients.sql` once in phpMyAdmin. Then open Admin > Clients > a client to add projects, post updates and upload invoices (private, only that client and you can open them). The client sees all of it in their client area and gets an email if you tick the box.
11. Dashboard: leads have a note box and Delete. Download buttons give CSV files (open in Excel) for leads, payments and students.

Backups: in hPanel use Backups, and also export the database now and then (phpMyAdmin > Export). Student data, payments and uploaded files are all in the database.
