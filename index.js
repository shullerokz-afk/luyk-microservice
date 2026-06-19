const express = require('express');
const crypto = require('crypto');
const swaggerUi = require('swagger-ui-express');
const swaggerDoc = require('./openapi');
const db = require('./db');

const app = express();
app.use(express.json());

const NEIGHBOR_RANGE = 3;

function isNeighbor(num1, num2) {
  return Math.abs(num1 - num2) <= NEIGHBOR_RANGE;
}

function newId() {
  return crypto.randomUUID();
}

function notFound(res, message) {
  return res.status(404).json({ error: message });
}

app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerDoc));

// --- routes ---

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// дома
app.post('/api/houses', (req, res) => {
  const address = req.body.address;
  if (!address) {
    return res.status(400).json({ error: 'нужно поле address' });
  }

  const id = newId();
  db.prepare('INSERT INTO houses (id, address) VALUES (?, ?)').run(id, address);
  res.status(201).json({ id, address });
});

app.get('/api/houses', (req, res) => {
  const houses = db.prepare('SELECT * FROM houses').all();
  res.json(houses);
});

app.get('/api/houses/:houseId/apartments', (req, res) => {
  const house = db
    .prepare('SELECT * FROM houses WHERE id = ?')
    .get(req.params.houseId);
  if (!house) return notFound(res, 'дом не найден');

  const apartments = db
    .prepare('SELECT * FROM apartments WHERE houseId = ?')
    .all(req.params.houseId);

  const withPersons = apartments.map((apt) => {
    const persons = db
      .prepare('SELECT * FROM persons WHERE apartmentId = ?')
      .all(apt.id);
    return { ...apt, persons };
  });

  res.json(withPersons);
});

app.post('/api/houses/:houseId/apartments', (req, res) => {
  const house = db
    .prepare('SELECT * FROM houses WHERE id = ?')
    .get(req.params.houseId);
  if (!house) return notFound(res, 'дом не найден');

  const number = req.body.number;
  if (!number) {
    return res.status(400).json({ error: 'нужно поле number' });
  }

  const id = newId();
  db.prepare(
    'INSERT INTO apartments (id, houseId, number) VALUES (?, ?, ?)',
  ).run(id, req.params.houseId, number);

  res.status(201).json({ id, houseId: req.params.houseId, number });
});

app.get('/api/houses/:houseId/neighbors', (req, res) => {
  const house = db
    .prepare('SELECT * FROM houses WHERE id = ?')
    .get(req.params.houseId);
  if (!house) return notFound(res, 'дом не найден');

  const persons = db
    .prepare(
      `
      SELECT persons.*, apartments.number as apartmentNumber
      FROM persons
      JOIN apartments ON persons.apartmentId = apartments.id
      WHERE apartments.houseId = ?
    `,
    )
    .all(req.params.houseId);

  const result = [];
  for (let i = 0; i < persons.length; i++) {
    for (let j = i + 1; j < persons.length; j++) {
      const a = persons[i];
      const b = persons[j];
      if (isNeighbor(a.apartmentNumber, b.apartmentNumber)) {
        result.push({
          person1: {
            id: a.id,
            name: a.firstName + ' ' + a.lastName,
            apartment: a.apartmentNumber,
          },
          person2: {
            id: b.id,
            name: b.firstName + ' ' + b.lastName,
            apartment: b.apartmentNumber,
          },
        });
      }
    }
  }

  res.json(result);
});

app.get('/api/houses/:id', (req, res) => {
  const house = db
    .prepare('SELECT * FROM houses WHERE id = ?')
    .get(req.params.id);
  if (!house) return notFound(res, 'дом не найден');

  const apartments = db
    .prepare('SELECT * FROM apartments WHERE houseId = ?')
    .all(house.id);

  house.apartments = apartments.map((apt) => {
    apt.persons = db
      .prepare('SELECT * FROM persons WHERE apartmentId = ?')
      .all(apt.id);
    return apt;
  });

  res.json(house);
});

