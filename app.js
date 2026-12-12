"use strict";

const scholarships = [
  {id:1,name:"Merit Support Scholarship",level:"Undergraduate",course:"For students with strong academic performance",amount:"Sample award: ₹10,000",marks:75,income:500000,icon:"🏅"},
  {id:2,name:"Higher Education Assistance",level:"Postgraduate",course:"Support for eligible postgraduate learners",amount:"Sample award: ₹20,000",marks:60,income:400000,icon:"📘"},
  {id:3,name:"School Learner Support",level:"School",course:"Illustrative support for school students",amount:"Sample award: ₹5,000",marks:50,income:300000,icon:"✏️"},
  {id:4,name:"First-Generation Learner Grant",level:"Undergraduate",course:"An example opportunity for first-generation learners",amount:"Sample award: ₹15,000",marks:60,income:350000,icon:"🌱"},
  {id:5,name:"Postgraduate Merit Award",level:"Postgraduate",course:"Example merit-based postgraduate support",amount:"Sample award: ₹25,000",marks:75,income:600000,icon:"🎓"},
  {id:6,name:"Student Opportunity Fund",level:"Undergraduate",course:"An illustrative general education support award",amount:"Sample award: ₹8,000",marks:50,income:500000,icon:"💡"}
];

// These credentials are only for the local academic demonstration.
// Do not reuse them for real accounts or deploy this front-end as secure authentication.
const DEMO_ACCOUNTS = {
  student: {email:"student@demo.com", password:"Student@123", name:"Demo Student"},
  admin: {email:"admin@scholarverify.demo", password:"Admin@123", name:"Demo Administrator"}
};

let currentUser = null;
let applications = readStorage("scholarshipApplications", []);
if (!Array.isArray(applications)) applications = [];
let workspaceEventsBound = false;
let chatbotInitializedForRole = null;

function readStorage(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value === null ? fallback : JSON.parse(value);
  } catch (error) {
    console.warn("Could not read saved browser data:", error);
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.warn("Could not save browser data:", error);
    return false;
  }
}

function safeSessionGet(key) {
  try { return sessionStorage.getItem(key); }
  catch (error) { console.warn("Session storage is unavailable:", error); return null; }
}

function safeSessionSet(key, value) {
  try { sessionStorage.setItem(key, value); }
  catch (error) { console.warn("Session storage is unavailable:", error); }
}

function safeSessionRemove(key) {
  try { sessionStorage.removeItem(key); }
  catch (error) { console.warn("Session storage is unavailable:", error); }
}

function showLoginMessage(message, isSuccess) {
  const messageElement = document.getElementById("loginMessage");
  messageElement.textContent = message;
  messageElement.classList.toggle("success", Boolean(isSuccess));
}

function setLoginRole(role) {
  const isStudent = role === "student";
  const studentTab = document.getElementById("studentTab");
  const adminTab = document.getElementById("adminTab");
  const studentPanel = document.getElementById("studentLoginPanel");
  const adminPanel = document.getElementById("adminLoginPanel");

  studentTab.classList.toggle("active", isStudent);
  adminTab.classList.toggle("active", !isStudent);
  studentTab.setAttribute("aria-selected", String(isStudent));
  adminTab.setAttribute("aria-selected", String(!isStudent));
  studentPanel.hidden = !isStudent;
  adminPanel.hidden = isStudent;
  showLoginMessage("", false);
}

function isValidDemoLogin(role, email, password) {
  const account = DEMO_ACCOUNTS[role];
  return Boolean(account) && email.trim().toLowerCase() === account.email && password === account.password;
}

function saveLoginSession(user) {
  safeSessionSet("scholarVerifySession", JSON.stringify({role:user.role, email:user.email, name:user.name}));
}

function restoreLoginSession() {
  const stored = safeSessionGet("scholarVerifySession");
  if (!stored) return false;
  try {
    const session = JSON.parse(stored);
    const account = DEMO_ACCOUNTS[session.role];
    if (!account || session.email !== account.email) return false;
    currentUser = {role:session.role, email:account.email, name:session.name || account.name};
    openWorkspace();
    return true;
  } catch (error) {
    console.warn("Could not restore the demo session:", error);
    safeSessionRemove("scholarVerifySession");
    return false;
  }
}

