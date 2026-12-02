const path = require('node:path');
const dotenv = require('dotenv');
const { defineConfig } = require('prisma/config');

dotenv.config({ path: '.env.local' });
dotenv.config();

module.exports = defineConfig({
  schema: path.join('prisma', 'schema.prisma'),
});
