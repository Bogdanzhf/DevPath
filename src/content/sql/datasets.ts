export type SqlValue = string | number | null;
export type SqlRow = SqlValue[];
export type SqlMode = 'query' | 'script';

export type SqlTable = {
  name: string;
  columns: string[];
  definition: string;
  description: string;
  rows: SqlRow[];
};

type SqlDataset = { title: string; description: string; tables: SqlTable[] };

const table = (name:string,columns:string[],definition:string,description:string,rows:SqlRow[]):SqlTable => ({name,columns,definition,description,rows});

export const sqlDatasets = {
  legacy: {
    title:'Первые заказы', description:'Небольшой учебный набор для первых SQL-упражнений.', tables:[
      table('users',['id','name'],'id INTEGER PRIMARY KEY, name TEXT','Пользователи.',[[1,'Анна'],[2,'Иван'],[3,'Олег'],[4,'Маша']]),
      table('orders',['id','user_id','amount','status'],'id INTEGER PRIMARY KEY, user_id INTEGER, amount INTEGER, status TEXT','Заказы и суммы в учебных денежных единицах.',[[1,1,100,'paid'],[2,1,200,'paid'],[3,2,70,'cancelled'],[4,2,150,'paid'],[5,1,50,'pending'],[6,4,50,'paid']])
    ]
  },
  market: {
    title:'Маркетплейс', description:'Пользователи, заказы, позиции, платежи, каталог, события и группы эксперимента. Деньги хранятся в целых копейках, даты/время — ISO 8601 в UTC.', tables:[
      table('users',['id','name','city','signup_date','channel'],'id INTEGER PRIMARY KEY, name TEXT NOT NULL, city TEXT, signup_date TEXT NOT NULL, channel TEXT','Одна строка на пользователя. city и channel могут быть NULL.',[
        [1,'Анна','Тюмень','2025-01-01','organic'],[2,'Иван','Москва','2025-01-02','ads'],[3,'Олег','Тюмень','2025-01-03','organic'],[4,'Мария','Казань','2025-02-01','ads'],[5,'Лена',null,'2025-02-02',null],[6,'Павел','Москва','2025-02-05','organic'],[7,'Саша','Казань','2025-03-01','referral'],[8,'Дина','Тюмень','2025-03-02','ads']]),
      table('products',['id','name','category','price_cents','active'],'id INTEGER PRIMARY KEY, name TEXT NOT NULL, category TEXT NOT NULL, price_cents INTEGER NOT NULL CHECK(price_cents>=0), active INTEGER NOT NULL CHECK(active IN (0,1))','Каталог: текущая цена не равна исторической цене позиции заказа.',[
        [10,'Чехол','electronics',1000,1],[11,'Кабель','electronics',1500,1],[12,'Книга','books',2000,1],[13,'Блокнот','books',500,1],[14,'Кружка','home',1200,1],[15,'Лампа','home',3000,0],[16,'Плакат','home',800,1],[17,'Курс','education',4000,1]]),
      table('orders',['id','user_id','created_at','status','amount_cents'],'id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id), created_at TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN(\'paid\',\'pending\',\'cancelled\',\'refunded\')), amount_cents INTEGER NOT NULL CHECK(amount_cents>=0)','Одна строка на заказ, amount_cents — сумма на момент заказа. Для выручки в заданиях учитываются paid, если не оговорено иное.',[
        [101,1,'2025-01-01 10:00:00','paid',2500],[102,2,'2025-01-02 12:00:00','paid',2000],[103,1,'2025-01-08 09:00:00','paid',1000],[104,3,'2025-01-09 15:00:00','cancelled',1500],[105,1,'2025-02-01 10:00:00','paid',2400],[106,4,'2025-02-01 10:00:00','paid',3000],[107,2,'2025-02-10 13:00:00','refunded',2000],[108,4,'2025-02-15 17:00:00','pending',500],[109,6,'2025-02-20 11:00:00','paid',1500],[110,7,'2025-03-01 09:00:00','paid',4000],[111,1,'2025-03-01 09:00:00','paid',500],[112,6,'2025-03-02 18:00:00','paid',2400],[113,2,'2025-03-03 14:00:00','paid',2000],[114,5,'2025-03-04 10:00:00','cancelled',1200],[115,7,'2025-03-05 11:00:00','paid',1000],[116,1,'2025-03-05 11:00:00','paid',1000]]),
      table('order_items',['id','order_id','product_id','qty','unit_price_cents'],'id INTEGER PRIMARY KEY, order_id INTEGER NOT NULL REFERENCES orders(id), product_id INTEGER NOT NULL REFERENCES products(id), qty INTEGER NOT NULL CHECK(qty>0), unit_price_cents INTEGER NOT NULL CHECK(unit_price_cents>=0)','Одна строка на позицию, сумма позиции qty × unit_price_cents. Заказ содержит несколько позиций.',[
        [1,101,10,1,1000],[2,101,11,1,1500],[3,102,12,1,2000],[4,103,10,1,1000],[5,104,11,1,1500],[6,105,14,2,1200],[7,106,15,1,3000],[8,107,12,1,2000],[9,108,13,1,500],[10,109,11,1,1500],[11,110,17,1,4000],[12,111,13,1,500],[13,112,14,2,1200],[14,113,12,1,2000],[15,114,14,1,1200],[16,115,10,1,1000],[17,116,10,1,1000]]),
      table('payments',['id','order_id','amount_cents','status','created_at'],'id INTEGER PRIMARY KEY, order_id INTEGER NOT NULL REFERENCES orders(id), amount_cents INTEGER NOT NULL, status TEXT NOT NULL CHECK(status IN(\'captured\',\'failed\',\'refund\')), created_at TEXT NOT NULL','Попытки оплаты. У заказа может быть несколько строк. Refund хранится положительной суммой и вычитается при расчёте net cash.',[
        [1,101,2500,'captured','2025-01-01 10:01:00'],[2,102,2000,'failed','2025-01-02 12:01:00'],[3,102,2000,'captured','2025-01-02 12:02:00'],[4,103,1000,'captured','2025-01-08 09:01:00'],[5,105,2400,'captured','2025-02-01 10:01:00'],[6,106,3000,'captured','2025-02-01 10:02:00'],[7,107,2000,'captured','2025-02-10 13:01:00'],[8,107,2000,'refund','2025-02-11 13:00:00'],[9,109,1500,'captured','2025-02-20 11:01:00'],[10,110,4000,'captured','2025-03-01 09:01:00'],[11,111,500,'captured','2025-03-01 09:01:00'],[12,112,2400,'captured','2025-03-02 18:01:00'],[13,113,1000,'captured','2025-03-03 14:01:00'],[14,113,1000,'captured','2025-03-03 14:02:00'],[15,115,1000,'captured','2025-03-05 11:01:00'],[16,116,900,'captured','2025-03-05 11:01:00']]),
      table('events',['id','user_id','event_type','event_time','session_id','product_id'],'id INTEGER PRIMARY KEY, user_id INTEGER REFERENCES users(id), event_type TEXT NOT NULL, event_time TEXT NOT NULL, session_id TEXT NOT NULL, product_id INTEGER REFERENCES products(id)','События интерфейса: view/cart/purchase. Возможны повторы, покупка до корзины, несколько сессий и анонимный user_id=NULL.',[
        [1,1,'view','2025-01-01 09:00:00','s1',10],[2,1,'cart','2025-01-01 09:05:00','s1',10],[3,1,'purchase','2025-01-01 09:08:00','s1',10],[4,2,'view','2025-01-02 11:00:00','s2',12],[5,2,'view','2025-01-02 11:01:00','s2',12],[6,2,'purchase','2025-01-02 11:02:00','s2',12],[7,2,'cart','2025-01-02 11:05:00','s2',12],[8,3,'view','2025-01-03 10:00:00','s3',11],[9,3,'cart','2025-01-03 10:35:00','s4',11],[10,1,'view','2025-02-01 09:00:00','s5',14],[11,1,'cart','2025-02-01 09:02:00','s5',14],[12,1,'purchase','2025-02-01 09:03:00','s5',14],[13,4,'view','2025-02-01 09:00:00','s6',15],[14,4,'cart','2025-02-01 09:01:00','s6',15],[15,4,'purchase','2025-02-01 09:02:00','s6',15],[16,5,'view','2025-02-02 10:00:00','s7',14],[17,6,'view','2025-02-05 08:00:00','s8',11],[18,6,'cart','2025-02-05 08:10:00','s8',11],[19,6,'view','2025-03-02 17:00:00','s9',14],[20,6,'cart','2025-03-02 17:02:00','s9',14],[21,6,'purchase','2025-03-02 17:04:00','s9',14],[22,7,'view','2025-03-01 08:00:00','s10',17],[23,7,'cart','2025-03-01 08:01:00','s10',17],[24,7,'purchase','2025-03-01 08:02:00','s10',17],[25,8,'view','2025-03-02 10:00:00','s11',10],[26,null,'view','2025-03-02 10:00:00','s12',10],[27,1,'view','2025-03-05 10:00:00','s13',10],[28,1,'cart','2025-03-05 10:00:00','s13',10],[29,1,'purchase','2025-03-05 10:05:00','s13',10]]),
      table('assignments',['user_id','variant','assigned_at'],'user_id INTEGER PRIMARY KEY REFERENCES users(id), variant TEXT NOT NULL CHECK(variant IN(\'A\',\'B\')), assigned_at TEXT NOT NULL','Назначение группы эксперимента: одна строка на пользователя, дата начала наблюдения.',[
        [1,'A','2025-02-01'],[2,'B','2025-02-01'],[3,'A','2025-02-01'],[4,'B','2025-02-01'],[5,'A','2025-02-02'],[6,'B','2025-02-05'],[7,'B','2025-03-01'],[8,'A','2025-03-02']]),
      table('calendar',['day'],'day TEXT PRIMARY KEY','Календарь на 1–7 марта. Нужен для заполнения пропущенных дат.',Array.from({length:7},(_,i)=>[`2025-03-0${i+1}`]))
    ]
  },
  org: {
    title:'Организация и зависимости', description:'Иерархия сотрудников, граф зависимостей задач и зарплаты с равными значениями.', tables:[
      table('departments',['id','name'],'id INTEGER PRIMARY KEY, name TEXT NOT NULL','Отдел, включая отдел без сотрудников.',[[1,'Backend'],[2,'Analytics'],[3,'Design'],[4,'Support']]),
      table('employees',['id','name','dept_id','manager_id','salary','hired_at'],'id INTEGER PRIMARY KEY, name TEXT NOT NULL, dept_id INTEGER REFERENCES departments(id), manager_id INTEGER REFERENCES employees(id), salary INTEGER NOT NULL, hired_at TEXT NOT NULL','Сотрудник. manager_id=NULL для корня, dept_id=NULL для неназначенного сотрудника.',[[1,'Алексей',1,null,190,'2020-01-01'],[2,'Анна',1,1,140,'2021-02-01'],[3,'Иван',1,1,140,'2022-01-01'],[4,'Дина',2,1,160,'2020-06-10'],[5,'Олег',2,4,100,'2023-01-01'],[6,'Маша',2,4,100,'2023-03-01'],[7,'Павел',1,2,90,'2024-01-01'],[8,'Лена',3,1,120,'2022-05-01'],[9,'Саша',null,null,80,'2024-01-01']]),
      table('tasks',['id','name','duration'],'id INTEGER PRIMARY KEY, name TEXT NOT NULL, duration INTEGER NOT NULL CHECK(duration>=0)','Задачи конвейера и длительность.',[[1,'extract',2],[2,'clean',3],[3,'features',4],[4,'train',6],[5,'validate',2],[6,'publish',1],[7,'docs',1]]),
      table('dependencies',['task_id','prerequisite_id'],'task_id INTEGER REFERENCES tasks(id), prerequisite_id INTEGER REFERENCES tasks(id), PRIMARY KEY(task_id,prerequisite_id)','Зависимость: prerequisite_id должен завершиться перед task_id.',[[2,1],[3,2],[4,3],[5,3],[6,4],[6,5]])
    ]
  },
  operations: {
    title:'Склад и платежи',description:'Небольшой операционный контур для DDL, DML, транзакций и проверки инвариантов. Каждый запуск получает новую базу.',tables:[
      table('accounts',['id','balance_cents'],'id INTEGER PRIMARY KEY, balance_cents INTEGER NOT NULL CHECK(balance_cents>=0)','Счета с неотрицательным остатком.',[[1,10000],[2,5000],[3,0]]),
      table('inventory',['sku','available','reserved','version'],'sku TEXT PRIMARY KEY, available INTEGER NOT NULL CHECK(available>=0), reserved INTEGER NOT NULL CHECK(reserved>=0), version INTEGER NOT NULL DEFAULT 0','Остатки и версия для optimistic locking.',[['A',10,2,1],['B',0,3,2],['C',5,0,1]]),
      table('transfers',['id','from_id','to_id','amount_cents'],'id TEXT PRIMARY KEY, from_id INTEGER NOT NULL REFERENCES accounts(id), to_id INTEGER NOT NULL REFERENCES accounts(id), amount_cents INTEGER NOT NULL CHECK(amount_cents>0), CHECK(from_id<>to_id)','Журнал переводов с уникальным идентификатором операции.',[]),
      table('inbox',['event_id','processed_at'],'event_id TEXT PRIMARY KEY, processed_at TEXT NOT NULL','Обработанные идентификаторы событий.',[['evt-1','2025-03-01']]),
      table('jobs',['id','state','attempts','priority','created_at'],'id INTEGER PRIMARY KEY, state TEXT NOT NULL CHECK(state IN(\'pending\',\'running\',\'done\',\'failed\')), attempts INTEGER NOT NULL DEFAULT 0, priority INTEGER NOT NULL, created_at TEXT NOT NULL','Очередь заданий, приоритет больше — важнее.',[[1,'pending',0,10,'2025-03-01 09:00:00'],[2,'pending',1,20,'2025-03-01 09:10:00'],[3,'done',2,30,'2025-03-01 08:00:00'],[4,'pending',0,20,'2025-03-01 09:10:00'],[5,'failed',3,5,'2025-03-01 12:00:00']]),
      table('incoming_stock',['sku','available'],'sku TEXT PRIMARY KEY, available INTEGER NOT NULL CHECK(available>=0)','Поставка/снимок остатков для UPSERT.',[['A',12],['D',7]])
    ]
  },
  empty: {title:'Пустая база',description:'Создавай собственные таблицы и ограничения с нуля.',tables:[]}
} satisfies Record<string,SqlDataset>;