function handleLogin(role, event) {
  event.preventDefault();
  const isStudent = role === "student";
  const email = document.getElementById(isStudent ? "studentLoginEmail" : "adminLoginEmail").value.trim();
  const password = document.getElementById(isStudent ? "studentLoginPassword" : "adminLoginPassword").value;

  if (!email || !password) {
    showLoginMessage("Please enter both your email and password.", false);
    return;
  }
  if (!isValidDemoLogin(role, email, password)) {
    showLoginMessage("The email or password is incorrect. Use the demo credentials shown below the form.", false);
    return;
  }

  currentUser = {role, email:DEMO_ACCOUNTS[role].email, name:DEMO_ACCOUNTS[role].name};
  saveLoginSession(currentUser);
  showLoginMessage("Login successful.", true);
  openWorkspace();
}

function openWorkspace() {
  if (!currentUser) return;
  document.getElementById("authScreen").hidden = true;
  document.getElementById("appShell").hidden = false;
  document.getElementById("sessionLabel").textContent = `${currentUser.role === "admin" ? "Administrator" : "Student"} · ${currentUser.email}`;

  const isStudent = currentUser.role === "student";
  document.getElementById("studentNav").hidden = !isStudent;
  document.getElementById("studentWorkspace").hidden = !isStudent;
  document.getElementById("adminWorkspace").hidden = isStudent;

  if (isStudent) {
    initializeStudentWorkspace();
  } else {
    renderAdminApplications();
  }
  initializeChatbotForCurrentRole();
  window.scrollTo(0, 0);
}

function logout() {
  currentUser = null;
  closeChatbot();
  chatbotInitializedForRole = null;
  const chatMessages = document.getElementById("chatbotMessages");
  const chatSuggestions = document.getElementById("chatbotSuggestions");
  if (chatMessages) chatMessages.replaceChildren();
  if (chatSuggestions) chatSuggestions.replaceChildren();
  safeSessionRemove("scholarVerifySession");
  document.getElementById("appShell").hidden = true;
  document.getElementById("authScreen").hidden = false;
  document.getElementById("studentLoginPassword").value = "";
  document.getElementById("adminLoginPassword").value = "";
  setLoginRole("student");
  window.scrollTo(0, 0);
}

function getStudentStorageKey(baseKey) {
  return `${baseKey}:${currentUser.email}`;
}

function getStudentProfile() {
  const key = getStudentStorageKey("scholarVerifyProfile");
  let profile = readStorage(key, null);
  // One-time compatibility with the profile saved by the earlier single-user version.
  if (!profile && currentUser.email === DEMO_ACCOUNTS.student.email) {
    const oldProfile = readStorage("scholarVerifyProfile", null);
    if (oldProfile && typeof oldProfile === "object") {
      profile = oldProfile;
      writeStorage(key, profile);
    }
  }
  return profile && typeof profile === "object" ? profile : {};
}

function getStudentDocuments() {
  const key = getStudentStorageKey("scholarshipDocs");
  let docs = readStorage(key, null);
  if (!Array.isArray(docs) && currentUser.email === DEMO_ACCOUNTS.student.email) {
    const oldDocs = readStorage("scholarshipDocs", []);
    docs = Array.isArray(oldDocs) ? oldDocs : [];
    writeStorage(key, docs);
  }
  return Array.isArray(docs) ? docs : [];
}

function getMyApplications() {
  return applications
    .map((application, index) => ({application, index}))
    .filter(({application}) => !application.studentEmail || application.studentEmail === currentUser.email);
}

function initializeStudentWorkspace() {
  const profile = getStudentProfile();
  document.getElementById("studentName").value = profile.name || "";
  document.getElementById("studentCourse").value = profile.course || "";
  document.getElementById("studentYear").value = profile.year || "";
  renderProfile();

  const savedChecks = getStudentDocuments();
  document.querySelectorAll('#documentList input[type="checkbox"]').forEach(box => {
    box.checked = savedChecks.includes(box.value);
  });
  updateChecklist(false);
  renderScholarships();
  renderApplications();
}

