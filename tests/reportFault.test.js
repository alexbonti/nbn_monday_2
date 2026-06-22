const request = require('supertest');
const app = require('../src/app');
const store = require('../src/store');

describe('POST /report-fault', () => {
  beforeEach(() => {
    store.clear();
  });

  const validPayload = {
    customerId: 'CUS-001-NSW',
    faultType: 'NO_CONNECTION',
    address: '14 Banksia Grove, Cherrybrook NSW 2126',
    description: 'No internet since 6am. Power light is red.',
  };

  // --- Happy path ---

  it('returns 201 with faultId, status, message, createdAt', async () => {
    const res = await request(app).post('/report-fault').send(validPayload);

    expect(res.status).toBe(201);
    expect(res.body.faultId).toMatch(/^NBN-\d{4}-[A-Z0-9]{6}$/);
    expect(res.body.status).toBe('SUBMITTED');
    expect(res.body.message).toBeDefined();
    expect(res.body.createdAt).toBeDefined();
  });

  it('persists the report to the store', async () => {
    const res = await request(app).post('/report-fault').send(validPayload);
    const stored = store.findById(res.body.faultId);

    expect(stored).toBeDefined();
    expect(stored.customerId).toBe('CUS-001-NSW');
    expect(stored.faultType).toBe('NO_CONNECTION');
    expect(stored.status).toBe('SUBMITTED');
    expect(stored.createdAt).toBeDefined();
    expect(stored.updatedAt).toBeDefined();
  });

  // --- Missing required fields ---

  it('returns 400 VALIDATION_ERROR when customerId is missing', async () => {
    const { customerId, ...body } = validPayload;
    const res = await request(app).post('/report-fault').send(body);

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('VALIDATION_ERROR');
    expect(res.body.message).toBeDefined();
    expect(res.body.timestamp).toBeDefined();
  });

  it('returns 400 VALIDATION_ERROR when faultType is missing', async () => {
    const { faultType, ...body } = validPayload;
    const res = await request(app).post('/report-fault').send(body);

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('VALIDATION_ERROR');
  });

  it('returns 400 VALIDATION_ERROR when address is missing', async () => {
    const { address, ...body } = validPayload;
    const res = await request(app).post('/report-fault').send(body);

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('VALIDATION_ERROR');
  });

  it('returns 400 VALIDATION_ERROR when description is missing', async () => {
    const { description, ...body } = validPayload;
    const res = await request(app).post('/report-fault').send(body);

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('VALIDATION_ERROR');
  });

  // --- Invalid faultType ---

  it('returns 400 VALIDATION_ERROR for an unrecognised faultType', async () => {
    const res = await request(app)
      .post('/report-fault')
      .send({ ...validPayload, faultType: 'EXPLODED' });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('VALIDATION_ERROR');
  });
});
