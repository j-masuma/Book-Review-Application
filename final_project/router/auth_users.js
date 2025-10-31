
const express = require('express');
const jwt = require('jsonwebtoken');
let books = require("./booksdb.js");
const regd_users = express.Router();


let users = [];


const isValid = (username) => {
  if (!username) return false;
  return !users.find(u => u.username === username);
};


const authenticatedUser = (username, password) => {
  if (!username || !password) return false;
  return users.some(u => u.username === username && u.password === password);
};


regd_users.post("/login", (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ message: "Username and password are required" });
  }

  if (!authenticatedUser(username, password)) {
    return res.status(401).json({ message: "Invalid username or password" });
  }

  // sign JWT
  const payload = { username };
  const secret = process.env.ACCESS_TOKEN_SECRET || "access";
  const token = jwt.sign(payload, secret, { expiresIn: "1h" });

  // store JWT in session (session-based token)
  if (req.session) {
    req.session.authorization = { accessToken: token };
  }

  // Return a success message; token returned optionally for debugging
  return res.status(200).json({ message: "User successfully logged in", token });
});


regd_users.put("/auth/review/:isbn", (req, res) => {
  const isbn = req.params.isbn;
  const reviewText = req.query.review;

  if (!reviewText) {
    return res.status(400).json({ message: "Please provide review text as query parameter ?review=..." });
  }

  // Obtain username from req.user (if auth middleware attached it) or from session token
  let username = (req.user && req.user.username) || null;

  // If req.user not present, try to get token from session and decode
  if (!username && req.session && req.session.authorization && req.session.authorization.accessToken) {
    try {
      const secret = process.env.ACCESS_TOKEN_SECRET || "access";
      const decoded = jwt.verify(req.session.authorization.accessToken, secret);
      username = decoded.username;
    } catch (err) {
      return res.status(403).json({ message: "Invalid or expired session token" });
    }
  }

  if (!username) return res.status(401).json({ message: "Not authenticated. Please login first." });

  // Find book (books keys are numeric like 1..10)
  let book = books[isbn] || books[Number(isbn)];
  if (!book) return res.status(404).json({ message: "Book not found" });

  // Ensure reviews object exists
  if (!book.reviews) book.reviews = {};

  // Add or update review by username
  book.reviews[username] = reviewText;

  return res.status(200).json({ message: "Review added/updated successfully", reviews: book.reviews });
});

regd_users.delete("/auth/review/:isbn", (req, res) => {
  const isbn = req.params.isbn;

  // Get username from req.user or session token
  let username = (req.user && req.user.username) || null;
  if (!username && req.session && req.session.authorization && req.session.authorization.accessToken) {
    try {
      const secret = process.env.ACCESS_TOKEN_SECRET || "access";
      const decoded = jwt.verify(req.session.authorization.accessToken, secret);
      username = decoded.username;
    } catch (err) {
      return res.status(403).json({ message: "Invalid or expired session token" });
    }
  }

  if (!username) return res.status(401).json({ message: "Not authenticated. Please login first." });

  // Find book
  let book = books[isbn] || books[Number(isbn)];
  if (!book) return res.status(404).json({ message: "Book not found" });

  if (!book.reviews || !book.reviews[username]) {
    return res.status(404).json({ message: "No review by this user found for the given ISBN" });
  }

  // Delete user's review
  delete book.reviews[username];

  return res.status(200).json({ message: "Review deleted", reviews: book.reviews });
});

module.exports.authenticated = regd_users;
module.exports.isValid = isValid;
module.exports.users = users;