function bindWorkspaceEvents() {
  if (workspaceEventsBound) return;
  workspaceEventsBound = true;

  document.getElementById("profileForm").addEventListener("submit", event => {
    event.preventDefault();
    if (!currentUser || currentUser.role !== "student") return;
    writeStorage(getStudentStorageKey("scholarVerifyProfile"), {
      name:document.getElementById("studentName").value.trim(),
      course:document.getElementById("studentCourse").value.trim(),
      year:document.getElementById("studentYear").value
    });
    renderProfile();
  });

  document.getElementById("searchInput").addEventListener("input", renderScholarships);
  document.getElementById("levelFilter").addEventListener("change", renderScholarships);

  document.getElementById("eligibilityForm").addEventListener("submit", event => {
    event.preventDefault();
    const level = document.getElementById("studyLevel").value;
    const marks = Number(document.getElementById("marks").value);
    const income = Number(document.getElementById("income").value);
    const result = document.getElementById("eligibilityResult");
    if (!level || !Number.isFinite(marks) || marks < 0 || marks > 100 || !Number.isFinite(income) || income < 0) {
      result.textContent = "Please enter valid details.";
      return;
    }
    const eligible = scholarships.filter(item => item.level === level && marks >= item.marks && income <= item.income);
    result.textContent = eligible.length
      ? `Based on these sample rules, you match ${eligible.length} example scholarship(s): ${eligible.map(item => item.name).join(", ")}. Verify the official scheme rules before applying.`
      : "No sample scholarships matched these details. You may still qualify for schemes with different criteria. Check official portals.";
  });

  document.querySelectorAll('#documentList input[type="checkbox"]').forEach(box => {
    box.addEventListener("change", () => updateChecklist(true));
  });

  document.getElementById("applicationForm").addEventListener("submit", event => {
    event.preventDefault();
    if (!currentUser || currentUser.role !== "student") return;
    const nameInput = document.getElementById("applicationName");
    const name = nameInput.value.trim();
    if (!name) return;
    applications.push({
      id:`app-${Date.now()}-${Math.random().toString(16).slice(2,8)}`,
      name,
      status:document.getElementById("applicationStatus").value,
      studentName:document.getElementById("studentName").value.trim() || currentUser.name,
      studentEmail:currentUser.email,
      createdAt:new Date().toISOString()
    });
    nameInput.value = "";
    saveApplications();
  });

  document.getElementById("refreshAdmin").addEventListener("click", () => {
    applications = readStorage("scholarshipApplications", []);
    if (!Array.isArray(applications)) applications = [];
    renderAdminApplications();
  });
}

function renderProfile() {
  const name = document.getElementById("studentName").value.trim();
  const course = document.getElementById("studentCourse").value.trim();
  const year = document.getElementById("studentYear").value;
  document.getElementById("welcomeName").textContent = name ? `Welcome, ${name}!` : "Welcome, Student!";
  document.getElementById("studentSummary").textContent = [course, year].filter(Boolean).join(" · ") || "Add your course and year to personalize your dashboard.";
}

function renderScholarships() {
  const scholarshipList = document.getElementById("scholarshipList");
  const query = document.getElementById("searchInput").value.trim().toLowerCase();
  const level = document.getElementById("levelFilter").value;
  const matches = scholarships.filter(item =>
    (level === "all" || item.level === level) &&
    (item.name.toLowerCase().includes(query) || item.course.toLowerCase().includes(query))
  );
  scholarshipList.replaceChildren();
  if (!matches.length) {
    const empty = document.createElement("p");
    empty.className = "empty";
    empty.textContent = "No sample scholarships match your search.";
    scholarshipList.append(empty);
    return;
  }
  matches.forEach(item => {
    const card = document.createElement("article");
    card.className = "scholarship-card";
    const icon = document.createElement("div");
    icon.className = "card-icon";
    icon.textContent = item.icon;
    const title = document.createElement("h3");
    title.textContent = item.name;
    const desc = document.createElement("p");
    desc.textContent = `${item.course}. ${item.amount}.`;
    const meta = document.createElement("div");
    meta.className = "card-meta";
    const tag = document.createElement("span");
    tag.className = "level";
    tag.textContent = item.level;
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "Check criteria";
    button.addEventListener("click", () => {
      document.getElementById("studyLevel").value = item.level;
      document.getElementById("eligibility").scrollIntoView({behavior:"smooth"});
      document.getElementById("eligibilityResult").textContent = `Example criteria for ${item.name}: ${item.marks}% minimum marks and annual family income up to ₹${item.income.toLocaleString("en-IN")}.`;
    });
    meta.append(tag, button);
    card.append(icon, title, desc, meta);
    scholarshipList.append(card);
  });
  document.getElementById("statScholarships").textContent = scholarships.length;
}

