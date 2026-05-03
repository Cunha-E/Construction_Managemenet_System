import express from "express";
import sqlite3 from "sqlite3";
import cors from "cors";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";

const app = express();
const JWT_SECRET = process.env.JWT_SECRET || "dev-only-secret";

// SQLite database connection
const db = new sqlite3.Database("./database.db", (err) => {
  if (err) {
    console.error("Error opening SQLite database:", err);
  } else {
    console.log("Connected to SQLite database.");
  }
});

// Middleware
app.use(express.json());
app.use(cors());

// JWT Auth Middleware
const verifyToken = (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(403).json("Access Denied. No token provided.");

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) return res.status(401).json("Invalid token");
    req.user = decoded;
    next();
  });
};

// Health check
app.get("/", (req, res) => res.json("Hello, backend is running!"));

// === AUTH ===
app.post("/login", (req, res) => {
  const { username, password } = req.body;
  const q = "SELECT * FROM users WHERE username = ?";

  db.get(q, [username], (err, data) => {
    if (err) return res.status(500).json(err);
    if (!data) return res.status(401).json("User not found");

    const user = data;
    bcrypt.compare(password, user.password, (err, isMatch) => {
      if (err) return res.status(500).json(err);
      if (!isMatch) return res.status(401).json("Invalid password");

      const token = jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: "2h" });
      res.json({ token });
    });
  });
});

// === PRODUCTS ===
app.get("/products", verifyToken, (req, res) => {
  db.all("SELECT * FROM products WHERE is_deleted = 0", (err, data) => {
    if (err) return res.status(500).json(err);
    res.json(data);
  });
});

app.post("/products", verifyToken, (req, res) => {
  const { productname, productammount } = req.body;
  const q = "INSERT INTO products (productname, productammount) VALUES (?, ?)";
  db.run(q, [productname, productammount], function(err) {
    if (err) return res.status(500).json(err);
    res.json("Product added");
  });
});

// SOFT DELETE
app.delete("/products/:id", verifyToken, (req, res) => {
  const q = "UPDATE products SET is_deleted = 1 WHERE id = ?";
  db.run(q, [req.params.id], function(err) {
    if (err) return res.status(500).json(err);
    res.json("Product soft deleted");
  });
});

// OPTIONAL: FORCE DELETE
app.delete("/products/:id/force-delete", verifyToken, (req, res) => {
  const q = "DELETE FROM products WHERE id = ?";
  db.run(q, [req.params.id], function(err) {
    if (err) return res.status(500).json(err);
    res.json("Product permanently deleted");
  });
});

app.put("/products/:id", verifyToken, (req, res) => {
  const { productname, productammount } = req.body;

  if (productammount < 0) {
    return res.status(400).json("Product amount cannot be negative");
  }

  const q = "UPDATE products SET productname = ?, productammount = ? WHERE id = ?";
  db.run(q, [productname, productammount, req.params.id], function(err) {
    if (err) return res.status(500).json(err);
    res.json("Product updated");
  });
});

// === WITHDRAW ===
app.put("/withdraw", verifyToken, (req, res) => {
  const { productName, amountTaken } = req.body;
  const q = `
    UPDATE products
    SET productammount = GREATEST(productammount - ?, 0)
    WHERE productname = ? AND productammount >= ? AND is_deleted = 0
  `;
  db.run(q, [amountTaken, productName, amountTaken], function(err) {
    if (err) return res.status(500).json(err);
    if (this.changes === 0) return res.status(400).json("Not enough stock or product not found.");
    res.json("Product amount updated successfully");
  });
});

// === DEPOSIT ===
app.put("/deposit", verifyToken, (req, res) => {
  const { productName, amountDeposit } = req.body;

  const q = "UPDATE products SET productammount = productammount + ? WHERE productname = ? AND is_deleted = 0";
  db.run(q, [amountDeposit, productName], function(err) {
    if (err) return res.status(500).json(err);
    if (this.changes === 0) return res.status(400).json("Something went wrong. Try Again.");
    res.json("Product amount updated successfully");
  });
});

// === WITHDRAWAL LOGGING ===
app.post("/withdraw/save", verifyToken, (req, res) => {
  const { product_id, amount, jobsite, foreman, date_withdrawn } = req.body;
  if (!product_id || !amount || !foreman || !date_withdrawn) {
    return res.status(400).json("Missing required fields");
  }

  const q = `
    INSERT INTO withdrawals (product_id, amount, jobsite, foreman, date_withdrawn)
    VALUES (?, ?, ?, ?, ?)
  `;
  db.run(q, [product_id, amount, jobsite || null, foreman, date_withdrawn], function(err) {
    if (err) return res.status(500).json(err);
    res.json("Withdrawal logged successfully");
  });
});

