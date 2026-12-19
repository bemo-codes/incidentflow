import mongoose from 'mongoose'
import { statuses, severities } from '../utils/transitions.js'

const history = new mongoose.Schema({
  from: { type: String, enum: statuses },
  to: { type: String, enum: statuses, required: true },
  at: { type: Date, required: true },
  resolutionNotes: { type: String, maxlength: 2000 }
}, { _id: false })

const schema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
  incidentId: { type: String, unique: true, required: true, immutable: true },
  title: { type: String, required: true, maxlength: 150 },
  description: { type: String, required: true, maxlength: 5000 },
  service: { type: String, required: true, maxlength: 100 },
  status: { type: String, enum: statuses, required: true },
  severity: { type: String, enum: severities, required: true },
  resolvedAt: Date,
  resolutionNotes: { type: String, maxlength: 2000 },
  history: [history]
}, { timestamps: true, optimisticConcurrency: true })
schema.index({ owner: 1, createdAt: -1, _id: -1 })
export const Incident = mongoose.model('Incident', schema)