function updateChecklist(save) {
  const checkboxes = [...document.querySelectorAll('#documentList input[type="checkbox"]')];
  const checked = checkboxes.filter(box => box.checked).map(box => box.value);
  if (save && currentUser && currentUser.role === "student") {
    writeStorage(getStudentStorageKey("scholarshipDocs"), checked);
  }
  const percent = checkboxes.length ? checked.length / checkboxes.length * 100 : 0;
  document.getElementById("progressBar").style.width = `${percent}%`;
  document.getElementById("progressText").textContent = `${checked.length} of ${checkboxes.length} documents ready`;
  document.getElementById("statDocuments").textContent = `${checked.length} / ${checkboxes.length}`;
}

function statusClass(status) {
  if (status === "Approved") return "approved";
  if (status === "Rejected" || status === "Not selected") return "rejected";
  if (status === "Submitted" || status === "Under review" || status === "Result awaited") return "pending";
  return "";
}

function makeStatusPill(status) {
  const pill = document.createElement("span");
  pill.className = `status-pill ${statusClass(status)}`.trim();
  pill.textContent = status || "Not started";
  return pill;
}

function updateStudentApplicationStats() {
  const myApplications = getMyApplications().map(item => item.application);
  document.getElementById("statApplications").textContent = myApplications.length;
  document.getElementById("statApproved").textContent = myApplications.filter(item => item.status === "Approved").length;
}

function renderApplications() {
  const applicationRows = document.getElementById("applicationRows");
  const myApplications = getMyApplications();
  applicationRows.replaceChildren();
  if (!myApplications.length) {
    const row = applicationRows.insertRow();
    const cell = row.insertCell();
    cell.colSpan = 3;
    cell.className = "empty";
    cell.textContent = "No applications added yet.";
  } else {
    myApplications.forEach(({application, index}) => {
      const row = applicationRows.insertRow();
      row.insertCell().textContent = application.name || "Unnamed scholarship";
      const statusCell = row.insertCell();
      const finalStatus = ["Approved","Rejected","Not selected"].includes(application.status);
      if (finalStatus) {
        statusCell.append(makeStatusPill(application.status));
      } else {
        const select = document.createElement("select");
        select.className = "status-select";
        ["Not started","Preparing documents","Submitted","Result awaited","Under review"].forEach(status => {
          const option = document.createElement("option");
          option.value = status;
          option.textContent = status;
          option.selected = (application.status || "Not started") === status;
          select.append(option);
        });
        select.addEventListener("change", () => {
          applications[index].status = select.value;
          saveApplications();
        });
        statusCell.append(select);
      }
      const actionCell = row.insertCell();
      const remove = document.createElement("button");
      remove.type = "button";
      remove.textContent = "Remove";
      remove.addEventListener("click", () => {
        applications.splice(index, 1);
        saveApplications();
      });
      actionCell.append(remove);
    });
  }
  updateStudentApplicationStats();
}

function saveApplications() {
  writeStorage("scholarshipApplications", applications);
  renderApplications();
  renderAdminApplications();
}

