const express = require('express');
const path = require('path');
const faultId = require('./faultId');
const store = require('./store');
const app = express();

const VALID_FAULT_TYPES = [
  'NO_CONNECTION',
  'SLOW_SPEED',
  'INTERMITTENT',
  'PHONE_LINE',
  'EQUIPMENT_FAULT',
  'PLANNED_OUTAGE',
];

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ── Static files (landing page + design system) ───────────────────
app.use(express.static(path.join(__dirname, '..', 'public')));

// ── Health check ──────────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'NBN Fault Reporting API',
    version: '1.0.0',
    timestamp: new Date().toISOString()
  });
});

// ── Routes added during the workshop ──────────────────────────────
//   PATCH /fault-status/:fault_id    (Module 1C  — GitHub arc, facilitator)
//   GET   /fault-status/:fault_id    (Module 2A  — engineers, Part 1)

// ── GET /report-fault ─────────────────────────────────────────────
app.get('/report-fault', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'design', 'report-fault.html'));
});

// ── POST /report-fault ────────────────────────────────────────────
app.post('/report-fault', (req, res) => {
  const { customerId, faultType, address, description } = req.body || {};

  const missing = ['customerId', 'faultType', 'address', 'description'].filter(
    (field) => !req.body[field] || !String(req.body[field]).trim()
  );

  if (missing.length > 0) {
    return res.status(400).json({
      error: 'VALIDATION_ERROR',
      message: `Missing required fields: ${missing.join(', ')}`,
      timestamp: new Date().toISOString(),
    });
  }

  if (!VALID_FAULT_TYPES.includes(faultType)) {
    return res.status(400).json({
      error: 'VALIDATION_ERROR',
      message: `Invalid faultType. Must be one of: ${VALID_FAULT_TYPES.join(', ')}`,
      timestamp: new Date().toISOString(),
    });
  }

  const id = faultId.generate();
  const now = new Date().toISOString();

  const report = {
    faultId: id,
    customerId,
    faultType,
    address: address.trim(),
    description: description.trim(),
    status: 'SUBMITTED',
    createdAt: now,
    updatedAt: now,
  };

  store.save(id, report);

  return res.status(201).json({
    faultId: id,
    status: 'SUBMITTED',
    message: 'Fault report submitted successfully.',
    createdAt: now,
  });
});

// ── 404 handler ───────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({
    error: 'NOT_FOUND',
    message: `Route ${req.method} ${req.path} not found`,
    timestamp: new Date().toISOString()
  });
});

// ── Global error handler ──────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    error: 'INTERNAL_SERVER_ERROR',
    message: 'An unexpected error occurred',
    timestamp: new Date().toISOString()
  });
});

module.exports = app;
