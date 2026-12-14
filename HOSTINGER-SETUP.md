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