export type SqlDatasetId = keyof typeof sqlDatasets;

export const sqlExtendedRows:Partial<Record<SqlDatasetId,Record<string,SqlRow[]>>> = {
  market: {
    users:[[9,'Вера','Москва','2025-03-05','referral'],[10,'Глеб',null,'2025-03-05',null]],
    products:[[18,'Журнал','books',2000,1],[19,'Адаптер','electronics',1000,1]],
    orders:[[117,9,'2025-03-05 11:00:00','paid',1000],[118,3,'2025-03-06 09:30:00','paid',2000],[119,1,'2025-03-06 10:00:00','pending',500],[120,2,'2025-03-07 10:00:00','paid',1500]],
    order_items:[[18,117,10,1,1000],[19,118,18,1,2000],[20,119,13,1,500],[21,120,11,1,1500]],
    payments:[[17,117,1000,'captured','2025-03-05 11:01:00'],[18,118,1500,'captured','2025-03-06 09:31:00'],[19,120,1500,'captured','2025-03-07 10:01:00']],
    events:[[30,9,'view','2025-03-05 10:00:00','s14',10],[31,9,'cart','2025-03-05 10:02:00','s14',10],[32,9,'purchase','2025-03-05 10:03:00','s14',10],[33,3,'view','2025-03-06 09:00:00','s15',18],[34,3,'purchase','2025-03-06 09:00:00','s15',18],[35,2,'view','2025-03-07 09:00:00','s16',11]],
    assignments:[[9,'B','2025-03-05'],[10,'A','2025-03-05']]
  },
  org: {
    employees:[[10,'Вера',2,5,100,'2025-01-01'],[11,'Глеб',4,null,80,'2025-01-01']],
    tasks:[[8,'report',2]], dependencies:[[8,6],[8,7]]
  },
  operations: {
    accounts:[[4,300]],inventory:[['E',2,0,1]],inbox:[['evt-2','2025-03-02']],
    jobs:[[6,'pending',0,20,'2025-03-01 09:00:00']],incoming_stock:[['C',8]]
  }
};

export function isSqlDataset(value:string): value is SqlDatasetId {
  return Object.hasOwn(sqlDatasets,value);
}

function literal(value:SqlValue):string {
  if(value===null)return 'NULL';
  if(typeof value==='number')return String(value);
  return `'${value.replaceAll("'","''")}'`;
}

function inserts(entry:SqlTable,rows:SqlRow[]):string {
  return `INSERT INTO ${entry.name} (${entry.columns.join(', ')}) VALUES\n${rows.map(row=>`  (${row.map(literal).join(', ')})`).join(',\n')};`;
}

export function sqlDatasetSchema(id:SqlDatasetId):string {
  const statements=['PRAGMA foreign_keys = ON;'];
  for(const entry of sqlDatasets[id].tables){
    statements.push(`CREATE TABLE ${entry.name} (${entry.definition});`);
    if(entry.rows.length)statements.push(inserts(entry,entry.rows));
  }
  return statements.join('\n\n');
}

export function sqlDatasetVariants(id:SqlDatasetId):Record<string,string> {
  const rows=sqlExtendedRows[id];
  return rows?{extended:sqlDatasets[id].tables.filter(table=>rows[table.name]?.length).map(table=>inserts(table,rows[table.name])).join('\n')}:{};
}
