const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Dessert = require('./models/Dessert');
const Order = require('./models/Order');
const Recipe = require('./models/Recipe');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/bakery';

const DESSERTS = [
  {
    name: 'Торт Медовик классический',
    category: 'Торты',
    price: 2600,
    weightGrams: 1500,
    description: 'Тонкие медовые коржи с нежным сметанно-сливочным кремом и лёгкой карамельной нотой.',
    ingredients: ['Мёд цветочный', 'Сметана 25%', 'Сливки 33%', 'Пшеничная мука', 'Сливочное масло', 'Яйца'],
    imageUrl: '/images/default-cake.jpg',
    inStock: true,
  },
  {
    name: 'Торт Красный бархат',
    category: 'Торты',
    price: 3100,
    weightGrams: 1600,
    description: 'Влажные шоколадно-сливочные коржи с творожно-сливочным кремом чиз и малиновой прослойкой.',
    ingredients: ['Сливочный сыр', 'Какао-порошок', 'Кефир', 'Сливки 33%', 'Малиновое пюре', 'Сахар'],
    imageUrl: '/images/default-cake.jpg',
    inStock: true,
  },
  {
    name: 'Пирожное Картошка в бельгийском шоколаде',
    category: 'Пирожные',
    price: 290,
    weightGrams: 130,
    description: 'Плотный бисквитно-шоколадный десерт со сгущённым молоком и покрытием из тёмного шоколада.',
    ingredients: ['Шоколадный бисквит', 'Сгущённое молоко', 'Сливочное масло', 'Тёмный шоколад', 'Коньячный экстракт'],
    imageUrl: '/images/pastry.jpg',
    inStock: true,
  },
  {
    name: 'Тарталетка лимонная с меренгой',
    category: 'Пирожные',
    price: 340,
    weightGrams: 140,
    description: 'Хрустящая песочная основа с ярким лимонным курдом и обожжённой итальянской меренгой.',
    ingredients: ['Лимонный сок', 'Цедра лимона', 'Миндальная мука', 'Яичный белок', 'Сливочное масло'],
    imageUrl: '/images/pastry.jpg',
    inStock: true,
  },
  {
    name: 'Эклер ванильный Бурбон',
    category: 'Эклеры',
    price: 270,
    weightGrams: 95,
    description: 'Заварное тесто с заварным кремом на стручковой ванили и белой шоколадной глазурью.',
    ingredients: ['Заварное тесто', 'Молоко', 'Стручок ванили', 'Желтки', 'Белый шоколад'],
    imageUrl: '/images/eclair.jpg',
    inStock: true,
  },
  {
    name: 'Эклер фисташка-малина',
    category: 'Эклеры',
    price: 320,
    weightGrams: 105,
    description: 'Заварной эклер с фисташковым кремом патисьер, малиновым конфи и дроблёной фисташкой.',
    ingredients: ['Фисташковая паста', 'Малиновое пюре', 'Сливки', 'Мука', 'Сливочное масло'],
    imageUrl: '/images/eclair.jpg',
    inStock: true,
  },
  {
    name: 'Набор Макаронс Ассорти (6 шт)',
    category: 'Макаронс',
    price: 960,
    weightGrams: 210,
    description: 'Миндальные пирожные с ганашами: солёная карамель, фисташка, манго-маракуйя и тёмный шоколад.',
    ingredients: ['Миндальная мука', 'Сахарная пудра', 'Яичный белок', 'Сливки', 'Белый и тёмный шоколад'],
    imageUrl: '/images/macarons.jpg',
    inStock: true,
  },
  {
    name: 'Макаронс Солёная карамель и пекан',
    category: 'Макаронс',
    price: 180,
    weightGrams: 38,
    description: 'Крупный макарон с тягучей карамелью на морской соли и пралине из ореха пекан.',
    ingredients: ['Миндальная мука', 'Карамель', 'Морская соль', 'Орех пекан', 'Сливочное масло'],
    imageUrl: '/images/macarons.jpg',
    inStock: true,
  },
  {
    name: 'Круассан миндальный с франжипаном',
    category: 'Выпечка',
    price: 310,
    weightGrams: 125,
    description: 'Слоёный круассан на сливочном масле с начинкой из миндального крема и лепестками миндаля.',
    ingredients: ['Слоёное тесто', 'Сливочное масло 82.5%', 'Миндальный крем', 'Миндальные лепестки'],
    imageUrl: '/images/bakery.jpg',
    inStock: true,
  },
  {
    name: 'Булочка Бриошь с корицей и кардамоном',
    category: 'Выпечка',
    price: 240,
    weightGrams: 115,
    description: 'Пышная сдобная выпечка на сливочном масле с пряным сахарным сиропом и свежемолотым кардамоном.',
    ingredients: ['Пшеничная мука', 'Молоко', 'Сливочное масло', 'Корица', 'Кардамон', 'Тростниковый сахар'],
    imageUrl: '/images/bakery.jpg',
    inStock: false,
  },
];

