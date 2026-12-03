// Practice databases and lessons 1-5.
// Exercise fields: q task, s model answer, h hint, db seed, setup extra seed, v check query, ord order matters, must required technique.
// Quiz rows: [question, correct answer, wrong, wrong, explanation].
const SEEDS = {
  empty: '',
  school: `
CREATE TABLE Departments (department_id INT NOT NULL AUTO_INCREMENT, department_name VARCHAR(100) NOT NULL, PRIMARY KEY (department_id));
CREATE TABLE Students (student_id INT NOT NULL AUTO_INCREMENT, full_name VARCHAR(100) NOT NULL, email VARCHAR(255), started_on DATE NOT NULL, PRIMARY KEY (student_id));
CREATE TABLE Courses (course_id INT NOT NULL AUTO_INCREMENT, title VARCHAR(100) NOT NULL, starts_on DATE NOT NULL, department_id INT NOT NULL, PRIMARY KEY (course_id), FOREIGN KEY (department_id) REFERENCES Departments(department_id) ON DELETE RESTRICT);
CREATE TABLE StudentProfiles (student_id INT NOT NULL, bio VARCHAR(255), PRIMARY KEY (student_id), FOREIGN KEY (student_id) REFERENCES Students(student_id) ON DELETE CASCADE);
CREATE TABLE Enrollments (student_id INT NOT NULL, course_id INT NOT NULL, enrolled_on DATE NOT NULL, PRIMARY KEY (student_id, course_id), FOREIGN KEY (student_id) REFERENCES Students(student_id) ON DELETE CASCADE, FOREIGN KEY (course_id) REFERENCES Courses(course_id) ON DELETE RESTRICT);
INSERT INTO Departments VALUES (1,'IT'),(2,'Ledarskap'),(3,'Design');
INSERT INTO Students VALUES (1,'Nadia Rahimi','nadia@example.test','2026-11-16'),(2,'Oskar Lind','oskar@example.test','2026-11-16'),(3,'Anna Berg',NULL,'2026-11-17'),(4,'Adam Holm','adam@example.test','2026-11-01'),(5,'Elif Kaya','elif@example.test','2026-11-16'),(6,'Viktor Sand','viktor@example.test','2026-11-30'),(7,'Astrid Nyman','astrid@example.test','2026-10-31'),(8,'Samir Haddad','samir@example.test','2026-12-01'),(9,'Moa Sten',NULL,'2026-11-18'),(10,'Jonas Ek','jonas@example.test','2026-11-18'),(11,'  Tuva Falk  ','tuva@example.test','2026-11-19'),(12,'Karim Aziz','karim@example.test','2026-11-20');
INSERT INTO Courses VALUES (1,'Databasteknik','2026-11-16',1),(2,'SQL grund','2026-11-23',1),(3,'Linux grund','2026-12-02',1),(4,'SQL avancerad','2026-12-07',1),(5,'Python grund','2026-11-30',1),(6,'Projektledning','2026-12-09',2);
INSERT INTO StudentProfiles VALUES (1,'Likes Linux'),(2,'Builds apps'),(3,'Curious about data');
INSERT INTO Enrollments VALUES (1,1,'2026-11-16'),(1,2,'2026-11-18'),(1,5,'2026-11-25'),(2,1,'2026-11-16'),(3,2,'2026-11-19'),(4,3,'2026-11-20'),(5,1,'2026-11-18'),(6,3,'2026-11-20'),(7,4,'2026-11-23'),(9,2,'2026-11-21'),(10,5,'2026-11-22');`,
  football: `
CREATE TABLE Teams (team_id INT NOT NULL AUTO_INCREMENT, team_name VARCHAR(80) NOT NULL, city VARCHAR(80) NOT NULL, PRIMARY KEY (team_id));
CREATE TABLE Players (player_id INT NOT NULL AUTO_INCREMENT, full_name VARCHAR(100) NOT NULL, position VARCHAR(20) NOT NULL, goals INT NOT NULL, team_id INT, PRIMARY KEY (player_id), FOREIGN KEY (team_id) REFERENCES Teams(team_id) ON DELETE SET NULL);
CREATE TABLE Matches (match_id INT NOT NULL AUTO_INCREMENT, home_team_id INT NOT NULL, away_team_id INT NOT NULL, home_goals INT NOT NULL, away_goals INT NOT NULL, played_on DATE NOT NULL, PRIMARY KEY (match_id), FOREIGN KEY (home_team_id) REFERENCES Teams(team_id), FOREIGN KEY (away_team_id) REFERENCES Teams(team_id));
INSERT INTO Teams VALUES (1,'Norrstad IF','Norrstad'),(2,'Sundvik BK','Sundvik'),(3,'Ekdalen FC','Ekdalen'),(4,'Klippans SK','Klippan');
INSERT INTO Players VALUES (1,'Leo Wik','Forward',9,1),(2,'Amir Saleh','Midfield',4,1),(3,'Hugo Dahl','Defence',1,1),(4,'Milo Krantz','Forward',12,2),(5,'Yusuf Demir','Midfield',5,2),(6,'Nils Alm','Keeper',0,2),(7,'Elias Ros','Forward',7,3),(8,'Theo Lund','Defence',2,3),(9,'Sam Viklund','Forward',3,NULL),(10,'Ivan Petrov','Keeper',0,NULL);
INSERT INTO Matches VALUES (1,1,2,2,2,'2026-09-05'),(2,2,3,3,1,'2026-09-12'),(3,3,1,0,2,'2026-09-19'),(4,2,1,1,0,'2026-10-03'),(5,3,2,2,2,'2026-10-10'),(6,1,3,4,1,'2026-10-17');`,
  gym: `
CREATE TABLE Memberships (membership_id INT NOT NULL AUTO_INCREMENT, name VARCHAR(40) NOT NULL, monthly_fee DECIMAL(8,2) NOT NULL, PRIMARY KEY (membership_id));
CREATE TABLE Members (member_id INT NOT NULL AUTO_INCREMENT, full_name VARCHAR(100) NOT NULL, city VARCHAR(60) NOT NULL, joined_on DATE NOT NULL, membership_id INT NOT NULL, PRIMARY KEY (member_id), FOREIGN KEY (membership_id) REFERENCES Memberships(membership_id));
CREATE TABLE Visits (visit_id INT NOT NULL AUTO_INCREMENT, member_id INT NOT NULL, visited_on DATE NOT NULL, minutes INT NOT NULL, PRIMARY KEY (visit_id), FOREIGN KEY (member_id) REFERENCES Members(member_id) ON DELETE CASCADE);
INSERT INTO Memberships VALUES (1,'Bas',299),(2,'Plus',399),(3,'Student',249),(4,'Premium',599);
INSERT INTO Members VALUES (1,'Sofia Grahn','Malmö','2026-01-10',1),(2,'Ali Noor','Malmö','2026-02-03',2),(3,'Emma Ljung','Lund','2026-02-20',3),(4,'Kevin Ode','Lund','2026-05-05',3),(5,'Maria Costa','Malmö','2026-06-18',2),(6,'Peter Hall','Ystad','2026-08-01',1),(7,'Fatima Omar','Lund','2026-09-09',2),(8,'Jens Moberg','Ystad','2026-11-02',1);
INSERT INTO Visits VALUES (1,1,'2026-11-02',60),(2,1,'2026-11-05',45),(3,1,'2026-11-09',75),(4,2,'2026-11-02',90),(5,2,'2026-11-04',80),(6,3,'2026-11-03',30),(7,3,'2026-11-10',40),(8,4,'2026-11-11',55),(9,5,'2026-11-02',60),(10,5,'2026-11-06',70),(11,5,'2026-11-09',65),(12,5,'2026-11-12',85),(13,7,'2026-11-07',50),(14,7,'2026-11-14',50);`,
  bank: `
CREATE TABLE Accounts (account_id INT NOT NULL AUTO_INCREMENT, owner VARCHAR(80) NOT NULL, balance DECIMAL(10,2) NOT NULL, PRIMARY KEY (account_id), CHECK (balance >= 0));
CREATE TABLE Transfers (transfer_id INT NOT NULL AUTO_INCREMENT, from_id INT NOT NULL, to_id INT NOT NULL, amount DECIMAL(10,2) NOT NULL, PRIMARY KEY (transfer_id), FOREIGN KEY (from_id) REFERENCES Accounts(account_id), FOREIGN KEY (to_id) REFERENCES Accounts(account_id));
INSERT INTO Accounts VALUES (1,'Nadia',1000),(2,'Oskar',500),(3,'Elif',50);`,
  warehouse: `
CREATE TABLE DimDate (date_id INT NOT NULL, full_date DATE NOT NULL, month_no INT NOT NULL, quarter_no INT NOT NULL, PRIMARY KEY (date_id));
CREATE TABLE DimStore (store_id INT NOT NULL, store_name VARCHAR(60) NOT NULL, city VARCHAR(60) NOT NULL, PRIMARY KEY (store_id));
CREATE TABLE DimProduct (product_id INT NOT NULL, product_name VARCHAR(60) NOT NULL, category VARCHAR(40) NOT NULL, PRIMARY KEY (product_id));
CREATE TABLE FactSales (sale_id INT NOT NULL, date_id INT NOT NULL, store_id INT NOT NULL, product_id INT NOT NULL, quantity INT NOT NULL, amount DECIMAL(10,2) NOT NULL, PRIMARY KEY (sale_id), FOREIGN KEY (date_id) REFERENCES DimDate(date_id), FOREIGN KEY (store_id) REFERENCES DimStore(store_id), FOREIGN KEY (product_id) REFERENCES DimProduct(product_id));
INSERT INTO DimDate VALUES (1,'2026-08-15',8,3),(2,'2026-09-12',9,3),(3,'2026-10-03',10,4),(4,'2026-11-21',11,4);
INSERT INTO DimStore VALUES (1,'Torget','Malmö'),(2,'Stationen','Lund');
INSERT INTO DimProduct VALUES (1,'Kaffe','Dryck'),(2,'Te','Dryck'),(3,'Bulle','Bakverk'),(4,'Kaka','Bakverk');
INSERT INTO FactSales VALUES (1,1,1,1,10,350),(2,1,1,3,6,180),(3,1,2,1,4,140),(4,2,1,2,5,150),(5,2,2,3,8,240),(6,3,1,1,12,420),(7,3,2,4,3,75),(8,4,1,3,10,300),(9,4,2,1,9,315),(10,4,2,2,2,60);`
};

