# luyk-microservice

Микросервис для учёта жильцов в домах. Сделано на **Express** + SQLite.

## Что умеет

- добавлять дома, квартиры и людей
- показывать соседей (если номер квартиры отличается не больше чем на 3)

## Как запустить

```bash
npm install
npm start
```

Сервер: http://localhost:3000

Документация: http://localhost:3000/docs

## Примеры запросов (postman)

1. Создать дом: `POST /api/houses` body: `{ "address": "ул. Ленина 5" }`
2. Создать квартиру: `POST /api/houses/{id дома}/apartments` body: `{ "number": 10 }`
3. Добавить человека: `POST /api/apartments/{id квартиры}/persons` body: `{ "firstName": "Иван", "lastName": "Иванов" }`
4. Соседи: `GET /api/persons/{id человека}/neighbors`

Данные хранятся в файле `data/db.sqlite`

## Файлы

- `index.js` — сервер и все маршруты
- `db.js` — база данных sqlite
