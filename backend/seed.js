const bcrypt = require('bcryptjs');
const db = require('./config/db');

async function seed() {
  const hash = await bcrypt.hash('password123', 10);
  
  await db.query(`UPDATE users SET password = ? WHERE email IN 
    ('alice@email.com', 'bob@email.com', 'admin@shop.com', 
     'carol@email.com', 'david@email.com')`, [hash]);
  
  console.log('✅  Passwords seeded successfully');
  process.exit();
}

seed();