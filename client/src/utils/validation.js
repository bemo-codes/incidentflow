export function credentials({ name, email, password, confirmation }) {
  if (name !== undefined && (!name.trim() || name.trim().length > 80)) throw Error('Enter a name of 1–80 characters.')
  email = email.trim().toLowerCase()
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw Error('Enter a valid email.')
  if (password.length < 8 || new TextEncoder().encode(password).length > 72) throw Error('Use at least 8 characters and at most 72 UTF-8 bytes.')
  if (name === undefined) return { email, password }
  if (confirmation !== password) throw Error('Passwords must match.')
  return { name: name.trim(), email, password }
}
