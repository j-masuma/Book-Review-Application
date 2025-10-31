const express = require('express');
let books = require("./booksdb.js");
let isValid = require("./auth_users.js").isValid;
let users = require("./auth_users.js").users;
const public_users = express.Router();


public_users.post("/register", (req,res) => {
  //Write your code here
  const { username, password } = req.body;

  // Validate input
  if (!username || !password) {
    return res.status(400).json({ message: "Username and password are required" });
  }

  // Check if user already exists using users array (defensive check)
  const exists = users && users.find(u => u.username === username);
  if (exists) {
    return res.status(400).json({ message: "Username already exists" });
  }

  // Optionally call isValid if you want to rely on it as well:
  // if (typeof isValid === 'function' && !isValid(username)) { ... }

  // Add user (note: skeleton stores plaintext password; for real apps hash with bcrypt)
  users.push({ username, password });
  return res.status(201).json({ message: "User registered successfully" });
});

// Get the book list available in the shop
public_users.get('/',function (req, res) {
  //Write your code here task1
  return res.status(200).send(JSON.stringify(books, null, 4));
});

// Get book details based on ISBN task 2
public_users.get('/isbn/:isbn',function (req, res) {
    const isbnParam = req.params.isbn;

  // Try direct lookup (keys are numbers in books object)
  let book = books[isbnParam];
  if (!book) {
    // try numeric key
    const n = Number(isbnParam);
    if (!Number.isNaN(n)) book = books[n];
  }

  if (!book) {
    return res.status(404).json({ message: "Book not found for the given ISBN" });
  }

  return res.status(200).json(book);
});
  
// Get book details based on author
public_users.get('/author/:author',function (req, res) {
  //Write your code here task3
  const authorQuery = req.params.author.toLowerCase();
  const allBooks = Object.values(books);

  const matches = allBooks.filter(b => {
    if (!b.author) return false;
    return b.author.toLowerCase().includes(authorQuery);
  });

  if (matches.length === 0) {
    return res.status(404).json({ message: "No books found for the given author" });
  }

  return res.status(200).json(matches);
});

// Get all books based on title
public_users.get('/title/:title',function (req, res) {
  //Write your code here task4
  const titleQuery = req.params.title.toLowerCase();
  const allBooks = Object.values(books);

  const matches = allBooks.filter(b => {
    if (!b.title) return false;
    return b.title.toLowerCase().includes(titleQuery);
  });

  if (matches.length === 0) {
    return res.status(404).json({ message: "No books found with the given title" });
  }

  return res.status(200).json(matches);
});

//  Get book review
public_users.get('/review/:isbn',function (req, res) {
  //Write your code here task5
  const isbnParam = req.params.isbn;

  let book = books[isbnParam];
  if (!book) {
    const n = Number(isbnParam);
    if (!Number.isNaN(n)) book = books[n];
  }

  if (!book) {
    return res.status(404).json({ message: "Book not found for the given ISBN" });
  }

  return res.status(200).json(book.reviews || {});
});


// Task 10-13
const PORT = process.env.PORT || 5000;
const BASE = `http://localhost:${PORT}`;
// Task10
async function getAllBooksCallback(cb) {
    try {
      const resp = await axios.get(`${BASE}/`); // GET /
      // if server returned a pretty JSON string, resp.data might be string; pass through as-is
      cb(null, resp.data);
    } catch (err) {
      cb(err);
    }
  }
  /** Task 11 - getByISBN*/
  function getByISBN(isbn) {
    return axios.get(`${BASE}/isbn/${encodeURIComponent(isbn)}`)
      .then(resp => resp.data);
  }
  /**Task 12 - getByAuthor*/
  async function getByAuthor(author) {
    const resp = await axios.get(`${BASE}/author/${encodeURIComponent(author)}`);
    return resp.data;
  }
  /** Task 13 - getByTitle*/
  function getByTitle(title) {
    return axios.get(`${BASE}/title/${encodeURIComponent(title)}`)
      .then(resp => resp.data)
      .catch(err => { throw err; });
  }
module.exports.general = public_users;
module.exports.client = { getAllBooksCallback, getByISBN, getByAuthor, getByTitle };