const RECIPES = [
  {
    title: 'Классический ганаш на тёмном шоколаде',
    dessertCategory: 'Торты',
    ingredients: ['Тёмный шоколад 70% — 200 г', 'Сливки 33% — 200 мл', 'Сливочное масло — 25 г'],
    steps: 'Довести сливки до кипения, залить измельчённый шоколад, через 2 минуты пробить блендером, ввести мягкое сливочное масло и стабилизировать 4 часа в холодильнике.',
    prepMinutes: 25,
    generatedByAI: false,
  },
  {
    title: 'Заварное тесто для эклеров',
    dessertCategory: 'Эклеры',
    ingredients: ['Вода — 125 мл', 'Молоко — 125 мл', 'Сливочное масло — 100 г', 'Мука — 150 г', 'Яйца — 4 шт', 'Соль — 3 г'],
    steps: 'Прогреть воду, молоко, масло и соль до кипения. Всыпать муку и заварить тесто 2 минуты. Остудить до 55 °C, вмешать яйца по одному, отсадить и выпекать при 190 °C 35 минут.',
    prepMinutes: 60,
    generatedByAI: false,
  },
  {
    title: 'Французский лимонный курд',
    dessertCategory: 'Пирожные',
    ingredients: ['Лимонный сок — 120 мл', 'Яйца — 3 шт', 'Сахар — 140 г', 'Сливочное масло — 90 г', 'Цедра 1 лимона'],
    steps: 'Соединить сок, цедру, сахар и яйца. Уваривать на водяной бане до 82 °C при постоянном помешивании. Снять с огня, остудить до 60 °C и пробить со сливочным маслом.',
    prepMinutes: 30,
    generatedByAI: false,
  },
  {
    title: 'Солёная карамель для макаронс',
    dessertCategory: 'Макаронс',
    ingredients: ['Сахар — 150 г', 'Сливки 33% — 140 мл', 'Сливочное масло — 60 г', 'Морская соль — 2 г'],
    steps: 'Растопить сахар сухим способом до янтарного цвета, осторожно влить горячие сливки, размешать, добавить масло и соль. Остудить под плёнкой в контакт.',
    prepMinutes: 20,
    generatedByAI: false,
  },
  {
    title: 'Сдобное тесто бриошь с кардамоном',
    dessertCategory: 'Выпечка',
    ingredients: ['Мука — 500 г', 'Молоко — 180 мл', 'Яйца — 3 шт', 'Сливочное масло — 160 г', 'Сахар — 70 г', 'Дрожжи свежие — 15 г', 'Кардамон — 4 г'],
    steps: 'Замесить гладкое тесто из всех продуктов, кроме масла, затем порциями ввести холодное масло. Оставить на холодную ферментацию на 10 часов, сформовать и выпекать при 180 °C 22 минуты.',
    prepMinutes: 90,
    generatedByAI: false,
  },
];

