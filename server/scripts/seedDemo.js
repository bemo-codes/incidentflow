import { createHash } from 'node:crypto'
import { fileURLToPath, pathToFileURL } from 'node:url'
import mongoose from 'mongoose'
import dotenv from 'dotenv'
import { parseEnv } from '../config/env.js'
import { connect, disconnect } from '../config/database.js'
import { User } from '../models/User.js'
import { Incident } from '../models/Incident.js'
import { create, update } from '../validators/incidents.js'
import { transition, statuses, severities } from '../utils/transitions.js'
import { scenarios } from './demoScenarios.js'

const email = 'shivam.demo@example.com'
const hour = 3600000
class SeedError extends Error {}

function requireDevelopment(mode) {
  if (mode !== 'development') throw new SeedError('Demo seeding requires explicit NODE_ENV=development.')
}

function identifier(owner, key) {
  const digest = createHash('sha256').update('incidentflow-demo-v1:'+owner+':'+key).digest('hex')
  return 'INC-' + digest.slice(0, 16).toUpperCase()
}

export async function buildDemo(owner, now = new Date()) {
  const records = []
  for (const [index, scenario] of scenarios.entries()) {
    const { key, ageHours, status, prior, resolution, ...fields } = scenario
    const { body } = create.parse({ body: fields })
    const start = now.getTime() - ageHours * hour
    const doc = new Incident({ ...body, owner, incidentId: identifier(owner, key), createdAt: new Date(start) })
    transition(doc, 'Open', undefined, doc.createdAt)

    // Relative minutes keep every event anchored to the original opening.
    function change(minutes, status, resolutionNotes) {
      const at = new Date(start + minutes * 60000)
      if (at <= doc.history.at(-1).at || at > now) throw new SeedError('Invalid demo timeline.')
      const { body } = update.parse({ params: { id: doc.id }, body: { status, resolutionNotes } })
      transition(doc, body.status, body.resolutionNotes, at)
    }

    const response = 4 + index % 13
    const mitigation = response + 18 + index * 3
    const finish = mitigation + 25 + index * 5
    if (status !== 'Open') change(response, 'Investigating')
    if (prior || status === 'Monitoring' || status === 'Resolved') change(mitigation, 'Monitoring')
    if (prior) {
      change(finish, 'Resolved', prior)
      change(finish + 130, 'Open')
      change(finish + 141, 'Investigating')
      if (status === 'Monitoring') change(finish + 205, 'Monitoring')
    }
    if (status === 'Resolved') change(finish, 'Resolved', resolution)
    doc.updatedAt = doc.history.at(-1).at
    await doc.validate()
    records.push(doc)
  }
  if (records.length !== 24 || new Set(records.map(doc => doc.incidentId)).size !== records.length) {
    throw new SeedError('Invalid demo record count or duplicate identifiers.')
  }
  return records
}

export function distribution(records) {
  const count = (field, keys) => Object.fromEntries(keys.map(key =>
    [key, records.filter(doc => doc[field] === key).length]))
  const active = records.filter(doc => doc.status !== 'Resolved')
  return {
    total: records.length, active: active.length,
    activeCritical: active.filter(doc => doc.severity === 'Critical').length,
    byStatus: count('status', statuses), bySeverity: count('severity', severities)
  }
}

async function insertMissing() {
  const user = await User.findOne({ email }, { _id: 1 })
  if (!user) throw new SeedError('Demo account shivam.demo@example.com was not found. No records inserted.')
  if (!(user._id instanceof mongoose.Types.ObjectId)) throw new SeedError('Invalid demo owner ID. No records inserted.')
  const records = await buildDemo(user._id)
  const indexes = await Incident.listIndexes()
  if (!indexes.some(index => index.unique && index.key.incidentId === 1 &&
      Object.keys(index.key).length === 1 && !index.partialFilterExpression)) {
    throw new SeedError('Missing unique incidentId index. Initialize the development app first.')
  }

  const existing = await Incident.find({ incidentId: { $in: records.map(doc => doc.incidentId) } },
    { incidentId: 1, owner: 1 })
  if (existing.some(doc => !user._id.equals(doc.owner))) {
    throw new SeedError('An identifier belongs to another account. No records inserted.')
  }
  const skip = new Set(existing.map(doc => doc.incidentId))
  const pending = records.filter(doc => !skip.has(doc.incidentId))
  for (const doc of pending) {
    // New documents only. Let the unique index reject concurrent collisions.
    await doc.save({ timestamps: false })
  }
  if (pending.length) {
    const stored = await Incident.find({ owner: user._id, _id: { $in: pending.map(doc => doc._id) } },
      { createdAt: 1, updatedAt: 1, resolvedAt: 1 })
    const byId = new Map(stored.map(doc => [doc.id, doc]))
    for (const doc of pending) {
      const saved = byId.get(doc.id)
      const last = doc.history.at(-1)
      if (!saved || +saved.createdAt !== +doc.history[0].at || +saved.updatedAt !== +last.at ||
          saved.resolvedAt?.getTime() !== (last.to === 'Resolved' ? +last.at : undefined)) {
        throw new SeedError('Timestamp verification failed. Inspect the development records before continuing.')
      }
    }
  }
  console.log('Fictional incidents inserted:', pending.length, 'Existing IDs skipped:', skip.size)
}

export async function run(args) {
  if (args.length !== 1 || !['--dry-run', '--confirm'].includes(args[0])) {
    throw new SeedError('Choose --dry-run to preview or --confirm to insert fictional incidents.')
  }
  if (args[0] === '--dry-run') {
    requireDevelopment(process.env.NODE_ENV)
    const records = await buildDemo(new mongoose.Types.ObjectId())
    console.log('Offline preview of fictional incidents. No database access.', distribution(records))
    return
  }

  if (process.env.NODE_ENV !== undefined) requireDevelopment(process.env.NODE_ENV)
  const settings = dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)), quiet: true })
  if (settings.parsed?.NODE_ENV !== undefined) requireDevelopment(settings.parsed.NODE_ENV)
  requireDevelopment(process.env.NODE_ENV)
  const config = parseEnv(process.env)
  // The normal connection initializes models. This CLI must never provision indexes or collections.
  mongoose.set('autoIndex', false)
  mongoose.set('autoCreate', false)
  try {
    await connect(config.MONGODB_URI)
    await insertMissing()
  } finally {
    await disconnect()
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try {
    await run(process.argv.slice(2))
  } catch (error) {
    console.error(error instanceof SeedError ? error.message :
      'Demo seed stopped. Check development configuration, database access and indexes. Some inserts may have completed.')
    process.exitCode = 1
  }
}
