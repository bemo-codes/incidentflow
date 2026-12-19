import mongoose from 'mongoose'

export async function connect(uri) {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 })
  await Promise.all(Object.values(mongoose.models).map(model => model.init()))
}

export const ready = () => mongoose.connection.readyState === 1
export const disconnect = () => mongoose.disconnect()
