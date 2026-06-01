// ============================================================
//  Zynext Partners – Loan Lead Generation Platform
//  Backend Server  |  Node.js + Express
//  Run:  node server.js   (default port 5000)
// ============================================================

const express    = require('express');
const cors       = require('cors');
const bodyParser = require('body-parser');

const app  = express();
const PORT = process.env.PORT || 5000;

// ─────────────────────────────────────────────
//  Global In-Memory "Database" Arrays
// ─────────────────────────────────────────────
let customerLeads       = [];   // Stores incoming loan enquiries
let partnerApplications = [];   // Stores channel-partner sign-ups

// ─────────────────────────────────────────────
//  Core Middleware
// ─────────────────────────────────────────────
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// ─────────────────────────────────────────────
//  Helper: Generate a simple sequential ID
// ─────────────────────────────────────────────
const generateId = (collection) => collection.length + 1;

// ─────────────────────────────────────────────
//  Validation Middleware: Mobile Number
//  Rule: exactly 10 digits, strictly numeric
// ─────────────────────────────────────────────
const validateMobile = (req, res, next) => {
  const { mobile } = req.body;

  if (!mobile) {
    return res.status(400).json({
      success: false,
      message: 'Mobile number is required.',
    });
  }

  const mobileStr = String(mobile).trim();

  if (!/^\d{10}$/.test(mobileStr)) {
    return res.status(400).json({
      success: false,
      message:
        'Invalid mobile number. Must be exactly 10 numeric digits (no spaces, dashes, or country code).',
    });
  }

  // Normalise to string so downstream code is consistent
  req.body.mobile = mobileStr;
  next();
};

// ─────────────────────────────────────────────
//  Health-check route (optional but useful)
// ─────────────────────────────────────────────
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Zynext Partners API is live 🚀',
    version: '1.0.0',
  });
});

// ════════════════════════════════════════════
//  CUSTOMER LEADS
// ════════════════════════════════════════════

/**
 * POST /api/leads
 * Body: { name, mobile, email, city, loanType, amount }
 * Saves a new customer lead with status "New" and a timestamp.
 */
app.post('/api/leads', validateMobile, (req, res) => {
  const { name, mobile, email, city, loanType, amount } = req.body;

  // ── Field-level validation ──────────────────
  const missingFields = [];
  if (!name)     missingFields.push('name');
  if (!email)    missingFields.push('email');
  if (!city)     missingFields.push('city');
  if (!loanType) missingFields.push('loanType');
  if (!amount)   missingFields.push('amount');

  if (missingFields.length > 0) {
    return res.status(400).json({
      success: false,
      message: `Missing required fields: ${missingFields.join(', ')}`,
    });
  }

  // Basic e-mail format check
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid email address format.',
    });
  }

  // Loan amount must be a positive number
  const parsedAmount = parseFloat(amount);
  if (isNaN(parsedAmount) || parsedAmount <= 0) {
    return res.status(400).json({
      success: false,
      message: 'Loan amount must be a positive number.',
    });
  }

  // ── Build the lead object ───────────────────
  const newLead = {
    id:        generateId(customerLeads),
    name:      String(name).trim(),
    mobile,                                    // already validated & normalised
    email:     String(email).trim().toLowerCase(),
    city:      String(city).trim(),
    loanType:  String(loanType).trim(),
    amount:    parsedAmount,
    status:    'New',                          // default status
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  customerLeads.push(newLead);

  console.log(
    `✅ [LEAD SAVED]  ID: ${newLead.id} | Name: ${newLead.name} | Mobile: ${newLead.mobile} | Loan: ${newLead.loanType} ₹${newLead.amount} | City: ${newLead.city} | ${newLead.createdAt}`
  );

  return res.status(201).json({
    success: true,
    message: 'Lead submitted successfully! Our team will contact you soon.',
    data:    newLead,
  });
});

// ════════════════════════════════════════════
//  CHANNEL PARTNER APPLICATIONS
// ════════════════════════════════════════════

/**
 * POST /api/partners
 * Body: { name, mobile, city, profession }
 * Saves a new partner application.
 */