function renderAdminApplications() {
  const rows = document.getElementById("adminApplicationRows");
  if (!rows) return;
  applications = readStorage("scholarshipApplications", []);
  if (!Array.isArray(applications)) applications = [];

  const approved = applications.filter(item => item.status === "Approved").length;
  const rejected = applications.filter(item => item.status === "Rejected" || item.status === "Not selected").length;
  const pending = applications.length - approved - rejected;
  document.getElementById("adminTotal").textContent = applications.length;
  document.getElementById("adminPending").textContent = pending;
  document.getElementById("adminApproved").textContent = approved;
  document.getElementById("adminRejected").textContent = rejected;

  rows.replaceChildren();
  if (!applications.length) {
    const row = rows.insertRow();
    const cell = row.insertCell();
    cell.colSpan = 5;
    cell.className = "empty admin-table-empty";
    cell.textContent = "No applications are available in this browser. Sign in as the demo student and add an application first.";
    return;
  }

  const adminStatuses = ["Not started","Preparing documents","Submitted","Result awaited","Under review","Approved","Rejected"];
  applications.forEach((application, index) => {
    const row = rows.insertRow();
    row.insertCell().textContent = application.studentName || "Legacy demo student";
    row.insertCell().textContent = application.studentEmail || "Older local record";
    row.insertCell().textContent = application.name || "Unnamed scholarship";
    row.insertCell().append(makeStatusPill(application.status || "Not started"));

    const actionCell = row.insertCell();
    const select = document.createElement("select");
    select.className = "admin-status-select";
    const currentStatus = application.status || "Not started";
    const options = adminStatuses.includes(currentStatus) ? adminStatuses : [...adminStatuses, currentStatus];
    options.forEach(status => {
      const option = document.createElement("option");
      option.value = status;
      option.textContent = status;
      option.selected = currentStatus === status;
      select.append(option);
    });
    select.setAttribute("aria-label", `Update status for ${application.name || "application"}`);
    select.addEventListener("change", () => {
      applications[index].status = select.value;
      writeStorage("scholarshipApplications", applications);
      renderAdminApplications();
    });
    actionCell.append(select);
  });
}

// Role-aware ScholarBot: local help content for this frontend demonstration.
// It does not call an external AI API or transmit student information.
function initializeChatbotForCurrentRole() {
  if (!currentUser) return;
  const roleLabel = document.getElementById("chatbotRoleLabel");
  const panel = document.getElementById("chatbotPanel");
  const messages = document.getElementById("chatbotMessages");
  const suggestions = document.getElementById("chatbotSuggestions");
  if (!roleLabel || !panel || !messages || !suggestions) return;

  roleLabel.textContent = currentUser.role === "admin" ? "Administrator help" : "Student help";
  if (chatbotInitializedForRole !== currentUser.role) {
    messages.replaceChildren();
    suggestions.replaceChildren();
    chatbotInitializedForRole = currentUser.role;
    const greeting = currentUser.role === "admin"
      ? "Hello! I can guide you through the administrator workspace. Ask me how to review applications, refresh the list or update an application status."
      : "Hello! I can help you use ScholarVerify. Ask me about finding scholarships, checking eligibility, preparing documents or tracking an application.";
    appendChatbotMessage("bot", greeting);
    renderChatbotSuggestions();
  }
}

function appendChatbotMessage(sender, message, actions = []) {
  const container = document.getElementById("chatbotMessages");
  if (!container) return;
  const bubble = document.createElement("div");
  bubble.className = `chatbot-message ${sender === "user" ? "from-user" : "from-bot"}`;
  const text = document.createElement("p");
  text.textContent = message;
  bubble.append(text);

  if (actions.length) {
    const actionRow = document.createElement("div");
    actionRow.className = "chatbot-actions";
    actions.forEach(action => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "chatbot-action";
      button.textContent = action.label;
      button.addEventListener("click", () => {
        if (typeof action.run === "function") {
          action.run();
        } else if (action.target) {
          const target = document.getElementById(action.target);
          if (target && !target.hidden) target.scrollIntoView({behavior:"smooth", block:"start"});
        }
      });
      actionRow.append(button);
    });
    bubble.append(actionRow);
  }

  container.append(bubble);
  container.scrollTop = container.scrollHeight;
}

function renderChatbotSuggestions() {
  const container = document.getElementById("chatbotSuggestions");
  if (!container || !currentUser) return;
  container.replaceChildren();
  const prompts = currentUser.role === "admin"
    ? ["How do I review applications?", "How do I approve or reject?", "Why is my list empty?"]
    : ["How do I apply?", "Check eligibility", "What documents do I need?", "Track my application"];
  prompts.forEach(prompt => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "chatbot-suggestion";
    button.textContent = prompt;
    button.addEventListener("click", () => sendChatbotMessage(prompt));
    container.append(button);
  });
}

