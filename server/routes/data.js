import { Router } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { legalAidData, rightsKnowledge, legalMyths } from '../data/legal-data.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const dataRouter = Router();

dataRouter.get('/legal-aid', (_req, res) => res.json(legalAidData));
dataRouter.get('/rights', (_req, res) => res.json(rightsKnowledge));
dataRouter.get('/myths', (_req, res) => res.json(legalMyths));
dataRouter.get('/efir-portals', (_req, res) => {
  const portalsPath = path.join(__dirname, '../data/efir-portals.json');
  if (fs.existsSync(portalsPath)) {
    return res.json(JSON.parse(fs.readFileSync(portalsPath, 'utf-8')));
  }
  res.json({ portals: [] });
});

dataRouter.get('/sms-config', (_req, res) => {
  res.json({ smsNumber: process.env.TWILIO_SMS_NUMBER || null });
});

dataRouter.get('/eval', (_req, res) => {
  const resultsPath = path.join(__dirname, '../eval/results.json');
  if (fs.existsSync(resultsPath)) {
    return res.json(JSON.parse(fs.readFileSync(resultsPath, 'utf-8')));
  }
  res.json({ total_cases: 0, rows: [], message: 'Run npm run eval to generate results.' });
});
