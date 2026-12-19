export const statuses = ['Open','Investigating','Monitoring','Resolved']
export const severities = ['Low','Medium','High','Critical']
export function parseQuery(params) {
  const page = Number(params.get('page'))
  const query = {
    sort: params.get('sort') === 'oldest' ? 'oldest' : 'newest',
    page: Number.isInteger(page) && page >= 1 && page <= 10000 ? page : 1,
    limit: 10
  }
  const search = params.get('search')?.trim().slice(0,100)
  if (search) query.search = search
  if (statuses.includes(params.get('status'))) query.status = params.get('status')
  if (severities.includes(params.get('severity'))) query.severity = params.get('severity')
  return query
}
export function fields(values) {
  const body = { severity: values.severity }
  if (!severities.includes(body.severity)) throw Error('Select a severity.')
  for (const [key,max] of Object.entries({ title:150, service:100, description:5000 })) {
    body[key] = values[key].trim()
    if (!body[key] || body[key].length > max) throw Error('Enter '+key+' (1–'+max+' characters).')
  }
  return body
}
