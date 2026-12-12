SCHOLARVERIFY - STUDENT, ADMIN AND SCHOLARBOT VERSION

FEATURES INCLUDED
1. Separate login tabs for Students and Administrators.
2. Student dashboard: save a student name, course/department and year of study; view scholarship, document and application summary counts.
3. Scholarship finder: search sample scholarships and filter by study level.
4. Eligibility checker: compare entered marks and family income against illustrative sample criteria.
5. Document checklist: tick prepared documents and view checklist progress.
6. Student application tracker: add applications, update the preparation status and remove an application.
7. Administrator dashboard: view all demo applications saved in the same browser, review summary counts and update a status to Under review, Approved or Rejected.
8. Student profile and checklist data are stored separately for the demo student account. A login session lasts for the current browser tab/session.
9. ScholarBot help chat: role-aware Student and Administrator guidance, suggested prompts and shortcut buttons to open relevant sections.

DEMO LOGIN CREDENTIALS
Student
  Email: student@demo.com
  Password: Student@123

Administrator
  Email: admin@scholarverify.demo
  Password: Admin@123

HOW TO RUN IN VS CODE
1. Extract the ZIP file.
2. Open the ScholarVerify_Updated folder in Visual Studio Code.
3. Open Extensions and install "Live Server" by Ritwick Dey.
4. Open frontend/index.html and click "Go Live" (or right-click and choose "Open with Live Server").
5. In the browser, choose Student or Administrator and use the matching demo credentials above.

FOLDER STRUCTURE
ScholarVerify_Updated/
  README.txt
  frontend/
    index.html
    css/style.css
    js/app.js

SCHOLARBOT HELP CHAT
- After signing in, select “Ask ScholarBot” at the bottom-right of the page.
- Students can ask how to find scholarships, check example eligibility, prepare documents, save profile details and track an application.
- Administrators can ask how to review applications, refresh the list, understand summary counts and change a status.
- Suggested question buttons and in-chat shortcut buttons are provided.
- The assistant uses a built-in local help guide. It does not connect to a live generative-AI service, and it does not send messages or student information to an external provider.
- For a true AI integration, connect a secure backend to an AI provider. Do not put an API key in browser JavaScript.

IMPORTANT SECURITY AND DATA LIMITATIONS
This is a front-end academic demonstration. The demo credentials are checked in JavaScript in the browser and are NOT secure authentication. Do not use real passwords or personal information, and do not deploy this as a real scholarship portal.

The app does not have a backend or shared database. Student profiles, document checklist items and applications are stored in localStorage in the current browser. The Administrator can therefore see only the demo application records saved in that same browser, not applications from other students or devices. Browser storage can be edited or cleared by the user.

For real deployment, connect the interface to a backend (for example, Spring Boot), a database and server-side authentication with securely hashed passwords, role-based authorization, input validation, secure document storage and audit logging. Never rely on front-end-only checks to protect administrator features.

Scholarship entries and eligibility limits are illustrative examples, not verified live schemes. Confirm actual eligibility, deadlines and application details on official scholarship portals. The prototype does not submit official applications.