const LESSONS = [
  {
    id: 'm1', date: '2026-11-16', sv: 'Introduktion och DBMS', en: 'What a database is, and your first table', book: 'Kapitel 1', db: 'school',
    learn: [
      { h: 'The program and the data are two things', p: 'A <b>database</b> is the stored data. The <b>DBMS</b> (databashanterare) is the program that looks after it: MySQL, PostgreSQL, SQLite. You send the DBMS a question written in <b>SQL</b>, and it finds the answer. DBeaver is neither of them. It is only the window you type in.' },
      { h: 'Relational or NoSQL', p: 'A <b>relational</b> database keeps data in tables with fixed columns, and connects the tables with keys. It suits data with clear rules: students, orders, bank accounts. <b>NoSQL</b> is a family of other models, such as documents (MongoDB) and key-value (Redis). It suits data whose shape changes often, or very simple lookups at high speed.' },
      { h: 'Tables, rows and columns', p: 'Each table is about one kind of thing. A row is one of those things. A column is one fact about it. Press Run to see the Students table.', code: 'SELECT * FROM Students;' },
      { h: 'Making a table', p: 'Every column gets a <b>data type</b>: <code>INT</code> whole numbers, <code>DECIMAL(10,2)</code> money, <code>VARCHAR(100)</code> text up to 100 characters, <code>DATE</code> a day, <code>DATETIME</code> a day and time. <code>NOT NULL</code> means the value is required. <code>PRIMARY KEY</code> is the column that identifies each row, so it can never repeat or be empty. <code>AUTO_INCREMENT</code> lets MySQL pick the next number for you.', code: 'CREATE TABLE Teachers (\n  teacher_id INT NOT NULL AUTO_INCREMENT,\n  full_name VARCHAR(100) NOT NULL,\n  hired_on DATE,\n  PRIMARY KEY (teacher_id)\n);\nDESCRIBE Teachers;' }
    ],
    ex: [
      { q: 'Show everything in the <code>Courses</code> table.', s: 'SELECT * FROM Courses;', h: 'The star means all columns.' },
      { q: 'Show only <code>full_name</code> and <code>email</code> for all students.', s: 'SELECT full_name, email FROM Students;', h: 'List the columns you want, with a comma between them.' },
      { q: 'Create a table <code>Books</code> with <code>book_id</code> (INT, counts up by itself, primary key), <code>title</code> (VARCHAR(100), required) and <code>pages</code> (INT, may be empty).', s: 'CREATE TABLE Books (book_id INT NOT NULL AUTO_INCREMENT, title VARCHAR(100) NOT NULL, pages INT, PRIMARY KEY (book_id));', v: 'DESCRIBE Books;', h: 'Look at the Teachers example above and change the names.' },
      { q: 'The <code>Books</code> table now exists. Add <b>SQL for alla</b> (320 pages) and <b>Min databas</b> (pages unknown). Let MySQL choose the IDs.', setup: 'CREATE TABLE Books (book_id INT NOT NULL AUTO_INCREMENT, title VARCHAR(100) NOT NULL, pages INT, PRIMARY KEY (book_id));', s: "INSERT INTO Books (title, pages) VALUES ('SQL for alla', 320), ('Min databas', NULL);", v: 'SELECT book_id, title, pages FROM Books ORDER BY title;', h: 'INSERT INTO Books (title, pages) VALUES (…), (…); Leave book_id out. Unknown is NULL.' },
      { q: 'Create <code>Rooms</code>: <code>room_id</code> (automatic primary key), <code>room_name</code> (VARCHAR(50), required, no two rooms may share a name) and <code>seats</code> (INT, required, 20 if nobody says otherwise).', s: 'CREATE TABLE Rooms (room_id INT NOT NULL AUTO_INCREMENT, room_name VARCHAR(50) NOT NULL UNIQUE, seats INT NOT NULL DEFAULT 20, PRIMARY KEY (room_id));', v: "INSERT INTO Rooms (room_name) VALUES ('A1'); INSERT IGNORE INTO Rooms (room_name) VALUES ('A1'); SELECT room_id, room_name, seats FROM Rooms;", h: 'Two new words: UNIQUE and DEFAULT 20.' }
    ],
    quiz: [
      ['What is a DBMS?', 'The program that stores, finds and protects the data', 'One table with data', 'The language you write queries in', 'MySQL is a DBMS. SQL is the language you use to talk to it.'],
      ['What must be true for a primary key?', 'It is unique and never NULL', 'It is always a number', 'It is always called id', 'It can be text, or even two columns together. It only has to identify one row.'],
      ['Which data type fits a price?', 'DECIMAL(10,2)', 'FLOAT', 'VARCHAR(10)', 'DECIMAL stores exact decimals. FLOAT can round, which is bad for money.'],
      ['When does a document database fit better than a relational one?', 'When each item can have a different shape', 'When you need strict links between tables', 'When you store bank transactions', 'Flexible documents are the strong side of databases like MongoDB.'],
      ['What does AUTO_INCREMENT do?', 'Gives each new row the next number', 'Sorts the table', 'Counts how many rows there are', 'Gaps can appear after a DELETE. That is normal.']
    ]
  },
  {
    id: 'm2', date: '2026-11-18', sv: 'CRUD, filtrering och funktioner', en: 'Read, add, change and remove rows', book: 'Kapitel 2.1-2.3', db: 'school',
    learn: [
      { h: 'CRUD is four commands', p: '<b>C</b>reate is <code>INSERT</code>, <b>R</b>ead is <code>SELECT</code>, <b>U</b>pdate is <code>UPDATE</code>, <b>D</b>elete is <code>DELETE</code>. Almost every app you use is built on these four.' },
      { h: 'WHERE picks the rows', p: '<code>LIKE \'A%\'</code> starts with A. <code>LIKE \'%SQL%\'</code> contains SQL. <code>IN (2,5,8)</code> is one of these. <code>BETWEEN a AND b</code> includes both ends. Combine them with <code>AND</code> and <code>OR</code>.', code: "SELECT full_name, started_on\nFROM Students\nWHERE started_on BETWEEN '2026-11-16' AND '2026-11-18'\n  AND full_name LIKE '%a%';" },
      { h: 'NULL means unknown', p: 'Nothing is equal to unknown, not even another unknown. So <code>email = NULL</code> never finds a row. Write <code>email IS NULL</code>.', code: 'SELECT full_name FROM Students WHERE email IS NULL;' },
      { h: 'Sort, then cut into pages', p: '<code>ORDER BY</code> sorts. <code>LIMIT</code> is how many rows, <code>OFFSET</code> is how many to skip first. Page 2 with three rows per page skips three. Always sort when you use LIMIT, or the pages can change between runs.', code: 'SELECT student_id, full_name\nFROM Students\nORDER BY student_id\nLIMIT 3 OFFSET 3;' },
      { h: 'Functions change the result, not the table', p: '<code>CONCAT()</code> joins text, <code>TRIM()</code> removes spaces at the ends, <code>NOW()</code> is the date and time, <code>DATE()</code> keeps only the date.', code: "SELECT CONCAT(TRIM(full_name), ' <', email, '>') AS contact, DATE(NOW()) AS today\nFROM Students\nWHERE student_id = 11;" },
      { h: 'Look before you change', p: 'Run a <code>SELECT</code> with the same <code>WHERE</code> before every <code>UPDATE</code> or <code>DELETE</code>. If you forget the WHERE, every row in the table is changed.' }
    ],
    ex: [
      { q: 'Show <code>student_id</code> and <code>full_name</code> for students who started exactly 2026-11-18.', s: "SELECT student_id, full_name FROM Students WHERE started_on = '2026-11-18';", h: 'Dates go inside single quotes.' },
      { q: 'Show <code>full_name</code> for students whose name starts with A.', s: "SELECT full_name FROM Students WHERE full_name LIKE 'A%';", must: [[/like/i, 'use LIKE.']], h: 'The percent sign stands for any text.' },
      { q: 'Show <code>student_id</code> and <code>full_name</code> for IDs 1, 4 and 9, using one condition.', s: 'SELECT student_id, full_name FROM Students WHERE student_id IN (1,4,9);', must: [[/\bin\s*\(/i, 'use IN.']], h: 'WHERE column IN (…)' },
      { q: 'Show <code>full_name</code> and <code>started_on</code> for everyone who started in November 2026. Newest first, and alphabetical when two dates are the same.', s: "SELECT full_name, started_on FROM Students WHERE started_on BETWEEN '2026-11-01' AND '2026-11-30' ORDER BY started_on DESC, full_name;", ord: 1, h: 'ORDER BY can take two columns. Put DESC only after the first.' },
      { q: 'Sort the students by <code>student_id</code> with four per page. Show <code>student_id</code> and <code>full_name</code> for page 3.', s: 'SELECT student_id, full_name FROM Students ORDER BY student_id LIMIT 4 OFFSET 8;', ord: 1, h: 'Page 3 skips two whole pages.' },
      { q: 'Show one column called <code>label</code> that looks like <b>SQL grund (#2)</b> for every course.', s: "SELECT CONCAT(title, ' (#', course_id, ')') AS label FROM Courses;", must: [[/concat/i, 'use CONCAT.']], h: 'CONCAT takes as many parts as you like, separated by commas.' },
      { q: 'Register a new student: Lova Ny, lova@example.test, started 2026-12-03.', s: "INSERT INTO Students (full_name, email, started_on) VALUES ('Lova Ny','lova@example.test','2026-12-03');", v: 'SELECT full_name, email, started_on FROM Students ORDER BY student_id;', h: 'Name the three columns, then give the three values in the same order.' },
      { q: 'Anna Berg (ID 3) has a new email: anna@example.test. Update only that row.', s: "UPDATE Students SET email = 'anna@example.test' WHERE student_id = 3;", v: 'SELECT student_id, email FROM Students ORDER BY student_id;', h: 'UPDATE table SET column = value WHERE …' },
      { q: 'Remove the student with ID 12.', s: 'DELETE FROM Students WHERE student_id = 12;', v: 'SELECT student_id FROM Students ORDER BY student_id;', h: 'DELETE removes whole rows, so it has no column list.' },
      { q: 'An app needs the next two courses that have SQL in the title and start on 2026-11-20 or later. Show <code>title</code> and <code>starts_on</code>, earliest first.', s: "SELECT title, starts_on FROM Courses WHERE title LIKE '%SQL%' AND starts_on >= '2026-11-20' ORDER BY starts_on LIMIT 2;", ord: 1, h: 'You need WHERE with two conditions, ORDER BY and LIMIT, in that order.' }
    ],
    quiz: [
      ['What does DELETE FROM Students; do?', 'Removes every row but keeps the table', 'Removes the table', 'Removes the first row', 'DROP TABLE removes the table itself.'],
      ['Which condition finds rows without an email?', 'email IS NULL', 'email = NULL', "email = 'NULL'", 'A comparison with NULL is never true, so you need IS NULL.'],
      ['Ten rows per page. What gives page 4?', 'LIMIT 10 OFFSET 30', 'LIMIT 10 OFFSET 40', 'LIMIT 4 OFFSET 10', 'Page 4 skips three pages: 3 × 10 = 30.'],
      ['BETWEEN 5 AND 8 on whole numbers gives', '5, 6, 7 and 8', '6 and 7', '5, 6 and 7', 'Both ends are included.'],
      ['SELECT TRIM(full_name) FROM Students; What happens to the table?', 'Nothing', 'The spaces are removed for good', 'The column gets shorter', 'SELECT never changes stored data. UPDATE does.']
    ]
  },
  {
    id: 'm3', date: '2026-11-23', sv: 'Relationer och normalisering', en: 'Connect tables and remove repetition', book: 'Kapitel 2.4-2.5', db: 'school',
    learn: [
      { h: 'Three kinds of relationship', p: '<b>One-to-one</b>: a student has at most one profile. <b>One-to-many</b>: a department has many courses, and each course has one department. <b>Many-to-many</b>: a student takes many courses, and a course has many students.', fig: 'relations' },
      { h: 'Where the foreign key goes', p: 'A <b>foreign key</b> (främmande nyckel) holds the ID of a row in another table. One-to-many: put it on the many side. One-to-one: make it the primary key as well. Many-to-many: make a third table with two foreign keys, and let the pair be the primary key.', code: 'SELECT * FROM Enrollments;' },
      { h: 'What happens when the parent is deleted', p: '<code>ON DELETE CASCADE</code> deletes the children too. <code>ON DELETE RESTRICT</code> refuses, as long as children exist. <code>ON DELETE SET NULL</code> keeps the children and empties their link. This example fails on purpose. Read the error, then change the 1 to 6 and run again.', code: 'DELETE FROM Courses WHERE course_id = 1;', err: 1 },
      { h: 'Normalising, step by step', p: 'Repeated data (<b>redundans</b>) goes wrong when you change one copy and forget another. Normal forms remove it one step at a time.', fig: 'normal' },
      { h: 'A way to remember it', p: 'Every fact should depend on <b>the key</b> (1NF), <b>the whole key</b> (2NF) and <b>nothing but the key</b> (3NF). 2NF can only be broken when the key has more than one column.' }
    ],
    ex: [
      { q: '<b>One-to-many.</b> Create <code>Teachers</code>: <code>teacher_id</code> (automatic primary key), <code>full_name</code> (VARCHAR(100), required) and <code>department_id</code> (INT, required), which points to <code>Departments</code>. A department with teachers may not be deleted.', s: 'CREATE TABLE Teachers (teacher_id INT NOT NULL AUTO_INCREMENT, full_name VARCHAR(100) NOT NULL, department_id INT NOT NULL, PRIMARY KEY (teacher_id), FOREIGN KEY (department_id) REFERENCES Departments(department_id) ON DELETE RESTRICT);', v: "INSERT INTO Teachers (full_name, department_id) VALUES ('Test', 3); SELECT [table], [from], [to], REPLACE(on_delete,'NO ACTION','RESTRICT') AS d FROM pragma_foreign_key_list('Teachers');", h: 'FOREIGN KEY (department_id) REFERENCES Departments(department_id) ON DELETE RESTRICT' },
      { q: '<b>One-to-one.</b> Create <code>Lockers</code>: <code>student_id</code> (INT) and <code>locker_code</code> (VARCHAR(10), required). Each student has at most one locker, and it disappears with the student.', s: 'CREATE TABLE Lockers (student_id INT NOT NULL, locker_code VARCHAR(10) NOT NULL, PRIMARY KEY (student_id), FOREIGN KEY (student_id) REFERENCES Students(student_id) ON DELETE CASCADE);', v: "INSERT INTO Lockers VALUES (8,'A1'); INSERT IGNORE INTO Lockers VALUES (8,'B2'); INSERT INTO Lockers VALUES (12,'C3'); DELETE FROM Students WHERE student_id = 12; SELECT student_id, locker_code FROM Lockers;", h: 'student_id is both the primary key and a foreign key.' },
      { q: '<b>Many-to-many.</b> <code>Books</code> exists. Create <code>Loans</code> with <code>student_id</code>, <code>book_id</code> and <code>loaned_on</code> (DATE), all required. The same student can only borrow the same book once. Loans disappear with the student, but a borrowed book may not be deleted.', setup: "CREATE TABLE Books (book_id INT NOT NULL AUTO_INCREMENT, title VARCHAR(100) NOT NULL, PRIMARY KEY (book_id)); INSERT INTO Books VALUES (1,'SQL');", s: 'CREATE TABLE Loans (student_id INT NOT NULL, book_id INT NOT NULL, loaned_on DATE NOT NULL, PRIMARY KEY (student_id, book_id), FOREIGN KEY (student_id) REFERENCES Students(student_id) ON DELETE CASCADE, FOREIGN KEY (book_id) REFERENCES Books(book_id) ON DELETE RESTRICT);', v: "INSERT INTO Loans VALUES (1,1,'2026-12-01'); INSERT IGNORE INTO Loans VALUES (1,1,'2026-12-02'); SELECT [table], [from], [to], REPLACE(on_delete,'NO ACTION','RESTRICT') AS d, (SELECT COUNT(*) FROM Loans) AS n FROM pragma_foreign_key_list('Loans') ORDER BY 1;", h: 'PRIMARY KEY (student_id, book_id), and two separate FOREIGN KEY lines.' },
      { q: 'Enrol student 8 in course 6. Use the date 2026-12-03.', s: "INSERT INTO Enrollments VALUES (8, 6, '2026-12-03');", v: 'SELECT student_id, course_id, enrolled_on FROM Enrollments ORDER BY 1,2;', h: 'Both IDs must already exist in their own tables.' },
      { q: 'Delete student 1. Then show how many rows are left in <code>Enrollments</code>, as one number.', s: 'DELETE FROM Students WHERE student_id = 1; SELECT COUNT(*) FROM Enrollments;', must: [[/delete/i, 'delete the student first.']], h: 'COUNT(*) counts rows. The cascade removes the enrolments for you.' },
      { q: '<b>Normalise.</b> A table <code>Orders(order_id, customer_name, customer_email, product)</code> repeats the customer on every order. Create <code>Customers</code> (<code>customer_id</code> automatic primary key, <code>name</code> VARCHAR(80) required, <code>email</code> VARCHAR(120)) and <code>Orders</code> (<code>order_id</code> automatic primary key, <code>customer_id</code> required and pointing to Customers, <code>product</code> VARCHAR(80) required).', db: 'empty', s: 'CREATE TABLE Customers (customer_id INT NOT NULL AUTO_INCREMENT, name VARCHAR(80) NOT NULL, email VARCHAR(120), PRIMARY KEY (customer_id)); CREATE TABLE Orders (order_id INT NOT NULL AUTO_INCREMENT, customer_id INT NOT NULL, product VARCHAR(80) NOT NULL, PRIMARY KEY (order_id), FOREIGN KEY (customer_id) REFERENCES Customers(customer_id));', v: "INSERT INTO Customers (name) VALUES ('Eva'); INSERT INTO Orders (customer_id, product) VALUES (1,'Lampa'),(1,'Bord'); SELECT o.order_id, c.name, o.product, (SELECT COUNT(*) FROM pragma_foreign_key_list('Orders')) AS fk FROM Orders o JOIN Customers c ON c.customer_id = o.customer_id;", h: 'Create Customers first. Orders points to it, so it must exist.' }
    ],
    quiz: [
      ['A customer has many orders. Where does the foreign key go?', 'In Orders', 'In Customers', 'In both tables', 'It always goes on the many side.'],
      ['How do you build a many-to-many relationship?', 'With a third table that has two foreign keys', 'With a list of IDs in one column', 'With one foreign key in each table', 'The third table is called a junction table, or kopplingstabell.'],
      ['One column holds "SQL, Linux, Python". Which normal form is broken?', '1NF', '2NF', '3NF', '1NF wants one value in each cell.'],
      ['Courses holds department_id and department_name. What is the problem?', 'The name depends on department_id, so 3NF is broken', 'There are too many columns, so 1NF is broken', 'There is no problem', 'That is a transitive dependency. Move the name to Departments.'],
      ['ON DELETE RESTRICT means', 'You cannot delete the parent while children exist', 'The children are deleted too', 'Nobody can delete from the table', 'CASCADE is the one that deletes the children.'],
      ['The key is (student_id, course_id) and the table also holds student_name. What is broken?', '2NF', '1NF', 'Nothing', 'The name depends on only half of the key.']
    ]
  },
  {
    id: 'm4', date: '2026-11-25', sv: 'JOIN', en: 'Read from several tables at once', book: 'Kapitel 3.1-3.4', db: 'football',
    learn: [
      { h: 'See what each JOIN keeps', p: 'A JOIN matches rows where the keys are equal. The types differ only in what happens to rows <b>without</b> a match. Switch type and watch the bottom rows.', fig: 'joins' },
      { h: 'How to write it', p: 'Give each table a short name, and say which columns must match after <code>ON</code>.', code: 'SELECT p.full_name, t.team_name\nFROM Players AS p\nINNER JOIN Teams AS t ON t.team_id = p.team_id;' },
      { h: 'Find what is missing', p: 'Use <code>LEFT JOIN</code>, then keep only the rows where the right side is empty. This is a classic exam question.', code: 'SELECT t.team_name\nFROM Teams AS t\nLEFT JOIN Players AS p ON p.team_id = t.team_id\nWHERE p.player_id IS NULL;' },
      { h: 'Three tables, or the same table twice', p: 'Add one JOIN at a time, and run it after each step. A match has two teams, so Teams is joined twice under two names.', code: 'SELECT h.team_name AS home, a.team_name AS away, m.home_goals, m.away_goals\nFROM Matches AS m\nJOIN Teams AS h ON h.team_id = m.home_team_id\nJOIN Teams AS a ON a.team_id = m.away_team_id;' }
    ],
    ex: [
      { q: 'Show <code>full_name</code> and <code>team_name</code> for all players who have a team.', s: 'SELECT p.full_name, t.team_name FROM Players p JOIN Teams t ON t.team_id = p.team_id;', h: 'Only rows with a match: INNER JOIN.' },
      { q: 'Show <code>full_name</code> and <code>team_name</code> for <b>all</b> players, also those without a team.', s: 'SELECT p.full_name, t.team_name FROM Players p LEFT JOIN Teams t ON t.team_id = p.team_id;', h: 'Keep everything from the first table.' },
      { q: 'Which teams have no players? Show <code>team_name</code>.', s: 'SELECT t.team_name FROM Teams t LEFT JOIN Players p ON p.team_id = t.team_id WHERE p.player_id IS NULL;', must: [[/join/i, 'use a JOIN.']], h: 'LEFT JOIN from Teams, then IS NULL.' },
      { q: 'Use <code>RIGHT JOIN</code> to show <code>full_name</code> and <code>team_name</code> for every team, also teams without players.', s: 'SELECT p.full_name, t.team_name FROM Players p RIGHT JOIN Teams t ON t.team_id = p.team_id;', must: [[/right\s+(outer\s+)?join/i, 'use RIGHT JOIN.']], h: 'The table after RIGHT JOIN is the one that keeps all its rows.' },
      { db: 'school', q: '<b>SchoolDB.</b> Show the student\'s <code>full_name</code> and the course <code>title</code> for every enrolment.', s: 'SELECT s.full_name, c.title FROM Enrollments e JOIN Students s ON s.student_id = e.student_id JOIN Courses c ON c.course_id = e.course_id;', h: 'Start from Enrollments. It touches both of the others.' },
      { db: 'school', q: '<b>SchoolDB.</b> Which students are not taking any course? Show <code>full_name</code>.', s: 'SELECT s.full_name FROM Students s LEFT JOIN Enrollments e ON e.student_id = s.student_id WHERE e.student_id IS NULL;', h: 'The same pattern as teams without players.' },
      { db: 'school', q: '<b>SchoolDB.</b> Show <code>full_name</code>, <code>title</code> and <code>department_name</code> for every enrolment. Sort by name, then title.', s: 'SELECT s.full_name, c.title, d.department_name FROM Enrollments e JOIN Students s ON s.student_id = e.student_id JOIN Courses c ON c.course_id = e.course_id JOIN Departments d ON d.department_id = c.department_id ORDER BY s.full_name, c.title;', ord: 1, h: 'Four tables means three JOINs.' },
      { q: 'Show the date, the home team name and the away team name for matches that ended in a draw.', s: 'SELECT m.played_on, h.team_name, a.team_name FROM Matches m JOIN Teams h ON h.team_id = m.home_team_id JOIN Teams a ON a.team_id = m.away_team_id WHERE m.home_goals = m.away_goals;', h: 'Join Teams twice under two different names.' }
    ],
    quiz: [
      ['Which JOIN shows only rows that match in both tables?', 'INNER JOIN', 'LEFT JOIN', 'RIGHT JOIN', 'Writing only JOIN means INNER JOIN.'],
      ['LEFT JOIN finds no match on the right. What do the right columns show?', 'NULL', '0', 'The row disappears', 'The left row stays, and the missing values become NULL.'],
      ['A LEFT JOIN B gives the same rows as', 'B RIGHT JOIN A', 'A RIGHT JOIN B', 'B LEFT JOIN A', 'You can always turn a RIGHT JOIN around, which is why most people only use LEFT.'],
      ['You forget the ON condition when joining 10 players and 4 teams. What can happen?', 'You get 40 rows', 'You get 10 rows', 'You get 14 rows', 'Every player is paired with every team: 10 × 4.'],
      ['You LEFT JOIN Teams and then write WHERE t.city = \'Lund\'. What happens to players without a team?', 'They disappear', 'They stay, with NULL', 'You get an error', 'NULL is not equal to Lund. Put the condition in ON if you want to keep them.']
    ]
  },
  {
    id: 'm5', date: '2026-11-30', sv: 'Funktioner och avancerade frågor', en: 'Count, group and compare', book: 'Kapitel 3.5-3.9', db: 'gym',
    learn: [
      { h: 'Many rows become one', p: '<code>COUNT()</code>, <code>SUM()</code>, <code>AVG()</code>, <code>MIN()</code> and <code>MAX()</code> turn many rows into one value. <code>COUNT(*)</code> counts rows. <code>COUNT(column)</code> skips NULL.', code: 'SELECT COUNT(*) AS visits, SUM(minutes) AS total, AVG(minutes) AS average\nFROM Visits;' },
      { h: 'One answer per group', p: '<code>GROUP BY</code> makes a pile for each value and calculates once per pile. Every column in SELECT must either be in GROUP BY or be inside a function. MySQL gives error 1055 if it is not. This page is more forgiving, so check that yourself.', code: 'SELECT city, COUNT(*) AS members\nFROM Members\nGROUP BY city;' },
      { h: 'WHERE comes before, HAVING comes after', p: '<code>WHERE</code> removes rows before grouping. <code>HAVING</code> removes whole groups afterwards, so only HAVING can use COUNT or SUM. The order MySQL works in: FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT.', code: 'SELECT member_id, COUNT(*) AS visits\nFROM Visits\nWHERE minutes >= 45\nGROUP BY member_id\nHAVING COUNT(*) >= 2;' },
      { h: 'CASE is if and else', p: 'It picks the first condition that is true.', code: "SELECT full_name,\n  CASE WHEN joined_on < '2026-06-01' THEN 'Loyal'\n       ELSE 'New' END AS status\nFROM Members;" },
      { h: 'A query inside a query', p: 'The inner query (<b>subquery</b>) runs first, and the outer one uses its answer.', code: 'SELECT visit_id, minutes\nFROM Visits\nWHERE minutes > (SELECT AVG(minutes) FROM Visits);' },
      { h: 'Window functions keep the rows', p: '<code>GROUP BY</code> gives one row per group. A window function calculates over the group but <b>keeps every row</b>. The word to look for is <code>OVER</code>.', code: 'SELECT member_id, visited_on, minutes,\n  SUM(minutes) OVER (PARTITION BY member_id ORDER BY visited_on) AS running_total\nFROM Visits;' },
      { h: 'Dates', p: '<code>YEAR()</code> and <code>MONTH()</code> pick out parts. <code>DATEDIFF(later, earlier)</code> counts days. <code>DATE_ADD(d, INTERVAL 30 DAY)</code> moves a date.', code: "SELECT full_name, DATEDIFF('2026-12-16', joined_on) AS days,\n  DATE_ADD(joined_on, INTERVAL 1 YEAR) AS renew_on\nFROM Members;" }
    ],
    ex: [
      { q: 'How many members are there? Show one number.', s: 'SELECT COUNT(*) FROM Members;', h: 'COUNT(*)' },
      { q: 'Show <code>city</code> and the number of members in each city.', s: 'SELECT city, COUNT(*) FROM Members GROUP BY city;', h: 'GROUP BY city' },
      { q: 'Show <code>member_id</code> and total <code>minutes</code> for members who trained more than 150 minutes in total.', s: 'SELECT member_id, SUM(minutes) FROM Visits GROUP BY member_id HAVING SUM(minutes) > 150;', must: [[/having/i, 'use HAVING.']], h: 'The limit is about the sum, so it belongs in HAVING.' },
      { q: 'Show <code>full_name</code> and number of visits for <b>all</b> members, also those with zero visits.', s: 'SELECT m.full_name, COUNT(v.visit_id) FROM Members m LEFT JOIN Visits v ON v.member_id = m.member_id GROUP BY m.member_id, m.full_name;', h: 'LEFT JOIN, and count a column from Visits. COUNT(*) would give 1 instead of 0.' },
      { q: 'Show <code>visit_id</code> and a column <code>size</code> that says <b>short</b> under 50 minutes, <b>normal</b> from 50 to 79, and <b>long</b> from 80.', s: "SELECT visit_id, CASE WHEN minutes < 50 THEN 'short' WHEN minutes < 80 THEN 'normal' ELSE 'long' END AS size FROM Visits;", must: [[/case/i, 'use CASE WHEN.']], h: 'The first true condition wins, so start with the smallest.' },
      { q: 'Show <code>name</code> and monthly income for each membership that has members, highest income first. Income is the fee times the number of members.', s: 'SELECT s.name, SUM(s.monthly_fee) FROM Memberships s JOIN Members m ON m.membership_id = s.membership_id GROUP BY s.membership_id, s.name ORDER BY SUM(s.monthly_fee) DESC;', ord: 1, h: 'After the JOIN, each member is one row with a fee. Add up the fees.' },
      { q: 'Show <code>full_name</code> for members who have never visited. Use a subquery.', s: 'SELECT full_name FROM Members WHERE member_id NOT IN (SELECT member_id FROM Visits);', must: [[/\(\s*select/i, 'use a subquery.']], h: 'NOT IN (SELECT …)' },
      { q: 'Show <code>member_id</code>, <code>visited_on</code> and a column that numbers each member\'s visits 1, 2, 3 in date order.', s: 'SELECT member_id, visited_on, ROW_NUMBER() OVER (PARTITION BY member_id ORDER BY visited_on) AS visit_no FROM Visits;', must: [[/over\s*\(/i, 'use a window function.']], h: 'ROW_NUMBER() OVER (PARTITION BY … ORDER BY …)' },
      { q: 'Show <code>visit_id</code>, <code>minutes</code> and the average minutes for <b>all</b> visits on every row.', s: 'SELECT visit_id, minutes, AVG(minutes) OVER () FROM Visits;', must: [[/over\s*\(/i, 'use a window function.']], h: 'OVER () with nothing inside means the whole table.' }
    ],
    quiz: [
      ['What is the difference between WHERE and HAVING?', 'WHERE filters rows before grouping, HAVING filters groups after', 'They are the same', 'HAVING is only for text', 'That is why COUNT and SUM work in HAVING but not in WHERE.'],
      ['Ten rows, three of them with NULL in email. What is COUNT(email)?', '7', '10', '3', 'COUNT(column) skips NULL. COUNT(*) would be 10.'],
      ['What does a window function do that GROUP BY does not?', 'Keeps every row', 'Runs faster', 'Removes duplicates', 'GROUP BY folds the rows together. OVER does not.'],
      ['Which part does MySQL work on first?', 'FROM', 'SELECT', 'ORDER BY', 'That is why WHERE cannot use an alias you create in SELECT.'],
      ['What does a CASE without ELSE give when nothing matches?', 'NULL', 'An error', 'An empty text', 'Add ELSE if you want something else.']
    ]
  }
];
