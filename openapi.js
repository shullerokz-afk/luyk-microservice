const uuidParam = (name, description) => ({
  name,
  in: 'path',
  required: true,
  schema: { type: 'string', format: 'uuid' },
  description,
});

const jsonResponse = (description, schemaRef) => ({
  description,
  content: {
    'application/json': {
      schema: schemaRef.startsWith('#')
        ? { $ref: schemaRef }
        : schemaRef,
    },
  },
});

const errorResponses = {
  400: jsonResponse('Неверный запрос', '#/components/schemas/Error'),
  404: jsonResponse('Не найдено', '#/components/schemas/Error'),
};

module.exports = {
  openapi: '3.0.0',
  info: {
    title: 'luyk-microservice',
    version: '1.0.0',
    description:
      'Сервис про дома, квартиры и жильцов. Соседи — если номера квартир отличаются на 3 или меньше.',
  },
  tags: [
    { name: 'health', description: 'Проверка сервера' },
    { name: 'houses', description: 'Дома' },
    { name: 'apartments', description: 'Квартиры' },
    { name: 'persons', description: 'Жильцы' },
    { name: 'neighbors', description: 'Соседи' },
  ],
  components: {
    schemas: {
      Error: {
        type: 'object',
        properties: {
          error: { type: 'string', example: 'дом не найден' },
        },
        required: ['error'],
      },
      OkResponse: {
        type: 'object',
        properties: {
          ok: { type: 'boolean', example: true },
        },
        required: ['ok'],
      },
      HealthResponse: {
        type: 'object',
        properties: {
          status: { type: 'string', example: 'ok' },
        },
        required: ['status'],
      },
      House: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          address: { type: 'string', example: 'ул. Ленина, 10' },
        },
        required: ['id', 'address'],
      },
      CreateHouse: {
        type: 'object',
        properties: {
          address: { type: 'string', example: 'ул. Ленина, 10' },
        },
        required: ['address'],
      },
      Apartment: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          houseId: { type: 'string', format: 'uuid' },
          number: { type: 'integer', example: 42 },
        },
        required: ['id', 'houseId', 'number'],
      },
      CreateApartment: {
        type: 'object',
        properties: {
          number: { type: 'integer', example: 42 },
        },
        required: ['number'],
      },
      Person: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          apartmentId: { type: 'string', format: 'uuid' },
          firstName: { type: 'string', example: 'Иван' },
          lastName: { type: 'string', example: 'Иванов' },
          middleName: { type: 'string', nullable: true, example: 'Иванович' },
        },
        required: ['id', 'apartmentId', 'firstName', 'lastName'],
      },
      CreatePerson: {
        type: 'object',
        properties: {
          firstName: { type: 'string', example: 'Иван' },
          lastName: { type: 'string', example: 'Иванов' },
          middleName: { type: 'string', nullable: true, example: 'Иванович' },
        },
        required: ['firstName', 'lastName'],
      },
      ApartmentWithPersons: {
        allOf: [
          { $ref: '#/components/schemas/Apartment' },
          {
            type: 'object',
            properties: {
              persons: {
                type: 'array',
                items: { $ref: '#/components/schemas/Person' },
              },
            },
          },
        ],
      },
      HouseWithApartments: {
        allOf: [
          { $ref: '#/components/schemas/House' },
          {
            type: 'object',
            properties: {
              apartments: {
                type: 'array',
                items: { $ref: '#/components/schemas/ApartmentWithPersons' },
              },
            },
          },
        ],
      },
      PersonWithApartment: {
        allOf: [
          { $ref: '#/components/schemas/Person' },
          {
            type: 'object',
            properties: {
              apartment: {
                allOf: [
                  { $ref: '#/components/schemas/Apartment' },
                  {
                    type: 'object',
                    properties: {
                      house: { $ref: '#/components/schemas/House' },
                    },
                  },
                ],
              },
            },
          },
        ],
      },
      PersonWithApartmentOnly: {
        allOf: [
          { $ref: '#/components/schemas/Person' },
          {
            type: 'object',
            properties: {
              apartment: { $ref: '#/components/schemas/Apartment' },
            },
          },
        ],
      },
      ApartmentWithDetails: {
        allOf: [
          { $ref: '#/components/schemas/Apartment' },
          {
            type: 'object',
            properties: {
              persons: {
                type: 'array',
                items: { $ref: '#/components/schemas/Person' },
              },
              house: { $ref: '#/components/schemas/House' },
            },
          },
        ],
      },
      NeighborSummary: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          firstName: { type: 'string' },
          lastName: { type: 'string' },
          apartmentNumber: { type: 'integer' },
          diff: {
            type: 'integer',
            description: 'Разница номеров квартир',
            example: 2,
          },
        },
        required: ['id', 'firstName', 'lastName', 'apartmentNumber', 'diff'],
      },
      NeighborPersonShort: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          name: { type: 'string', example: 'Иван Иванов' },
          apartment: { type: 'integer', example: 42 },
        },
        required: ['id', 'name', 'apartment'],
      },
      NeighborPair: {
        type: 'object',
        properties: {
          person1: { $ref: '#/components/schemas/NeighborPersonShort' },
          person2: { $ref: '#/components/schemas/NeighborPersonShort' },
        },
        required: ['person1', 'person2'],
      },
    },
  },
  paths: {
    '/api/health': {
      get: {
        tags: ['health'],
        summary: 'Проверка сервера',
        responses: {
          200: jsonResponse('Сервер работает', '#/components/schemas/HealthResponse'),
        },
      },
    },
    '/api/houses': {
      get: {
        tags: ['houses'],
        summary: 'Список домов',
        responses: {
          200: {
            description: 'Массив домов',
            content: {
              'application/json': {
                schema: {
                  type: 'array',
                  items: { $ref: '#/components/schemas/House' },
                },
              },
            },
          },
        },
      },
      post: {
        tags: ['houses'],
        summary: 'Создать дом',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/CreateHouse' },
            },
          },
        },
        responses: {
          201: jsonResponse('Дом создан', '#/components/schemas/House'),
          400: errorResponses[400],
        },
      },
    },
    '/api/houses/{id}': {
      get: {
        tags: ['houses'],
        summary: 'Дом по id',
        parameters: [uuidParam('id', 'UUID дома')],
        responses: {
          200: jsonResponse('Дом с квартирами и жильцами', '#/components/schemas/HouseWithApartments'),
          404: errorResponses[404],
        },
      },
      delete: {
        tags: ['houses'],
        summary: 'Удалить дом',
        description: 'Удаляет дом вместе со всеми квартирами и жильцами',
        parameters: [uuidParam('id', 'UUID дома')],
        responses: {
          200: jsonResponse('Дом удалён', '#/components/schemas/OkResponse'),
          404: errorResponses[404],
        },
      },
    },
    '/api/houses/{houseId}/apartments': {
      get: {
        tags: ['apartments'],
        summary: 'Квартиры в доме',
        parameters: [uuidParam('houseId', 'UUID дома')],
        responses: {
          200: {
            description: 'Квартиры с жильцами',
            content: {
              'application/json': {
                schema: {
                  type: 'array',
                  items: { $ref: '#/components/schemas/ApartmentWithPersons' },
                },
              },
            },
          },
          404: errorResponses[404],
        },
      },
      post: {
        tags: ['apartments'],
        summary: 'Создать квартиру',
        parameters: [uuidParam('houseId', 'UUID дома')],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/CreateApartment' },
            },
          },
        },
        responses: {
          201: jsonResponse('Квартира создана', '#/components/schemas/Apartment'),
          400: errorResponses[400],
          404: errorResponses[404],
        },
      },
    },
    '/api/apartments/{id}': {
      get: {
        tags: ['apartments'],
        summary: 'Квартира по id',
        parameters: [uuidParam('id', 'UUID квартиры')],
        responses: {
          200: jsonResponse('Квартира с жильцами и домом', '#/components/schemas/ApartmentWithDetails'),
          404: errorResponses[404],
        },
      },
    },
    '/api/apartments/{apartmentId}/persons': {
      post: {
        tags: ['persons'],
        summary: 'Добавить человека',
        parameters: [uuidParam('apartmentId', 'UUID квартиры')],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/CreatePerson' },
            },
          },
        },
        responses: {
          201: jsonResponse('Человек добавлен', '#/components/schemas/Person'),
          400: errorResponses[400],
          404: errorResponses[404],
        },
      },
    },
    '/api/persons': {
      get: {
        tags: ['persons'],
        summary: 'Все люди',
        responses: {
          200: {
            description: 'Список людей с квартирами',
            content: {
              'application/json': {
                schema: {
                  type: 'array',
                  items: { $ref: '#/components/schemas/PersonWithApartmentOnly' },
                },
              },
            },
          },
        },
      },
    },
    '/api/persons/{id}': {
      get: {
        tags: ['persons'],
        summary: 'Человек по id',
        parameters: [uuidParam('id', 'UUID человека')],
        responses: {
          200: jsonResponse('Человек с квартирами и домом', '#/components/schemas/PersonWithApartment'),
          404: errorResponses[404],
        },
      },
      delete: {
        tags: ['persons'],
        summary: 'Удалить человека',
        parameters: [uuidParam('id', 'UUID человека')],
        responses: {
          200: jsonResponse('Человек удалён', '#/components/schemas/OkResponse'),
          404: errorResponses[404],
        },
      },
    },
    '/api/persons/{id}/neighbors': {
      get: {
        tags: ['neighbors'],
        summary: 'Соседи человека',
        description: 'Жильцы того же дома, чей номер квартиры отличается не более чем на 3',
        parameters: [uuidParam('id', 'UUID человека')],
        responses: {
          200: {
            description: 'Список соседей',
            content: {
              'application/json': {
                schema: {
                  type: 'array',
                  items: { $ref: '#/components/schemas/NeighborSummary' },
                },
              },
            },
          },
          404: errorResponses[404],
        },
      },
    },
    '/api/houses/{houseId}/neighbors': {
      get: {
        tags: ['neighbors'],
        summary: 'Все пары соседей в доме',
        description: 'Все пары жильцов, чьи номера квартир отличаются не более чем на 3',
        parameters: [uuidParam('houseId', 'UUID дома')],
        responses: {
          200: {
            description: 'Пары соседей',
            content: {
              'application/json': {
                schema: {
                  type: 'array',
                  items: { $ref: '#/components/schemas/NeighborPair' },
                },
              },
            },
          },
          404: errorResponses[404],
        },
      },
    },
  },
};
