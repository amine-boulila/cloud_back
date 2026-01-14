import pg from "pg";
import dotenv from "dotenv";

dotenv.config();

const { Client } = pg;

// Database setup script
const setupDatabase = async () => {
  const client = new Client({
    host: process.env.DB_HOST || "localhost",
    port: process.env.DB_PORT || 5432,
    database: "postgres", // Connect to default database first
    user: process.env.DB_USER || "postgres",
    password: process.env.DB_PASSWORD || "postgres123",
    ssl:
      process.env.DB_HOST && !process.env.DB_HOST.includes("localhost")
        ? {
            rejectUnauthorized: false,
          }
        : false,
  });

  try {
    await client.connect();
    console.log("Connected to PostgreSQL server");

    // Create database if it doesn't exist
    const dbName = process.env.DB_NAME || "products_db";

    try {
      await client.query(`CREATE DATABASE ${dbName}`);
      console.log(`✅ Database '${dbName}' created successfully`);
    } catch (err) {
      if (err.code === "42P04") {
        console.log(`ℹ️  Database '${dbName}' already exists`);
      } else {
        throw err;
      }
    }

    await client.end();

    // Connect to the new database
    const appClient = new Client({
      host: process.env.DB_HOST || "localhost",
      port: process.env.DB_PORT || 5432,
      database: dbName,
      user: process.env.DB_USER || "postgres",
      password: process.env.DB_PASSWORD || "postgres123",
      ssl:
        process.env.DB_HOST && !process.env.DB_HOST.includes("localhost")
          ? {
              rejectUnauthorized: false,
            }
          : false,
    });

    await appClient.connect();

    // Create products table
    const createTableQuery = `
      CREATE TABLE IF NOT EXISTS products (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(255) NOT NULL,
        description TEXT,
        price DECIMAL(10, 2) NOT NULL CHECK (price >= 0),
        quantity INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0),
        category VARCHAR(100),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Create index on category for faster queries
      CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
      
      -- Create index on name for search
      CREATE INDEX IF NOT EXISTS idx_products_name ON products(name);

      -- Create trigger to update updated_at timestamp
      CREATE OR REPLACE FUNCTION update_updated_at_column()
      RETURNS TRIGGER AS $$
      BEGIN
        NEW.updated_at = CURRENT_TIMESTAMP;
        RETURN NEW;
      END;
      $$ language 'plpgsql';

      DROP TRIGGER IF EXISTS update_products_updated_at ON products;
      
      CREATE TRIGGER update_products_updated_at
        BEFORE UPDATE ON products
        FOR EACH ROW
        EXECUTE FUNCTION update_updated_at_column();
    `;

    await appClient.query(createTableQuery);
    console.log("✅ Products table created successfully");

    // Insert sample data
    const insertSampleData = `
      INSERT INTO products (name, description, price, quantity, category)
      VALUES 
        ('Laptop Pro 15', 'High-performance laptop with 16GB RAM and 512GB SSD', 1299.99, 25, 'Electronics'),
        ('Wireless Mouse', 'Ergonomic wireless mouse with precision tracking', 29.99, 150, 'Electronics'),
        ('Office Chair', 'Comfortable ergonomic office chair with lumbar support', 249.99, 40, 'Furniture'),
        ('Desk Lamp', 'LED desk lamp with adjustable brightness', 39.99, 80, 'Furniture'),
        ('Coffee Maker', 'Programmable coffee maker with thermal carafe', 89.99, 60, 'Appliances'),
        ('Bluetooth Speaker', 'Portable waterproof Bluetooth speaker', 59.99, 100, 'Electronics'),
        ('Standing Desk', 'Adjustable height standing desk', 399.99, 20, 'Furniture'),
        ('Mechanical Keyboard', 'RGB mechanical gaming keyboard', 129.99, 75, 'Electronics'),
        ('Water Bottle', 'Insulated stainless steel water bottle 32oz', 24.99, 200, 'Accessories'),
        ('Backpack', 'Laptop backpack with USB charging port', 49.99, 120, 'Accessories')
      ON CONFLICT DO NOTHING;
    `;

    await appClient.query(insertSampleData);
    console.log("✅ Sample data inserted successfully");

    await appClient.end();
    console.log("✅ Database setup completed successfully!");
    process.exit(0);
  } catch (error) {
    console.error("❌ Error setting up database:", error);
    process.exit(1);
  }
};

setupDatabase();
