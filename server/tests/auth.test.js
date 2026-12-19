import { test, expect } from 'vitest'
import request from 'supertest'
import jwt from 'jsonwebtoken'
import { config } from './setup.js'
import { app, account, headers } from './setup.js'

const auth = '/api/auth/'
test('expired sessions are refused', async () => {
  const token = jwt.sign({ sub: 'a'.repeat(24) }, config.JWT_SECRET, { expiresIn: -10 })
  await request(app).get(auth + 'me').set('Cookie', 'incidentflow=' + token).expect(401)
})
test('registration requires valid input and CSRF header', async () => {
  await request(app).post(auth + 'register').send(account()).expect(403)
  await request(app).post(auth + 'register').set(headers).send({ ...account(), email: 'bad' }).expect(400)
  await request(app).post(auth + 'register').set(headers).send({ ...account(), password: 'short' }).expect(400)
})
test('anonymous access denied', async () => {
  await request(app).get(auth + 'me').expect(401)
})
test('register, current user, logout and login', async () => {
  const user = account()
  const agent = request.agent(app)
  const reg = await agent.post(auth + 'register').set(headers).send(user).expect(201)
  expect(reg.headers['set-cookie'][0]).toMatch(/HttpOnly.*SameSite=Strict/)
  expect(Object.keys(reg.body.user).sort()).toEqual(['email', 'id', 'name'])
  await agent.get(auth + 'me').expect(200, reg.body)
  await agent.post(auth + 'logout').set(headers).expect(204)
  await agent.get(auth + 'me').expect(401)
  await agent.post(auth + 'login').set(headers).send({ email: user.email, password: user.password }).expect(200, reg.body)
})
test('normalized duplicates rejected', async () => {
  const user = account()
  const register = email => request(app).post(auth + 'register').set(headers).send({ ...user, email })
  await register(user.email).expect(201)
  await register(' ' + user.email.toUpperCase() + ' ').expect(409)
})
test('bad password and unknown email produce the same response', async () => {
  const user = account()
  await request(app).post(auth + 'register').set(headers).send(user).expect(201)
  const attempt = email => request(app).post(auth + 'login').set(headers).send({ email, password: 'incorrect' }).expect(401)
  expect((await attempt(user.email)).body).toEqual((await attempt(account().email)).body)
})
