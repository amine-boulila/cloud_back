import { query } from '../config/database.js';

// Product Model
class Product {
  // Get all products
  static async findAll() {
    const result = await query(
      'SELECT * FROM products ORDER BY created_at DESC'
    );
    return result.rows;
  }

  // Get product by ID
  static async findById(id) {
    const result = await query(
      'SELECT * FROM products WHERE id = $1',
      [id]
    );
    return result.rows[0];
  }

  // Create new product
  static async create(productData) {
    const { name, description, price, quantity, category } = productData;
    const result = await query(
      `INSERT INTO products (name, description, price, quantity, category)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [name, description, price, quantity, category]
    );
    return result.rows[0];
  }

  // Update product
  static async update(id, productData) {
    const { name, description, price, quantity, category } = productData;
    const result = await query(
      `UPDATE products
       SET name = $1, description = $2, price = $3, quantity = $4, category = $5
       WHERE id = $6
       RETURNING *`,
      [name, description, price, quantity, category, id]
    );
    return result.rows[0];
  }

  // Delete product
  static async delete(id) {
    const result = await query(
      'DELETE FROM products WHERE id = $1 RETURNING *',
      [id]
    );
    return result.rows[0];
  }

  // Search products by name or category
  static async search(searchTerm) {
    const result = await query(
      `SELECT * FROM products
       WHERE name ILIKE $1 OR category ILIKE $1
       ORDER BY created_at DESC`,
      [`%${searchTerm}%`]
    );
    return result.rows;
  }

  // Get products by category
  static async findByCategory(category) {
    const result = await query(
      'SELECT * FROM products WHERE category = $1 ORDER BY created_at DESC',
      [category]
    );
    return result.rows;
  }

  // Get all categories
  static async getCategories() {
    const result = await query(
      'SELECT DISTINCT category FROM products WHERE category IS NOT NULL ORDER BY category'
    );
    return result.rows.map(row => row.category);
  }
}

export default Product;