app.get("/withdrawals/recent", verifyToken, (req, res) => {
  const q = `
    SELECT w.id, w.amount, w.jobsite, w.foreman, w.date_withdrawn, p.productname 
    FROM withdrawals w 
    LEFT JOIN products p ON w.product_id = p.id 
    ORDER BY w.date_withdrawn DESC 
    LIMIT 50
  `;
  db.all(q, (err, data) => {
    if (err) return res.status(500).json(err);
    res.json(data);
  });
});

// DELETE WITHDRAWAL
app.delete('/withdrawals/:id', verifyToken, (req, res) => {
  const withdrawalId = req.params.id;

  const q = "DELETE FROM withdrawals WHERE id = ?";
  db.run(q, [withdrawalId], function(err) {
    if (err) return res.status(500).json(err);
    if (this.changes === 0) {
      return res.status(404).json("Withdrawal not found.");
    }
    return res.status(200).json("Withdrawal deleted.");
  });
});

// === UNDO WITHDRAWAL ===
app.delete("/undo-withdrawal/:id", verifyToken, (req, res) => {
  const withdrawalId = req.params.id;

  db.get("SELECT product_id, amount FROM withdrawals WHERE id = ?", [withdrawalId], (err, withdrawal) => {
    if (err) return res.status(500).json(err);
    if (!withdrawal) return res.status(404).json("Withdrawal not found");

    const { product_id, amount } = withdrawal;

    db.get("SELECT id FROM products WHERE id = ? AND is_deleted = 0", [product_id], (err, product) => {
      if (err) return res.status(500).json(err);
      if (product) {
        db.run("UPDATE products SET productammount = productammount + ? WHERE id = ?", [amount, product_id], function(err) {
          if (err) return res.status(500).json(err);
          db.run("DELETE FROM withdrawals WHERE id = ?", [withdrawalId], function(err) {
            if (err) return res.status(500).json(err);
            res.status(200).json("Withdrawal undone successfully");
          });
        });
      }
    });
  });
});

// === DEPOSIT LOGGING ===
app.post("/deposit/save", verifyToken, (req, res) => {
  const { product_id, amount, date_deposited } = req.body;
  if (!product_id || !amount || !date_deposited) {
    return res.status(400).json("Missing required fields");
  }

  const q = "INSERT INTO deposits (product_id, amount, date_deposited) VALUES (?, ?, ?)";
  db.run(q, [product_id, amount, date_deposited], function(err) {
    if (err) return res.status(500).json(err);
    res.json("Deposit logged successfully");
  });
});

app.get("/deposits/recent", verifyToken, (req, res) => {
  const q = `
    SELECT d.id, d.amount, d.date_deposited, p.productname 
    FROM deposits d 
    LEFT JOIN products p ON d.product_id = p.id 
    ORDER BY d.date_deposited DESC 
    LIMIT 50
  `;
  db.all(q, (err, data) => {
    if (err) return res.status(500).json(err);
    res.json(data);
  });
});

// === DEPOSITS: UPDATE & DELETE ===
app.put("/deposits/:id", verifyToken, (req, res) => {
  const { amount, date_deposited } = req.body;
  const { id } = req.params;

  if (!amount || !date_deposited) {
    return res.status(400).json("Missing required fields");
  }

  const q = `UPDATE deposits SET amount = ?, date_deposited = ? WHERE id = ?`;
  db.run(q, [amount, date_deposited, id], function(err) {
    if (err) return res.status(500).json(err);
    if (this.changes === 0) return res.status(404).json("Deposit not found");
    res.json("Deposit updated successfully");
  });
});

app.delete("/deposits/:id", verifyToken, (req, res) => {
  const { id } = req.params;

  const q = "DELETE FROM deposits WHERE id = ?";
  db.run(q, [id], function(err) {
    if (err) return res.status(500).json(err);
    if (this.changes === 0) return res.status(404).json("Deposit not found");
    res.json("Deposit deleted successfully");
  });
});

// === UNDO DEPOSIT ===
app.delete("/undo-deposit/:id", verifyToken, (req, res) => {
  const depositId = req.params.id;

  db.get("SELECT product_id, amount FROM deposits WHERE id = ?", [depositId], (err, deposit) => {
    if (err) return res.status(500).json(err);
    if (!deposit) return res.status(404).json("Deposit not found");

    const { product_id, amount } = deposit;

    db.get("SELECT id FROM products WHERE id = ? AND is_deleted = 0", [product_id], (err, product) => {
      if (err) return res.status(500).json(err);
      if (product) {
        db.run("UPDATE products SET productammount = GREATEST(productammount - ?, 0) WHERE id = ?", [amount, product_id], function(err) {
          if (err) return res.status(500).json(err);
          db.run("DELETE FROM deposits WHERE id = ?", [depositId], function(err) {
            if (err) return res.status(500).json(err);
            res.status(200).json("Deposit undone successfully");
          });
        });
      }
    });
  });
});

// === SERVER ===
app.listen(8800, "0.0.0.0", () => console.log("Backend running on port 8800"));