async function seed() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('Подключено к MongoDB для сидирования...');

    await Promise.all([
      User.deleteMany({}),
      Dessert.deleteMany({}),
      Order.deleteMany({}),
      Recipe.deleteMany({}),
    ]);

    const passwordHash = await bcrypt.hash('password123', 10);
    const demoUser = await User.create({
      name: 'Анна Соколова (коммерческий отдел)',
      email: 'demo@bakery.local',
      passwordHash,
    });

    await Dessert.insertMany(DESSERTS);
    await Recipe.insertMany(RECIPES);

    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;

    await Order.insertMany([
      {
        customerName: 'ООО «Северная звезда»',
        userId: demoUser._id,
        itemsDescription: 'Корпоративный торт 3 кг (Шоколадный бисквит, Малиновый конфи, Крем-чиз)',
        cakeConfig: {
          base: 'Шоколадный бисквит',
          filling: 'Малиновый конфи',
          cream: 'Крем-чиз на сливках',
          weightKg: 3,
          inscription: 'С юбилеем компании!',
          tasting: true,
        },
        totalPrice: 7200,
        paymentStatus: 'paid',
        orderStatus: 'delivered',
        deliveryDate: new Date(now - dayMs),
      },
      {
        customerName: 'Елена Морозова',
        userId: demoUser._id,
        itemsDescription: 'Торт на заказ 2 кг (Ванильный бисквит, Клубничное кули, Сливочный крем)',
        cakeConfig: {
          base: 'Ванильный бисквит',
          filling: 'Клубничное кули',
          cream: 'Классический сливочный',
          weightKg: 2,
          inscription: 'С днём рождения!',
          tasting: false,
        },
        totalPrice: 4400,
        paymentStatus: 'paid',
        orderStatus: 'ready',
        deliveryDate: new Date(now + dayMs),
      },
      {
        customerName: 'Дмитрий Волков',
        userId: demoUser._id,
        itemsDescription: 'Торт на заказ 2.5 кг (Медовые коржи, Карамельный мусс, Сметанный крем)',
        cakeConfig: {
          base: 'Медовые коржи',
          filling: 'Карамельный мусс',
          cream: 'Сметанный крем',
          weightKg: 2.5,
          inscription: '',
          tasting: true,
        },
        totalPrice: 6100,
        paymentStatus: 'unpaid',
        orderStatus: 'baking',
        deliveryDate: new Date(now + 2 * dayMs),
      },
      {
        customerName: 'Кафе «Утро»',
        userId: demoUser._id,
        itemsDescription: 'Оптовая поставка: Эклеры и Макаронс Ассорти (24 шт)',
        cakeConfig: {
          base: 'Заварная основа',
          filling: 'Ваниль и фисташка',
          cream: 'Патисьер',
          weightKg: 1.5,
          inscription: '',
          tasting: false,
        },
        totalPrice: 5400,
        paymentStatus: 'unpaid',
        orderStatus: 'design',
        deliveryDate: new Date(now + 3 * dayMs),
      },
      {
        customerName: 'Мария Кузнецова',
        userId: demoUser._id,
        itemsDescription: 'Свадебный торт 4 кг (Фисташковый бисквит, Манго-маракуйя, Крем-чиз)',
        cakeConfig: {
          base: 'Фисташковый бисквит',
          filling: 'Манго-маракуйя',
          cream: 'Крем-чиз на сливках',
          weightKg: 4,
          inscription: 'Совет да любовь',
          tasting: true,
        },
        totalPrice: 9800,
        paymentStatus: 'paid',
        orderStatus: 'consultation',
        deliveryDate: new Date(now + 5 * dayMs),
      },
    ]);

    console.log('Сидирование завершено:');
    console.log('- Пользователь: demo@bakery.local / password123');
    console.log(`- Десертов: ${DESSERTS.length}`);
    console.log(`- Рецептов: ${RECIPES.length}`);
    console.log('- Заказов: 5');
    process.exit(0);
  } catch (err) {
    console.error('Ошибка сидирования:', err);
    process.exit(1);
  }
}

seed();