function getChatbotResponse(question) {
  const q = question.toLowerCase().replace(/[^a-z0-9₹% ]/g, " ").replace(/\s+/g, " ").trim();
  const isAdmin = currentUser && currentUser.role === "admin";
  const action = (label, target, run) => ({label, target, run});

  if (/^(hi|hello|hey|good morning|good afternoon|good evening)$/.test(q)) {
    return {text:isAdmin
      ? "Hello, Administrator! I can explain the review dashboard and its status controls."
      : "Hi! Tell me what you need help with, and I’ll guide you to the right part of ScholarVerify."};
  }

  if (isAdmin) {
    if (/empty|no application|no student|cannot see|cant see|not showing|missing|where.*application/.test(q)) {
      return {text:"The admin table reads demo applications saved in this same browser. First sign in with the Student demo account in this browser and add an application in the Application tracker. Then log out, sign in as Administrator and press Refresh list. The current prototype does not share records across devices.", actions:[action("Refresh application list", null, () => {
        applications = readStorage("scholarshipApplications", []);
        if (!Array.isArray(applications)) applications = [];
        renderAdminApplications();
        appendChatbotMessage("bot", `The list has been refreshed. ${applications.length} demo application(s) are available in this browser.`);
      }), action("Open application review", "adminApplications")]};
    }
    if (/refresh|reload/.test(q)) {
      return {text:"Use Refresh list to reload demo applications saved in this browser. It cannot retrieve records from another browser or device.", actions:[action("Refresh application list", null, () => {
        applications = readStorage("scholarshipApplications", []);
        if (!Array.isArray(applications)) applications = [];
        renderAdminApplications();
        appendChatbotMessage("bot", `The list has been refreshed. ${applications.length} demo application(s) are available in this browser.`);
      }), action("Open application review", "adminApplications")]};
    }
    if (/approve|reject|status|decision|update/.test(q)) {
      return {text:"To update a record, find the student in the All demo applications table. Use the Update status dropdown in that row and choose Under review, Approved or Rejected. The change is saved in this browser. Review the submitted information before making a decision; this demo does not verify certificates or issue official awards.", actions:[action("Go to application review", "adminApplications")]};
    }
    if (/review|application|applicant|student list|manage/.test(q)) {
      return {text:"Open Application review to see each saved demo record, the student name and email, scholarship name and current status. Use the dropdown in the last column to update the status. Select Refresh list to reload records saved by the Student demo account in this browser.", actions:[action("Open application review", "adminApplications"), action("Refresh application list", null, () => {
        applications = readStorage("scholarshipApplications", []);
        if (!Array.isArray(applications)) applications = [];
        renderAdminApplications();
        appendChatbotMessage("bot", `List refreshed: ${applications.length} demo application(s).`);
      })]};
    }
    if (/dashboard|summary|count|total|pending/.test(q)) {
      return {text:"The summary cards show total applications, pending review, approved and rejected counts. They update when the list is refreshed or an application status is changed.", actions:[action("View summary and records", "adminApplications")]};
    }
    if (/login|password|account|sign in/.test(q)) {
      return {text:"Choose the Administrator tab on the sign-in screen and use the administrator demo account listed there. The credentials are for local demonstration only; they are not secure production accounts."};
    }
    if (/help|use|start|feature|what can/.test(q)) {
      return {text:"As an administrator, use the summary cards to check application counts. In Application review, inspect each demo record and use its status dropdown to update progress. The Refresh list button reloads records from this browser. You cannot see records saved on another device in this frontend-only demo.", actions:[action("Open application review", "adminApplications")]};
    }
    return {text:"I can help with administrator tasks such as reviewing applications, refreshing the list, understanding summary counts and changing an application status. Try asking: ‘How do I approve or reject?’"};
  }

  if (/document|certificate|upload|what.*need|checklist/.test(q)) {
    return {text:"Open Document checklist and tick each item when you have prepared it: identity proof, recent photograph, previous marksheet, income certificate (if required), admission proof and bank account details. Your checklist is saved in this browser. This prototype does not upload or verify certificate files.", actions:[action("Open document checklist", "checklist")]};
  }
  if (/eligib|marks|percentage|income|qualif/.test(q)) {
    return {text:"Open Basic eligibility checker. Select your study level, enter your last-exam percentage and annual family income, then press Check eligibility. The result compares your details with illustrative sample rules only. Confirm the real scheme rules on its official website.", actions:[action("Open eligibility checker", "eligibility")]};
  }
  if (/track|status|progress|my application|where.*application/.test(q)) {
    return {text:"Go to Application tracker. Enter the scholarship name, choose the current preparation status and press Add application. You can update the status later from the table. This records your progress inside this browser; it does not submit an official scholarship application.", actions:[action("Open application tracker", "tracker")]};
  }
  if (/apply|application|submit/.test(q)) {
    return {text:"First, open Scholarship finder and browse the sample opportunities. Use Check criteria to see an example rule. Prepare the items in Document checklist, then go to Application tracker, enter the scholarship name and press Add application. Important: this demo only records a tracker entry; it does not send an official application to a scholarship provider.", actions:[action("Find scholarships", "finder"), action("Open application tracker", "tracker")]};
  }
  if (/scholarship|find|search|opportunit/.test(q)) {
    return {text:`The Scholarship finder lists ${scholarships.length} sample opportunities. Search by scholarship name or course, or filter by study level. Select Check criteria to view the example marks and income thresholds. These are demonstration records, not live verified schemes.`, actions:[action("Open Scholarship finder", "finder")]};
  }
  if (/profile|name|course|year|personal detail/.test(q)) {
    return {text:"In Student dashboard, enter your name, course or department, and year of study. Press Save profile to keep these details in this browser. Avoid entering sensitive personal information in this demo.", actions:[action("Open student dashboard", "dashboard")]};
  }
  if (/login|password|account|sign in/.test(q)) {
    return {text:"On the sign-in screen, choose Student and use the student demo credentials displayed under the login form. The demo account is shared sample access, not a private student account."};
  }
  if (/help|use|start|feature|what can/.test(q)) {
    return {text:"I can guide you through the main student tools: find scholarships, check example eligibility, prepare your document checklist, save your profile and track applications. Ask about any one of these, or use a shortcut below.", actions:[action("Find scholarships", "finder"), action("Check eligibility", "eligibility"), action("Track an application", "tracker")]};
  }
  return {text:"I’m not sure I understood that. Try asking how to find scholarships, check eligibility, prepare documents, save your profile or track an application."};
}

