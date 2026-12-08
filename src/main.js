/**
 * Функция для расчета выручки
 * @param purchase запись о покупке
 * @param _product карточка товара
 * @returns {number}
 */
function calculateSimpleRevenue(purchase, _product) {
   // @TODO: Расчет выручки от операции
   const discount = 1 - (purchase.discount / 100);
   return purchase.sale_price * purchase.quantity * discount;
}

/**
 * Функция для расчета бонусов
 * @param index порядковый номер в отсортированном массиве
 * @param total общее число продавцов
 * @param seller карточка продавца
 * @returns {number}
 */
function calculateBonusByProfit(index, total, seller) {
  /*
    - 15% — для продавца, который принёс наибольшую прибыль.
    - 10% — для продавцов, которые оказались на втором и третьем месте по прибыли.
    - 5% — для всех остальных продавцов, кроме последнего.
    - 0% — для продавца, который оказался на последнем месте.
  */
  // @TODO: Расчет бонуса от позиции в рейтинге
  if (index == 0) {
    return 0.15 * seller.profit;
  } else if (index == 1 || index == 2) {
    return 0.1 * seller.profit;
  } else if (index == total - 1) {
    return 0;
  } else {  // Для всех остальных
    return 0.05 * seller.profit;
  }
}

/**
 * Функция для анализа данных продаж
 * @param data
 * @param options
 * @returns {{revenue, top_products, bonus, name, sales_count, profit, seller_id}[]}
 */
