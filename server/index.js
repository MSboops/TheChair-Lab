const express = require("express");
const { Pool } = require("pg");
const cors = require("cors");
require("dotenv").config();
const app = express();
const port = process.env.PORT || 5000;
const pool = new Pool({
 host: process.env.DB_HOST,
 port: process.env.DB_PORT,
 user: process.env.DB_USER,
 password: process.env.DB_PASSWORD,
 database: process.env.DB_NAME,
});
app.use(
 cors({
 origin: "http://localhost:5173", 
 credentials: true,
 }),
);
app.use(express.json());
app.get("/api/products", async (req, res) => {
 try {
 const { category } = req.query;
 let query = `
 SELECT p.*, c.name as category_name
 FROM products p
 LEFT JOIN category c ON p.id_category = c.id
 `;
 let params = [];
 if (category && category !== "all") {
 query += " WHERE c.name = $1";
 params = [category];
 }
 const result = await pool.query(query, params);
 res.json(result.rows);
 } catch (err) {
 console.error(err);
 res.status(500).send("Ошибка сервера");
 }
});
app.get("/api/products/:id", async (req, res) => {
 try {
 const { id } = req.params;
 console.log("Запрос товара с ID:", id);
 const result = await pool.query(
 `SELECT p.*, c.name as category_name
 FROM products p
 LEFT JOIN category c ON p.id_category = c.id
 WHERE p.id = $1`,
 [id], 
 );
 console.log("Результат:", result.rows[0]);
 if (!result.rows[0]) {
 return res.status(404).json({ error: "Товар не найден" });
 }
 res.json(result.rows[0]);
 } catch (err) {
 console.error("Ошибка БД:", err);
 res.status(500).send("Ошибка сервера");
 }
});
app.get("/api/categories", async (req, res) => {
 try {
 const result = await pool.query("SELECT * FROM category");
 res.json(result.rows);
 } catch (err) {
 console.error(err);
 res.status(500).send("Ошибка сервера");
 }
});
app.post("/api/contact", async (req, res) => {
 try {
 const { name, email, organization_type, message, product_id, consent } =
 req.body;
 await pool.query(`
 CREATE TABLE IF NOT EXISTS contact_forms (
 id SERIAL PRIMARY KEY,
 name VARCHAR(255) NOT NULL,
 email VARCHAR(255) NOT NULL,
 organization_type VARCHAR(255),
 message TEXT NOT NULL,
 product_id INTEGER,
 consent BOOLEAN NOT NULL,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
 )
 `);
 const result = await pool.query(
 `INSERT INTO contact_forms (name, email, organization_type, message, product_id,
consent)
 VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
 [name, email, organization_type, message, product_id, consent],
 );
 res.json(result.rows[0]);
 } catch (err) {
 console.error(err);
 res.status(500).send("Ошибка при отправке формы");
 }
});
app.listen(port, () => {
 console.log(`Сервер запущен на порту ${port}`);
});
app.get("/api/test", (req, res) => {
 console.log(" Тестовый роут сработал!");
 res.json({ status: "server is alive" });
});