function sendChatbotMessage(message) {
  if (!currentUser) return;
  const input = document.getElementById("chatbotInput");
  const question = String(message || (input && input.value) || "").trim().slice(0, 500);
  if (!question) return;
  appendChatbotMessage("user", question);
  if (input) input.value = "";
  const response = getChatbotResponse(question);
  appendChatbotMessage("bot", response.text, response.actions || []);
}

function openChatbot() {
  if (!currentUser) return;
  initializeChatbotForCurrentRole();
  const panel = document.getElementById("chatbotPanel");
  const launcher = document.getElementById("chatbotLauncher");
  panel.hidden = false;
  launcher.setAttribute("aria-expanded", "true");
  const input = document.getElementById("chatbotInput");
  if (input) input.focus();
}

function closeChatbot() {
  const panel = document.getElementById("chatbotPanel");
  const launcher = document.getElementById("chatbotLauncher");
  if (panel) panel.hidden = true;
  if (launcher) launcher.setAttribute("aria-expanded", "false");
}

// Login-page interactions
[...document.querySelectorAll(".role-tab")].forEach(button => {
  button.addEventListener("click", () => setLoginRole(button.dataset.role));
});
document.getElementById("studentLoginForm").addEventListener("submit", event => handleLogin("student", event));
document.getElementById("adminLoginForm").addEventListener("submit", event => handleLogin("admin", event));
document.getElementById("logoutButton").addEventListener("click", logout);

document.getElementById("chatbotLauncher").addEventListener("click", () => {
  const panel = document.getElementById("chatbotPanel");
  if (panel.hidden) openChatbot(); else closeChatbot();
});
document.getElementById("chatbotClose").addEventListener("click", closeChatbot);
document.getElementById("chatbotForm").addEventListener("submit", event => {
  event.preventDefault();
  sendChatbotMessage();
});

bindWorkspaceEvents();
setLoginRole("student");
if (!restoreLoginSession()) {
  document.getElementById("authScreen").hidden = false;
  document.getElementById("appShell").hidden = true;
}
