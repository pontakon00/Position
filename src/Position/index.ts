import { Hono } from 'hono'
import db from '../db/index.js'

const PositionRoutes = new Hono()

type Position = {
  PositionID: number
  Title: string
  Description: string | null
  Level: number
  CreatedDate: string
}

PositionRoutes.get('/', (c) => {
  const stmt = db.prepare<[], Position>('SELECT * FROM positions')
  const positions = stmt.all()
  return c.json({ message: 'list of positions', data: positions })
})


PositionRoutes.get('/:id', (c) => {
  const id = Number(c.req.param('id'))
  if (isNaN(id)) return c.json({ message: 'Invalid ID' }, 400)

  const stmt = db.prepare<{ id: number }, Position>(
    'SELECT * FROM positions WHERE PositionID = @id'
  )
  const position = stmt.get({ id })

  if (!position) return c.json({ message: 'Not found' }, 404)
  return c.json({ data: position })
})


PositionRoutes.post('/', async (c) => {
  try {
    const { Title, Description, Level } = await c.req.json()

    if (!Title || Level === undefined) {
      return c.json({ message: 'Title and Level are required' }, 400)
    }

    const stmt = db.prepare(`
      INSERT INTO positions (Title, Description, Level, CreatedDate)
      VALUES (@Title, @Description, @Level, datetime('now'))
    `)

    const result = stmt.run({
      Title,
      Description: Description ?? null,
      Level
    })

    return c.json(
      {
        message: 'Position created',
        PositionID: result.lastInsertRowid
      },
      201
    )
  } catch (error: any) {
    return c.json({ message: 'Server Error', error: error.message }, 500)
  }
})

PositionRoutes.put('/:id', async (c) => {
  const id = Number(c.req.param('id'))
  if (isNaN(id)) return c.json({ message: 'Invalid ID' }, 400)

  const { Title, Description, Level } = await c.req.json()

  const stmt = db.prepare(`
    UPDATE positions
    SET Title = @Title,
        Description = @Description,
        Level = @Level
    WHERE PositionID = @id
  `)

  const result = stmt.run({
    id,
    Title,
    Description: Description ?? null,
    Level
  })

  if (result.changes === 0)
    return c.json({ message: 'Not found' }, 404)

  return c.json({ message: 'Position updated' })
})

PositionRoutes.delete('/:id', (c) => {
  const id = Number(c.req.param('id'))
  if (isNaN(id)) return c.json({ message: 'Invalid ID' }, 400)

  const stmt = db.prepare(
    'DELETE FROM positions WHERE PositionID = @id'
  )
  const result = stmt.run({ id })

  if (result.changes === 0)
    return c.json({ message: 'Not found' }, 404)

  return c.json({ message: 'Position deleted' })
})

export default PositionRoutes