function analyzeSalesData(data, options) {
  // @TODO: Проверка входных данных
  if (!data
    || !Array.isArray(data.customers) || data.customers.length === 0
    || !Array.isArray(data.products) || data.products.length === 0
    || !Array.isArray(data.sellers) || data.sellers.length === 0
    || !Array.isArray(data.purchase_records) || data.purchase_records.length === 0
  ) {
    throw new Error('Некорректные входные данные');
  }

  // @TODO: Проверка наличия опций
  const { calculateRevenue, calculateBonus } = options;
  if (typeof calculateRevenue !== 'function' || typeof calculateBonus !== 'function') {
    throw new Error('Некорректные опции');
  }

  // @TODO: Подготовка промежуточных данных для сбора статистики
  const sellerStats = data.sellers.map(seller => ({
    // Заполним начальными данными
    id: seller.id,
    name: `${seller.first_name} ${seller.last_name}`,
    revenue: 0,
    profit: 0,
    sales_count: 0,
    products_sold: {}
  }));

  // @TODO: Индексация продавцов и товаров для быстрого доступа
  // Ключом будет id, значением — запись из sellerStats
  const sellerIndex = Object.fromEntries(sellerStats.map(seller => [seller.id, seller]));

  // Ключом будет sku, значением — запись из data.products
  const productIndex = Object.fromEntries(data.products.map(product => [product.sku, product]));

  /*
  const data = {
    customers: [{ // Коллекция покупателей
      id: "customer_1", // Уникальный идентификатор покупателя
      first_name: "Andrey", // Имя покупателя
      last_name: "Alekseev", // Фамилия покупателя
      phone: "+79296758019", // Контактный телефон, уникальный (но не точно)
      workplace: "SteelWorks", // Место работы
      position: "Worker" // Должность
    }],
    products: [{ // Коллекция товаров
      name: "Cement #100", // Наименование
      category: "Paints", // Категория
      sku: "SKU_001", // Уникальный артикул
      purchase_price: 460.34, // За сколько магазин покупает товар
      sale_price: 699.99 // За сколько магазин планирует продавать товар
    }],
    sellers: [{ // Коллекция продавцов
      id: "seller_1", // Уникальный идентификатор продавца
      first_name: "Alexey", // Имя продавца
      last_name: "Petrov", // Фамилия продавца
      start_date: "2024-07-17", // Когда начал работать в магазине
      position: "Senior Seller" // Текущая должность
    }],
    purchase_records: [{ // Коллекция записей о продажах, чеки
      receipt_id: "receipt_1", // Уникальный идентификатор чека
      date: "2023-12-04", // Дата покупки
      seller_id: "seller_5", // Идентификатор продавца
      customer_id: "customer_1", // Идентификатор покупателя
      items: [{ // Перечень купленных товаров
        "sku": "SKU_027", // Артикул товара
        "discount": 7.68, // Скидка от продавца (в процентах)
        "quantity": 1, // Сколько единиц конкретного товара куплено
        "sale_price": 919.07 // Цена в момент продажи без учёта скидки
      }],
      total_amount: 4657.56, // Общая сумма чека с учетом скидки
      total_discount: 271.71 // Общая сумма скидки с чека (в рублях)
    }]
  };

  [{
    seller_id: 'seller_1', // Идентификатор продавца
    name: 'Alexey Petrov', // Имя и фамилия продавца
    revenue: 123456, // Общая выручка с учётом скидок
    profit: 12345, // Прибыль от продаж продавца
    sales_count: 20, // Количество продаж
    top_products: [  // Топ-10 проданных товаров в штуках
      {
        sku: 'SKU_001', // Артикул товара
        quantity: 12, // Сколько продано
      },
    ],
    bonus: 1234, // Итоговый бонус в рублях, не процент
  }];
  */

  // @TODO: Расчет выручки и прибыли для каждого продавца
  data.purchase_records.forEach(record => { // Чек
    const seller = sellerIndex[record.seller_id]; // Продавец
    // Увеличить количество продаж
    seller.sales_count++;
    // Увеличить общую сумму выручки всех продаж
    seller.revenue += record.total_amount;

    // Расчёт прибыли для каждого товара
    record.items.forEach(item => {
      const product = productIndex[item.sku]; // Товар
      // Посчитать себестоимость (cost) товара как product.purchase_price, умноженную на количество товаров из чека
      const cost = product.purchase_price * item.quantity;
      // Посчитать выручку (revenue) с учётом скидки через функцию calculateRevenue
      const revenue = calculateRevenue(item, product);
      // Посчитать прибыль: выручка минус себестоимость
      const profit = revenue - cost;
      // Увеличить общую накопленную прибыль (profit) у продавца
      seller.profit += profit;

      // Учёт количества проданных товаров
      if (!seller.products_sold[item.sku]) {
        seller.products_sold[item.sku] = 0;
      }
      // По артикулу товара увеличить его проданное количество у продавца
      seller.products_sold[item.sku] += item.quantity;
    });
  });

  // @TODO: Сортировка продавцов по прибыли
  sellerStats.sort((a, b) => b.profit - a.profit);

  // @TODO: Назначение премий на основе ранжирования
  sellerStats.forEach((seller, index) => {
    // Считаем бонус
    seller.bonus = calculateBonus(index, sellerStats.length, seller);
    // Формируем топ-10 товаров
    seller.top_products = Object.entries(seller.products_sold)
      .map(([sku, quantity]) => ({ sku, quantity }))
      .sort((p1, p2) => p2.quantity - p1.quantity)
      .slice(0, 10);
  });

  // @TODO: Подготовка итоговой коллекции с нужными полями
  return sellerStats.map(seller => ({
    seller_id: seller.id,  // Строка, идентификатор продавца
    name: seller.name,  // Строка, имя продавца
    revenue: +seller.revenue.toFixed(2),  // Число с двумя знаками после точки, выручка продавца
    profit: +seller.profit.toFixed(2),  // Число с двумя знаками после точки, прибыль продавца
    sales_count: seller.sales_count,  // Целое число, количество продаж продавца
    top_products: seller.top_products,  // Массив объектов вида: { "sku": "SKU_008","quantity": 10}, топ-10 товаров продавца
    bonus: +seller.bonus.toFixed(2),  // Число с двумя знаками после точки, бонус продавца
  }));
}