app.delete('/api/houses/:id', (req, res) => {
  const house = db
    .prepare('SELECT * FROM houses WHERE id = ?')
    .get(req.params.id);
  if (!house) return notFound(res, 'дом не найден');

  const apartments = db
    .prepare('SELECT id FROM apartments WHERE houseId = ?')
    .all(house.id);

  for (const apt of apartments) {
    db.prepare('DELETE FROM persons WHERE apartmentId = ?').run(apt.id);
  }
  db.prepare('DELETE FROM apartments WHERE houseId = ?').run(house.id);
  db.prepare('DELETE FROM houses WHERE id = ?').run(house.id);

  res.json({ ok: true });
});

// квартиры
app.get('/api/apartments/:id', (req, res) => {
  const apartment = db
    .prepare('SELECT * FROM apartments WHERE id = ?')
    .get(req.params.id);
  if (!apartment) return notFound(res, 'квартира не найдена');

  apartment.persons = db
    .prepare('SELECT * FROM persons WHERE apartmentId = ?')
    .all(apartment.id);
  apartment.house = db
    .prepare('SELECT * FROM houses WHERE id = ?')
    .get(apartment.houseId);

  res.json(apartment);
});

// люди
app.post('/api/apartments/:apartmentId/persons', (req, res) => {
  const apartment = db
    .prepare('SELECT * FROM apartments WHERE id = ?')
    .get(req.params.apartmentId);
  if (!apartment) return notFound(res, 'квартира не найдена');

  const { firstName, lastName, middleName } = req.body;
  if (!firstName || !lastName) {
    return res.status(400).json({ error: 'нужны firstName и lastName' });
  }

  const id = newId();
  db.prepare(
    'INSERT INTO persons (id, apartmentId, firstName, lastName, middleName) VALUES (?, ?, ?, ?, ?)',
  ).run(id, req.params.apartmentId, firstName, lastName, middleName || null);

  res.status(201).json({
    id,
    apartmentId: req.params.apartmentId,
    firstName,
    lastName,
    middleName: middleName || null,
  });
});

app.get('/api/persons', (req, res) => {
  const persons = db.prepare('SELECT * FROM persons').all();
  const result = persons.map((p) => {
    p.apartment = db
      .prepare('SELECT * FROM apartments WHERE id = ?')
      .get(p.apartmentId);
    return p;
  });
  res.json(result);
});

app.get('/api/persons/:id/neighbors', (req, res) => {
  const person = db
    .prepare('SELECT * FROM persons WHERE id = ?')
    .get(req.params.id);
  if (!person) return notFound(res, 'человек не найден');

  const myApartment = db
    .prepare('SELECT * FROM apartments WHERE id = ?')
    .get(person.apartmentId);
  if (!myApartment) return notFound(res, 'квартира не найдена');

  const allInHouse = db
    .prepare(
      `
      SELECT persons.*, apartments.number as apartmentNumber
      FROM persons
      JOIN apartments ON persons.apartmentId = apartments.id
      WHERE apartments.houseId = ? AND persons.id != ?
    `,
    )
    .all(myApartment.houseId, person.id);

  const neighbors = [];
  for (const p of allInHouse) {
    if (isNeighbor(myApartment.number, p.apartmentNumber)) {
      neighbors.push({
        id: p.id,
        firstName: p.firstName,
        lastName: p.lastName,
        apartmentNumber: p.apartmentNumber,
        diff: Math.abs(myApartment.number - p.apartmentNumber),
      });
    }
  }

  res.json(neighbors);
});

app.get('/api/persons/:id', (req, res) => {
  const person = db
    .prepare('SELECT * FROM persons WHERE id = ?')
    .get(req.params.id);
  if (!person) return notFound(res, 'человек не найден');

  person.apartment = db
    .prepare('SELECT * FROM apartments WHERE id = ?')
    .get(person.apartmentId);
  if (person.apartment) {
    person.apartment.house = db
      .prepare('SELECT * FROM houses WHERE id = ?')
      .get(person.apartment.houseId);
  }

  res.json(person);
});

app.delete('/api/persons/:id', (req, res) => {
  const person = db
    .prepare('SELECT * FROM persons WHERE id = ?')
    .get(req.params.id);
  if (!person) return notFound(res, 'человек не найден');

  db.prepare('DELETE FROM persons WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

// запуск
const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log('сервер: http://localhost:' + port);
  console.log('документация: http://localhost:' + port + '/docs');
});