app.post('/api/partners', validateMobile, (req, res) => {
  const { name, mobile, city, profession } = req.body;

  // ── Field-level validation ──────────────────
  const missingFields = [];
  if (!name)       missingFields.push('name');
  if (!city)       missingFields.push('city');
  if (!profession) missingFields.push('profession');

  if (missingFields.length > 0) {
    return res.status(400).json({
      success: false,
      message: `Missing required fields: ${missingFields.join(', ')}`,
    });
  }

  // ── Build the partner object ────────────────
  const newPartner = {
    id:         generateId(partnerApplications),
    name:       String(name).trim(),
    mobile,
    city:       String(city).trim(),
    profession: String(profession).trim(),
    createdAt:  new Date().toISOString(),
  };

  partnerApplications.push(newPartner);

  console.log(
    `🤝 [PARTNER SAVED]  ID: ${newPartner.id} | Name: ${newPartner.name} | Mobile: ${newPartner.mobile} | Profession: ${newPartner.profession} | City: ${newPartner.city} | ${newPartner.createdAt}`
  );

  return res.status(201).json({
    success: true,
    message:
      'Partner application received! Welcome aboard – we will be in touch shortly.',
    data: newPartner,
  });
});

// ════════════════════════════════════════════
//  ADMIN – READ ROUTES
// ════════════════════════════════════════════

/**
 * GET /api/admin/leads
 * Returns all customer leads, newest first.
 */
app.get('/api/admin/leads', (req, res) => {
  const sorted = [...customerLeads].sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
  );

  console.log(`📋 [ADMIN] Leads list requested – ${sorted.length} record(s) returned.`);

  return res.status(200).json({
    success: true,
    total:   sorted.length,
    data:    sorted,
  });
});

/**
 * GET /api/admin/partners
 * Returns all partner applications, newest first.
 */
app.get('/api/admin/partners', (req, res) => {
  const sorted = [...partnerApplications].sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
  );

  console.log(
    `📋 [ADMIN] Partners list requested – ${sorted.length} record(s) returned.`
  );

  return res.status(200).json({
    success: true,
    total:   sorted.length,
    data:    sorted,
  });
});

// ════════════════════════════════════════════
//  ADMIN – UPDATE LEAD STATUS
// ════════════════════════════════════════════

// Allowed status transitions
const VALID_STATUSES = [
  'New',
  'Contacted',
  'Documents Requested',
  'Under Review',
  'Approved',
  'Disbursed',
  'Rejected',
  'On Hold',
];

/**
 * PUT /api/admin/leads/:id
 * Body: { status }
 * Updates the status of a specific lead.
 */
app.put('/api/admin/leads/:id', (req, res) => {
  const leadId = parseInt(req.params.id, 10);
  const { status } = req.body;

  if (isNaN(leadId)) {
    return res.status(400).json({
      success: false,
      message: 'Lead ID must be a valid number.',
    });
  }

  if (!status) {
    return res.status(400).json({
      success: false,
      message: 'A new status value is required in the request body.',
    });
  }

  const normalisedStatus = String(status).trim();

  if (!VALID_STATUSES.includes(normalisedStatus)) {
    return res.status(400).json({
      success: false,
      message: `Invalid status. Allowed values: ${VALID_STATUSES.join(', ')}`,
    });
  }

  const leadIndex = customerLeads.findIndex((l) => l.id === leadId);

  if (leadIndex === -1) {
    return res.status(404).json({
      success: false,
      message: `No lead found with ID ${leadId}.`,
    });
  }

  const previousStatus = customerLeads[leadIndex].status;
  customerLeads[leadIndex].status    = normalisedStatus;
  customerLeads[leadIndex].updatedAt = new Date().toISOString();

  console.log(
    `🔄 [STATUS UPDATE]  Lead ID: ${leadId} | "${previousStatus}" → "${normalisedStatus}" | ${customerLeads[leadIndex].updatedAt}`
  );

  return res.status(200).json({
    success: true,
    message: `Lead #${leadId} status updated to "${normalisedStatus}".`,
    data:    customerLeads[leadIndex],
  });
});

// ─────────────────────────────────────────────
//  404 – Unknown Route Handler
// ─────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} not found.`,
  });
});

// ─────────────────────────────────────────────
//  Global Error Handler
// ─────────────────────────────────────────────
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error('❌ [SERVER ERROR]', err.stack);
  res.status(500).json({
    success: false,
    message: 'An unexpected server error occurred. Please try again.',
  });
});

// ─────────────────────────────────────────────
//  Start Server
// ─────────────────────────────────────────────
const path = require('path');

// 1. Serve the public homepage (Zynext Partners)
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// 2. Serve the internal team admin backpanel
app.get('/admin-panel', (req, res) => {
    res.sendFile(path.join(__dirname, 'admin.html'));
});

// 3. Dynamic Port configuration for hosting online
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Server running perfectly on port ${PORT}`);
});